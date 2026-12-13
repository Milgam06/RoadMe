import { prisma } from '@/libs/prisma.lib';
import { MAX_TRAVEL_DAYS } from '@/types/place.type';

const isDay = (day: unknown): day is number =>
  typeof day === 'number' && Number.isInteger(day) && day >= 0 && day < MAX_TRAVEL_DAYS;

const isPlaceId = (placeId: unknown): placeId is string =>
  typeof placeId === 'string' && placeId.trim().length > 0;

export const GET = async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const day = Number(params.get('day') || NaN);
  if (!isDay(day)) return new Response(null, { status: 400 });

  const visits = await prisma.dailyPlace.findMany({
    where: { day },
    orderBy: { order: 'asc' },
    select: { placeId: true },
  });
  const lastDay = params.has('includeLastDay')
    ? await prisma.dailyPlace.findFirst({
        where: { day: { lt: MAX_TRAVEL_DAYS } },
        orderBy: { day: 'desc' },
        select: { day: true },
      })
    : null;

  return Response.json({ placeIds: visits.map(({ placeId }) => placeId), lastDay: lastDay?.day });
};

const saveDailyPlaces = async (request: Request) => {
  const body = await request.json().catch(() => null);
  const { day, placeId, placeIds } = body ?? {};
  const isAppend = request.method === 'POST';
  if (!isDay(day) || (isAppend ? !isPlaceId(placeId) : !Array.isArray(placeIds) || !placeIds.every(isPlaceId))) {
    return Response.json({ rejected: true }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (isAppend) {
        const lastVisit = await tx.dailyPlace.findFirst({ where: { day }, orderBy: { order: 'desc' } });
        await tx.dailyPlace.create({ data: { day, placeId, order: (lastVisit?.order ?? -1) + 1 } });
        return;
      }

      await tx.dailyPlace.deleteMany({ where: { day } });
      if (placeIds.length) {
        const visits = placeIds.map((placeId: string, order: number) => ({ day, placeId, order }));
        await tx.dailyPlace.createMany({ data: visits });
      }
    }, { isolationLevel: 'Serializable' });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error.code === 'P2034' || error.code === 'P2002')) {
      return Response.json({ rejected: true }, { status: 409 });
    }
    throw error;
  }

  return new Response(null, { status: 204 });
};

export { saveDailyPlaces as POST, saveDailyPlaces as PUT };

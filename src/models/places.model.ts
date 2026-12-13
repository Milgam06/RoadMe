import { loadPlaceDetails } from '@/libs';
import type { IVisit } from '@/types';

const endpoint = '/api/daily-places';

export const fetchDailyPlaces = async (day: number, includeLastDay: boolean) => {
  const response = await fetch(`${endpoint}?day=${day}${includeLastDay ? '&includeLastDay' : ''}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('조회 실패');

  const { placeIds, lastDay }: { placeIds: string[]; lastDay?: number } = await response.json();
  const details = new Map<string, Promise<google.maps.places.Place>>();
  const requests = placeIds.map((placeId) => {
    const pending = details.get(placeId) ?? loadPlaceDetails(placeId);
    details.set(placeId, pending);
    return pending;
  });

  const results = await Promise.allSettled(requests);
  const places: IVisit[] = results.map((result, index) => {
    const placeId = placeIds[index];
    const placeData = result.status === 'fulfilled' ? result.value : null;
    return { id: `${day}-${index}-${placeId}`, placeId, placeData };
  });

  return { places, lastDay };
};

type ISaveDailyPlacesInput = { day: number; placeId: string } | { day: number; placeIds: string[] };

type ISaveDailyPlacesResult =
  | { status: 'success' }
  | { status: 'rejected'; code: number }
  | { status: 'unknown' };

export const saveDailyPlaces = async (input: ISaveDailyPlacesInput): Promise<ISaveDailyPlacesResult> => {
  try {
    const response = await fetch(endpoint, {
      method: 'placeId' in input ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (response.status === 204) return { status: 'success' };
    if ([400, 403, 409].includes(response.status)) return { status: 'rejected', code: response.status };
    return { status: 'unknown' };
  } catch {
    return { status: 'unknown' };
  }
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDailyPlaces, saveDailyPlaces } from '@/models';
import { MAX_TRAVEL_DAYS, type IDailyPlaces, type IVisit } from '@/types';

type IDay = IDailyPlaces & {
  status: 'loading' | 'ready' | 'saving' | 'error';
  message?: string;
  loadError?: string;
};

const firstDay: IDay = { dayIndex: 0, places: [], status: 'loading' };

export const useDailyPlaces = () => {
  const [day, setDay] = useState(firstDay);
  const [dayCount, setDayCount] = useState(1);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const isSaving = useRef(false);
  const hasLoadedDays = useRef(false);

  const loadDay = useCallback(async (dayIndex: number, shouldSelectLast = false, message?: string) => {
    const request = ++latestRequest.current;

    try {
      const { places, lastDay } = await fetchDailyPlaces(dayIndex, !hasLoadedDays.current);
      if (latestRequest.current !== request) return;

      hasLoadedDays.current = true;
      if (lastDay !== undefined) setDayCount((count) => Math.max(count, lastDay + 1));

      const added = shouldSelectLast ? places.at(-1) : undefined;
      const selected = added?.placeData ? added : places.find(({ placeData }) => placeData);
      setSelectedPlaceId(selected?.id ?? null);
      setDay({ dayIndex, places, status: 'ready', message });
    } catch {
      if (latestRequest.current !== request) return;
      const loadError = shouldSelectLast
        ? '장소가 추가되었지만 일정을 불러오지 못했습니다.'
        : '일정을 불러오지 못했습니다.';
      setDay((current) => ({ ...current, status: 'error', message, loadError: current.loadError ?? loadError }));
    }
  }, []);

  useEffect(() => {
    if (!latestRequest.current) void loadDay(0);
  }, [loadDay]);

  const handleSelectDay = (dayIndex: number) => {
    if (isSaving.current || dayIndex === day.dayIndex) return;

    setDay({ ...firstDay, dayIndex });
    setSelectedPlaceId(null);
    void loadDay(dayIndex);
  };

  const handleAddDay = () => {
    if (isSaving.current || day.status !== 'ready' || dayCount >= MAX_TRAVEL_DAYS) return;
    setDayCount(dayCount + 1);
    handleSelectDay(dayCount);
  };

  const retryLoad = () => {
    if (isSaving.current || day.status === 'loading') return;
    setDay({ ...day, status: 'loading' });
    void loadDay(day.dayIndex, false, day.message);
  };

  const saveDay = async (change: { placeId: string } | { places: IVisit[] }) => {
    if (day.status !== 'ready' || isSaving.current) return;

    isSaving.current = true;
    latestRequest.current++;
    const isAppend = 'placeId' in change;
    const places = isAppend ? day.places : change.places;
    const isSelectionRemoved = !isAppend && selectedPlaceId !== null && !places.some(({ id }) => id === selectedPlaceId);
    if (isSelectionRemoved) setSelectedPlaceId(places.find(({ placeData }) => placeData)?.id ?? null);

    setDay({ ...day, places, status: 'saving', message: undefined });

    try {
      const result = await saveDailyPlaces(isAppend
        ? { day: day.dayIndex, placeId: change.placeId }
        : { day: day.dayIndex, placeIds: places.map(({ placeId }) => placeId) });

      if (result.status === 'rejected') {
        const message = result.code === 403 ? '일정 편집 권한이 없습니다.' : '일정을 저장하지 못했습니다. 다시 시도해 주세요.';
        if (isSelectionRemoved) setSelectedPlaceId(selectedPlaceId);
        setDay({ ...day, message });
      } else if (result.status === 'unknown') {
        await loadDay(day.dayIndex, false, '저장 응답을 받지 못했습니다. 저장된 일정을 확인해 주세요.');
      } else if (isAppend) {
        await loadDay(day.dayIndex, true);
      } else {
        setDay({ ...day, places, status: 'ready', message: undefined });
      }
    } finally {
      isSaving.current = false;
    }
  };

  return {
    day, dayCount, handleSelectDay, handleAddDay, selectedPlaceId, setSelectedPlaceId, retryLoad,
    addPlace: (placeId: string) => saveDay({ placeId }),
    replaceDailyPlaces: (places: IVisit[]) => saveDay({ places }),
  };
};

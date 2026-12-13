'use client';

import { memo, useMemo, useState } from 'react';
import { Button, Text, useMedia, XStack, YStack } from 'tamagui';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  CollisionDetection,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { ScreenLayout } from '@/layouts';
import { MapBox, PlaceCard, SearchPlacesModal } from '@/components';
import { useDailyPlaces } from '@/hooks';
import { type IFailedVisit, type IRoadMapPlace, MAX_TRAVEL_DAYS, EROAD_MAP_MODE, TRAVEL_MODES, RoadMapModeString } from '@/types';

const detectPlaceCollision: CollisionDetection = (arguments_) => {
  const collisions = arguments_.pointerCoordinates ? pointerWithin(arguments_) : closestCenter(arguments_);

  return collisions;
};

export const RoadMapScreen = memo(() => {
  const media = useMedia();
  const {
    day,
    dayCount,
    handleSelectDay,
    handleAddDay,
    selectedPlaceId,
    setSelectedPlaceId,
    retryLoad,
    addPlace,
    replaceDailyPlaces,
  } = useDailyPlaces();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { dayIndex, places: visits, status, message } = day;
  const { places, failedVisits } = useMemo(() => {
    const places: IRoadMapPlace[] = [];
    const failedVisits: IFailedVisit[] = [];

    visits.forEach(({ id, placeId, placeData }, order) => {
      if (placeData) places.push({ id, placeId, placeData, order });
      else failedVisits.push({ id, placeId, order });
    });

    return { places, failedVisits };
  }, [visits]);

  const isSaving = status === 'saving';
  const isDisabled = status !== 'ready';
  const [travelMode, setTravelMode] = useState(TRAVEL_MODES[0]);
  const [roadMapMode, setRoadMapMode] = useState<RoadMapModeString>(EROAD_MAP_MODE.STRAIGHT_LINE);
  const visitIds = places.map(({ id }) => id);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const getVisitNumber = (visitId: string | number) => {
    const place = places.find(({ id }) => id === visitId);
    return place ? place.order + 1 : '';
  };

  const handleReorder = ({ active, over }: DragEndEvent) => {
    if (isDisabled || !over || active.id === over.id) return;

    const sourceIndex = visitIds.indexOf(String(active.id));
    const targetIndex = visitIds.indexOf(String(over.id));
    if (sourceIndex < 0 || targetIndex < 0) return;

    // 조회 실패한 방문은 제자리에 두고 표시된 카드의 위치만 교환한다.
    const reordered = arrayMove(places, sourceIndex, targetIndex);
    const nextVisits = [...visits];
    places.forEach(({ order }, index) => {
      nextVisits[order] = visits[reordered[index].order];
    });

    void replaceDailyPlaces(nextVisits);
  };

  const handleDelete = (visitId: string) => {
    if (isDisabled) return;

    const remainingPlaces = visits.filter(({ id }) => id !== visitId);
    void replaceDailyPlaces(remainingPlaces);
  };

  const handleAddPlace = (placeId: string) => {
    setIsSearchOpen(false);
    void addPlace(placeId);
  };

  return (
    <ScreenLayout>
      <YStack
        width="100%"
        maxWidth={1440}
        px={media.gtMd ? 'x8' : 'x4'}
        py={media.gtMd ? 'x8' : 'x6'}
        bg="roadmeBackground">
        <YStack
          width="100%"
          flexDirection={media.gtMd ? 'row' : 'column'}
          items="flex-start"
          gap={media.gtMd ? 'x8' : 'x10'}>
          <MapBox
            dayIndex={dayIndex}
            travelMode={travelMode}
            roadMapMode={roadMapMode}
            roadMapPlaces={places}
            failedVisits={failedVisits}
            isEditingDisabled={isDisabled}
            isRetryDisabled={isSaving || status === 'loading'}
            onDeleteVisit={handleDelete}
            onRetryPlaces={retryLoad}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
            onTravelModeChange={setTravelMode}
            onRoadMapModeChange={setRoadMapMode}
          />
          <YStack flex={media.gtMd ? 1 : undefined} width={media.gtMd ? undefined : '100%'} minWidth={0} gap="x6">
            <XStack justify="space-between" items="center" gap="x3" minHeight={44}>
              <Text color="roadmeForeground" fontSize="fx5_5" fontWeight="700">
                나의 일정
              </Text>
              <Button disabled={isDisabled || dayCount >= MAX_TRAVEL_DAYS} onPress={handleAddDay} bg="transparent" borderWidth={0} color="roadmePrimary" px="x0">
                + 일차 추가
              </Button>
            </XStack>
            <XStack gap="x2_5" flexWrap="wrap">
              {Array.from({ length: dayCount }, (_, index) => (
                <Button
                  key={index}
                  disabled={isSaving}
                  onPress={() => handleSelectDay(index)}
                  minWidth={80}
                  height={60}
                  px="x4"
                  borderRadius={16}
                  borderWidth={1}
                  borderColor={index === dayIndex ? 'roadmePrimary' : 'roadmeBorder'}
                  bg={index === dayIndex ? 'roadmePrimary' : 'white'}
                  color={index === dayIndex ? 'white' : 'roadmeForeground'}
                  fontSize="fx4_5"
                  fontWeight="700">
                  {index + 1}일차
                </Button>
              ))}
            </XStack>
            <XStack justify="space-between" items="center" gap="x2" flexWrap="wrap">
              <Text color="roadmeMuted" fontSize="fx3_5">
                {dayIndex + 1}일차 · {visits.length}곳
              </Text>
              <Text color="roadmeMuted" fontSize="fx3_5">
                잡고 밀어서 순서 변경
              </Text>
            </XStack>
            <DndContext
              key={dayIndex}
              id={`road-map-day-${dayIndex}`}
              sensors={sensors}
              collisionDetection={detectPlaceCollision}
              onDragEnd={handleReorder}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    '스페이스 키로 장소를 잡고 위아래 방향키로 이동하세요. 스페이스 키로 놓거나 Escape 키로 취소하세요.',
                },
                announcements: {
                  onDragStart: () => '장소 순서 변경을 시작합니다.',
                  onDragOver: ({ over }) =>
                    over ? `${getVisitNumber(over.id)}번째 위치입니다.` : '목록 밖입니다.',
                  onDragEnd: ({ over }) =>
                    over
                      ? `${getVisitNumber(over.id)}번째 위치로 이동했습니다.`
                      : '순서 변경을 취소했습니다.',
                  onDragCancel: () => '순서 변경을 취소했습니다.',
                },
              }}>
              <SortableContext items={visitIds} strategy={verticalListSortingStrategy}>
                <YStack gap="x4">
                  {places.map((place) => (
                    <PlaceCard
                      key={place.id}
                      place={place}
                      index={place.order}
                      isDisabled={isDisabled}
                      onDelete={handleDelete}
                      isSelected={place.id === selectedPlaceId}
                      onSelectPlace={setSelectedPlaceId}
                    />
                  ))}
                </YStack>
              </SortableContext>
            </DndContext>
            {message && <Text color="roadmeAccent">{message}</Text>}
            {status === 'loading' && <Text color="roadmeMuted">일정을 불러오는 중입니다.</Text>}
            {status === 'saving' && <Text color="roadmeMuted">저장 중입니다.</Text>}
            {status === 'error' && <Button onPress={retryLoad}>{day.loadError} 다시 조회</Button>}
            {status === 'ready' && visits.length === 0 && (
              <Text color="roadmeMuted" py="x6" textAlign="center">
                아직 등록된 장소가 없습니다.
              </Text>
            )}
            <YStack gap="x2">
              <Button
                disabled={isDisabled}
                onPress={() => setIsSearchOpen(true)}
                height={68}
                width="100%"
                borderWidth={1}
                borderStyle="dashed"
                borderColor="roadmePrimary"
                borderRadius={16}
                bg="roadmeSoft"
                color="roadmePrimary"
                fontSize="fx4_5"
                fontWeight="700">
                + 새로운 장소 추가
              </Button>
              {isSearchOpen && <SearchPlacesModal onClose={() => setIsSearchOpen(false)} onSelect={handleAddPlace} />}
            </YStack>
          </YStack>
        </YStack>
      </YStack>
    </ScreenLayout>
  );
});

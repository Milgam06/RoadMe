'use client';

import { memo, useState } from 'react';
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
import { MapBox, PlaceCard } from '@/components';
import { osakaDummyDailyPlaces } from '@/models';
import { EROAD_MAP_MODE, TRAVEL_MODES, IDailyPlaces, IRoadMapPlace, RoadMapModeString } from '@/types';

const emptyPlaces: IRoadMapPlace[] = [];
const detectPlaceCollision: CollisionDetection = (arguments_) => {
  const collisions = arguments_.pointerCoordinates ? pointerWithin(arguments_) : closestCenter(arguments_);

  return collisions;
};

export const RoadMapScreen = memo(() => {
  const media = useMedia();
  const [dailyPlaces, setDailyPlaces] = useState<IDailyPlaces[]>(osakaDummyDailyPlaces);
  const [dayIndex, setDayIndex] = useState(0);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(
    osakaDummyDailyPlaces[0]?.places[0]?.id ?? null,
  );
  const [travelMode, setTravelMode] = useState(TRAVEL_MODES[0]);
  const [roadMapMode, setRoadMapMode] = useState<RoadMapModeString>(EROAD_MAP_MODE.STRAIGHT_LINE);
  const places = dailyPlaces[dayIndex]?.places ?? emptyPlaces;
  const placeIds = places.map(({ id }) => id);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleSelectDay = (nextDayIndex: number) => {
    setDayIndex(nextDayIndex);
    setSelectedPlaceId(dailyPlaces[nextDayIndex]?.places[0]?.id ?? null);
  };

  const handleAddDay = () => {
    const nextDayIndex = dailyPlaces.length;

    setDailyPlaces((currentDays) => [...currentDays, { dayIndex: nextDayIndex, places: [] }]);
    setDayIndex(nextDayIndex);
    setSelectedPlaceId(null);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;

    setDailyPlaces((currentDays) => {
      const currentDay = currentDays[dayIndex];
      if (!currentDay) return currentDays;

      const sourceIndex = currentDay.places.findIndex(({ id }) => id === active.id);
      const targetIndex = currentDay.places.findIndex(({ id }) => id === over.id);
      if (sourceIndex < 0 || targetIndex < 0) return currentDays;

      const reorderedPlaces = arrayMove(currentDay.places, sourceIndex, targetIndex);
      const nextDays = currentDays.map((day, index) =>
        index === dayIndex ? { ...day, places: reorderedPlaces } : day,
      );

      return nextDays;
    });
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
              <Button onPress={handleAddDay} bg="transparent" borderWidth={0} color="roadmePrimary" px="x0">
                + 일차 추가
              </Button>
            </XStack>
            <XStack gap="x2_5" flexWrap="wrap">
              {dailyPlaces.map((day, index) => (
                <Button
                  key={day.dayIndex}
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
                {dayIndex + 1}일차 · {places.length}곳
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
              onDragEnd={handleDragEnd}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    '스페이스 키로 장소를 잡고 위아래 방향키로 이동하세요. 스페이스 키로 놓거나 Escape 키로 취소하세요.',
                },
                announcements: {
                  onDragStart: () => '장소 순서 변경을 시작합니다.',
                  onDragOver: ({ over }) =>
                    over ? `${placeIds.indexOf(String(over.id)) + 1}번째 위치입니다.` : '목록 밖입니다.',
                  onDragEnd: ({ over }) =>
                    over
                      ? `${placeIds.indexOf(String(over.id)) + 1}번째 위치로 이동했습니다.`
                      : '순서 변경을 취소했습니다.',
                  onDragCancel: () => '순서 변경을 취소했습니다.',
                },
              }}>
              <SortableContext items={placeIds} strategy={verticalListSortingStrategy}>
                <YStack gap="x4">
                  {places.map((place, index) => (
                    <PlaceCard
                      key={place.id}
                      place={place}
                      index={index}
                      isSelected={place.id === selectedPlaceId}
                      onSelectPlace={setSelectedPlaceId}
                    />
                  ))}
                </YStack>
              </SortableContext>
            </DndContext>
            {places.length === 0 && (
              <Text color="roadmeMuted" py="x6" textAlign="center">
                아직 등록된 장소가 없습니다.
              </Text>
            )}
            <YStack gap="x2">
              <Button
                disabled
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
              <Text id="add-place-description" color="roadmeMuted" fontSize="fx3" textAlign="right">
                장소 추가 기능 준비 중
              </Text>
            </YStack>
          </YStack>
        </YStack>
      </YStack>
    </ScreenLayout>
  );
});

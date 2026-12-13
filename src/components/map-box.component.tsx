'use client';

import { memo, useCallback } from 'react';
import { Button, getTokens, style, Text, ToggleGroup, useMedia, XStack, YStack } from 'tamagui';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { usePlaceMap } from '@/hooks';
import { type IFailedVisit, ROAD_MAP_MODES, TRAVEL_MODES, IRoadMapPlace, ITravelMode, RoadMapModeString } from '@/types';

type IMapErrorBoxProps = {
  title: string;
  description: string;
  onRetry: () => void;
};

const MapErrorBox = ({ title, description, onRetry }: IMapErrorBoxProps) => (
  <XStack
    width="fluid"
    flexDirection="row"
    justify="space-between"
    items="center"
    px="x2_5"
    py="x3"
    bg="roadmeBorder"
    borderWidth={1}
    borderColor="roadmeBorder"
    borderRadius={12}
    gap="x2">
    <YStack flex={1} minWidth={0} justify="center" items="flex-start" gap="x1">
      <Text color="roadmeAccent" fontSize="fx4" fontWeight="600" textAlign="center">
        {title}
      </Text>
      <Text color="roadmeMuted" fontSize="fx3_5" fontWeight="600" textAlign="center">
        {description}
      </Text>
    </YStack>
    <Button bg="roadmePrimary" onPress={onRetry}>
      <Text color="white" fontSize="fx3" fontWeight="600">
        다시 시도
      </Text>
    </Button>
  </XStack>
);

type IMapBoxProps = {
  dayIndex: number;
  roadMapPlaces: IRoadMapPlace[];
  failedVisits: IFailedVisit[];
  isEditingDisabled: boolean;
  isRetryDisabled: boolean;
  onDeleteVisit: (id: string) => void;
  onRetryPlaces: () => void;
  selectedPlaceId: string | null;
  travelMode: ITravelMode;
  roadMapMode: RoadMapModeString;
  onSelectPlace: (placeId: string) => void;
  onTravelModeChange: (travelMode: ITravelMode) => void;
  onRoadMapModeChange: (roadMapMode: RoadMapModeString) => void;
};

export const MapBox = memo(
  ({
    dayIndex,
    travelMode,
    roadMapMode,
    roadMapPlaces,
    failedVisits,
    isEditingDisabled,
    isRetryDisabled,
    onDeleteVisit,
    onRetryPlaces,
    selectedPlaceId,
    onSelectPlace,
    onTravelModeChange,
    onRoadMapModeChange,
  }: IMapBoxProps) => {
    const media = useMedia();
    const {
      mapElementRef,
      isMapLoading,
      hasMapError,
      hasMarkerError,
      routeStatus,
      retryMap,
      retryMarkers,
      retryRoute,
    } = usePlaceMap({
      places: roadMapPlaces,
      selectedPlaceId,
      onSelectPlace,
      travelMode,
      roadMapMode: roadMapMode,
    });
    const selectedPlace = roadMapPlaces.find(({ id }) => id === selectedPlaceId);

    const handleChangeTravelMode = useCallback(
      (mode: google.maps.TravelModeString) => {
        const selectedTravelMode = TRAVEL_MODES.find(({ mode: travelMode }) => travelMode === mode);
        if (selectedTravelMode) {
          onTravelModeChange(selectedTravelMode);
        }
      },
      [onTravelModeChange],
    );

    const handleChangeRoadMapMode = useCallback(
      (mode: RoadMapModeString) => {
        if (mode === 'STRAIGHT_LINE' || mode === 'ROAD') {
          onRoadMapModeChange(mode);
        }
      },
      [onRoadMapModeChange],
    );

    return (
      <YStack
        borderColor="roadmeBorder"
        flex={media.gtMd ? 1.25 : undefined}
        width={media.gtMd ? undefined : '100%'}
        gap="x4">
        <XStack justify="space-between" items="center" gap="x3" py="x1">
          <Text color="roadmeForeground" fontSize="fx5_5" fontWeight="700">
            로드맵
          </Text>
          <Text fontSize="fx3_5" color="roadmeMuted">
            {dayIndex + 1}일차 · {roadMapPlaces.length + failedVisits.length}곳
          </Text>
        </XStack>
        <YStack
          position="relative"
          width="100%"
          height={media.gtMd ? 700 : 410}
          overflow="hidden"
          borderRadius={28}
          bg="roadmeSoft">
          <div ref={mapElementRef} style={{ width: '100%', height: '100%' }} />
          {(isMapLoading || hasMapError) && (
            <YStack position="absolute" inset={0} items="center" justify="center" gap="x4" bg="roadmeSoft">
              <Text color="roadmeForeground" fontSize="fx4" fontWeight="600" textAlign="center">
                {hasMapError
                  ? '지도를 불러오지 못했습니다. 일정 목록은 계속 사용할 수 있습니다.'
                  : '지도를 불러오는 중입니다.'}
              </Text>
              {hasMapError && (
                <Button bg="roadmePrimary" onPress={retryMap}>
                  <Text color="white" fontSize="fx3" fontWeight="600">
                    다시 시도
                  </Text>
                </Button>
              )}
            </YStack>
          )}
          {!isMapLoading && !hasMapError && selectedPlace && (
            <YStack
              position="absolute"
              left={media.gtMd ? 16 : 12}
              right={media.gtMd ? 16 : 12}
              bottom={media.gtMd ? 16 : 12}
              px="x5"
              py="x5"
              gap="x2_5"
              borderRadius={20}
              bg="white"
              pointerEvents="none">
              <Text color="roadmePrimary" fontSize="fx3">
                선택한 장소
              </Text>
              <Text color="roadmeForeground" fontSize="fx5" fontWeight="700">
                {selectedPlace.placeData.displayName}
              </Text>
              <Text color="roadmeMuted" fontSize="fx3_5" lineHeight="22px" style={{ overflowWrap: 'break-word' }}>
                {selectedPlace.placeData.formattedAddress}
              </Text>
            </YStack>
          )}
        </YStack>
        <XStack gap="x2" flexWrap="wrap">
          <ToggleGroup
            asChild
            type="single"
            defaultValue={travelMode.mode}
            onValueChange={handleChangeTravelMode}
            disableDeactivation>
            <XStack borderWidth={1} borderColor="roadmeBorder" borderRadius={12} overflow="hidden">
              {TRAVEL_MODES.map(({ mode, label }) => (
                <ToggleGroup.Item
                  key={mode}
                  value={mode}
                  width={70}
                  height={44}
                  borderRadius={0}
                  borderWidth={0}
                  bg="white"
                  activeStyle={style({ backgroundColor: 'roadmePrimary' })}>
                  <Text
                    color={travelMode.mode === mode ? 'roadmeSoft' : 'roadmeMuted'}
                    fontSize="fx3_5"
                    fontWeight="600">
                    {label}
                  </Text>
                </ToggleGroup.Item>
              ))}
            </XStack>
          </ToggleGroup>
          <ToggleGroup
            asChild
            type="single"
            defaultValue={roadMapMode}
            onValueChange={handleChangeRoadMapMode}
            disableDeactivation>
            <XStack borderWidth={1} borderColor="roadmeBorder" borderRadius={12} overflow="hidden">
              {ROAD_MAP_MODES.map(({ mode, icon }) => (
                <ToggleGroup.Item
                  key={mode}
                  value={mode}
                  width={70}
                  height={44}
                  borderRadius={0}
                  borderWidth={0}
                  bg="white"
                  activeStyle={style({ backgroundColor: 'roadmePrimary' })}>
                  <FontAwesomeIcon
                    icon={icon}
                    color={
                      roadMapMode === mode
                        ? String(getTokens().color.roadmeSoft.val)
                        : String(getTokens().color.roadmeMuted.val)
                    }
                  />
                </ToggleGroup.Item>
              ))}
            </XStack>
          </ToggleGroup>
        </XStack>
        {failedVisits.length > 0 && (
          <YStack bg="roadmeBorder" px="x2_5" py="x3" borderRadius={12} gap="x2">
            <XStack items="center" justify="space-between" gap="x2">
              <YStack flex={1} gap="x1">
                <Text color="roadmeAccent" fontSize="fx4" fontWeight="600">
                  방문지 {failedVisits.length}곳을 불러오지 못했습니다.
                </Text>
                <Text color="roadmeMuted" fontSize="fx3_5">조회된 장소만 경로에 표시합니다.</Text>
              </YStack>
              <Button disabled={isRetryDisabled} bg="roadmePrimary" onPress={onRetryPlaces}>
                <Text color="white" fontSize="fx3" fontWeight="600">다시 시도</Text>
              </Button>
            </XStack>
            {failedVisits.map(({ id, order, placeId }) => (
              <XStack key={id} items="center" gap="x2">
                <Text flex={1} minWidth={0} color="roadmeMuted" fontSize="fx3_5" style={{ overflowWrap: 'anywhere' }}>
                  {order + 1}번째 · {placeId}
                </Text>
                <Button
                  aria-label={`${order + 1}번째 방문 삭제`}
                  disabled={isEditingDisabled}
                  onPress={() => onDeleteVisit(id)}>
                  삭제
                </Button>
              </XStack>
            ))}
          </YStack>
        )}
        {!hasMapError && routeStatus.isLoading && <Text color="roadmeMuted">경로를 불러오는 중입니다.</Text>}
        {!hasMapError && Boolean(routeStatus.error) && (
          <MapErrorBox title="표시하지 못한 경로가 있습니다." description={routeStatus.error} onRetry={retryRoute} />
        )}
        {!hasMapError && hasMarkerError && (
          <MapErrorBox
            title="장소 표시를 불러오지 못했습니다."
            description="장소 표시를 불러오는 중 오류가 발생했습니다."
            onRetry={retryMarkers}
          />
        )}
      </YStack>
    );
  },
);

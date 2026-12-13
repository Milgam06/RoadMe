'use client';

import { memo, useCallback } from 'react';
import { Button, getTokens, Text, XStack, YStack, type TamaguiElement } from 'tamagui';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { faGripVertical } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IRoadMapPlace } from '@/types';

type IPlaceCardProps = {
  index: number;
  place: IRoadMapPlace;
  isSelected: boolean;
  isDisabled: boolean;
  onDelete: (visitId: string) => void;
  onSelectPlace: (placeId: string) => void;
};

export const PlaceCard = memo(({ place, index, isSelected, isDisabled, onDelete, onSelectPlace }: IPlaceCardProps) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: place.id,
    disabled: isDisabled,
  });

  const handlePlaceCardRef = useCallback(
    (node: TamaguiElement | null) => {
      const element = node instanceof HTMLElement ? node : null;
      setNodeRef(element);
    },
    [setNodeRef],
  );

  const handleDragHandlerRef = useCallback(
    (node: TamaguiElement | null) => {
      const element = node instanceof HTMLElement ? node : null;
      setActivatorNodeRef(element);
    },
    [setActivatorNodeRef],
  );

  const handlePressPlaceCard = useCallback(() => {
    onSelectPlace(place.id);
  }, [onSelectPlace, place.id]);

  return (
    <XStack
      ref={handlePlaceCardRef}
      position="relative"
      items="flex-start"
      gap="x3"
      zIndex={isDragging ? 2 : 0}
      style={{ transform: CSS.Transform.toString(transform), transition }}>
      <YStack pt="x2" flexShrink={0}>
        <YStack width={36} height={36} borderRadius={999} bg="roadmePrimary" items="center" justify="center">
          <Text color="white" fontWeight="700" fontSize="fx4">
            {index + 1}
          </Text>
        </YStack>
      </YStack>
      <XStack
        flex={1}
        minHeight="x35"
        items="center"
        gap="x2"
        px="x4"
        py="x5"
        borderWidth={1}
        borderColor={isSelected ? 'roadmePrimary' : 'roadmeBorder'}
        borderRadius={20}
        bg="white"
        boxShadow={isDragging ? '0 12px 28px #203B3526' : 'none'}>
        <Button
          flex={1}
          flexDirection="column"
          items="flex-start"
          gap="x2_5"
          p="x0"
          borderWidth={0}
          bg="transparent"
          cursor="pointer"
          onPress={handlePressPlaceCard}
          style={{ whiteSpace: 'normal' }}>
          <Text color="roadmeMuted" fontSize="fx3">
            {place.placeData.primaryTypeDisplayName ?? '장소'}
          </Text>
          <Text color="roadmeForeground" fontSize="fx5" fontWeight="800">
            {place.placeData.displayName ?? '이름 없는 장소'}
          </Text>
          <Text color="roadmeMuted" fontSize="fx3_5" lineHeight="sm" style={{ overflowWrap: 'break-word' }}>
            {place.placeData.formattedAddress}
          </Text>
        </Button>
        <Button
          aria-label={`${index + 1}번째 방문 삭제`}
          disabled={isDisabled}
          onPress={() => onDelete(place.id)}
          width={36}
          height={44}
          p="x0"
          bg="transparent"
          color="roadmeMuted">
          ×
        </Button>
        <Button
          ref={handleDragHandlerRef}
          {...attributes}
          {...listeners}
          role="button"
          width={44}
          height={44}
          flexShrink={0}
          p="x0"
          borderWidth={0}
          bg="transparent"
          color="roadmeMuted"
          cursor={isDragging ? 'grabbing' : 'grab'}
          touchAction="none">
          <FontAwesomeIcon icon={faGripVertical} color={String(getTokens().color.roadmeMuted.val)} />
        </Button>
      </XStack>
    </XStack>
  );
});

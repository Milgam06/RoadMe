'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Button, Input, Text, useMedia, XStack, YStack } from 'tamagui';
import { searchPlaces } from '@/libs';

type ISearchPlacesModalProps = {
  onClose: () => void;
  onSelect: (placeId: string) => void;
};

export const SearchPlacesModal = ({ onClose, onSelect }: ISearchPlacesModalProps) => {
  const media = useMedia();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<google.maps.places.Place[]>([]);
  const [message, setMessage] = useState('방문할 장소를 검색해 주세요.');
  const textQuery = query.trim();

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    modal?.querySelector('input')?.focus();
    return () => modal?.close();
  }, []);

  useEffect(() => {
    if (!textQuery) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces({ textQuery });
        if (controller.signal.aborted) return;

        setResults(places);
        setMessage(places.length ? '' : '검색 결과가 없습니다.');
      } catch {
        if (!controller.signal.aborted) setMessage('장소 검색에 실패했습니다. 다시 검색해 주세요.');
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [textQuery]);

  const handleSearch = (input: string) => {
    setQuery(input);
    if (input.trim() === textQuery) return;

    setResults([]);
    setMessage(input.trim() ? '검색 중입니다.' : '방문할 장소를 검색해 주세요.');
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="search-places-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: '50% auto auto 50%',
        transform: 'translate(-50%, -50%)',
        width: 'min(576px, 94vw)',
        maxHeight: '90dvh',
        margin: 0,
        padding: 0,
        border: 0,
        borderRadius: 24,
        background: 'transparent',
        overflow: 'auto',
        scrollbarWidth: 'none',
      }}>
      <YStack bg="white" borderRadius={24} px={media.gtMd ? 'x7' : 'x5'} py="x7" gap="x6">
        <XStack items="center" justify="space-between">
          <Text id="search-places-title" color="roadmeForeground" fontWeight="700" fontSize="fx6">장소 추가</Text>
          <Button aria-label="닫기" onPress={onClose} bg="transparent" color="roadmeMuted" fontSize="fx6" width={48} height={48} p="x0">×</Button>
        </XStack>
        <Input
          aria-label="장소 이름 또는 주소 검색"
          placeholder="장소 이름 또는 주소 검색"
          placeholderTextColor="roadmeMuted"
          value={query}
          onChangeText={handleSearch}
          height={70}
          px="x4"
          borderRadius={16}
          borderColor="roadmeBorder"
          bg="roadmeBackground"
          color="roadmeForeground"
          fontSize="fx5"
        />
        <YStack style={{ maxHeight: 'min(396px, max(100px, 90dvh - 222px))', overflowY: 'auto', scrollbarWidth: 'none' }}>
          {message ? <Text role="status" color="roadmeMuted" py="x4">{message}</Text> : null}
          {results.map((place) => (
            <PlaceSearchResult key={place.id} place={place} onSelect={onSelect} />
          ))}
        </YStack>
      </YStack>
    </dialog>
  );
};

type IPlaceSearchResultProps = {
  place: google.maps.places.Place;
  onSelect: (placeId: string) => void;
};

const PlaceSearchResult = ({ place, onSelect }: IPlaceSearchResultProps) => {
  const [hasPhotoError, setHasPhotoError] = useState(false);
  const photo = hasPhotoError ? undefined : place.photos?.[0];

  return (
    <Button
      onPress={() => onSelect(place.id)}
      bg="white"
      minHeight={99}
      height="auto"
      flexShrink={0}
      justify="flex-start"
      gap="x4"
      px="x0"
      py="x4"
      borderRadius={0}
      borderWidth={0}
      borderBottomWidth={1}
      borderColor="roadmeBorder"
      style={{ whiteSpace: 'normal' }}>
      <YStack width={45} height={45} flexShrink={0} overflow="hidden" bg="roadmeSoft" borderRadius={12} items="center" justify="center">
        {photo ? (
          <Image
            src={photo.getURI({ maxWidth: 120, maxHeight: 120 })}
            alt=""
            width={45}
            height={45}
            unoptimized
            style={{ objectFit: 'cover' }}
            onError={() => setHasPhotoError(true)}
          />
        ) : (
          <Text color="roadmePrimary" fontSize="fx5">⌖</Text>
        )}
      </YStack>
      <YStack flex={1} minWidth={0} gap="x2" items="flex-start">
        <Text color="roadmeForeground" fontSize="fx4_5" fontWeight="600">{place.displayName}</Text>
        <Text color="roadmeMuted" fontSize="fx4">{place.formattedAddress}</Text>
        {photo?.authorAttributions.map(({ displayName, uri }) => (
          <Text key={uri ?? displayName} color="roadmeMuted" fontSize="fx3">사진 © {displayName}</Text>
        ))}
      </YStack>
      <Text color="roadmePrimary" fontSize="fx6" fontWeight="600" px="x2">+</Text>
    </Button>
  );
};

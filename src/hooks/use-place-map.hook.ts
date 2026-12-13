'use client';

import { importLibrary } from '@googlemaps/js-api-loader';
import { useEffect, useRef, useState } from 'react';
import { getTokens } from 'tamagui';
import { createGoogleMap, drawPlaceConnections, drawRoadMap, markPlaces } from '@/libs';
import { IRoadMapPlace, ITravelMode, RoadMapModeString } from '@/types';

type IPlaceMarker = {
  placeId: string;
  marker: google.maps.marker.AdvancedMarkerElement;
  content: HTMLDivElement;
  clickListener: () => void;
};

type IUsePlaceMapProps = {
  places: IRoadMapPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  travelMode: ITravelMode;
  roadMapMode: RoadMapModeString;
};

const stylePlaceMarker = (content: HTMLDivElement, isSelected: boolean) => {
  const primaryColor = String(getTokens().color.roadmePrimary.val);
  content.style.backgroundColor = isSelected ? primaryColor : 'white';
  content.style.color = isSelected ? 'white' : primaryColor;
};

const createPlaceMarkerContent = (index: number) => {
  const content = document.createElement('div');
  content.textContent = String(index + 1);
  Object.assign(content.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    border: `2px solid ${getTokens().color.roadmePrimary.val}`,
    fontSize: '16px',
    fontWeight: '800',
    boxSizing: 'border-box',
    cursor: 'pointer',
  });

  return content;
};

export const usePlaceMap = ({ places, selectedPlaceId, onSelectPlace, travelMode, roadMapMode }: IUsePlaceMapProps) => {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<IPlaceMarker[]>([]);
  const selectedPlaceIdRef = useRef<string | null>(selectedPlaceId);

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [isMapLoading, setIsMapLoading] = useState(true);
  const [hasMapError, setHasMapError] = useState(false);
  const [hasMarkerError, setHasMarkerError] = useState(false);
  const [routeStatus, setRouteStatus] = useState({ isLoading: false, hasError: false });
  const [mapAttempt, setMapAttempt] = useState(0);
  const [markerAttempt, setMarkerAttempt] = useState(0);
  const [routeAttempt, setRouteAttempt] = useState(0);
  const effectiveTravelMode = roadMapMode === 'ROAD' ? travelMode : null;

  useEffect(() => {
    selectedPlaceIdRef.current = selectedPlaceId;
    markersRef.current.forEach(({ placeId, marker, content }) => {
      const isSelected = placeId === selectedPlaceId;
      stylePlaceMarker(content, isSelected);
      marker.zIndex = isSelected ? 1 : 0;
    });
  }, [selectedPlaceId]);

  useEffect(() => {
    const mapElement = mapElementRef.current;
    if (!mapElement) return;

    let isCancelled = false;
    const mapContainer = document.createElement('div');
    Object.assign(mapContainer.style, { width: '100%', height: '100%' });
    mapElement.replaceChildren(mapContainer);

    const initializeMap = async () => {
      await Promise.resolve();
      if (isCancelled) return;

      setMap(null);
      setIsMapLoading(true);
      setHasMapError(false);

      try {
        const createdMap = await createGoogleMap({ mapElement: mapContainer });
        if (isCancelled) return;

        setMap(createdMap);
      } catch {
        if (!isCancelled) setHasMapError(true);
      } finally {
        if (!isCancelled) setIsMapLoading(false);
      }
    };

    void initializeMap();

    return () => {
      isCancelled = true;
      mapContainer.remove();
    };
  }, [mapAttempt]);

  useEffect(() => {
    if (!map) return;

    let isCancelled = false;
    const placeMarkers: IPlaceMarker[] = [];
    let resizeObserver: ResizeObserver | null = null;

    const clearPlaceMarkers = () => {
      resizeObserver?.disconnect();
      resizeObserver = null;

      placeMarkers.forEach(({ marker, clickListener }) => {
        marker.removeEventListener('gmp-click', clickListener);
        marker.map = null;
      });
      placeMarkers.length = 0;
      markersRef.current = [];
    };

    const updateMarkers = async () => {
      try {
        const markerPlaces = places.flatMap((place, index) => {
          const position = place.placeData.location;
          if (!position) return [];

          return [
            {
              placeId: place.id,
              position,
              content: createPlaceMarkerContent(index),
              title: `${index + 1}. ${place.name ?? '장소'}`,
            },
          ];
        });
        const markerOptions = markerPlaces.map(({ position, content, title }) => ({
          position,
          content,
          title,
          gmpClickable: true,
        }));
        const markers = await markPlaces({ markerOptions });
        if (isCancelled) return;

        setHasMarkerError(false);
        const bounds = new google.maps.LatLngBounds();

        markers.forEach((marker, index) => {
          const { placeId, position, content } = markerPlaces[index];
          const isSelected = placeId === selectedPlaceIdRef.current;
          stylePlaceMarker(content, isSelected);
          marker.zIndex = isSelected ? 1 : 0;

          const clickListener = () => onSelectPlace(placeId);
          marker.addEventListener('gmp-click', clickListener);
          placeMarkers.push({ placeId, marker, content, clickListener });
          marker.map = map;
          bounds.extend(position);
        });

        markersRef.current = placeMarkers;
        const fitPlaces = () => {
          if (placeMarkers.length === 1) {
            map.setCenter(bounds.getCenter());
            map.setZoom(14);
          } else if (placeMarkers.length > 1) {
            map.fitBounds(bounds, { top: 40, right: 40, bottom: 190, left: 40 });
          }
        };

        fitPlaces();
        if (placeMarkers.length > 1 && mapElementRef.current) {
          resizeObserver = new ResizeObserver(fitPlaces);
          resizeObserver.observe(mapElementRef.current);
        }
      } catch {
        clearPlaceMarkers();
        if (!isCancelled) setHasMarkerError(true);
      }
    };

    void updateMarkers();

    return () => {
      isCancelled = true;
      clearPlaceMarkers();
    };
  }, [map, places, onSelectPlace, markerAttempt]);

  useEffect(() => {
    if (!map) return;

    let isCancelled = false;
    let routePolylines: google.maps.Polyline[] = [];

    const updateConnections = async () => {
      await Promise.resolve();
      if (isCancelled) return;

      const hasEnoughPlaces = places.length >= 2;
      setRouteStatus({ isLoading: hasEnoughPlaces, hasError: false });
      if (!hasEnoughPlaces) return;

      try {
        if (effectiveTravelMode) {
          const { Place } = await importLibrary('places');
          if (isCancelled) return;

          // 더미의 placeData는 SDK 인스턴스가 아니므로 내부 ID로 요청용 Place를 생성한다.
          const routePlaces = places.map(({ placeData }) => new Place({ id: placeData.id }));
          routePolylines = await drawRoadMap({ map, places: routePlaces, travelMode: effectiveTravelMode.mode });
        } else {
          const connectionPlaces = places.map(({ placeData }) => placeData);
          routePolylines = await drawPlaceConnections({ map, places: connectionPlaces });
        }

        if (isCancelled) {
          routePolylines.forEach((polyline) => polyline.setMap(null));
          return;
        }

        routePolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: String(getTokens().color.roadmePrimary.val),
            strokeWeight: 3,
            strokeOpacity: 1,
          });
        });
        setRouteStatus({ isLoading: false, hasError: false });
      } catch {
        routePolylines.forEach((polyline) => polyline.setMap(null));
        if (!isCancelled) setRouteStatus({ isLoading: false, hasError: true });
      }
    };

    void updateConnections();

    return () => {
      isCancelled = true;
      routePolylines.forEach((polyline) => polyline.setMap(null));
    };
  }, [map, places, effectiveTravelMode, routeAttempt]);

  const retryMap = () => setMapAttempt((attempt) => attempt + 1);
  const retryMarkers = () => setMarkerAttempt((attempt) => attempt + 1);
  const retryRoute = () => setRouteAttempt((attempt) => attempt + 1);

  return { mapElementRef, isMapLoading, hasMapError, hasMarkerError, routeStatus, retryMap, retryMarkers, retryRoute };
};

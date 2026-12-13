'use client';

import { useEffect, useRef, useState } from 'react';
import { getTokens } from 'tamagui';
import { createGoogleMap, drawPlaceConnections, drawRoadMap, markPlaces } from '@/libs';
import { IRoadMapPlace, ITravelMode, RoadMapModeString } from '@/types';

type IPlaceMarker = {
  visitIds: string[];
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

const createPlaceMarkerContent = (label: string) => {
  const content = document.createElement('div');
  content.textContent = label;
  Object.assign(content.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '36px',
    padding: '0 7px',
    whiteSpace: 'nowrap',
    height: '36px',
    borderRadius: '18px',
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
  const [routeStatus, setRouteStatus] = useState({ isLoading: false, error: '' });
  const [mapAttempt, setMapAttempt] = useState(0);
  const [markerAttempt, setMarkerAttempt] = useState(0);
  const [routeAttempt, setRouteAttempt] = useState(0);
  const effectiveTravelMode = roadMapMode === 'ROAD' ? travelMode : null;

  useEffect(() => {
    selectedPlaceIdRef.current = selectedPlaceId;
    markersRef.current.forEach(({ visitIds, marker, content }) => {
      const isSelected = selectedPlaceId !== null && visitIds.includes(selectedPlaceId);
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
      if (markersRef.current === placeMarkers) markersRef.current = [];
    };

    const updateMarkers = async () => {
      try {
        const visitsByPlace = new Map<string, IRoadMapPlace[]>();
        places.forEach((place) => {
          const visits = visitsByPlace.get(place.placeId);
          if (visits) visits.push(place);
          else visitsByPlace.set(place.placeId, [place]);
        });

        const markerPlaces = Array.from(visitsByPlace.values()).flatMap((visits) => {
          const position = visits[0].placeData.location;
          if (!position) return [];

          const label = visits.map(({ order }) => order + 1).join('·');
          return [{
            visitIds: visits.map(({ id }) => id),
            position,
            content: createPlaceMarkerContent(label),
            title: `${label}. ${visits[0].placeData.displayName ?? '장소'}`,
          }];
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
          const { visitIds, position, content } = markerPlaces[index];
          const selectedId = selectedPlaceIdRef.current;
          const isSelected = selectedId !== null && visitIds.includes(selectedId);
          stylePlaceMarker(content, isSelected);
          marker.zIndex = isSelected ? 1 : 0;

          const clickListener = () => {
            const currentIndex = visitIds.indexOf(selectedPlaceIdRef.current ?? '');
            onSelectPlace(visitIds[(currentIndex + 1) % visitIds.length]);
          };
          marker.addEventListener('gmp-click', clickListener);
          placeMarkers.push({ visitIds, marker, content, clickListener });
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
      setRouteStatus({ isLoading: hasEnoughPlaces, error: '' });
      if (!hasEnoughPlaces) return;

      try {
        const routePlaces = places.map(({ placeData }) => placeData);
        const { polylines, failedSegments } = effectiveTravelMode
          ? await drawRoadMap({ places: routePlaces, travelMode: effectiveTravelMode.mode })
          : { polylines: await drawPlaceConnections({ places: routePlaces }), failedSegments: [] };
        if (isCancelled) return;

        routePolylines = polylines;

        routePolylines.forEach((polyline) => {
          polyline.setOptions({
            map,
            strokeColor: String(getTokens().color.roadmePrimary.val),
            strokeWeight: 3,
            strokeOpacity: 1,
          });
        });
        const error = failedSegments
          .map((index) => `${places[index].order + 1}번 → ${places[index + 1].order + 1}번`)
          .join(', ');
        setRouteStatus({ isLoading: false, error });
      } catch {
        routePolylines.forEach((polyline) => polyline.setMap(null));
        if (!isCancelled) setRouteStatus({ isLoading: false, error: '경로 존재 여부 또는 API 설정을 확인해 주세요.' });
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

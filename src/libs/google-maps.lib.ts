import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

let isGoogleMapsOptionsConfigured = false;

type ICreateGoogleMap = ({ mapElement }: { mapElement: HTMLElement }) => Promise<google.maps.Map>;
type ISearchPlaces = ({ textQuery }: { textQuery: string }) => Promise<google.maps.places.Place[]>;
type IDrawRoadMap = ({
  places,
  travelMode,
}: {
  places: google.maps.places.Place[];
  travelMode: google.maps.TravelModeString;
}) => Promise<{ polylines: google.maps.Polyline[]; failedSegments: number[] }>;
type IMarkPlaces = ({
  markerOptions,
}: {
  markerOptions: Omit<google.maps.marker.AdvancedMarkerElementOptions, 'map'>[];
}) => Promise<google.maps.marker.AdvancedMarkerElement[]>;
type IDrawPlaceConnections = ({
  places,
}: {
  places: google.maps.places.Place[];
}) => Promise<google.maps.Polyline[]>;

const configureGoogleMaps = () => {
  const googleMapApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!isGoogleMapsOptionsConfigured) {
    setOptions({ key: googleMapApiKey, v: 'weekly', language: 'ko' });
    isGoogleMapsOptionsConfigured = true;
  }
};

export const createGoogleMap: ICreateGoogleMap = async ({ mapElement }) => {
  configureGoogleMaps();
  const googleMapMapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;
  const { Map } = await importLibrary('maps');

  const createdMap = new Map(mapElement, {
    center: { lat: 35.0005, lng: 135.781 },
    zoom: 14,
    mapId: googleMapMapId,
    disableDefaultUI: true,
    gestureHandling: 'cooperative',
  });

  return createdMap;
};

export const searchPlaces: ISearchPlaces = async ({ textQuery }) => {
  configureGoogleMaps();
  const { Place } = await importLibrary('places');
  const { places } = await Place.searchByText({
    textQuery,
    fields: ['id', 'displayName', 'formattedAddress', 'photos'],
    maxResultCount: 10,
  });

  return places;
};

export const loadPlaceDetails = async (placeId: string) => {
  configureGoogleMaps();
  const { Place } = await importLibrary('places');
  const place = new Place({ id: placeId });
  await place.fetchFields({
    fields: ['displayName', 'formattedAddress', 'location', 'primaryTypeDisplayName'],
  });

  return place;
};

export const markPlaces: IMarkPlaces = async ({ markerOptions }) => {
  if (markerOptions.length === 0) {
    return [];
  }

  const { AdvancedMarkerElement } = await importLibrary('marker');
  const markers = markerOptions.map((options) => {
    const marker = new AdvancedMarkerElement(options);
    return marker;
  });

  return markers;
};

export const drawRoadMap: IDrawRoadMap = async ({ places, travelMode = 'WALKING' }) => {
  const isPathValid = places.length >= 2;
  if (!isPathValid) {
    throw new Error('Invalid places. At least two places are required.');
  }

  const { Route } = await importLibrary('routes');

  const requests = places.slice(0, -1).map(async (origin, index) => {
    const { routes } = await Route.computeRoutes({
      origin,
      destination: places[index + 1],
      travelMode,
      fields: ['path'],
    });
    const lines = routes?.[0]?.createPolylines();
    if (!lines?.length) throw new Error('경로를 찾지 못했습니다.');
    return lines;
  });

  const results = await Promise.allSettled(requests);
  const failedSegments: number[] = [];
  const polylines = results.flatMap((result, index) => {
    if (result.status === 'fulfilled') return result.value;
    failedSegments.push(index);
    return [];
  });

  return { polylines, failedSegments };
};

export const drawPlaceConnections: IDrawPlaceConnections = async ({ places }) => {
  const path = places.flatMap(({ location }) => {
    return location ? [location] : [];
  });

  const isPathValid = path.length >= 2;
  if (!isPathValid) {
    throw new Error('Invalid path. At least two locations are required.');
  }

  const { Polyline } = await importLibrary('maps');

  const polyline = new Polyline({ path });

  return [polyline];
};

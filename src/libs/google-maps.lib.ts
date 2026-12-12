import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

let isGoogleMapsOptionsConfigured = false;

type ICreateGoogleMap = ({ mapElement }: { mapElement: HTMLElement }) => Promise<google.maps.Map>;
type ISearchPlaces = ({ textQuery }: { textQuery: string }) => Promise<google.maps.places.Place[]>;
type IMarkPlaces = ({
  map,
  places,
}: {
  map: google.maps.Map;
  places: google.maps.places.Place[];
}) => Promise<google.maps.marker.AdvancedMarkerElement[]>;
type IDrawRoadMap = ({
  map,
  places,
  travelMode,
}: {
  map: google.maps.Map;
  places: google.maps.places.Place[];
  travelMode: google.maps.TravelModeString;
}) => Promise<google.maps.Polyline[]>;
type IDrawPlaceConnections = ({
  map,
  places,
}: {
  map: google.maps.Map;
  places: google.maps.places.Place[];
}) => Promise<google.maps.Polyline[]>;

export const createGoogleMap: ICreateGoogleMap = async ({ mapElement }) => {
  const googleMapMapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;
  const googleMapApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!isGoogleMapsOptionsConfigured) {
    setOptions({ key: googleMapApiKey, v: 'weekly', language: 'ko' });
    isGoogleMapsOptionsConfigured = true;
  }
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
  const { Place } = await importLibrary('places');
  const { places } = await Place.searchByText({
    textQuery,
    fields: ['id', 'displayName', 'formattedAddress', 'location', 'types', 'primaryTypeDisplayName'],
    maxResultCount: 10,
  });

  return places;
};

export const markPlaces: IMarkPlaces = async ({ map, places }) => {
  const { AdvancedMarkerElement } = await importLibrary('marker');
  const markers = places
    .filter((place) => place.location)
    .map(
      (place) =>
        new AdvancedMarkerElement({
          map,
          position: place.location,
          title: place.displayName,
        }),
    );

  return markers;
};

export const drawRoadMap: IDrawRoadMap = async ({ map, places, travelMode = 'WALKING' }) => {
  const isPathValid = places.length >= 2;
  if (!isPathValid) {
    throw new Error('Invalid places. At least two places are required.');
  }

  const { Route } = await importLibrary('routes');

  const request = places.map(async (place, index) => {
    const isLastPlace = index === places.length - 1;
    if (isLastPlace) {
      return [];
    }
    const { routes } = await Route.computeRoutes({
      origin: place,
      destination: places[index + 1],
      travelMode,
      fields: ['path'],
    });
    if (!routes?.length) {
      throw new Error(`Failed to find a route from ${place.displayName} to ${places[index + 1].displayName}.`);
    }
    return routes;
  });

  const routesArray = await Promise.all(request);

  const polylines = routesArray.flatMap((routes) => {
    const route = routes[0];
    if (!route) {
      return [];
    }
    const routePolylines = route.createPolylines();
    return routePolylines;
  });

  polylines.forEach((polyline) => polyline.setMap(map));

  return polylines;
};

export const drawPlaceConnections: IDrawPlaceConnections = async ({ map, places }) => {
  const path = places.flatMap(({ location }) => {
    return location ? [location] : [];
  });

  const isPathValid = path.length >= 2;
  if (!isPathValid) {
    throw new Error('Invalid path. At least two locations are required.');
  }

  const { Polyline } = await importLibrary('maps');

  const polyline = new Polyline({
    map,
    path,
    strokeColor: '#2563EB',
    strokeOpacity: 0.85,
    strokeWeight: 4,
  });

  return [polyline];
};

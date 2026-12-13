export const MAX_TRAVEL_DAYS = 365;

export type IVisit = {
  id: string;
  placeId: string;
  placeData: google.maps.places.Place | null;
};

export type IFailedVisit = Pick<IVisit, 'id' | 'placeId'> & { order: number };

export type IRoadMapPlace = IVisit & {
  order: number;
  placeData: google.maps.places.Place;
};

export type IDailyPlaces = {
  dayIndex: number;
  places: IVisit[];
};

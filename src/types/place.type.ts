export type IRoadMapPlace = {
  id: google.maps.places.Place['id'];
  placeData: google.maps.places.Place;
  name: google.maps.places.Place['displayName'];
  placeTypeName: google.maps.places.Place['primaryTypeDisplayName'];
  placeTypes: google.maps.places.Place['types'];
  address: google.maps.places.Place['formattedAddress'];
};

export type IDailyPlaces = {
  dayIndex: number;
  places: IRoadMapPlace[];
};

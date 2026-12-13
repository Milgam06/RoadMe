import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { faRoute } from '@fortawesome/free-solid-svg-icons/faRoute';
import { faSlash } from '@fortawesome/free-solid-svg-icons/faSlash';

export type ITravelMode = {
  mode: google.maps.TravelModeString;
  label: string;
};

export const TRAVEL_MODES: ITravelMode[] = [
  { mode: 'WALKING', label: '도보' },
  { mode: 'DRIVING', label: '자동차' },
];

export enum EROAD_MAP_MODE {
  ROAD = 'ROAD',
  STRAIGHT_LINE = 'STRAIGHT_LINE',
}

export type RoadMapModeString = `${EROAD_MAP_MODE}`;

export type IRoadMapMode = {
  mode: RoadMapModeString;
  icon: IconProp;
};

export const ROAD_MAP_MODES: IRoadMapMode[] = [
  { mode: EROAD_MAP_MODE.ROAD, icon: faRoute },
  { mode: EROAD_MAP_MODE.STRAIGHT_LINE, icon: faSlash },
];

// Where zombies enter: the ends of the three open roads. The bus blocks the south road.
import { ROAD_LENGTH_LIMIT } from '../core/constants.js';

const DISTANCE = ROAD_LENGTH_LIMIT - 2;

/** `spreadAxis` is the axis across the road, along which zombies are spread out. */
export const SPAWN_POINTS = [
  { road: 'north', x: 0, z: -DISTANCE, spreadAxis: 'x' },
  { road: 'east', x: DISTANCE, z: 0, spreadAxis: 'z' },
  { road: 'west', x: -DISTANCE, z: 0, spreadAxis: 'z' },
];

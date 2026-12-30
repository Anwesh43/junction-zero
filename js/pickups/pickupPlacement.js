// Finds places for items where the player can actually get to them.
import { ROAD_LENGTH_LIMIT, SOUTH_BARRICADE_Z } from '../core/constants.js';
import { randomBetween, vec3 } from '../core/math.js';
import { pushOutOfColliders } from '../physics/colliders.js';
import { player } from '../state/playerState.js';

const EDGE_MARGIN = 2;
const CLEARANCE = 1.2;
const MAX_ATTEMPTS = 80;

/** True when a circle fits here without touching a collider. */
function isClearSpot(x, z) {
  const isInsideMap =
    Math.abs(x) <= ROAD_LENGTH_LIMIT - EDGE_MARGIN &&
    z >= -ROAD_LENGTH_LIMIT + EDGE_MARGIN &&
    z <= SOUTH_BARRICADE_Z - EDGE_MARGIN;
  if (!isInsideMap) return false;
  // If the collision code does not move the point, nothing is in the way.
  const wanted = vec3(x, 0, z);
  const resolved = wanted.clone();
  pushOutOfColliders(resolved, CLEARANCE);
  return resolved.distanceToSquared(wanted) < 1e-6;
}

/** Random clear spot at a distance from the player. Falls back to the middle of the junction. */
export function findClearSpotNearPlayer(minDistance, maxDistance) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(minDistance, maxDistance);
    const x = player.position.x + Math.cos(angle) * distance;
    const z = player.position.z + Math.sin(angle) * distance;
    if (isClearSpot(x, z)) return { x, z };
  }
  return { x: randomBetween(-6, 6), z: randomBetween(-6, 6) };
}

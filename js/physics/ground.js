// Height of the walkable surface at any point of the map.
import { ROAD_HALF_WIDTH, WALKWAY_HEIGHT } from '../core/constants.js';

// Walkable top of the metro span that collapsed onto the east road. These numbers follow the
// slab built in world/metroViaduct.js: change both together.
const BRIDGE_RAMP = { startX: 12.2, endX: 28.8, halfWidth: 4, midX: 21.5, midHeight: 4.6 + 0.93, slope: 0.588 };

/** Raised walkway in the four corners, road level everywhere else. */
function streetHeight(x, z) {
  const isOnWalkway = Math.abs(x) > ROAD_HALF_WIDTH && Math.abs(z) > ROAD_HALF_WIDTH;
  return isOnWalkway ? WALKWAY_HEIGHT : 0;
}

/** Height to stand at, including the collapsed bridge. */
export function groundHeight(x, z) {
  const street = streetHeight(x, z);
  const isOnRamp = Math.abs(z) < BRIDGE_RAMP.halfWidth && x >= BRIDGE_RAMP.startX && x <= BRIDGE_RAMP.endX;
  if (!isOnRamp) return street;
  return Math.max(street, BRIDGE_RAMP.midHeight + BRIDGE_RAMP.slope * (x - BRIDGE_RAMP.midX));
}

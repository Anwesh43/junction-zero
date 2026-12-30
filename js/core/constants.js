// Level dimensions, in metres. The junction centre is the origin (0, 0, 0):
// +x is east, -x is west, -z is north and +z is south. +y is up.

/** Half the width of each road. Beyond this line the raised walkway begins. */
export const ROAD_HALF_WIDTH = 11;

/** Distance from the road centre line to the building fronts. */
export const WALKWAY_OUTER_EDGE = 15;

/** Height of the raised walkway above the road. */
export const WALKWAY_HEIGHT = 0.18;

/** How far along each road the player may walk. Zombies spawn just inside it. */
export const ROAD_LENGTH_LIMIT = 70;

/** The bus barricade that closes off the south road. */
export const SOUTH_BARRICADE_Z = 22;

/** Highest ledge that can be stepped onto; anything taller blocks like a wall. */
export const MAX_STEP_HEIGHT = 0.6;

/** The player collides as a circle of this radius. */
export const PLAYER_RADIUS = 0.45;

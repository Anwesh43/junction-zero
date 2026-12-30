// How zombies walk: towards the player, around obstacles and without overlapping.
import {
  MAX_STEP_HEIGHT,
  PLAYER_RADIUS,
  ROAD_LENGTH_LIMIT,
  SOUTH_BARRICADE_Z,
} from '../core/constants.js';
import { clamp } from '../core/math.js';
import { pushOutOfColliders } from '../physics/colliders.js';
import { groundHeight } from '../physics/ground.js';
import { zombies } from '../state/entities.js';
import { player } from '../state/playerState.js';

const FAR_AWAY = 30;
const FAR_AWAY_SPEED_FACTOR = 1.6; // distant zombies hurry, so waves do not drag on
const STAGGER_SPEED_FACTOR = 0.25;
const SIDESTEP_AFTER = 0.6; // seconds without progress
const SWITCH_SIDE_AFTER = 2.2;
const ROAD_END_MARGIN = 6; // zombies may stand a little beyond the player's limit
const PERSONAL_SPACE = 0.15;

/** Unit direction in which to walk. A stuck zombie moves mostly sideways, around the obstacle. */
function chooseDirection(zombie, toPlayer) {
  const { x, z } = toPlayer;
  if (zombie.stuckTime <= SIDESTEP_AFTER) return { x, z };

  const sideX = -z * zombie.sidestepDirection;
  const sideZ = x * zombie.sidestepDirection;
  if (zombie.stuckTime > SWITCH_SIDE_AFTER) {
    zombie.stuckTime = 0;
    zombie.sidestepDirection *= -1;
  }
  const directionX = x * 0.3 + sideX;
  const directionZ = z * 0.3 + sideZ;
  const length = Math.hypot(directionX, directionZ);
  return { x: directionX / length, z: directionZ / length };
}

/** Sum of the pushes away from all zombies that are too close. */
function getSeparation(zombie) {
  let x = 0;
  let z = 0;
  for (const other of zombies) {
    if (other === zombie || other.isDead) continue;
    const offsetX = zombie.position.x - other.position.x;
    const offsetZ = zombie.position.z - other.position.z;
    const minDistance = zombie.radius + other.radius + PERSONAL_SPACE;
    const distanceSquared = offsetX * offsetX + offsetZ * offsetZ;
    if (distanceSquared >= minDistance * minDistance || distanceSquared <= 1e-6) continue;
    const distance = Math.sqrt(distanceSquared);
    x += (offsetX / distance) * (minDistance - distance);
    z += (offsetZ / distance) * (minDistance - distance);
  }
  return { x, z };
}

function getCurrentSpeed(zombie, toPlayer, reach, dt) {
  let speed = zombie.speed * (toPlayer.distance > FAR_AWAY ? FAR_AWAY_SPEED_FACTOR : 1);
  if (zombie.staggerTimer > 0) {
    zombie.staggerTimer -= dt;
    speed *= STAGGER_SPEED_FACTOR;
  }
  return toPlayer.distance < reach ? 0 : speed;
}

function keepOutOfPlayer(position, radius) {
  const offsetX = position.x - player.position.x;
  const offsetZ = position.z - player.position.z;
  const distance = Math.hypot(offsetX, offsetZ);
  const minDistance = radius + PLAYER_RADIUS;
  if (distance >= minDistance || distance <= 1e-4) return;
  position.x = player.position.x + (offsetX / distance) * minDistance;
  position.z = player.position.z + (offsetZ / distance) * minDistance;
}

/**
 * Moves a zombie for one frame.
 * @param {{x:number, z:number, distance:number}} toPlayer unit direction and distance to the player
 * @param {number} reach the zombie stops walking at this distance
 * @returns {{speed:number, direction:{x:number, z:number}}} what it is doing, for the animation
 */
export function moveZombie(zombie, toPlayer, reach, dt) {
  const { position, knockback } = zombie;
  const direction = chooseDirection(zombie, toPlayer);
  const separation = getSeparation(zombie);
  const speed = getCurrentSpeed(zombie, toPlayer, reach, dt);
  const previous = position.clone();

  position.x += (direction.x * speed + knockback.x) * dt + separation.x * 0.5;
  position.z += (direction.z * speed + knockback.z) * dt + separation.z * 0.5;
  knockback.multiplyScalar(Math.exp(-6 * dt));

  pushOutOfColliders(position, zombie.radius);
  const farEdge = ROAD_LENGTH_LIMIT + ROAD_END_MARGIN;
  position.x = clamp(position.x, -farEdge, farEdge);
  position.z = clamp(position.z, -farEdge, SOUTH_BARRICADE_Z);
  keepOutOfPlayer(position, zombie.radius);

  const hasProgress = previous.distanceTo(position) >= speed * dt * 0.35;
  if (speed > 0 && !hasProgress) zombie.stuckTime += dt;
  else zombie.stuckTime = Math.max(0, zombie.stuckTime - dt * 2);

  const isLedgeTooHigh = groundHeight(position.x, position.z) > position.y + MAX_STEP_HEIGHT;
  if (isLedgeTooHigh) {
    position.x = previous.x;
    position.z = previous.z;
  }
  position.y = groundHeight(position.x, position.z);
  return { speed, direction };
}

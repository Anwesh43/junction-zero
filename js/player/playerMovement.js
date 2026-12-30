// Walking, sprinting, dashing, jumping and falling.
// Every speed is multiplied by `dt`, the seconds since the last frame, so the game runs at the
// same pace on any screen.
import { soundEffects } from '../audio/soundEffects.js';
import {
  MAX_STEP_HEIGHT,
  PLAYER_RADIUS,
  ROAD_LENGTH_LIMIT,
  SOUTH_BARRICADE_Z,
} from '../core/constants.js';
import { clamp, smoothingFactor, vec3 } from '../core/math.js';
import { emitParticles } from '../effects/particles.js';
import { pushOutOfColliders } from '../physics/colliders.js';
import { groundHeight } from '../physics/ground.js';
import { view } from '../state/gameState.js';
import { heldKeys, isSprintKeyHeld, keyAxis } from '../state/inputState.js';
import { player } from '../state/playerState.js';

const WALK_SPEED = 5.6;
const SPRINT_SPEED = 9;
const RELOADING_SPEED_FACTOR = 0.9;
const ACCELERATION = 14;
const GRAVITY = 24;
const JUMP_SPEED = 8.5;
const STICK_TO_GROUND_HEIGHT = 0.35;

const SPRINT_STAMINA_PER_SECOND = 24;
const DASH = { speed: 19, seconds: 0.2, cooldown: 0.45, invulnerableSeconds: 0.3, staminaCost: 22 };

const forwardDirection = () => vec3(-Math.sin(view.yaw), 0, -Math.cos(view.yaw));

/** Direction of the held WASD keys, relative to where the camera faces. Zero when standing still. */
function getMoveDirection() {
  const forward = keyAxis('KeyW', 'KeyS');
  const right = keyAxis('KeyD', 'KeyA');
  const sin = Math.sin(view.yaw);
  const cos = Math.cos(view.yaw);
  return vec3(-sin * forward + cos * right, 0, -cos * forward - sin * right).normalize();
}

/** A short burst of speed during which the player cannot be hurt. */
export function tryDash() {
  if (player.dashCooldown > 0 || player.stamina < DASH.staminaCost) return;
  const moveDirection = getMoveDirection();
  const isMoving = moveDirection.lengthSq() > 0;
  player.dashDirection.copy(isMoving ? moveDirection : forwardDirection());
  player.dashTimer = DASH.seconds;
  player.dashCooldown = DASH.cooldown;
  player.invulnerableTimer = DASH.invulnerableSeconds;
  player.stamina -= DASH.staminaCost;
  player.staminaRegenDelay = 0.9;
  soundEffects.dash();
}

export function tryJump() {
  if (!player.isGrounded) return;
  player.verticalSpeed = JUMP_SPEED;
  player.isGrounded = false;
  soundEffects.dash();
}

function updateStamina(dt, isSprinting) {
  if (isSprinting) {
    player.stamina = Math.max(0, player.stamina - SPRINT_STAMINA_PER_SECOND * dt);
    player.staminaRegenDelay = 0.8;
  }
  player.staminaRegenDelay -= dt;
  if (player.staminaRegenDelay <= 0) {
    const regenPerSecond = 20 + player.maxStamina * 0.05;
    player.stamina = Math.min(player.maxStamina, player.stamina + regenPerSecond * dt);
  }
}

function updateVelocity(dt, moveDirection, isSprinting) {
  let speed = isSprinting ? SPRINT_SPEED : WALK_SPEED;
  if (player.reloadTimer > 0 && !isSprinting) speed *= RELOADING_SPEED_FACTOR;
  player.velocity.lerp(moveDirection.multiplyScalar(speed), smoothingFactor(ACCELERATION, dt));

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.velocity.copy(player.dashDirection).multiplyScalar(DASH.speed);
    const feet = { x: player.position.x, y: 0.2, z: player.position.z };
    emitParticles(feet, { count: 2, color: 0x9a8a70, speed: 1, gravity: 2, life: 0.4 });
  }
}

/** Moves the player, slides along walls and returns the ground height at the new spot. */
function moveHorizontally(dt) {
  const { position, velocity } = player;
  const previousX = position.x;
  const previousZ = position.z;
  position.x += velocity.x * dt;
  position.z += velocity.z * dt;
  pushOutOfColliders(position, PLAYER_RADIUS);
  position.x = clamp(position.x, -ROAD_LENGTH_LIMIT, ROAD_LENGTH_LIMIT);
  position.z = clamp(position.z, -ROAD_LENGTH_LIMIT, SOUTH_BARRICADE_Z);

  const ground = groundHeight(position.x, position.z);
  const isLedgeTooHigh = ground > position.y + MAX_STEP_HEIGHT;
  if (!isLedgeTooHigh) return ground;
  position.x = previousX;
  position.z = previousZ;
  return groundHeight(previousX, previousZ);
}

function moveVertically(dt, ground) {
  const { position } = player;
  player.verticalSpeed -= GRAVITY * dt;
  position.y += player.verticalSpeed * dt;

  const hasLanded = position.y <= ground;
  // Without this, walking down the bridge would be a series of tiny falls.
  const isWalkingDownhill =
    player.isGrounded && player.verticalSpeed <= 0 && position.y - ground < STICK_TO_GROUND_HEIGHT;

  player.isGrounded = hasLanded || isWalkingDownhill;
  if (player.isGrounded) {
    position.y = ground;
    player.verticalSpeed = 0;
  }
}

/** Moves the player for one frame. Returns true while sprinting. */
export function updatePlayerMovement(dt) {
  const moveDirection = getMoveDirection();
  const isMoving = moveDirection.lengthSq() > 0;
  const isSprinting = Boolean(isSprintKeyHeld() && heldKeys.KeyW && isMoving && player.stamina > 1);

  updateStamina(dt, isSprinting);
  updateVelocity(dt, moveDirection, isSprinting);
  player.dashCooldown -= dt;
  player.invulnerableTimer -= dt;

  const ground = moveHorizontally(dt);
  moveVertically(dt, ground);
  return isSprinting;
}

// Everything the player does in one frame, in order: look, move, heal, shoot, animate.
import { clamp } from '../core/math.js';
import { view } from '../state/gameState.js';
import { heldKeys, keyAxis, mouse } from '../state/inputState.js';
import { player } from '../state/playerState.js';
import { tryFire } from '../weapons/shooting.js';
import { updateReload } from '../weapons/weaponHandling.js';
import { animatePlayerModel, placePlayerModel } from './playerModel.js';
import { updatePlayerMovement } from './playerMovement.js';

const KEY_TURN_SPEED = 2.4; // radians per second
const KEY_TILT_SPEED = 1.4;
const MIN_PITCH = -0.55;
const MAX_PITCH = 0.5;
const SELF_HEAL_LIMIT = 0.35; // health comes back on its own up to this share of the maximum
const SELF_HEAL_PER_SECOND = 2;
const BLOOM_RECOVERY_PER_SECOND = 0.12;

/** Arrow keys turn the view. The mouse does so directly in input/controls.js. */
function updateLook(dt) {
  view.yaw += keyAxis('ArrowLeft', 'ArrowRight') * KEY_TURN_SPEED * dt;
  view.pitch += keyAxis('ArrowUp', 'ArrowDown') * KEY_TILT_SPEED * dt;
  view.pitch = clamp(view.pitch, MIN_PITCH, MAX_PITCH);
}

function updateSelfHealing(dt) {
  player.healthRegenDelay -= dt;
  const healLimit = player.maxHealth * SELF_HEAL_LIMIT;
  if (player.healthRegenDelay <= 0 && player.health < healLimit) {
    player.health = Math.min(healLimit, player.health + SELF_HEAL_PER_SECOND * dt);
  }
}

function updateWeapon(dt) {
  player.fireTimer -= dt;
  player.aimBloom = Math.max(0, player.aimBloom - dt * BLOOM_RECOVERY_PER_SECOND);
  updateReload(dt);
  if (mouse.isFiring || heldKeys.KeyF) tryFire();
}

export function updatePlayer(dt) {
  updateLook(dt);
  const isSprinting = updatePlayerMovement(dt);
  updateSelfHealing(dt);
  updateWeapon(dt);

  const speed = player.velocity.length();
  player.walkCycle += dt * speed * 1.6;
  placePlayerModel();
  animatePlayerModel(dt, speed, isSprinting);
}

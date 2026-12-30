// Everything the game knows about the player, apart from the 3D model (player/playerModel.js).
import { vec3 } from '../core/math.js';

/** Values that go back to their defaults when a new game starts. */
const createStartingStats = () => ({
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  /** Grows with pickups and multiplies all gun damage. */
  damageMultiplier: 1,

  // Timers count down in seconds; zero or less means "finished".
  invulnerableTimer: 0,
  dashTimer: 0,
  dashCooldown: 0,
  reloadTimer: 0,
  fireTimer: 0,
  healthRegenDelay: 0,

  /** Extra bullet spread that builds up while firing. */
  aimBloom: 0,
  verticalSpeed: 0,
  isGrounded: true,

  currentWeapon: 'pistol',
  /** Owned weapons: weapon id -> { ammoInMagazine, reserveAmmo }. */
  weapons: { pistol: { ammoInMagazine: 12, reserveAmmo: Infinity } },
});

const START_POSITION = vec3(0, 0, 6);

export const player = {
  position: START_POSITION.clone(),
  /** Horizontal velocity. The vertical part is `verticalSpeed`. */
  velocity: vec3(),
  dashDirection: vec3(),
  staminaRegenDelay: 0,
  /** Advances with distance walked; swings the legs of the fallback figure. */
  walkCycle: 0,
  ...createStartingStats(),
};

export function resetPlayer() {
  Object.assign(player, createStartingStats());
  player.position.copy(START_POSITION);
  player.velocity.set(0, 0, 0);
}

/** The ammo record of the weapon in the player's hands. */
export const currentAmmo = () => player.weapons[player.currentWeapon];

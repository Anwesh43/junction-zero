// Reloading and switching between the weapons the player owns.
import { soundEffects } from '../audio/soundEffects.js';
import { equipGunModel } from '../player/playerModel.js';
import { currentAmmo, player } from '../state/playerState.js';
import { WEAPON_SLOTS, WEAPONS } from './weaponCatalog.js';

const SWITCH_SECONDS = 0.25;

/** Starts a reload, unless one is running, the magazine is full or there is no spare ammo. */
export function startReload() {
  const weapon = WEAPONS[player.currentWeapon];
  const ammo = currentAmmo();
  if (player.reloadTimer > 0 || ammo.ammoInMagazine >= weapon.magazineSize || ammo.reserveAmmo <= 0) return;
  player.reloadTimer = weapon.reloadSeconds;
  soundEffects.reload();
}

function finishReload() {
  const ammo = currentAmmo();
  const missingRounds = WEAPONS[player.currentWeapon].magazineSize - ammo.ammoInMagazine;
  const loadedRounds = Math.min(missingRounds, ammo.reserveAmmo);
  ammo.ammoInMagazine += loadedRounds;
  ammo.reserveAmmo -= loadedRounds; // the pistol's Infinity stays Infinity
}

export function updateReload(dt) {
  if (player.reloadTimer <= 0) return;
  player.reloadTimer -= dt;
  if (player.reloadTimer <= 0) finishReload();
}

/** Switches to a weapon. Does nothing if it is not owned or already in hand. */
export function switchWeapon(weaponId) {
  if (!player.weapons[weaponId] || weaponId === player.currentWeapon) return;
  player.currentWeapon = weaponId;
  player.reloadTimer = 0; // switching cancels a reload
  player.fireTimer = SWITCH_SECONDS;
  equipGunModel();
  soundEffects.switchWeapon();
}

/** Switches to the next (step = 1) or previous (step = -1) owned weapon. */
export function cycleWeapon(step) {
  const owned = WEAPON_SLOTS.filter((weaponId) => player.weapons[weaponId]);
  const index = owned.indexOf(player.currentWeapon);
  switchWeapon(owned[(index + step + owned.length) % owned.length]);
}

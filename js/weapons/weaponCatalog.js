// The numbers behind every gun. Change these to rebalance the game.

/**
 * @typedef {object} Weapon
 * @property {string} name shown in the HUD
 * @property {number} damage per pellet, before the player's damage multiplier
 * @property {number} fireInterval seconds between shots
 * @property {number} magazineSize
 * @property {number} reloadSeconds
 * @property {number} spread how far pellets stray from the crosshair
 * @property {number} pelletsPerShot
 * @property {number} startingReserve spare ammo that comes with the gun
 * @property {number} recoil how far the view kicks up per shot, in radians
 */

/** @type {Record<string, Weapon>} */
export const WEAPONS = {
  pistol: {
    name: 'PISTOL',
    damage: 26,
    fireInterval: 0.2,
    magazineSize: 12,
    reloadSeconds: 1.1,
    spread: 0.006,
    pelletsPerShot: 1,
    startingReserve: Infinity,
    recoil: 0.012,
  },
  smg: {
    name: 'SMG',
    damage: 17,
    fireInterval: 0.075,
    magazineSize: 32,
    reloadSeconds: 1.5,
    spread: 0.03,
    pelletsPerShot: 1,
    startingReserve: 128,
    recoil: 0.008,
  },
  shotgun: {
    name: 'SHOTGUN',
    damage: 15,
    fireInterval: 0.75,
    magazineSize: 6,
    reloadSeconds: 1.9,
    spread: 0.085,
    pelletsPerShot: 9,
    startingReserve: 24,
    recoil: 0.05,
  },
  rifle: {
    name: 'ASSAULT RIFLE',
    damage: 36,
    fireInterval: 0.105,
    magazineSize: 30,
    reloadSeconds: 1.8,
    spread: 0.012,
    pelletsPerShot: 1,
    startingReserve: 90,
    recoil: 0.012,
  },
  lmg: {
    name: 'LMG "BEAST"',
    damage: 34,
    fireInterval: 0.065,
    magazineSize: 100,
    reloadSeconds: 3,
    spread: 0.026,
    pelletsPerShot: 1,
    startingReserve: 200,
    recoil: 0.01,
  },
};

/** Weapon ids in slot order: number key 1 selects the first one. */
export const WEAPON_SLOTS = ['pistol', 'smg', 'shotgun', 'rifle', 'lmg'];

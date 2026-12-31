// What the player gets for walking over an item.
import { soundEffects } from '../audio/soundEffects.js';
import { emitSmokePuff } from '../effects/smoke.js';
import { game } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { showToast } from '../ui/notifications.js';
import { WEAPONS } from '../weapons/weaponCatalog.js';
import { switchWeapon } from '../weapons/weaponHandling.js';
import { takePickup } from './pickupFactory.js';

const PICKUP_SCORE = 5;
const MAX_HEALTH_CAP = 400;
const MAX_STAMINA_CAP = 300;

function increaseDamage(amount) {
  // Rounded, so that adding 0.05 many times does not build up floating point errors.
  player.damageMultiplier = Number((player.damageMultiplier + amount).toFixed(2));
}

function heal(amount) {
  player.health = Math.min(player.maxHealth, player.health + amount);
}

const rewards = {
  weapon({ weapon: weaponId }) {
    const weapon = WEAPONS[weaponId];
    const ownedAmmo = player.weapons[weaponId];
    increaseDamage(0.05);
    if (ownedAmmo) {
      ownedAmmo.reserveAmmo += weapon.magazineSize * 2;
      showToast(`${weapon.name} AMMO + ATTACK +5%`, '#ffb02e');
    } else {
      player.weapons[weaponId] = { ammoInMagazine: weapon.magazineSize, reserveAmmo: weapon.startingReserve };
      switchWeapon(weaponId);
      showToast(`NEW WEAPON: ${weapon.name} · ATTACK UP`, '#ffb02e');
    }
  },

  ammo() {
    for (const [weaponId, ammo] of Object.entries(player.weapons)) {
      ammo.reserveAmmo += Math.round(WEAPONS[weaponId].magazineSize * 1.5);
    }
    showToast('+ AMMO for every gun', '#9acd32');
  },

  power() {
    increaseDamage(0.15);
    showToast('POWER ROUNDS · ATTACK +15%', '#ff5a3c');
  },

  medkit() {
    heal(45);
    showToast('+45 HEALTH', '#ffffff');
  },

  heart() {
    player.maxHealth = Math.min(MAX_HEALTH_CAP, player.maxHealth + 20);
    heal(40);
    showToast('MAX HEALTH +20', '#ff3b6b');
  },

  coffee() {
    player.maxStamina = Math.min(MAX_STAMINA_CAP, player.maxStamina + 20);
    player.stamina = player.maxStamina;
    showToast('FILTER COFFEE · MAX STAMINA +20', '#5fd4ff');
  },
};

export function collectPickup(pickup) {
  rewards[pickup.type](pickup);
  soundEffects.pickup(pickup.type);
  // A little dust from the road where the item lay
  emitSmokePuff(pickup.x, 0.12, pickup.z, { size: 0.3, life: 0.8, riseSpeed: 0.25, opacity: 0.35, color: 0x9a8a72 });
  game.score += PICKUP_SCORE;
  takePickup(pickup);
}

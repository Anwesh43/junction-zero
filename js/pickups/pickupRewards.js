// What the player gets for walking over an item.
import { soundEffects } from '../audio/soundEffects.js';
import { emitParticles } from '../effects/particles.js';
import { game } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { showToast } from '../ui/notifications.js';
import { WEAPONS } from '../weapons/weaponCatalog.js';
import { switchWeapon } from '../weapons/weaponHandling.js';
import { removePickup } from './pickupFactory.js';
import { PICKUP_COLORS } from './pickupTypes.js';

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
    soundEffects.powerUp();
  },

  ammo() {
    for (const [weaponId, ammo] of Object.entries(player.weapons)) {
      ammo.reserveAmmo += Math.round(WEAPONS[weaponId].magazineSize * 1.5);
    }
    showToast('+ AMMO for every gun', '#9acd32');
    soundEffects.pickup();
  },

  power() {
    increaseDamage(0.15);
    showToast('POWER ROUNDS · ATTACK +15%', '#ff5a3c');
    soundEffects.powerUp();
  },

  medkit() {
    heal(45);
    showToast('+45 HEALTH', '#ffffff');
    soundEffects.pickup();
  },

  heart() {
    player.maxHealth = Math.min(MAX_HEALTH_CAP, player.maxHealth + 20);
    heal(40);
    showToast('MAX HEALTH +20', '#ff3b6b');
    soundEffects.powerUp();
  },

  coffee() {
    player.maxStamina = Math.min(MAX_STAMINA_CAP, player.maxStamina + 20);
    player.stamina = player.maxStamina;
    showToast('FILTER COFFEE · MAX STAMINA +20', '#5fd4ff');
    soundEffects.pickup();
  },
};

export function collectPickup(pickup) {
  rewards[pickup.type](pickup);
  emitParticles(
    { x: pickup.x, y: 0.8, z: pickup.z },
    { count: 24, color: PICKUP_COLORS[pickup.type], speed: 2.5, gravity: 4, life: 0.6, lift: 1.5 },
  );
  game.score += PICKUP_SCORE;
  removePickup(pickup);
}

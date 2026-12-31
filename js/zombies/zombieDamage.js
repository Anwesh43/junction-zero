// What happens when a bullet hits a zombie: damage, knockback, death, score and item drops.
import { soundEffects } from '../audio/soundEffects.js';
import { pickRandom, randomBetween } from '../core/math.js';
import { addBloodPool, sprayBlood } from '../effects/blood.js';
import { spawnPickup } from '../pickups/pickupFactory.js';
import { game } from '../state/gameState.js';
import { showDamageNumber, showHitMarker } from '../ui/combatFeedback.js';

const HEADSHOT_SCORE_FACTOR = 1.5;
const KNOCKBACK_SPEED = 1.8;
const DROP_CHANCES = { giant: 1, brute: 0.5 };
const DEFAULT_DROP_CHANCE = 0.16;
// An item listed more often is more likely.
const RANDOM_DROPS = ['ammo', 'ammo', 'ammo', 'medkit', 'medkit', 'power', 'coffee', 'heart'];
const DROP_LIFETIME = 25;
const GIANT_LOOT_LIFETIME = 40;

/** How much deeper than normal a big zombie sounds. */
export const VOICE_DEPTHS = { giant: 1.7, brute: 1.3 };

const isHeavy = (zombie) => zombie.type === 'brute' || zombie.type === 'giant';

/** @param {{damage:number, isHeadshot:boolean, point:THREE.Vector3, direction:THREE.Vector3}} hit */
export function damageZombie(zombie, { damage, isHeadshot, point, direction }) {
  zombie.health -= damage;
  zombie.hitFlashTimer = 0.08;
  zombie.staggerTimer = Math.max(zombie.staggerTimer, zombie.type === 'giant' ? 0.04 : 0.12);
  if (!isHeavy(zombie)) {
    zombie.knockback.x += direction.x * KNOCKBACK_SPEED;
    zombie.knockback.z += direction.z * KNOCKBACK_SPEED;
  }
  showDamageNumber(point, damage, isHeadshot);
  showHitMarker(isHeadshot);
  soundEffects.zombieHit(isHeadshot, zombie.position);
  if (zombie.health <= 0) killZombie(zombie, isHeadshot, point, direction);
}

function killZombie(zombie, isHeadshot, point, direction) {
  zombie.isDead = true;
  zombie.timeSinceDeath = 0;
  zombie.fallAngle = Math.atan2(direction.x, direction.z);

  game.kills++;
  game.score += Math.round(zombie.points * game.level * (isHeadshot ? HEADSHOT_SCORE_FACTOR : 1));

  const { x, z } = zombie.position;
  soundEffects.zombieDeath(zombie.position, VOICE_DEPTHS[zombie.type] ?? 1);
  sprayBlood(point, direction, isHeadshot ? 34 : 20, isHeadshot ? 0.8 : 0.55);
  addBloodPool(x + direction.x, z + direction.z, randomBetween(1.5, 2.3) * zombie.scale);
  if (isHeadshot || isHeavy(zombie)) game.hitStopTimer = zombie.type === 'giant' ? 0.25 : 0.05;
  dropLoot(zombie);
}

function dropLoot({ type, position: { x, z } }) {
  const isGiant = type === 'giant';
  if (Math.random() < (DROP_CHANCES[type] ?? DEFAULT_DROP_CHANCE)) {
    spawnPickup(isGiant ? 'heart' : pickRandom(RANDOM_DROPS), x, z, { life: DROP_LIFETIME });
  }
  if (isGiant) {
    spawnPickup('power', x + 2, z, { life: GIANT_LOOT_LIFETIME });
    spawnPickup('ammo', x - 2, z, { life: GIANT_LOOT_LIFETIME });
  }
}

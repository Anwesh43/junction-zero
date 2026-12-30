// Everything all zombies do in one frame: walk, attack, groan and animate.
import { soundEffects } from '../audio/soundEffects.js';
import { clamp, randomBetween } from '../core/math.js';
import { hurtPlayer } from '../player/playerDamage.js';
import { zombies } from '../state/entities.js';
import { view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { animateDeadZombie, animateLivingZombie, getAttackDuration } from './zombieAnimation.js';
import { removeZombie } from './zombieFactory.js';
import { moveZombie } from './zombieMovement.js';

const ARM_LENGTH = 0.75;
const HEARING_DISTANCE = 45;
const GROAN_DEPTHS = { giant: 2, brute: 1.5 }; // other types use 1

function getDirectionToPlayer(zombie) {
  const offsetX = player.position.x - zombie.position.x;
  const offsetZ = player.position.z - zombie.position.z;
  const distance = Math.hypot(offsetX, offsetZ) || 1;
  return { x: offsetX / distance, z: offsetZ / distance, distance };
}

function tryAttack(zombie, distance, reach, dt) {
  zombie.attackCooldown -= dt;
  if (distance >= reach + 0.15 || zombie.attackCooldown > 0) return;
  zombie.attackCooldown = zombie.type === 'giant' ? 1.6 : 1.1;
  zombie.attackAnimationTimer = getAttackDuration(zombie);
  hurtPlayer(zombie.damage, zombie.position);
}

/** Groans now and then: louder when close, and from the side the zombie is on. */
function updateGroan(zombie, toPlayer, dt) {
  zombie.groanTimer -= dt;
  if (zombie.groanTimer > 0) return;
  zombie.groanTimer = randomBetween(3, 8);
  const angleFromView = Math.atan2(-toPlayer.x, -toPlayer.z) - view.yaw;
  const pan = -Math.sin(angleFromView);
  const volume = clamp(1 - toPlayer.distance / HEARING_DISTANCE, 0, 1);
  soundEffects.zombieGroan(pan, volume, GROAN_DEPTHS[zombie.type] ?? 1);
}

function updateLivingZombie(zombie, dt) {
  const toPlayer = getDirectionToPlayer(zombie);
  const reach = zombie.radius + ARM_LENGTH;
  const movement = moveZombie(zombie, toPlayer, reach, dt);
  tryAttack(zombie, toPlayer.distance, reach, dt);
  updateGroan(zombie, toPlayer, dt);
  animateLivingZombie(zombie, movement, dt);
}

export function updateZombies(dt) {
  // Backwards, because removing a zombie shifts the ones after it.
  for (let i = zombies.length - 1; i >= 0; i--) {
    const zombie = zombies[i];
    if (!zombie.isDead) {
      updateLivingZombie(zombie, dt);
    } else if (animateDeadZombie(zombie, dt)) {
      removeZombie(zombie);
    }
  }
}

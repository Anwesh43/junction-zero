// Firing: one ray per pellet, from the camera through the crosshair ("hitscan").
//   Quaternion https://threejs.org/docs/pages/Quaternion.html
//   Vector3    https://threejs.org/docs/pages/Vector3.html
import { soundEffects } from '../audio/soundEffects.js';
import { randomBetween, vec3 } from '../core/math.js';
import { camera } from '../core/renderer.js';
import { sprayBlood } from '../effects/blood.js';
import { showMuzzleFlash } from '../effects/muzzleFlash.js';
import { emitParticles } from '../effects/particles.js';
import { emitSmokePuff } from '../effects/smoke.js';
import { showTracer } from '../effects/tracers.js';
import { rayToWorld, rayToZombie } from '../physics/raycast.js';
import { getMuzzlePosition } from '../player/playerModel.js';
import { zombies } from '../state/entities.js';
import { addCameraTrauma, view } from '../state/gameState.js';
import { currentAmmo, player } from '../state/playerState.js';
import { damageZombie } from '../zombies/zombieDamage.js';
import { WEAPONS } from './weaponCatalog.js';
import { startReload } from './weaponHandling.js';

const MAX_RANGE = 150;
const HEADSHOT_HEIGHT_RATIO = 0.8; // the top 20% of a zombie counts as its head
const HEADSHOT_MULTIPLIER = 2;
const RUNNING_SPEED = 6; // moving faster than this makes shots less accurate
const RUNNING_SPREAD = 0.015;
const MAX_AIM_BLOOM = 0.06;
const AUTO_RELOAD_DELAY_MS = 180;

const NORMAL_BLAST = { flashScale: 1, lightIntensity: 22, trauma: 0.06, recoilScale: 1 };
const SHOTGUN_BLAST = { flashScale: 1.6, lightIntensity: 40, trauma: 0.25, recoilScale: 1.2 };

/** The camera's axes as world directions. */
function getAimAxes() {
  return {
    forward: vec3(0, 0, -1).applyQuaternion(camera.quaternion), // cameras look along -z
    right: vec3(1, 0, 0).applyQuaternion(camera.quaternion),
    up: vec3(0, 1, 0).applyQuaternion(camera.quaternion),
  };
}

/**
 * How far along the aim direction the player stands. The camera is behind the player, so
 * rays start here; otherwise shots could hit something between the camera and the player.
 */
function distanceToPlayer(forward) {
  const chest = player.position.clone().add(vec3(0, 1.6, 0));
  return Math.max(0, chest.sub(camera.position).dot(forward));
}

/** Finds the first wall, road or living zombie on a ray. */
function traceBullet(origin, direction) {
  let distance = rayToWorld(origin, direction, MAX_RANGE);
  let zombie = null;
  let isHeadshot = false;
  for (const candidate of zombies) {
    if (candidate.isDead) continue;
    const hit = rayToZombie(candidate, origin, direction);
    if (hit && hit.distance < distance) {
      distance = hit.distance;
      zombie = candidate;
      isHeadshot = hit.heightRatio > HEADSHOT_HEIGHT_RATIO;
    }
  }
  return { zombie, isHeadshot, distance, point: origin.clone().addScaledVector(direction, distance) };
}

function showSurfaceImpact({ x, y, z }) {
  const origin = { x, y: y + 0.02, z };
  emitParticles(origin, { count: 3, color: 0xffb060, speed: 3.5, life: 0.16 }); // sparks
  emitSmokePuff(x, y + 0.05, z, { size: 0.16, life: 0.7, riseSpeed: 0.5, opacity: 0.6, color: 0x9a8a72 }); // dust
  soundEffects.bulletImpact(origin);
}

/**
 * Fires all pellets of one shot. Damage is added up per zombie, so a shotgun blast counts as
 * a single hit with a single damage number.
 * @returns {Map<object, {damage:number, isHeadshot:boolean, point:THREE.Vector3, direction:THREE.Vector3}>}
 */
function firePellets(weapon, muzzlePosition) {
  const { forward, right, up } = getAimAxes();
  const startDistance = distanceToPlayer(forward);
  const runningSpread = player.velocity.length() > RUNNING_SPEED ? RUNNING_SPREAD : 0;
  const spread = weapon.spread + player.aimBloom + runningSpread;
  const hitsByZombie = new Map();

  for (let pellet = 0; pellet < weapon.pelletsPerShot; pellet++) {
    const direction = forward
      .clone()
      .addScaledVector(right, randomBetween(-1, 1) * spread)
      .addScaledVector(up, randomBetween(-1, 1) * spread)
      .normalize();
    const origin = camera.position.clone().addScaledVector(direction, startDistance);
    const { zombie, isHeadshot, distance, point } = traceBullet(origin, direction);
    showTracer(muzzlePosition, point);

    if (zombie) {
      const headshotFactor = isHeadshot ? HEADSHOT_MULTIPLIER : 1;
      const damage = weapon.damage * player.damageMultiplier * headshotFactor * randomBetween(0.92, 1.08);
      const hit = hitsByZombie.get(zombie) ?? { damage: 0, isHeadshot: false, point, direction };
      hit.damage += damage;
      hit.isHeadshot ||= isHeadshot;
      hitsByZombie.set(zombie, hit);
      const dropCount = isHeadshot ? 14 : 8;
      sprayBlood(point, direction, weapon.pelletsPerShot > 1 ? 4 : dropCount, isHeadshot ? 0.5 : 0.35);
    } else if (distance < MAX_RANGE) {
      showSurfaceImpact(point);
    }
  }
  return hitsByZombie;
}

function applyRecoil(weapon, blast) {
  player.aimBloom = Math.min(MAX_AIM_BLOOM, player.aimBloom + weapon.recoil * 0.6);
  view.pitch += weapon.recoil * blast.recoilScale;
  view.yaw += randomBetween(-1, 1) * weapon.recoil * 0.3;
  addCameraTrauma(blast.trauma);
}

/** Fires the current weapon if it is ready. Called every frame while the trigger is held. */
export function tryFire() {
  if (player.reloadTimer > 0 || player.fireTimer > 0) return;
  const weapon = WEAPONS[player.currentWeapon];
  const ammo = currentAmmo();

  if (ammo.ammoInMagazine <= 0) {
    if (ammo.reserveAmmo > 0) {
      startReload();
    } else {
      soundEffects.emptyClick();
      player.fireTimer = 0.25;
    }
    return;
  }

  ammo.ammoInMagazine--;
  player.fireTimer = weapon.fireInterval;
  soundEffects.gunshot(player.currentWeapon);

  const blast = player.currentWeapon === 'shotgun' ? SHOTGUN_BLAST : NORMAL_BLAST;
  const muzzlePosition = getMuzzlePosition();
  for (const [zombie, hit] of firePellets(weapon, muzzlePosition)) damageZombie(zombie, hit);
  showMuzzleFlash(muzzlePosition, { scale: blast.flashScale, lightIntensity: blast.lightIntensity });
  applyRecoil(weapon, blast);

  if (ammo.ammoInMagazine === 0 && ammo.reserveAmmo > 0) {
    setTimeout(() => {
      const isSameWeapon = currentAmmo() === ammo; // the player may have switched meanwhile
      if (isSameWeapon && ammo.ammoInMagazine === 0) startReload();
    }, AUTO_RELOAD_DELAY_MS);
  }
}

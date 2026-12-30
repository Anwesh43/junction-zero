// Short-lived combat visuals drawn with HTML on top of the 3D view: damage numbers, hit marker,
// arrows towards attackers, the red screen edge and the crosshair.
//   Vector3.project (3D to screen) https://threejs.org/docs/pages/Vector3.html
//   Aligning HTML with 3D          https://threejs.org/manual/#en/align-html-elements-to-3d
import { byId } from '../core/dom.js';
import { vec3 } from '../core/math.js';
import { camera } from '../core/renderer.js';
import { createRingPool } from '../core/ringPool.js';
import { game, GamePhase, view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { WEAPONS } from '../weapons/weaponCatalog.js';

const DAMAGE_NUMBER_SECONDS = 0.75;
const HIT_MARKER_SECONDS = 0.12;
const LOW_HEALTH_RATIO = 0.3;

const damageNumbers = createRingPool(30, () => {
  const element = document.createElement('div');
  element.className = 'num';
  element.style.display = 'none';
  byId('nums').appendChild(element);
  return { element, life: 0, position: vec3() };
});

const directionArrows = createRingPool(6, () => {
  const element = document.createElement('div');
  element.className = 'dir';
  element.style.opacity = 0;
  byId('dirs').appendChild(element);
  return { element, life: 0, angle: 0 };
});

let hitMarkerTimer = 0;
const screenPosition = vec3(); // reused every frame

/** @param {THREE.Vector3} worldPosition where the bullet hit */
export function showDamageNumber(worldPosition, damage, isHeadshot) {
  const number = damageNumbers.next();
  number.life = DAMAGE_NUMBER_SECONDS;
  number.position.copy(worldPosition);
  number.position.y += 0.3;
  number.element.textContent = Math.round(damage);
  number.element.style.color = isHeadshot ? '#ff4b3a' : '#fff';
  number.element.style.fontSize = isHeadshot ? '21px' : '16px';
  number.element.style.display = 'block';
}

export function showHitMarker(isHeadshot) {
  const marker = byId('hit');
  marker.className = isHeadshot ? 'head' : '';
  marker.style.opacity = 1;
  hitMarkerTimer = HIT_MARKER_SECONDS;
}

/** Shows an arrow towards the place a hit came from. */
export function showDamageDirection(source) {
  const arrow = directionArrows.next();
  arrow.life = 1;
  arrow.angle = Math.atan2(source.x - player.position.x, -(source.z - player.position.z));
}

/** Flashes the screen edge red; harder hits show more. */
export function showDamageVignette(damage) {
  byId('vig').style.opacity = Math.min(1, 0.4 + damage / 30);
}

function updateDamageNumbers(dt) {
  for (const number of damageNumbers.items) {
    if (number.life <= 0) continue;
    number.life -= dt;
    number.position.y += dt * 1.2;

    // project() turns a world position into screen coordinates from -1 to 1.
    screenPosition.copy(number.position).project(camera);
    const isBehindCamera = screenPosition.z > 1;
    const { style } = number.element;
    if (number.life <= 0 || isBehindCamera) {
      style.display = 'none';
      continue;
    }
    style.display = 'block';
    style.left = `${((screenPosition.x + 1) / 2) * innerWidth}px`;
    style.top = `${((1 - screenPosition.y) / 2) * innerHeight}px`;
    style.opacity = Math.min(1, number.life * 3);
  }
}

function updateDirectionArrows(dt) {
  for (const arrow of directionArrows.items) {
    if (arrow.life <= 0) {
      arrow.element.style.opacity = 0;
      continue;
    }
    arrow.life -= dt;
    arrow.element.style.opacity = arrow.life;
    arrow.element.style.transform = `rotate(${arrow.angle + view.yaw}rad)`;
  }
}

function updateScreenEdges(dt) {
  const vignette = byId('vig');
  vignette.style.opacity = Math.max(0, Number(vignette.style.opacity) - dt * 1.5);
  const isHealthLow = player.health < player.maxHealth * LOW_HEALTH_RATIO && game.phase !== GamePhase.MENU;
  byId('lowhp').style.opacity = isHealthLow ? 0.6 + Math.sin(game.time * 6) * 0.3 : 0;
}

function updateHitMarker(dt) {
  if (hitMarkerTimer <= 0) return;
  hitMarkerTimer -= dt;
  if (hitMarkerTimer <= 0) byId('hit').style.opacity = 0;
}

/** The gap in the crosshair shows how far shots may stray. */
function updateCrosshair() {
  const lineLength = 9;
  const spread = WEAPONS[player.currentWeapon].spread + player.aimBloom;
  const runningGap = player.velocity.length() > 6 ? 6 : 0;
  const gap = 6 + spread * 300 + runningGap;
  byId('ch1').style.left = byId('cv1').style.top = `${-gap - lineLength}px`;
  byId('ch2').style.left = byId('cv2').style.top = `${gap}px`;
}

export function updateCombatFeedback(dt) {
  updateDamageNumbers(dt);
  updateDirectionArrows(dt);
  updateScreenEdges(dt);
  updateHitMarker(dt);
  updateCrosshair();
}

// Ash flakes that fall around the camera. A flake that leaves the area comes back on the
// opposite side, so a small number of flakes seems to fill the whole city.
//   PointsMaterial https://threejs.org/docs/pages/PointsMaterial.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { camera, scene } from '../core/renderer.js';
import { game } from '../state/gameState.js';

const FLAKE_COUNT = 1400;
const HALF_AREA = 40;
const CEILING = 25;

const positions = new Float32Array(FLAKE_COUNT * 3);
for (let i = 0; i < FLAKE_COUNT; i++) {
  positions[i * 3] = randomBetween(-HALF_AREA, HALF_AREA);
  positions[i * 3 + 1] = randomBetween(0, CEILING);
  positions[i * 3 + 2] = randomBetween(-HALF_AREA, HALF_AREA);
}
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const ash = new THREE.Points(
  geometry,
  new THREE.PointsMaterial({ color: 0x8c9ad0, size: 0.05, transparent: true, opacity: 0.5, depthWrite: false }),
);
ash.frustumCulled = false;
scene.add(ash);

/** Moves a coordinate to the other side when it is too far from the centre. */
function wrapAround(value, centre) {
  if (value - centre > HALF_AREA) return value - HALF_AREA * 2;
  if (value - centre < -HALF_AREA) return value + HALF_AREA * 2;
  return value;
}

export function updateFallingAsh(dt) {
  for (let i = 0; i < FLAKE_COUNT; i++) {
    const offset = i * 3;
    const fallSpeed = 0.5 + (i % 7) * 0.08;
    const drift = Math.sin(game.time * 0.5 + i) * dt * 0.3 + dt * 0.4;
    const y = positions[offset + 1] - dt * fallSpeed;
    positions[offset] = wrapAround(positions[offset] + drift, camera.position.x);
    positions[offset + 1] = y < 0 ? y + CEILING : y;
    positions[offset + 2] = wrapAround(positions[offset + 2], camera.position.z);
  }
  geometry.attributes.position.needsUpdate = true;
}

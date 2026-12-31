// Burning barrels and wrecks: flame cards plus a point light. effects/fireEffects.js animates them.
//   PointLight    https://threejs.org/docs/pages/PointLight.html
//   LatheGeometry https://threejs.org/docs/pages/LatheGeometry.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createFlameMaterial } from '../graphics/flameMaterial.js';
import { matteMaterial } from '../graphics/materials.js';
import { rustyMetalTexture } from '../graphics/surfaceTextures.js';
import { addCollider } from '../physics/colliders.js';
import { addLightPool } from './streetLamps.js';
import { addGroup, addMesh, world } from './worldGroup.js';

const BARREL_HEIGHT = 1;
const FLAMES_PER_METRE = 2.5;

/** Every fire in the level: { light, baseIntensity, x, y, z, scale, spread, smokeTimer, emberTimer, seed }. */
export const fires = [];

// Its origin is the bottom edge, so a flame grows upwards from where it stands.
const flameGeometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);

function addFlames(x, y, z, scale, spread) {
  const count = 3 + Math.round(spread * FLAMES_PER_METRE);
  for (let i = 0; i < count; i++) {
    const flame = new THREE.Mesh(flameGeometry, createFlameMaterial(Math.random() * 10, scene.fog));
    const size = scale * (i === 0 ? 1.15 : randomBetween(0.6, 1));
    flame.position.set(x + randomBetween(-1, 1) * spread, y - 0.12, z + randomBetween(-1, 1) * spread * 0.6);
    flame.scale.set(1.25 * size, 2.1 * size, 1);
    flame.frustumCulled = false; // the shader turns the card, so its bounds are not right
    world.add(flame);
  }
}

/** @param {number} spread how far from its centre the fire reaches, in metres */
function addFire(x, y, z, scale, { hasLight = true, spread = 0.14 } = {}) {
  const baseIntensity = 42 * scale;
  let light = null;
  if (hasLight) {
    light = new THREE.PointLight(0xff7a2a, baseIntensity, 16 * scale, 1.6);
    light.position.set(x, y + 1.1 * scale, z);
    scene.add(light);
  } else {
    addLightPool(x, z, 9 * scale, 0xff7a2a, 0.4);
  }
  addFlames(x, y, z, scale, spread);
  fires.push({ light, baseIntensity, x, y, z, scale, spread, smokeTimer: 0, emberTimer: 0, seed: Math.random() * 100 });
}

/** Outline of an open steel drum: from the bottom up the outside, over the rim and down the inside. */
const BARREL_OUTLINE = [
  [0, 0], [0.37, 0], [0.385, 0.02], [0.37, 0.05], [0.37, 0.31], [0.39, 0.33], [0.39, 0.36], [0.37, 0.38],
  [0.37, 0.64], [0.39, 0.66], [0.39, 0.69], [0.37, 0.71], [0.37, 0.96], [0.39, 0.98], [0.385, 1], [0.355, 0.99],
  [0.35, 0.8],
].map(([radius, height]) => new THREE.Vector2(radius, height * BARREL_HEIGHT));
const barrelGeometry = new THREE.LatheGeometry(BARREL_OUTLINE, 24);
const barrelMaterial = new THREE.MeshStandardMaterial({
  map: rustyMetalTexture, roughness: 0.85, metalness: 0.35, side: THREE.DoubleSide,
});
const coalGeometry = new THREE.CircleGeometry(0.355, 20).rotateX(-Math.PI / 2);
const coalMaterial = matteMaterial(0x1a0d08, { emissive: 0xff4a10, emissiveIntensity: 1.6 });

function addBarrelFire(x, z, scale, options) {
  const barrel = addGroup(x, z, randomBetween(0, 6));
  addMesh(barrelGeometry, barrelMaterial, 0, 0, 0, { parent: barrel });
  addMesh(coalGeometry, coalMaterial, 0, BARREL_HEIGHT * 0.84, 0, { parent: barrel, castShadow: false });
  addCollider(x, z, 0.42, 0.42, 0, BARREL_HEIGHT);
  addFire(x, BARREL_HEIGHT * 0.9, z, scale, options);
}

export function buildFires() {
  addBarrelFire(12.6, 13.2, 1);
  addFire(-58, 3.3, 3, 1.6, { spread: 2.2 }); // burnt bus
  addFire(3, 1.2, -55, 1.2, { spread: 0.7 }); // burnt red car
  // Lights are expensive, so the small fires only have painted light on the ground.
  addBarrelFire(-13.2, -14, 0.9, { hasLight: false });
  addFire(76, 1.2, 6, 1, { hasLight: false, spread: 0.4 }); // burnt auto rickshaw
}

// Burning barrels and wrecks: glowing cones plus a point light. effects/fireEffects.js animates them.
//   PointLight        https://threejs.org/docs/pages/PointLight.html
//   MeshBasicMaterial https://threejs.org/docs/pages/MeshBasicMaterial.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addGroup, addMesh } from './worldGroup.js';

const FLAMES_PER_FIRE = 4;
const BARREL_HEIGHT = 1;

/** Every fire in the level: { flames, light, baseIntensity, x, y, z, scale, smokeTimer }. */
export const fires = [];

// Additive blending makes overlapping flames brighter, like light does.
const glowMaterial = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
const orangeFlame = glowMaterial(0xff8a2a, 0.85);
const yellowFlame = glowMaterial(0xffd060, 0.8);

function addFlames(x, y, z, scale) {
  const group = addGroup(x, z);
  group.position.y = y;
  const flames = [];
  for (let i = 0; i < FLAMES_PER_FIRE; i++) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.35 * scale, 1.4 * scale, 6),
      i % 2 ? yellowFlame : orangeFlame,
    );
    flame.position.set(randomBetween(-0.2, 0.2) * scale, 0.6 * scale, randomBetween(-0.2, 0.2) * scale);
    group.add(flame);
    flames.push(flame);
  }
  return flames;
}

function addFire(x, y, z, scale, { hasLight = true } = {}) {
  const baseIntensity = 18 * scale;
  let light = null;
  if (hasLight) {
    light = new THREE.PointLight(0xff7a2a, baseIntensity, 16 * scale, 1.6);
    light.position.set(x, y + 1.4 * scale, z);
    scene.add(light);
  }
  fires.push({ flames: addFlames(x, y, z, scale), light, baseIntensity, x, y, z, scale, smokeTimer: 0 });
}

function addBarrelFire(x, z, scale, options) {
  addMesh(new THREE.CylinderGeometry(0.4, 0.4, BARREL_HEIGHT, 10), materials.rust, x, BARREL_HEIGHT / 2, z);
  addCollider(x, z, 0.42, 0.42, 0, BARREL_HEIGHT);
  addFire(x, BARREL_HEIGHT, z, scale, options);
}

export function buildFires() {
  addBarrelFire(12.6, 13.2, 1);
  addFire(-58, 3.4, 3, 1.6); // burnt bus
  addFire(3, 1.6, -55, 1.2); // burnt red car
  // Lights are expensive, so the small fires go without.
  addBarrelFire(-13.2, -14, 0.9, { hasLight: false });
  addFire(76, 1.5, 6, 1, { hasLight: false }); // burnt auto rickshaw
}

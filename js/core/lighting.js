// Sky/ground ambient light plus one low sun that casts shadows.
//   HemisphereLight  https://threejs.org/docs/pages/HemisphereLight.html
//   DirectionalLight https://threejs.org/docs/pages/DirectionalLight.html
import * as THREE from 'three';
import { scene } from './renderer.js';

const SHADOW_HALF_SIZE = 55; // the shadow map covers a square this far from its centre
const SUN_OFFSET = { x: -60, y: 80, z: 45 };

const AMBIENT_STRENGTH = 1.6;
const ambientLight = new THREE.HemisphereLight(0xd8c2a4, 0x4a3b2c, AMBIENT_STRENGTH);
scene.add(ambientLight);

/** Brightens the shadows, so that faces can be seen in close-ups. 1 = normal. */
export function setAmbientBoost(factor) {
  ambientLight.intensity = AMBIENT_STRENGTH * factor;
}

const sunLight = new THREE.DirectionalLight(0xffc591, 2.6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, {
  left: -SHADOW_HALF_SIZE,
  right: SHADOW_HALF_SIZE,
  top: SHADOW_HALF_SIZE,
  bottom: -SHADOW_HALF_SIZE,
  near: 1,
  far: 220,
});
// The biases remove the striped "shadow acne" that surfaces would cast on themselves.
sunLight.shadow.bias = -0.0006;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight, sunLight.target);

export function setSunShadows(isOn) {
  sunLight.castShadow = isOn;
}

/** Moves the sun, and so the area covered by its shadow map, to centre on a ground point. */
export function centreSunOn(x, z) {
  sunLight.position.set(x + SUN_OFFSET.x, SUN_OFFSET.y, z + SUN_OFFSET.z);
  sunLight.target.position.set(x, 0, z);
}

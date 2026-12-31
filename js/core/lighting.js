// Night light: a dim blue glow from the sky, and the moon, which casts shadows. The street lamps
// are in world/streetLamps.js.
//   HemisphereLight  https://threejs.org/docs/pages/HemisphereLight.html
//   DirectionalLight https://threejs.org/docs/pages/DirectionalLight.html
import * as THREE from 'three';
import { scene } from './renderer.js';

const SHADOW_HALF_SIZE = 55; // the shadow map covers a square this far from its centre
const MOON_OFFSET = { x: -60, y: 80, z: 45 };

const AMBIENT_STRENGTH = 1.35;
const ambientLight = new THREE.HemisphereLight(0x7f90cc, 0x30344c, AMBIENT_STRENGTH);
scene.add(ambientLight);

/** Brightens the shadows, so that faces can be seen in close-ups. 1 = normal. */
export function setAmbientBoost(factor) {
  ambientLight.intensity = AMBIENT_STRENGTH * factor;
}

const moonLight = new THREE.DirectionalLight(0xb4c2f0, 1.7);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
Object.assign(moonLight.shadow.camera, {
  left: -SHADOW_HALF_SIZE,
  right: SHADOW_HALF_SIZE,
  top: SHADOW_HALF_SIZE,
  bottom: -SHADOW_HALF_SIZE,
  near: 1,
  far: 220,
});
// The biases remove the striped "shadow acne" that surfaces would cast on themselves.
moonLight.shadow.bias = -0.0006;
moonLight.shadow.normalBias = 0.03;
scene.add(moonLight, moonLight.target);

export function setMoonShadows(isOn) {
  moonLight.castShadow = isOn;
}

/** Moves the moon, and so the area covered by its shadow map, to centre on a ground point. */
export function centreMoonOn(x, z) {
  moonLight.position.set(x + MOON_OFFSET.x, MOON_OFFSET.y, z + MOON_OFFSET.z);
  moonLight.target.position.set(x, 0, z);
}

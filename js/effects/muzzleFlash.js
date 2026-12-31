// The burst of light at the end of the gun: three crossed pictures and a short-lived light.
//   PointLight https://threejs.org/docs/pages/PointLight.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { flashTexture } from '../graphics/decalTextures.js';

const FLASH_MILLISECONDS = 40;

const material = new THREE.MeshBasicMaterial({
  map: flashTexture,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const flash = new THREE.Group();
for (let i = 0; i < 3; i++) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), material);
  plane.rotation.set(0, (i * Math.PI) / 3, i);
  flash.add(plane);
}
flash.visible = false;

// The light stays in the scene at zero intensity: adding a light later would make three.js
// recompile every material, which causes a visible stutter.
const flashLight = new THREE.PointLight(0xffb050, 0, 12, 2);
scene.add(flash, flashLight);

export function showMuzzleFlash(position, { scale, lightIntensity }) {
  flash.visible = true;
  flash.position.copy(position);
  flash.rotation.z = randomBetween(0, 3);
  flash.scale.setScalar(scale);
  flashLight.position.copy(position);
  flashLight.intensity = lightIntensity;
  setTimeout(() => {
    flash.visible = false;
    flashLight.intensity = 0;
  }, FLASH_MILLISECONDS);
}

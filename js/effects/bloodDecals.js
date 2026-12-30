// Blood on the road where a zombie died. Only the newest 40 stains are kept.
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createRingPool } from '../core/ringPool.js';
import { bloodTexture } from '../graphics/decalTextures.js';

const STAIN_COUNT = 40;

const stainPool = createRingPool(STAIN_COUNT, (index) => {
  const stain = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      map: bloodTexture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      roughness: 0.4,
    }),
  );
  stain.rotation.x = -Math.PI / 2;
  // Each stain lies at a slightly different height, so overlapping ones do not flicker.
  stain.position.y = 0.03 + ((index + 1) % STAIN_COUNT) * 0.0005;
  stain.visible = false;
  scene.add(stain);
  return stain;
});

export function addBloodStain(x, z, size) {
  const stain = stainPool.next();
  stain.visible = true;
  stain.position.x = x;
  stain.position.z = z;
  stain.rotation.z = randomBetween(0, 6);
  stain.scale.set(size, size, 1);
}

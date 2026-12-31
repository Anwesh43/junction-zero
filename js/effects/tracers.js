// Bullet trails: a thin glowing box stretched from the gun to the point of impact.
//   Object3D.lookAt https://threejs.org/docs/pages/Object3D.html
import * as THREE from 'three';
import { scene } from '../core/renderer.js';
import { createRingPool } from '../core/ringPool.js';

const TRACER_SECONDS = 0.05;
const TRACER_THICKNESS = 0.014;

const material = new THREE.MeshBasicMaterial({
  color: 0xffe9a0,
  transparent: true,
  opacity: 0.65,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
// One metre long, with its origin at one end: scaling z then makes it exactly as long as the shot.
const geometry = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);

const tracerPool = createRingPool(40, () => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, life: 0 };
});

export function showTracer(from, to) {
  const tracer = tracerPool.next();
  tracer.life = TRACER_SECONDS;
  tracer.mesh.visible = true;
  tracer.mesh.position.copy(from);
  tracer.mesh.lookAt(to);
  tracer.mesh.scale.set(TRACER_THICKNESS, TRACER_THICKNESS, from.distanceTo(to));
}

export function updateTracers(dt) {
  for (const tracer of tracerPool.items) {
    if (tracer.life <= 0) continue;
    tracer.life -= dt;
    if (tracer.life <= 0) tracer.mesh.visible = false;
  }
}

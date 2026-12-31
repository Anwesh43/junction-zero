// Sparks, embers and dust: one THREE.Points object whose particles are recycled.
//   Points          https://threejs.org/docs/pages/Points.html
//   BufferAttribute https://threejs.org/docs/pages/BufferAttribute.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { dotTexture } from '../graphics/decalTextures.js';

const MAX_PARTICLES = 900;
const HIDDEN_Y = -999; // unused particles are parked far below the ground
const FLOOR_Y = 0.02;

// The GPU reads these flat arrays: x, y, z (or r, g, b) of particle 0, then of particle 1...
const positions = new Float32Array(MAX_PARTICLES * 3);
const colors = new Float32Array(MAX_PARTICLES * 3);
const particles = Array.from({ length: MAX_PARTICLES }, () => ({
  life: 0,
  velocityX: 0,
  velocityY: 0,
  velocityZ: 0,
  gravity: 0,
}));
for (let i = 0; i < MAX_PARTICLES; i++) positions[i * 3 + 1] = HIDDEN_Y;

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
const points = new THREE.Points(
  geometry,
  new THREE.PointsMaterial({ size: 0.13, map: dotTexture, vertexColors: true, transparent: true, depthWrite: false }),
);
points.frustumCulled = false; // particles move all the time, so their bounds are never right
scene.add(points);

let nextIndex = 0;

/**
 * Throws a burst of particles from a point.
 * @param {{x:number, y:number, z:number}} origin
 * @param {object} options
 * @param {number} options.count
 * @param {number} options.color
 * @param {number} options.speed metres per second
 * @param {number} [options.gravity]
 * @param {number} [options.life] seconds
 * @param {number} [options.lift] extra upward speed
 */
export function emitParticles({ x, y, z }, { count, color, speed, gravity = 9.8, life = 0.6, lift = 0 }) {
  const baseColor = new THREE.Color(color);
  for (let n = 0; n < count; n++) {
    const particle = particles[nextIndex];
    const offset = nextIndex * 3;
    nextIndex = (nextIndex + 1) % MAX_PARTICLES;

    particle.life = life * randomBetween(0.6, 1.2);
    particle.velocityX = randomBetween(-1, 1) * speed;
    particle.velocityY = randomBetween(-0.2, 1) * speed + lift;
    particle.velocityZ = randomBetween(-1, 1) * speed;
    particle.gravity = gravity;

    positions[offset] = x;
    positions[offset + 1] = y;
    positions[offset + 2] = z;
    const brightness = randomBetween(0.7, 1.1);
    colors[offset] = baseColor.r * brightness;
    colors[offset + 1] = baseColor.g * brightness;
    colors[offset + 2] = baseColor.b * brightness;
  }
}

export function updateParticles(dt) {
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const particle = particles[i];
    if (particle.life <= 0) continue;
    const offset = i * 3;

    particle.life -= dt;
    if (particle.life <= 0) {
      positions[offset + 1] = HIDDEN_Y;
      continue;
    }

    particle.velocityY -= particle.gravity * dt;
    positions[offset] += particle.velocityX * dt;
    positions[offset + 1] += particle.velocityY * dt;
    positions[offset + 2] += particle.velocityZ * dt;

    if (positions[offset + 1] < FLOOR_Y) {
      // Small bounce that loses most of its speed
      positions[offset + 1] = FLOOR_Y;
      particle.velocityY *= -0.2;
      particle.velocityX *= 0.5;
      particle.velocityZ *= 0.5;
    }
  }
  // Tell three.js to send the changed arrays to the GPU again.
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;
}

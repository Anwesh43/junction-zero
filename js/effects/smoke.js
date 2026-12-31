// Smoke puffs: sprites always face the camera, so a flat picture passes for a cloud.
//   Sprite https://threejs.org/docs/pages/Sprite.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createRingPool } from '../core/ringPool.js';
import { smokeTexture } from '../graphics/decalTextures.js';

const WIND_X = 0.4;
const SMOKE_COLOR = 0x2a2420;

const puffPool = createRingPool(110, () => {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: smokeTexture, color: SMOKE_COLOR, transparent: true, opacity: 0, depthWrite: false }),
  );
  sprite.visible = false;
  scene.add(sprite);
  return { sprite, life: 0, maxLife: 1, velocityX: 0, velocityY: 0, velocityZ: 0, size: 1, spin: 0, opacity: 0 };
});

/** Also used for dust, with a lighter `color`. */
export function emitSmokePuff(x, y, z, { size, life, riseSpeed, opacity, color = SMOKE_COLOR }) {
  const puff = puffPool.next();
  puff.sprite.visible = true;
  puff.sprite.position.set(x, y, z);
  puff.life = puff.maxLife = life;
  puff.velocityX = randomBetween(-0.3, 0.3) + WIND_X;
  puff.velocityY = riseSpeed;
  puff.velocityZ = randomBetween(-0.3, 0.3);
  puff.size = size;
  puff.spin = randomBetween(-0.4, 0.4);
  puff.sprite.material.rotation = randomBetween(0, Math.PI * 2);
  puff.opacity = opacity;
  puff.sprite.material.color.set(color);
}

export function updateSmoke(dt) {
  for (const puff of puffPool.items) {
    if (puff.life <= 0) continue;
    puff.life -= dt;
    if (puff.life <= 0) {
      puff.sprite.visible = false;
      continue;
    }
    const age = 1 - puff.life / puff.maxLife; // 0 = new, 1 = gone
    puff.sprite.position.x += puff.velocityX * dt;
    puff.sprite.position.y += puff.velocityY * dt;
    puff.sprite.position.z += puff.velocityZ * dt;
    const size = puff.size * (1 + age * 2.5);
    puff.sprite.scale.set(size, size, 1);
    puff.sprite.material.rotation += puff.spin * dt;
    puff.sprite.material.opacity = puff.opacity * Math.sin(age * Math.PI); // fade in, then out
  }
}

// Low banks of mist that drift slowly along the roads.
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { smokeTexture } from '../graphics/decalTextures.js';

const BANK_COUNT = 22;
const ROAD_REACH = 66;
const WIND = 0.35; // metres per second
const OPACITY = 0.2;

const banks = Array.from({ length: BANK_COUNT }, (_, i) => {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: smokeTexture, color: 0x6f86c8, transparent: true, opacity: 0, depthWrite: false,
  }));
  const width = randomBetween(11, 18);
  sprite.scale.set(width, width * 0.24, 1);
  scene.add(sprite);
  // Half of them on the north-south road, half on the east-west road.
  return { sprite, isNorthSouth: i % 2 === 0, along: randomBetween(-ROAD_REACH, ROAD_REACH), across: randomBetween(-9, 9) };
});

export function updateGroundMist(dt) {
  for (const bank of banks) {
    bank.along += WIND * dt;
    if (bank.along > ROAD_REACH) bank.along = -ROAD_REACH;
    const { sprite, isNorthSouth, along, across } = bank;
    sprite.position.set(isNorthSouth ? across : along, 1.1, isNorthSouth ? along : across);
    sprite.material.opacity = OPACITY * Math.min(1, (ROAD_REACH - Math.abs(along)) / 12); // fade at the ends
  }
}

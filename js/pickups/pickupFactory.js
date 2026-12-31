// Creates and removes items on the ground. A soft glow on the road makes them easier to find.
//   Material.blending https://threejs.org/docs/pages/Material.html#blending
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { glowTexture } from '../graphics/decalTextures.js';
import { pickups } from '../state/entities.js';
import { player } from '../state/playerState.js';
import { createPickupModel } from './pickupModels.js';
import { PICKUP_COLORS } from './pickupTypes.js';

const TAKE_SECONDS = 0.3;
const CHEST_HEIGHT = 1.15;

const GLOW_SIZE = 2.6;
const glowGeometry = new THREE.PlaneGeometry(GLOW_SIZE, GLOW_SIZE).rotateX(-Math.PI / 2);

/** Soft light on the road around an item, so that it can be found without floating signs. */
const createGlow = (color) =>
  new THREE.Mesh(
    glowGeometry,
    new THREE.MeshBasicMaterial({
      map: glowTexture,
      color,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

/**
 * @param {'weapon'|'ammo'|'power'|'medkit'|'heart'|'coffee'} type
 * @param {object} [options]
 * @param {number} [options.life] seconds until the item disappears; forever by default
 * @param {string} [options.weapon] weapon id, for type 'weapon'
 */
export function spawnPickup(type, x, z, { life = Infinity, weapon } = {}) {
  const root = new THREE.Group();
  const model = createPickupModel(type, weapon);
  const glow = createGlow(PICKUP_COLORS[type]);
  glow.position.y = 0.05;
  model.rotation.y = randomBetween(0, Math.PI * 2);
  root.add(model, glow);
  root.position.set(x, 0, z);
  scene.add(root);

  const pickup = { type, weapon, x, z, life, root, model, glow, animationTime: randomBetween(0, 6) };
  pickups.push(pickup);
  return pickup;
}

export function removePickup(pickup) {
  scene.remove(pickup.root);
  pickups.splice(pickups.indexOf(pickup), 1);
}

/** Items on their way from the road into the player's hands. */
const takenItems = [];

/** Removes a collected item: its light goes out and the item itself moves to the player. */
export function takePickup(pickup) {
  removePickup(pickup);
  const { model } = pickup;
  const start = pickup.root.position.clone().add(model.position);
  model.position.copy(start);
  scene.add(model);
  takenItems.push({ model, start, startScale: model.scale.clone(), age: 0 });
}

export function updateTakenItems(dt) {
  for (let i = takenItems.length - 1; i >= 0; i--) {
    const { model, start, startScale } = takenItems[i];
    const age = (takenItems[i].age += dt / TAKE_SECONDS);
    if (age >= 1) {
      scene.remove(model);
      takenItems.splice(i, 1);
      continue;
    }
    const chest = player.position.clone();
    chest.y += CHEST_HEIGHT;
    model.position.lerpVectors(start, chest, age * age * (3 - 2 * age));
    model.scale.copy(startScale).multiplyScalar(1 - 0.75 * age * age);
  }
}

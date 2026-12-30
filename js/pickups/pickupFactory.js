// Creates and removes items on the ground. A light beam and a ring make them visible from afar.
//   RingGeometry https://threejs.org/docs/pages/RingGeometry.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { pickups } from '../state/entities.js';
import { createPickupModel } from './pickupModels.js';
import { PICKUP_COLORS } from './pickupTypes.js';

const beamGeometry = new THREE.CylinderGeometry(0.5, 0.7, 7, 12, 1, true).translate(0, 3.5, 0);
const ringGeometry = new THREE.RingGeometry(0.8, 1.05, 32).rotateX(-Math.PI / 2);

const createGlow = (geometry, color, opacity, side = THREE.FrontSide) =>
  new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side,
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
  const beam = createGlow(beamGeometry, PICKUP_COLORS[type], 0.18, THREE.DoubleSide);
  const ring = createGlow(ringGeometry, PICKUP_COLORS[type], 0.8);
  ring.position.y = 0.05;
  root.add(model, beam, ring);
  root.position.set(x, 0, z);
  scene.add(root);

  const pickup = { type, weapon, x, z, life, root, model, beam, ring, animationTime: randomBetween(0, 6) };
  pickups.push(pickup);
  return pickup;
}

export function removePickup(pickup) {
  scene.remove(pickup.root);
  pickups.splice(pickups.indexOf(pickup), 1);
}

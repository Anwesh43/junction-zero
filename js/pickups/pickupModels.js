// Item models, put together from basic shapes.
//   Primitives https://threejs.org/manual/#en/primitives
import * as THREE from 'three';
import { enableShadowCasting } from '../graphics/boxFigure.js';
import { matteMaterial } from '../graphics/materials.js';
import { createGun } from '../weapons/gunModel.js';

function addPart(parent, geometry, material, x, y, z) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

// One function per item type; each adds its parts to an empty group.
const modelBuilders = {
  /** An army crate with the gun turning on top. */
  weapon(group, weaponId) {
    addPart(group, new THREE.BoxGeometry(1.1, 0.5, 0.6), matteMaterial(0x4b5320), 0, 0.25, 0);
    const gun = createGun(weaponId);
    gun.scale.setScalar(1.3);
    gun.position.set(0, 0.68, 0);
    gun.rotation.y = Math.PI / 2;
    group.add(gun);
  },

  /** A green box with brass rounds sticking out. */
  ammo(group) {
    addPart(group, new THREE.BoxGeometry(0.7, 0.4, 0.45), matteMaterial(0x556b2f), 0, 0.2, 0);
    const brass = matteMaterial(0xd4a640, { metalness: 0.7, roughness: 0.3 });
    const roundGeometry = new THREE.CylinderGeometry(0.04, 0.04, 0.25, 6);
    for (let i = 0; i < 5; i++) addPart(group, roundGeometry, brass, -0.2 + i * 0.1, 0.52, 0);
  },

  /** Three glowing bullets. */
  power(group) {
    const glowing = new THREE.MeshStandardMaterial({
      color: 0xff6a2a,
      emissive: 0xff3a10,
      emissiveIntensity: 1.2,
      metalness: 0.6,
    });
    for (let i = 0; i < 3; i++) {
      const casing = addPart(group, new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8), glowing, -0.2 + i * 0.2, 0.45, 0);
      addPart(casing, new THREE.ConeGeometry(0.09, 0.18, 8), glowing, 0, 0.34, 0); // tip
    }
  },

  /** A white box with a red cross. */
  medkit(group) {
    const red = matteMaterial(0xd01818);
    addPart(group, new THREE.BoxGeometry(0.7, 0.45, 0.45), matteMaterial(0xf2f2f2), 0, 0.25, 0);
    addPart(group, new THREE.BoxGeometry(0.4, 0.12, 0.47), red, 0, 0.25, 0);
    addPart(group, new THREE.BoxGeometry(0.12, 0.4, 0.47), red, 0, 0.25, 0);
  },

  /** Two spheres and a cone pointing down. */
  heart(group) {
    const red = new THREE.MeshStandardMaterial({ color: 0xff2050, emissive: 0xa00020, emissiveIntensity: 0.8 });
    const lobeGeometry = new THREE.SphereGeometry(0.22, 12, 10);
    addPart(group, lobeGeometry, red, -0.16, 0.6, 0);
    addPart(group, lobeGeometry, red, 0.16, 0.6, 0);
    addPart(group, new THREE.ConeGeometry(0.36, 0.5, 12), red, 0, 0.38, 0).rotation.z = Math.PI;
  },

  /** A steel filter-coffee tumbler in its saucer. */
  coffee(group) {
    const steel = matteMaterial(0xc8ccd0, { metalness: 0.9, roughness: 0.25 });
    addPart(group, new THREE.CylinderGeometry(0.3, 0.26, 0.16, 16), steel, 0, 0.1, 0);
    addPart(group, new THREE.CylinderGeometry(0.16, 0.12, 0.4, 16), steel, 0, 0.38, 0);
    const surface = addPart(group, new THREE.CircleGeometry(0.15, 16), matteMaterial(0x7a4a22), 0, 0.585, 0);
    surface.rotation.x = -Math.PI / 2;
  },
};

/** @param {string} [weaponId] only for type 'weapon' */
export function createPickupModel(type, weaponId) {
  const group = new THREE.Group();
  modelBuilders[type](group, weaponId);
  enableShadowCasting(group);
  return group;
}

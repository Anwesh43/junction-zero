// The parent of all level geometry, and the helper that adds meshes to it.
//   Group https://threejs.org/docs/pages/Group.html
//   Mesh  https://threejs.org/docs/pages/Mesh.html
import * as THREE from 'three';
import { scene } from '../core/renderer.js';

export const world = new THREE.Group();
scene.add(world);

/**
 * Creates a mesh and adds it to a parent (the world itself by default).
 * @param {THREE.Material|THREE.Material[]} material an array gives each side of a box its own material
 */
export function addMesh(
  geometry,
  material,
  x = 0,
  y = 0,
  z = 0,
  { parent = world, castShadow = true, receiveShadow = true } = {},
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/** Adds a box, the shape most of the level is made of. */
export const addBox = (width, height, depth, material, x, y, z, options) =>
  addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z, options);

/** Adds an empty group standing on the ground, for objects made of several meshes. */
export function addGroup(x, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  world.add(group);
  return group;
}

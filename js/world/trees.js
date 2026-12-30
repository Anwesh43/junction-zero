// Rain trees along the walkways: a trunk, four branches and flattened blobs of leaves.
//   CylinderGeometry    https://threejs.org/docs/pages/CylinderGeometry.html
//   IcosahedronGeometry https://threejs.org/docs/pages/IcosahedronGeometry.html
import * as THREE from 'three';
import { seededBetween, seededRandom } from '../core/math.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addGroup, addMesh } from './worldGroup.js';

const BRANCH_COUNT = 4;

const TREES = [
  { x: -13.5, z: -22, scale: 1 },
  { x: -13.5, z: -48, scale: 1.1, isDead: true },
  { x: 13.5, z: -30, scale: 0.9 },
  { x: 13.5, z: -66, scale: 1 },
  { x: 24, z: -13.5, scale: 1.3 },
  { x: 50, z: -13.5, scale: 1, isDead: true },
  { x: -30, z: -13.5, scale: 1 },
  { x: -55, z: -13.5, scale: 0.9 },
  { x: -26, z: 13.5, scale: 1.2 },
  { x: -52, z: 13.5, scale: 1, isDead: true },
  { x: 30, z: 13.5, scale: 1 },
  { x: 58, z: 13.5, scale: 1.1 },
  { x: 13.5, z: 30, scale: 1 },
  { x: -13.5, z: 34, scale: 1.1, isDead: true },
  { x: -13.6, z: -62, scale: 1 },
  { x: 84, z: 13.5, scale: 1 },
];

function addBranches(tree, scale) {
  for (let i = 0; i < BRANCH_COUNT; i++) {
    const angle = (i / BRANCH_COUNT) * Math.PI * 2 + seededBetween(0, 1);
    const branch = addMesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.22 * scale, 3.5 * scale, 5),
      materials.bark,
      Math.cos(angle) * 1.1 * scale,
      5.6 * scale,
      Math.sin(angle) * 1.1 * scale,
      { parent: tree },
    );
    branch.rotation.set(Math.sin(angle) * 0.8, 0, -Math.cos(angle) * 0.8); // lean outwards
  }
}

function addLeaves(tree, scale, isDead) {
  const clusterCount = isDead ? 3 : 7;
  for (let i = 0; i < clusterCount; i++) {
    const radius = seededBetween(1.8, 3) * scale;
    const isDry = isDead || seededRandom() < 0.3;
    const cluster = addMesh(
      new THREE.IcosahedronGeometry(radius, 1),
      isDry ? materials.deadLeaves : materials.leaves,
      seededBetween(-3, 3) * scale,
      seededBetween(6.5, 8.5) * scale,
      seededBetween(-3, 3) * scale,
      { parent: tree },
    );
    cluster.scale.y = 0.55;
  }
}

function addTree({ x, z, scale, isDead = false }) {
  const tree = addGroup(x, z);
  addMesh(
    new THREE.CylinderGeometry(0.35 * scale, 0.5 * scale, 5 * scale, 7),
    materials.bark, 0, 2.5 * scale, 0, { parent: tree },
  );
  addBranches(tree, scale);
  addLeaves(tree, scale, isDead);
  addCollider(x, z, 0.45 * scale, 0.45 * scale, 0, 5 * scale);
}

export function buildTrees() {
  TREES.forEach(addTree);
}

// The crashed bus, cars and sandbags that close the south road behind the start position.
//   InstancedMesh https://threejs.org/docs/pages/InstancedMesh.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addAutoRickshaw, addBus, addCar, Condition } from './vehicles.js';
import { addBox, world } from './worldGroup.js';

const SANDBAG_ROWS = 3;
const SANDBAGS_PER_ROW = 30;
const SANDBAG_WALL_Z = 23;

function addSandbagWall() {
  // An InstancedMesh draws all bags in one call; each instance only stores its own matrix.
  const sandbags = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.9, 0.35, 0.5),
    materials.sandbag,
    SANDBAG_ROWS * SANDBAGS_PER_ROW,
  );
  const placement = new THREE.Object3D(); // scratch object that builds the matrices
  for (let row = 0; row < SANDBAG_ROWS; row++) {
    const rowShift = (row % 2) * 0.38; // overlap the bags like bricks
    for (let i = 0; i < SANDBAGS_PER_ROW; i++) {
      placement.position.set(-11 + i * 0.76 + rowShift, 0.18 + row * 0.34, SANDBAG_WALL_Z);
      placement.rotation.set(0, randomBetween(-0.1, 0.1), 0);
      placement.updateMatrix();
      sandbags.setMatrixAt(row * SANDBAGS_PER_ROW + i, placement.matrix);
    }
  }
  sandbags.castShadow = true;
  sandbags.receiveShadow = true;
  world.add(sandbags);
  addCollider(0, SANDBAG_WALL_Z, 11.5, 0.3, 0, 1.1);
}

export function buildSouthBarricade() {
  addBus(0, 27, 0.06);
  addCar(-8.5, 25.5, 0.7, materials.carWhite, Condition.BURNT);
  addAutoRickshaw(8.6, 25, -0.8);
  addSandbagWall();
  for (const x of [-5, 5]) addBox(2, 1, 0.6, materials.roadBlock, x, 0.5, 21.5);
}

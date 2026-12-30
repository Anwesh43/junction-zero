// Hundreds of rocks and scraps of paper, drawn with one InstancedMesh each.
//   InstancedMesh https://threejs.org/docs/pages/InstancedMesh.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { materials } from '../graphics/materials.js';
import { world } from './worldGroup.js';

const RUBBLE_COUNT = 420;
const LITTER_COUNT = 260;

function buildRubble() {
  const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.25, 0), materials.darkConcrete, RUBBLE_COUNT);
  const placement = new THREE.Object3D();
  const color = new THREE.Color();
  // Each rock goes to one of three areas in turn.
  const areas = [
    { x: [-11, 11], z: [-70, 20] }, // north-south road
    { x: [-70, 70], z: [-11, 11] }, // east-west road
    { x: [-15, 15], z: [-15, 15] }, // the junction itself
  ];
  for (let i = 0; i < RUBBLE_COUNT; i++) {
    const area = areas[i % areas.length];
    const size = randomBetween(0.3, 1.6);
    placement.position.set(randomBetween(...area.x), 0.05, randomBetween(...area.z));
    placement.rotation.set(randomBetween(0, 3), randomBetween(0, 3), randomBetween(0, 3));
    placement.scale.set(size, size * 0.6, size);
    placement.updateMatrix();
    rubble.setMatrixAt(i, placement.matrix);
    rubble.setColorAt(i, color.setHSL(0.08, randomBetween(0.05, 0.2), randomBetween(0.2, 0.5)));
  }
  rubble.castShadow = true;
  rubble.receiveShadow = true;
  world.add(rubble);
}

function buildLitter() {
  const litter = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.35, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xd8d0c0, side: THREE.DoubleSide }),
    LITTER_COUNT,
  );
  const placement = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < LITTER_COUNT; i++) {
    const isOnNorthSouthRoad = i % 2 === 1;
    const x = isOnNorthSouthRoad ? randomBetween(-11, 11) : randomBetween(-70, 70);
    const z = isOnNorthSouthRoad ? randomBetween(-70, 20) : randomBetween(-11, 11);
    placement.position.set(x, 0.03, z);
    placement.rotation.set(-Math.PI / 2, 0, randomBetween(0, 6));
    placement.updateMatrix();
    litter.setMatrixAt(i, placement.matrix);
    litter.setColorAt(i, color.setHSL(randomBetween(0, 1), randomBetween(0, 0.4), randomBetween(0.5, 0.85)));
  }
  world.add(litter);
}

export function buildDebris() {
  buildRubble();
  buildLitter();
}

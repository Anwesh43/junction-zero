// Traffic signals, direction signs, street lamps and the cables between them.
import * as THREE from 'three';
import { vec3 } from '../core/math.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { createHangingCurve, createLine } from './hangingCurve.js';
import { addBox, addGroup, addMesh, world } from './worldGroup.js';

const LAMP_POSITIONS = [
  [-13, -36], [13, -48], [-36, 13], [36, -13], [60, 13], [-60, -13], [13, 44], [-13, -70],
];

// Start and end point of each pair of cables
const CABLE_ROUTES = [
  [[-13, 7.4, -36], [13, 7.4, -48]],
  [[-13, 6.7, -17], [13, 6.7, -17]],
  [[-36, 7.4, 13], [-13, 7.4, -36]],
  [[36, 7.4, -13], [13, 6.7, -17]],
  [[60, 7.4, 13], [36, 7.4, -13]],
  [[-60, 7.4, -13], [-36, 7.4, 13]],
  [[-13, 6.7, 17], [13, 7.4, 44]],
];

function addPole(x, z, height) {
  addMesh(new THREE.CylinderGeometry(0.12, 0.15, height, 6), materials.metal, x, height / 2, z);
  addCollider(x, z, 0.2, 0.2, 0, height);
}

/** Traffic signal stuck on red. */
function addTrafficSignal(x, z, rotation) {
  addPole(x, z, 5);
  const parent = addGroup(x, z, rotation);
  parent.position.y = 4.2;
  addBox(0.45, 1.3, 0.35, materials.signBox, 0, 0, 0.25, { parent });
  const lampGeometry = new THREE.SphereGeometry(0.12, 8, 6);
  addMesh(lampGeometry, materials.signalRed, 0, 0.4, 0.44, { parent });
  addMesh(lampGeometry, materials.signalOff, 0, 0, 0.44, { parent });
  addMesh(lampGeometry, materials.signalOff, 0, -0.4, 0.44, { parent });
}

function buildTrafficSignals() {
  addTrafficSignal(12.4, -12.4, Math.PI * 1.25);
  addTrafficSignal(-12.4, 12.4, Math.PI * 0.25);
  addTrafficSignal(-12.4, -12.4, Math.PI * 1.75);
  addTrafficSignal(12.4, 12.4, Math.PI * 0.75);
}

function buildDirectionSigns() {
  const signGeometry = new THREE.PlaneGeometry(4, 2);

  addPole(13, -17, 7);
  addMesh(signGeometry, materials.directionSign, 11.2, 6, -17, { receiveShadow: false });
  // A plane is only visible from the front, so this sign needs a separate back.
  const back = addMesh(signGeometry, materials.signBox, 11.2, 6, -17.02, { castShadow: false, receiveShadow: false });
  back.rotation.y = Math.PI;

  addPole(-13, 17, 7);
  const southSign = addMesh(signGeometry, materials.directionSign, -11.2, 6, 17, { receiveShadow: false });
  southSign.rotation.y = Math.PI;
}

function buildStreetLamps() {
  for (const [x, z] of LAMP_POSITIONS) {
    addPole(x, z, 8);
    const arm = addBox(0.1, 0.1, 2, materials.metal, x, 7.9, z);
    arm.rotation.y = Math.atan2(-x, -z); // point at the junction
  }
}

function buildCables() {
  const material = new THREE.LineBasicMaterial({ color: 0x111111 });
  for (const [start, end] of CABLE_ROUTES) {
    for (const drop of [0, 0.4]) {
      const from = vec3(...start);
      const to = vec3(...end);
      from.y -= drop;
      to.y -= drop;
      world.add(createLine(createHangingCurve(from, to, 1.2), material));
    }
  }
}

export function buildStreetPoles() {
  buildTrafficSignals();
  buildDirectionSigns();
  buildStreetLamps();
  buildCables();
}

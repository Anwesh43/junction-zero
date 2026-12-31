// Abandoned vehicles. Each is first built from boxes; once the glTF models have loaded,
// upgradeVehicles() swaps them for the real models.
// A vehicle's nose points along its own +x axis.
import * as THREE from 'three';
import { createStaticProp, measureHeight, tintProp } from '../assets/staticProp.js';
import { matteMaterial, materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addBox, addGroup, addMesh } from './worldGroup.js';

export const Condition = Object.freeze({ INTACT: 'intact', OVERTURNED: 'overturned', BURNT: 'burnt' });

const BURNT_TINT = 0x3a3028;

/** Vehicles that have a glTF replacement. */
const upgradableVehicles = [];
/** The same for buses. Kept apart because addCar() alternates its models by counting the list above. */
const busVehicles = [];

function addWheel(parent, x, y, z, radius = 0.38, width = 0.25) {
  const wheel = addMesh(new THREE.CylinderGeometry(radius, radius, width, 12), materials.tyre, x, y, z, { parent });
  wheel.rotation.x = Math.PI / 2; // cylinders stand upright by default
}

/** Three-wheeled auto rickshaw. */
export function addAutoRickshaw(x, z, rotation, condition = Condition.INTACT) {
  const parent = addGroup(x, z, rotation);
  const isBurnt = condition === Condition.BURNT;
  const isOverturned = condition === Condition.OVERTURNED;
  const bodyMaterial = isBurnt ? materials.burnt : materials.autoGreen;
  const canopyMaterial = isBurnt ? materials.burntRust : materials.autoYellow;

  addBox(2.7, 0.75, 1.35, bodyMaterial, 0, 0.7, 0, { parent });
  addBox(0.9, 0.9, 1.1, bodyMaterial, 1.05, 1.3, 0, { parent }); // front cowl
  addBox(2.2, 0.12, 1.45, canopyMaterial, -0.2, 2.05, 0, { parent }); // roof
  addBox(0.8, 1.2, 1.42, canopyMaterial, -1.0, 1.45, 0, { parent }); // back
  addBox(0.08, 0.85, 1.2, materials.darkGlass, 1.5, 1.45, 0, { parent }); // windscreen
  for (const side of [-0.65, 0.65]) addBox(0.06, 1.2, 0.06, materials.black, 0.9, 1.45, side, { parent });
  addWheel(parent, 1.25, 0.33, 0, 0.33, 0.2);
  addWheel(parent, -1, 0.33, 0.62, 0.33, 0.2);
  addWheel(parent, -1, 0.33, -0.62, 0.33, 0.2);

  if (isOverturned) {
    parent.rotation.z = (Math.PI / 2) * 0.98;
    parent.position.y = 0.72;
  }
  // On its side it is as tall as it was wide, and the other way round.
  addCollider(x, z, 1.45, isOverturned ? 1.15 : 0.8, rotation, isOverturned ? 1.6 : 2.3);
  upgradableVehicles.push({ group: parent, modelKey: 'autoRickshaw', length: 2.9, flip: true, condition });
}

export function addCar(x, z, rotation, paint, condition = Condition.INTACT) {
  const parent = addGroup(x, z, rotation);
  const isBurnt = condition === Condition.BURNT;
  const bodyMaterial = isBurnt ? materials.burnt : paint;

  addBox(4.3, 0.8, 1.85, bodyMaterial, 0, 0.75, 0, { parent });
  addBox(2.3, 0.7, 1.7, bodyMaterial, -0.25, 1.5, 0, { parent }); // cabin
  addBox(2.36, 0.5, 1.72, isBurnt ? materials.black : materials.darkGlass, -0.25, 1.45, 0, { parent });
  addBox(0.1, 0.25, 1.6, matteMaterial(0x8a1a1a, { emissive: 0x200000 }), -2.15, 0.9, 0, { parent }); // tail lights
  for (const wheelX of [1.35, -1.35]) {
    for (const wheelZ of [0.85, -0.85]) addWheel(parent, wheelX, 0.38, wheelZ);
  }

  if (condition === Condition.OVERTURNED) {
    parent.rotation.x = Math.PI;
    parent.position.y = 1.9;
  }
  addCollider(x, z, 2.2, 1.0, rotation, 1.9);
  // Alternate between the two car models, so neighbours look different.
  const modelKey = upgradableVehicles.length % 2 ? 'pickupTruck' : 'sportsCar';
  upgradableVehicles.push({ group: parent, modelKey, length: 4.4, condition });
}

export function addBus(x, z, rotation, condition = Condition.INTACT) {
  const parent = addGroup(x, z, rotation);
  const isBurnt = condition === Condition.BURNT;
  const lowerMaterial = isBurnt ? materials.burnt : materials.busBlue;
  const upperMaterial = isBurnt ? materials.burntRust : materials.busWhite;

  addBox(11, 1.3, 2.6, lowerMaterial, 0, 1.1, 0, { parent });
  addBox(11, 1.5, 2.6, upperMaterial, 0, 2.5, 0, { parent });
  addBox(10.4, 0.9, 2.66, materials.darkGlass, 0, 2.4, 0, { parent }); // windows
  addBox(11, 0.2, 2.6, upperMaterial, 0, 3.3, 0, { parent }); // roof
  for (const wheelX of [-3.6, 3.4]) {
    for (const wheelZ of [-1.15, 1.15]) addWheel(parent, wheelX, 0.5, wheelZ, 0.5, 0.35);
  }
  addCollider(x, z, 5.5, 1.3, rotation, 3.4);
  busVehicles.push({ group: parent, modelKey: 'bus', length: 11, flip: false, condition });
}

/** Small goods truck. */
export function addGoodsTruck(x, z, rotation) {
  const parent = addGroup(x, z, rotation);
  addBox(1.6, 1.8, 2, materials.autoGreen, 2, 1.3, 0, { parent }); // cab
  addBox(3.6, 1.6, 2.1, matteMaterial(0x2d6a3a), -0.7, 1.5, 0, { parent }); // cargo box
  addBox(0.1, 0.7, 1.7, materials.darkGlass, 2.82, 1.7, 0, { parent }); // windscreen
  for (const wheelX of [1.9, -1.5]) {
    for (const wheelZ of [-0.9, 0.9]) addWheel(parent, wheelX, 0.42, wheelZ, 0.42, 0.25);
  }
  addCollider(x, z, 2.8, 1.1, rotation, 2.4);
  upgradableVehicles.push({ group: parent, modelKey: 'truck', length: 5.6, condition: Condition.INTACT });
}

export function buildAbandonedVehicles() {
  const { OVERTURNED, BURNT } = Condition;
  // Junction and north road
  addCar(8, 4.5, 0.9, materials.carWhite);
  addAutoRickshaw(-6.5, -4, -0.6, OVERTURNED);
  addAutoRickshaw(-7.5, -24, 0.15 + Math.PI / 2);
  addAutoRickshaw(-8, -33, Math.PI / 2 - 0.1, BURNT);
  addAutoRickshaw(6, -40, -0.5, OVERTURNED);
  addCar(3, -55, 0.3, materials.carRed, BURNT);
  addGoodsTruck(-5, -63, Math.PI / 2 + 0.1);
  // West road
  addCar(-30, 6.5, 1.45, materials.carWhite);
  addAutoRickshaw(-24, -7, 1.7);
  addAutoRickshaw(-46, -8, 0.1, BURNT);
  addBus(-58, 3, 0.08, BURNT);
  // East road
  addCar(42, 7, 0.1, materials.carGrey);
  addAutoRickshaw(48, -7, 0.2);
  addCar(64, -7.5, -0.15, materials.carWhite, OVERTURNED);
  addAutoRickshaw(76, 6, 0.4, BURNT);
}

/** Tips a rickshaw onto its side, centred on its spot with the lowest point on the road. */
function layOnSide(group, model) {
  group.rotation.z = 0; // the box version is tipped the other way
  group.position.y = 0;
  const { y: height, z: width } = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  model.rotation.x = Math.PI / 2; // up becomes +z
  model.position.set(0, width / 2, -height / 2);
}

/** Replaces box vehicles by the loaded models. Vehicles whose model is missing stay as they are. */
export function upgradeVehicles() {
  for (const { group, modelKey, length, flip, condition } of [...upgradableVehicles, ...busVehicles]) {
    const model = createStaticProp(modelKey, { length, axis: 'x', flip });
    if (!model) continue;
    group.clear();
    if (condition === Condition.BURNT) tintProp(model, BURNT_TINT);
    if (condition === Condition.OVERTURNED) {
      // Measure before adding the model, while it is not yet turned with its group.
      if (modelKey === 'autoRickshaw') layOnSide(group, model);
      else group.position.y = measureHeight(model); // its origin is at the wheels, which now point up
    }
    group.add(model);
  }
}

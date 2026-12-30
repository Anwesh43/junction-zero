// Things that zombies carry: the constable's lathi and the tea vendor's kettle.
//   Bone     https://threejs.org/docs/pages/Bone.html
//   Skeleton https://threejs.org/docs/pages/Skeleton.html
import * as THREE from 'three';
import { createStaticProp } from '../assets/staticProp.js';
import { matteMaterial } from '../graphics/materials.js';

const RIGHT_HAND = 'mixamorigRightHand';
const PALM_DISTANCE = 0.09; // from the wrist to the middle of the fist, in metres
const LATHI = { length: 0.95, gripFromEnd: 0.12 };
const KETTLE_HEIGHT = 0.36;

const lathiWood = matteMaterial(0x8a5f38);
const lathiGrip = matteMaterial(0x2a2320);
const lathiBlood = matteMaterial(0x5a0e0e);

/** A bamboo stick along +z, held near its lower end. */
function createLathi() {
  const lathi = new THREE.Group();
  const addSection = (from, to, radius, material) => {
    const section = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, to - from, 8), material);
    section.rotation.x = Math.PI / 2; // cylinders stand upright by default
    section.position.z = (from + to) / 2 - LATHI.gripFromEnd;
    section.castShadow = true;
    lathi.add(section);
  };
  addSection(0, 0.24, 0.021, lathiGrip);
  addSection(0.24, 0.75, 0.017, lathiWood);
  addSection(0.75, LATHI.length, 0.018, lathiBlood);
  return lathi;
}

/** The kettle hangs below its origin, which is at the top of the handle. */
function createKettle() {
  const kettle = createStaticProp('kettle', { height: KETTLE_HEIGHT, axis: 'z' });
  if (!kettle) return null;
  const hanger = new THREE.Group();
  kettle.position.y = -KETTLE_HEIGHT;
  hanger.add(kettle);
  return hanger;
}

const PROP_BUILDERS = { constable: createLathi, vendor: createKettle };

// Every lathi has the same shape, so its geometry is built once and shared by the copies.
const prototypes = {};

function getPropCopy(type) {
  prototypes[type] ??= PROP_BUILDERS[type]?.() ?? null;
  return prototypes[type]?.clone() ?? null;
}

/** Puts the prop of this zombie type, if it has one, in the right hand of a rig. */
export function attachHandProp(rig, type) {
  const prop = getPropCopy(type);
  const hand = prop && rig.model.getObjectByName(RIGHT_HAND);
  if (!hand) return;

  // In the pose in which the model was rigged (a T-pose facing +z), a stick in the fist points
  // forwards. The inverse bind matrix turns that direction into the hand's own space.
  let bindMatrix = null;
  rig.model.traverse((object) => {
    if (object.isSkinnedMesh) bindMatrix ??= object.skeleton.boneInverses[object.skeleton.bones.indexOf(hand)];
  });
  if (!bindMatrix) return;
  const unitsPerMetre = 1 / rig.model.scale.x; // props are sized in metres, bones in model units
  prop.scale.setScalar(unitsPerMetre);
  prop.quaternion.setFromRotationMatrix(new THREE.Matrix4().extractRotation(bindMatrix));
  prop.position.set(0, PALM_DISTANCE * unitsPerMetre, 0); // Mixamo hands point along +y
  hand.add(prop);
  if (type === 'vendor') rig.hangingProp = prop;
}

const handRotation = new THREE.Quaternion();

/** Keeps a carried kettle upright, however the hand turns. Call after the animation update. */
export function hangPropUpright(rig) {
  if (!rig.hangingProp) return;
  rig.hangingProp.parent.getWorldQuaternion(handRotation);
  rig.hangingProp.quaternion.copy(handRotation).invert().multiply(rig.root.quaternion);
}

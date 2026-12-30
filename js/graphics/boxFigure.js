// A person made of boxes. It stands in for a character whose glTF model failed to load.
//   Scene graph (parents and children) https://threejs.org/manual/#en/scenegraph
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const HIP_HEIGHT = 0.85;

// Limbs are shifted so their origin is at the hip or shoulder: rotating the mesh then swings it.
const limbGeometry = {
  leg: new THREE.BoxGeometry(0.24, 0.85, 0.24).translate(0, -0.425, 0),
  arm: new THREE.BoxGeometry(0.18, 0.72, 0.18).translate(0, -0.36, 0),
  hand: new THREE.BoxGeometry(0.15, 0.15, 0.15),
  torso: new THREE.BoxGeometry(0.62, 0.75, 0.34).translate(0, 0.375, 0),
  head: new THREE.BoxGeometry(0.4, 0.42, 0.4),
};

/** Extra head parts for zombies. */
export const zombieFaceGeometry = {
  eyes: mergeGeometries([
    new THREE.BoxGeometry(0.08, 0.05, 0.03).translate(-0.09, 0.04, 0.2),
    new THREE.BoxGeometry(0.08, 0.05, 0.03).translate(0.09, 0.04, 0.2),
  ]),
  jaw: new THREE.BoxGeometry(0.3, 0.1, 0.1).translate(0, -0.16, 0.18),
};

function createLimb(geometry, material, x, y) {
  const limb = new THREE.Mesh(geometry, material);
  limb.position.set(x, y, 0);
  return limb;
}

function createArm(shirtMaterial, skinMaterial, x) {
  const arm = createLimb(limbGeometry.arm, shirtMaterial, x, 0.7);
  arm.add(createLimb(limbGeometry.hand, skinMaterial, 0, -0.75));
  return arm;
}

/**
 * Part tree: root > body > (leftLeg, rightLeg, upperBody > (torso, head, leftArm, rightArm)).
 * All parts are returned so the caller can animate them.
 */
export function createBoxFigure(skinMaterial, shirtMaterial, trouserMaterial) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const upperBody = new THREE.Group();
  upperBody.position.y = HIP_HEIGHT;

  const leftLeg = createLimb(limbGeometry.leg, trouserMaterial, -0.15, HIP_HEIGHT);
  const rightLeg = createLimb(limbGeometry.leg, trouserMaterial, 0.15, HIP_HEIGHT);
  const torso = new THREE.Mesh(limbGeometry.torso, shirtMaterial);
  const head = createLimb(limbGeometry.head, skinMaterial, 0, 0.98);
  const leftArm = createArm(shirtMaterial, skinMaterial, -0.41);
  const rightArm = createArm(shirtMaterial, skinMaterial, 0.41);

  upperBody.add(torso, head, leftArm, rightArm);
  body.add(leftLeg, rightLeg, upperBody);
  root.add(body);
  enableShadowCasting(root);
  return { root, body, upperBody, torso, head, leftArm, rightArm, leftLeg, rightLeg };
}

/** Makes every mesh inside an object cast a shadow. */
export function enableShadowCasting(object) {
  object.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });
}

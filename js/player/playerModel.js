// The player's 3D model and the gun in their hands. A box figure is shown until the animated
// survivor model has loaded, and stays if that model fails to load.
//   Euler ('YXZ' order)          https://threejs.org/docs/pages/Euler.html
//   Object3D.getWorldPosition    https://threejs.org/docs/pages/Object3D.html
import * as THREE from 'three';
import { createAnimatedRig } from '../assets/animatedRig.js';
import { vec3 } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createBoxFigure, enableShadowCasting } from '../graphics/boxFigure.js';
import { matteMaterial } from '../graphics/materials.js';
import { view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { createGun } from '../weapons/gunModel.js';
import { WEAPONS } from '../weapons/weaponCatalog.js';

const PLAYER_HEIGHT = 1.8;
const LEFT_ARM_PITCH = -1.35;
const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

const figure = createPlayerFigure();
let rig = null; // set once the survivor model has loaded
let handBone = null;
let gun = null;

function createPlayerFigure() {
  const boxFigure = createBoxFigure(matteMaterial(0x8d5a3b), matteMaterial(0x4d5a35), matteMaterial(0x2c2a35));
  const addClothing = (parent, width, height, depth, color, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), matteMaterial(color));
    mesh.position.set(0, y, z);
    parent.add(mesh);
  };
  addClothing(boxFigure.head, 0.44, 0.12, 0.48, 0x9a2a1f, 0.24, 0.03); // cap
  addClothing(boxFigure.head, 0.42, 0.12, 0.42, 0xb08a3a, -0.2, 0); // scarf
  addClothing(boxFigure.upperBody, 0.5, 0.6, 0.25, 0x5a4630, 0.45, -0.3); // backpack
  enableShadowCasting(boxFigure.root);
  boxFigure.rightArm.rotation.set(-1.45, 0, 0);
  boxFigure.leftArm.rotation.set(LEFT_ARM_PITCH, 0, 0.45);
  boxFigure.root.position.copy(player.position); // faces the camera on the menu until the game starts
  scene.add(boxFigure.root);
  return boxFigure;
}

/** Shows the model of the current weapon. Call after `player.currentWeapon` changes. */
export function equipGunModel() {
  gun?.removeFromParent();
  gun = createGun(player.currentWeapon);
  if (rig) {
    scene.add(gun); // follows the hand bone every frame, see holdGunInHand()
  } else {
    gun.position.set(0.1, 0.5, 0.45);
    figure.upperBody.add(gun);
  }
}

/** Replaces the box figure by the animated survivor. Call once the models have loaded. */
export function upgradePlayerModel() {
  rig = createAnimatedRig('player', PLAYER_HEIGHT);
  if (!rig) return;
  figure.body.visible = false;
  figure.root.add(rig.root);
  rig.model.traverse((object) => {
    // The model comes with an SMG. Hide it, but remember the hand bone it hangs from.
    if (object.name === 'SMG') {
      object.visible = false;
      handBone = object.parent;
    }
  });
  rig.play('Idle_Gun', 0);
  equipGunModel();
}

export const getMuzzlePosition = () => gun.userData.muzzle.getWorldPosition(vec3());

/** Puts the model where the player is, facing the way the player looks. */
export function placePlayerModel() {
  figure.root.position.copy(player.position);
  figure.root.rotation.y = view.yaw + Math.PI; // the model faces +z, the camera looks along -z
}

/** Animates the model for the current speed. */
export function animatePlayerModel(dt, speed, isSprinting) {
  if (rig) {
    animateRig(dt, speed, isSprinting);
    holdGunInHand();
  } else {
    animateBoxFigure(speed, isSprinting);
  }
}

function animateRig(dt, speed, isSprinting) {
  const isMoving = speed >= 0.6;
  let clipName = 'Idle_Gun';
  if (!player.isGrounded) clipName = 'Jump_Idle';
  else if (isMoving) clipName = isSprinting ? 'Run_Gun' : 'Walk_Gun';
  rig.play(clipName, 0.18);

  if (player.isGrounded && isMoving) {
    // Match the playback speed to the walking speed, so the feet do not slide.
    rig.currentAction.timeScale = isSprinting ? 1.1 : Math.max(0.8, speed / 4);
  }
  rig.mixer.update(dt);
}

/** The gun sits in the hand but always points where the camera aims. */
function holdGunInHand() {
  if (!handBone || !gun) return;
  figure.root.updateMatrixWorld(true);
  handBone.getWorldPosition(gun.position);
  gun.quaternion.setFromEuler(new THREE.Euler(view.pitch, view.yaw, 0, 'YXZ')).multiply(HALF_TURN);
  gun.translateZ(0.05);
}

function animateBoxFigure(speed, isSprinting) {
  const stride = Math.min(1, speed / 5); // 0 = standing, 1 = full steps
  const legSwing = Math.sin(player.walkCycle) * stride * 0.7;
  figure.leftLeg.rotation.x = legSwing;
  figure.rightLeg.rotation.x = -legSwing;
  figure.upperBody.rotation.x = -view.pitch * 0.5 + (isSprinting ? 0.15 : 0);
  figure.body.position.y = Math.abs(Math.cos(player.walkCycle)) * 0.05 * stride;

  const { reloadSeconds } = WEAPONS[player.currentWeapon];
  const reloadDip = player.reloadTimer > 0 ? Math.sin((player.reloadTimer / reloadSeconds) * Math.PI) * 0.6 : 0;
  figure.leftArm.rotation.x = LEFT_ARM_PITCH + reloadDip;
  if (gun) gun.rotation.x = -reloadDip * 0.5;
}

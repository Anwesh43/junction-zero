// The player's 3D model and the gun in their hands. The legs and the upper body are animated
// separately: the legs run in the direction of travel while the upper body keeps aiming.
// A box figure is shown until the animated hero model has loaded, and stays if that fails.
//   Euler ('YXZ' order)          https://threejs.org/docs/pages/Euler.html
//   Object3D.getWorldPosition    https://threejs.org/docs/pages/Object3D.html
import * as THREE from 'three';
import { soundEffects } from '../audio/soundEffects.js';
import { createAnimatedRig } from '../assets/animatedRig.js';
import { clamp, smoothingFactor, vec3 } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createBoxFigure, enableShadowCasting } from '../graphics/boxFigure.js';
import { matteMaterial } from '../graphics/materials.js';
import { view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { createGun } from '../weapons/gunModel.js';
import { WEAPONS } from '../weapons/weaponCatalog.js';

const PLAYER_HEIGHT = 1.8;
const WRIST_TO_PALM = 0.09;
const LEFT_ARM_PITCH = -1.35;

// Metres per second that the feet cover in each clip at normal playback speed.
const WALK_CLIP_SPEED = 1.45;
const RUN_CLIP_SPEED = 5.07;
const RUN_ABOVE_SPEED = 2.6;
const MIN_MOVING_SPEED = 0.4;
const LEG_TURN_RATE = 14;
// The aiming stance stands sideways, turned to the right. The legs can turn this far to either
// side of it; for directions beyond that they step backwards instead.
const LEG_COMFORT_ANGLE = -0.35;
const LEG_MAX_TWIST = 1.66;
const SPRINT_LEAN = 0.2;

// Metres above the lowest point of the toes. While running they do not come down all the way.
const FOOT_LIFTED = 0.2;
const FOOT_DOWN = 0.09;

const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

const figure = createPlayerFigure();
let rig = null; // set once the hero model has loaded
let handBone = null;
let spineBone = null;
let aimingSpine = null; // rotation of the spine in the aiming stance, relative to the figure
let legAngle = 0; // direction of the legs relative to the view; positive is left
let torsoLean = 0;
let gun = null;
let feet = []; // toe bones, with the state needed to hear them land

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

/** Replaces the box figure by the animated hero. Call once the models have loaded. */
export function upgradePlayerModel() {
  rig = createAnimatedRig('player', PLAYER_HEIGHT);
  if (!rig) return;
  figure.body.visible = false;
  figure.root.add(rig.root);
  handBone = rig.model.getObjectByName('mixamorigRightHand');
  spineBone = rig.model.getObjectByName('mixamorigSpine');
  // 'Aim' only moves the upper body and the other clips only the legs, so they play side by side.
  rig.actions.Aim.play();
  rig.play('Idle', 0);
  rig.mixer.update(0);
  figure.root.updateMatrixWorld(true);
  aimingSpine = figure.root.getWorldQuaternion(new THREE.Quaternion()).invert()
    .multiply(spineBone.getWorldQuaternion(new THREE.Quaternion()));
  feet = ['mixamorigLeftToeBase', 'mixamorigRightToeBase'].map((name) => ({
    bone: rig.model.getObjectByName(name),
    lowest: Infinity, // learned while playing
    isLifted: false,
  }));
  equipGunModel();
}

export const getMuzzlePosition = () => gun.userData.muzzle.getWorldPosition(vec3());

/** Puts the model where the player is, facing the way the player looks. */
export function placePlayerModel() {
  figure.root.position.copy(player.position);
  figure.root.rotation.y = view.yaw + Math.PI; // the model faces +z, the camera looks along -z
}

/**
 * Animates the model for the distance it really moved, so the feet also stop at a wall.
 * @param {THREE.Vector3} movement horizontal metres per second
 */
export function animatePlayerModel(dt, movement, isSprinting) {
  if (rig) {
    animateLegs(dt, movement);
    rig.mixer.update(dt);
    holdTorsoSteady(dt, isSprinting);
    holdGunInHand();
    if (dt > 0) updateFootsteps(isSprinting);
  } else {
    animateBoxFigure(movement.length(), isSprinting);
  }
}

/** Plays a step at the moment a foot really comes down. */
function updateFootsteps(isSprinting) {
  for (const foot of feet) {
    const height = foot.bone.getWorldPosition(vec3()).y - figure.root.position.y;
    foot.lowest = Math.min(foot.lowest, height);
    if (height > foot.lowest + FOOT_LIFTED) {
      foot.isLifted = true;
    } else if (foot.isLifted && player.isGrounded && height < foot.lowest + FOOT_DOWN) {
      foot.isLifted = false;
      soundEffects.footstep(isSprinting);
    }
  }
}

/** Shortest way round from one angle to another. */
const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Picks a clip and plays it at the speed, and in the direction, in which the player moves. */
function animateLegs(dt, movement) {
  const speed = movement.length();
  const isMoving = speed > MIN_MOVING_SPEED;
  let targetAngle = 0;
  let stepDirection = 1;
  if (isMoving) {
    targetAngle = angleBetween(figure.root.rotation.y, Math.atan2(movement.x, movement.z));
    if (Math.abs(angleBetween(LEG_COMFORT_ANGLE, targetAngle)) > LEG_MAX_TWIST) {
      targetAngle = angleBetween(Math.PI, targetAngle);
      stepDirection = -1;
    }
  }
  legAngle += angleBetween(legAngle, targetAngle) * smoothingFactor(LEG_TURN_RATE, dt);
  rig.root.rotation.y = legAngle;

  if (!player.isGrounded) {
    rig.play('Jump', 0.12);
  } else if (!isMoving) {
    rig.play('Idle', 0.18);
  } else {
    const isRunning = speed > RUN_ABOVE_SPEED;
    rig.play(isRunning ? 'Run' : 'Walk', 0.15);
    // Feet that move backwards as fast as the body moves forwards stand still on the road.
    const clipSpeed = isRunning ? RUN_CLIP_SPEED : WALK_CLIP_SPEED;
    rig.currentAction.timeScale = stepDirection * clamp(speed / clipSpeed, 0.4, 2);
  }
}

/** Turns the spine back to the aiming stance, whatever the hips below it are doing. */
function holdTorsoSteady(dt, isSprinting) {
  const { currentAction } = rig;
  const isStepping = currentAction === rig.actions.Run || currentAction === rig.actions.Walk;
  const stepPhase = isStepping ? (currentAction.time / currentAction.getClip().duration) * Math.PI * 2 : 0;
  const breath = Math.sin(performance.now() / 700) * 0.012;
  torsoLean += ((isSprinting ? SPRINT_LEAN : isStepping ? 0.06 : 0) - torsoLean) * smoothingFactor(8, dt);

  const sway = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      torsoLean + breath + (isStepping ? Math.sin(stepPhase * 2) * 0.025 : 0), // two steps per cycle
      isStepping ? Math.sin(stepPhase) * 0.06 : 0,
      isStepping ? Math.cos(stepPhase) * 0.03 : 0,
    ),
  );
  const hips = spineBone.parent;
  figure.root.updateMatrixWorld(true);
  spineBone.quaternion
    .copy(hips.getWorldQuaternion(new THREE.Quaternion()).invert())
    .multiply(figure.root.getWorldQuaternion(new THREE.Quaternion()))
    .multiply(sway)
    .multiply(aimingSpine);
}

/** The gun sits in the hand but always points where the camera aims. */
function holdGunInHand() {
  if (!handBone || !gun) return;
  figure.root.updateMatrixWorld(true);
  // The bone starts at the wrist and points along its own +y axis, towards the fingers.
  const palmDirection = vec3(0, 1, 0).applyQuaternion(handBone.getWorldQuaternion(new THREE.Quaternion()));
  handBone.getWorldPosition(gun.position).addScaledVector(palmDirection, WRIST_TO_PALM);
  gun.quaternion.setFromEuler(new THREE.Euler(view.pitch, view.yaw, 0, 'YXZ')).multiply(HALF_TURN);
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

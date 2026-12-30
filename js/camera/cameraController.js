// The three ways the camera moves: following the player, circling on the menu and
// looking down on the player after death.
//   PerspectiveCamera https://threejs.org/docs/pages/PerspectiveCamera.html
//   Euler             https://threejs.org/docs/pages/Euler.html
import * as THREE from 'three';
import { centreSunOn } from '../core/lighting.js';
import { lerp, smoothingFactor, vec3 } from '../core/math.js';
import { camera, DEFAULT_FOV } from '../core/renderer.js';
import { centreSkyOnCamera } from '../core/sky.js';
import { rayToWorld } from '../physics/raycast.js';
import { game, view } from '../state/gameState.js';
import { isSprintKeyHeld } from '../state/inputState.js';
import { player } from '../state/playerState.js';

const FOLLOW_DISTANCE = 4.6;
const MIN_FOLLOW_DISTANCE = 0.8;
const WALL_MARGIN = 0.4;
const SHOULDER_HEIGHT = 1.75;
const SHOULDER_OFFSET = -0.75; // along the camera's right axis
const MIN_CAMERA_HEIGHT = 0.35;
const SPRINT_FOV = 74;
const SPRINT_FOV_SPEED = 7;
const SHADOW_STEP = 2;

let followDistance = FOLLOW_DISTANCE;

/** Puts the camera behind the player, closer when a wall is in the way. */
function followPlayer(dt) {
  // 'YXZ' turns left/right first and then up/down, which keeps the horizon level.
  camera.quaternion.setFromEuler(new THREE.Euler(view.pitch, view.yaw, 0, 'YXZ'));
  const backward = vec3(0, 0, 1).applyQuaternion(camera.quaternion);
  const right = vec3(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
  const pivot = player.position
    .clone()
    .add(vec3(0, SHOULDER_HEIGHT, 0))
    .addScaledVector(right, SHOULDER_OFFSET);

  const maxProbe = FOLLOW_DISTANCE + WALL_MARGIN;
  const wallDistance = rayToWorld(pivot, backward, maxProbe);
  const wantedDistance =
    wallDistance < maxProbe ? Math.max(MIN_FOLLOW_DISTANCE, wallDistance - WALL_MARGIN) : FOLLOW_DISTANCE;
  // Jump closer at once, so walls are never shown from the inside, but move back out smoothly.
  followDistance =
    wantedDistance < followDistance
      ? wantedDistance
      : lerp(followDistance, wantedDistance, smoothingFactor(5, dt));

  camera.position.copy(pivot).addScaledVector(backward, followDistance);
  camera.position.y = Math.max(MIN_CAMERA_HEIGHT, camera.position.y);
}

/** Shake grows with the square of the trauma: small hits barely show, big ones do. */
function applyShake(dt) {
  game.cameraTrauma = Math.max(0, game.cameraTrauma - dt * 1.6);
  const strength = game.cameraTrauma ** 2;
  if (strength <= 0) return;
  const time = game.time * 40;
  camera.position.x += Math.sin(time * 1.3) * strength * 0.25;
  camera.position.y += Math.sin(time * 1.7 + 1) * strength * 0.2;
  camera.rotateZ(Math.sin(time * 1.1 + 2) * strength * 0.03);
}

/** Widens the view while sprinting, for a sense of speed. */
function updateFieldOfView(dt) {
  const isSprinting = isSprintKeyHeld() && player.velocity.length() > SPRINT_FOV_SPEED;
  camera.fov = lerp(camera.fov, isSprinting ? SPRINT_FOV : DEFAULT_FOV, smoothingFactor(6, dt));
  camera.updateProjectionMatrix(); // needed after every change of fov or aspect
}

export function updateFollowCamera(dt) {
  followPlayer(dt);
  applyShake(dt);
  updateFieldOfView(dt);
  centreSkyOnCamera();
  // The shadow area follows in steps; moving it continuously would make shadow edges shimmer.
  const snap = (value) => Math.round(value / SHADOW_STEP) * SHADOW_STEP;
  centreSunOn(snap(player.position.x), snap(player.position.z));
}

/** Slow swing around the junction behind the title screen. */
export function updateMenuCamera() {
  const angle = game.time * 0.05;
  camera.position.set(Math.sin(angle) * 16, 6.5, 14 + Math.cos(angle) * 6);
  camera.lookAt(0, 3.5, -10);
  centreSkyOnCamera();
  centreSunOn(0, 0);
}

/** Rises slowly above the fallen player. */
export function updateDeathCamera(dt) {
  camera.position.y = lerp(camera.position.y, player.position.y + 9, dt * 0.6);
  camera.lookAt(player.position.x, 0, player.position.z);
}

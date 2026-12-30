// Animates zombies: walking, attacking, flashing when hit and falling over.
//   AnimationAction.timeScale https://threejs.org/docs/pages/AnimationAction.html
import { clamp } from '../core/math.js';
import { hangPropUpright } from './handProps.js';
import { STANDARD_ZOMBIE_HEIGHT, ZOMBIE_TYPES } from './zombieTypes.js';

const TURN_SPEED = 8;
const RUN_CLIP_ABOVE_SPEED = 3.2;
const RED_GLOW_FROM_TIER = 3;
const DEATH_CLIP_SECONDS = 1.7; // longer death clips are sped up, so the body lies still before it sinks

// The body lies on the road for a while, then sinks into it and is removed.
const SINK_AFTER_SECONDS = 2.2;
const RIG_DEATH = { sinkSpeed: 0.6, removeAfterSeconds: 3.6 };
const FIGURE_DEATH = { sinkSpeed: 0.8, removeAfterSeconds: 3.4, fallSeconds: 0.45 };

/** Seconds that the attack movement lasts. */
export const getAttackDuration = (zombie) => (zombie.rig ? ZOMBIE_TYPES[zombie.type].attackSeconds : FIGURE_ATTACK_SECONDS);
const FIGURE_ATTACK_SECONDS = 0.35;

/** Turns smoothly towards the walking direction and plays the matching animation. */
export function animateLivingZombie(zombie, { speed, direction }, dt) {
  const targetAngle = Math.atan2(direction.x, direction.z);
  const difference = targetAngle - zombie.facingAngle;
  const shortestTurn = Math.atan2(Math.sin(difference), Math.cos(difference)); // never the long way round
  zombie.facingAngle += shortestTurn * Math.min(1, dt * TURN_SPEED);
  zombie.root.position.copy(zombie.position);
  zombie.root.rotation.set(0, zombie.facingAngle, 0);

  if (zombie.rig) animateRig(zombie, speed, dt);
  else animateFigure(zombie, speed, dt);
}

/** Playback speed at which a clip lasts the given time; never slower than normal. */
const fitClip = (action, seconds) => Math.max(1, action.getClip().duration / seconds);

/** Matches the steps to the walking speed. Larger zombies take longer steps. */
function setStrideSpeed(zombie, clipSpeed, speed, slowest, fastest) {
  const size = zombie.height / (ZOMBIE_TYPES[zombie.type].height ?? STANDARD_ZOMBIE_HEIGHT);
  zombie.rig.currentAction.timeScale = clamp(speed / (clipSpeed * size), slowest, fastest);
}

/** Plays a clip, or 'Idle' when the model does not have it (the dog has other clips). */
function playFirstAvailable(rig, clipNames, fadeSeconds) {
  rig.play(clipNames.find((name) => rig.actions[name]) ?? 'Idle', fadeSeconds);
}

function animateRig(zombie, speed, dt) {
  const { rig } = zombie;
  const { walkClipSpeed, runClipSpeed } = ZOMBIE_TYPES[zombie.type];
  if (zombie.attackAnimationTimer > 0) {
    zombie.attackAnimationTimer -= dt;
    playFirstAvailable(rig, ['Punch', 'Attack'], 0.1);
    rig.currentAction.timeScale = fitClip(rig.currentAction, getAttackDuration(zombie));
  } else if (speed < 0.1) {
    playFirstAvailable(rig, ['Idle_Attack'], 0.25);
  } else if (speed > RUN_CLIP_ABOVE_SPEED) {
    rig.play('Run', 0.25);
    setStrideSpeed(zombie, runClipSpeed, speed, 0.7, 1.8);
  } else {
    rig.play('Walk', 0.25);
    setStrideSpeed(zombie, walkClipSpeed, speed, 0.7, 2.3);
  }
  rig.mixer.update(dt);
  hangPropUpright(rig);

  // `emissive` is light that a material gives off by itself.
  const isFlashing = zombie.hitFlashTimer > 0;
  if (isFlashing) zombie.hitFlashTimer -= dt;
  const restingGlow = zombie.tier >= RED_GLOW_FROM_TIER ? 0x300000 : 0;
  for (const material of rig.materials) {
    material.emissive.setHex(isFlashing ? 0xffffff : restingGlow);
    material.emissiveIntensity = zombie.hitFlashTimer > 0 ? 0.7 : 1;
  }
}

function animateFigure(zombie, speed, dt) {
  const { leftLeg, rightLeg, upperBody, leftArm, rightArm, head } = zombie.figure;
  const isRunner = zombie.type === 'runner';
  zombie.strideCycle += dt * speed * (isRunner ? 2.4 : 2.0);
  const cycle = zombie.strideCycle;

  leftLeg.rotation.x = Math.sin(cycle) * 0.6;
  rightLeg.rotation.x = -Math.sin(cycle) * 0.6;
  upperBody.rotation.x = (isRunner ? 0.45 : 0.22) + Math.sin(cycle * 0.5) * 0.05;
  upperBody.rotation.z = Math.sin(cycle * 0.5) * 0.08;
  head.rotation.z = Math.sin(cycle * 0.7) * 0.2;

  const isAttacking = zombie.attackAnimationTimer > 0;
  const swing = isAttacking ? Math.sin((zombie.attackAnimationTimer / FIGURE_ATTACK_SECONDS) * Math.PI) * 0.6 : 0;
  zombie.attackAnimationTimer -= dt;
  leftArm.rotation.x = -1.35 + Math.sin(cycle + 1) * 0.15 - swing;
  rightArm.rotation.x = -1.25 + Math.sin(cycle) * 0.15 - swing;

  const [skin, shirt] = zombie.flashMaterials;
  if (zombie.hitFlashTimer > 0) {
    zombie.hitFlashTimer -= dt;
    for (const material of [skin, shirt]) {
      material.emissive.setHex(0xffffff);
      material.emissiveIntensity = 0.6;
    }
  } else {
    skin.emissive.setHex(zombie.tier >= RED_GLOW_FROM_TIER ? 0x200000 : 0);
    shirt.emissive.setHex(0);
  }
}

/** Plays the death animation. Returns true when the body can be removed. */
export function animateDeadZombie(zombie, dt) {
  const { rig, root } = zombie;
  if (rig && zombie.timeSinceDeath === 0) {
    rig.play('Death', 0.1, true);
    rig.currentAction.timeScale = fitClip(rig.currentAction, DEATH_CLIP_SECONDS);
  }
  zombie.timeSinceDeath += dt;

  if (rig) {
    rig.mixer.update(dt);
  } else {
    const progress = Math.min(1, zombie.timeSinceDeath / FIGURE_DEATH.fallSeconds);
    root.rotation.set(0, 0, 0);
    root.rotateY(zombie.fallAngle);
    root.rotateX(progress * (Math.PI / 2) * 0.98);
  }

  const { sinkSpeed, removeAfterSeconds } = rig ? RIG_DEATH : FIGURE_DEATH;
  const sinkTime = zombie.timeSinceDeath - SINK_AFTER_SECONDS;
  if (sinkTime > 0) root.position.y = -sinkTime * sinkSpeed * zombie.scale;
  return zombie.timeSinceDeath > removeAfterSeconds;
}

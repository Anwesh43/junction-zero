// Creates and removes zombies.
//   Color    https://threejs.org/docs/pages/Color.html
//   How to dispose of objects https://threejs.org/manual/#en/how-to-dispose-of-objects
import * as THREE from 'three';
import { createAnimatedRig } from '../assets/animatedRig.js';
import { pickRandom, randomBetween, vec3 } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createBoxFigure, zombieFaceGeometry } from '../graphics/boxFigure.js';
import { matteMaterial } from '../graphics/materials.js';
import { zombies } from '../state/entities.js';
import { game } from '../state/gameState.js';
import { attachHandProp } from './handProps.js';
import { getLevelModifiers, STANDARD_ZOMBIE_HEIGHT, ZOMBIE_TYPES } from './zombieTypes.js';

const SKIN_COLORS = [0x7d8f6a, 0x8a8f78, 0x6f7d5c, 0x9a9a7e, 0x6a6e5a];
const SHIRT_COLORS = [0xd8b4c4, 0x2e4f8a, 0x8a2c2c, 0xd6d0c0, 0x3f6d4a, 0xa0662c, 0x6a4a7a, 0x30302e, 0xc2b280];
const TROUSER_COLORS = [0x2b2d33, 0x3d3a36, 0x55524a, 0x1f2a40, 0x6b5a45];
const EYE_MATERIALS_BY_TIER = [0xffe066, 0xff9a2a, 0xff3020, 0xc040ff, 0x40ffd0].map(
  (color) => new THREE.MeshBasicMaterial({ color }),
);
const HIGHEST_TIER = 4;
const HIGHEST_TIER_TINT = new THREE.Color(0.75, 0.45, 0.4); // darker and redder

/** The animated model, or null when it did not load. */
function createRigBody(type, scale, tier) {
  const height = (ZOMBIE_TYPES[type].height ?? STANDARD_ZOMBIE_HEIGHT) * scale;
  const rig = createAnimatedRig(ZOMBIE_TYPES[type].model, height);
  if (!rig) return null;

  const tint = new THREE.Color(1, 1, 1).lerp(HIGHEST_TIER_TINT, tier / HIGHEST_TIER);
  for (const material of rig.materials) material.color.multiply(tint);
  attachHandProp(rig, type);
  rig.play(type === 'runner' ? 'Run' : 'Walk', 0);
  rig.mixer.update(randomBetween(0, 1.5)); // start at a random point, so a group is not in step
  return { rig, figure: null, root: rig.root, height, flashMaterials: rig.materials };
}

/** Fallback body made of boxes. */
function createFigureBody(type, scale, tier) {
  const skin = matteMaterial(pickRandom(SKIN_COLORS));
  skin.color.offsetHSL(0, 0, -0.05 * tier);
  const shirt = matteMaterial(pickRandom(SHIRT_COLORS));
  shirt.color.multiplyScalar(0.75);
  const figure = createBoxFigure(skin, shirt, matteMaterial(pickRandom(TROUSER_COLORS)));

  figure.head.add(
    new THREE.Mesh(zombieFaceGeometry.eyes, EYE_MATERIALS_BY_TIER[tier]),
    new THREE.Mesh(zombieFaceGeometry.jaw, matteMaterial(0x3a1515)),
  );
  const wound = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.02), matteMaterial(0x5a0e0e));
  wound.position.set(randomBetween(-0.12, 0.12), randomBetween(0.2, 0.55), 0.18);
  figure.torso.add(wound);

  shapeFigure(figure, type, tier);
  figure.root.scale.setScalar(scale);
  return {
    rig: null,
    figure,
    root: figure.root,
    height: STANDARD_ZOMBIE_HEIGHT * scale,
    flashMaterials: [skin, shirt],
  };
}

/** Makes brutes bulky, runners thin and high-tier zombies broader. */
function shapeFigure({ torso, leftArm, rightArm }, type, tier) {
  if (type === 'brute' || type === 'giant') {
    torso.scale.set(1.35, 1.1, 1.3);
    for (const arm of [leftArm, rightArm]) arm.scale.set(1.5, 1.15, 1.5);
    leftArm.position.x = -0.52;
    rightArm.position.x = 0.52;
  }
  if (type === 'runner') {
    torso.scale.set(0.85, 1, 0.85);
  } else if (tier >= 2) {
    torso.scale.x *= 1.12;
    for (const arm of [leftArm, rightArm]) arm.scale.x *= 1.2;
  }
}

/**
 * Creates a zombie with the strength of the current level.
 * @param {'walker'|'runner'|'brute'|'constable'|'vendor'|'dog'|'giant'} type
 */
export function spawnZombie(type, x, z) {
  const stats = ZOMBIE_TYPES[type];
  const modifiers = getLevelModifiers(game.level);
  const { tier } = modifiers;
  const scale = stats.scale * modifiers.scale * randomBetween(0.94, 1.06);

  const body = createRigBody(type, scale, tier) ?? createFigureBody(type, scale, tier);
  body.root.position.set(x, 0, z);
  scene.add(body.root);

  const lateGameBonus = game.level >= 8 && type !== 'giant' ? 1.15 : 1;
  const zombie = {
    type,
    tier,
    ...body, // rig, figure, root, height, flashMaterials
    scale,
    radius: stats.radius * modifiers.scale,

    health: stats.health * modifiers.health * lateGameBonus,
    speed: stats.speed * modifiers.speed * randomBetween(0.9, 1.1),
    damage: stats.damage * modifiers.damage,
    points: stats.points,

    position: vec3(x, 0, z),
    /** Velocity from being shot; fades quickly. */
    knockback: vec3(),
    facingAngle: 0,
    /** Seconds spent making no progress. Triggers a sidestep. */
    stuckTime: 0,

    attackCooldown: randomBetween(0.3, 1),
    attackAnimationTimer: 0,
    /** Seconds of reduced speed after being shot. */
    staggerTimer: 0,
    hitFlashTimer: 0,
    /** Swings the limbs of the fallback figure. */
    strideCycle: body.figure ? randomBetween(0, 6) : 0,
    groanTimer: randomBetween(1, 6),
    /** Which way to sidestep around obstacles: 1 or -1. */
    sidestepDirection: Math.random() < 0.5 ? 1 : -1,

    isDead: false,
    timeSinceDeath: 0,
    /** Direction in which the fallback figure falls over. */
    fallAngle: 0,
  };
  zombies.push(zombie);
  return zombie;
}

/** Takes a zombie off the street and frees the materials it owns. */
export function removeZombie(zombie) {
  scene.remove(zombie.root);
  zombie.rig?.mixer.stopAllAction();
  for (const material of zombie.flashMaterials) material.dispose();
  zombies.splice(zombies.indexOf(zombie), 1);
}

// The metro viaduct above the east road, with one span collapsed into a walkable ramp.
import * as THREE from 'three';
import { loadedModels } from '../assets/modelLoader.js';
import { createStaticProp } from '../assets/staticProp.js';
import { randomBetween } from '../core/math.js';
import { matteMaterial, materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { groundHeight } from '../physics/ground.js';
import { addBox, addGroup, addMesh, world } from './worldGroup.js';

const DECK_HEIGHT = 10;
const DECK_WIDTH = 8.5;
const PARAPET_SIDES = [-4.1, 4.1];
const PIER_POSITIONS = [36, 54, 72, 90];

// The fallen span
const RAMP_LENGTH = 17;
const RAMP_CENTRE_X = 21.5;
const RAMP_TILT = Math.atan2(DECK_HEIGHT - 0.2, RAMP_LENGTH - 2) * 0.92;

// The deck model, scaled to 1 m long, is 0.317 m wide. Its road surface is 0.092 m above its
// underside, between two parapets.
const DECK_MODEL_WIDTH = 0.317;
const DECK_MODEL_SURFACE = 0.0923;
const DECK_THICKNESS_SCALE = 20;
/** Spans between the piers: [start x, end x]. The first one ends in mid-air, where the span fell. */
const STANDING_SPANS = [[30, 54], [54, 72], [72, 90], [90, 108]];

/** The parts made of simple shapes, which upgradeMetroViaduct() replaces. */
const simpleViaduct = addGroup(0, 0);
const simpleOptions = { parent: simpleViaduct };
const fallenChunks = [];

function buildStandingDeck() {
  for (const x of PIER_POSITIONS) {
    addBox(2.2, DECK_HEIGHT, 2.2, materials.concrete, x, DECK_HEIGHT / 2, 0, simpleOptions);
    addBox(3.2, 1.2, 6, materials.concrete, x, DECK_HEIGHT - 0.4, 0, simpleOptions);
    addCollider(x, 0, 1.3, 1.3, 0, DECK_HEIGHT);
  }
  addBox(72, 1.6, DECK_WIDTH, materials.concrete, 66, DECK_HEIGHT + 0.6, 0, simpleOptions);
  for (const z of PARAPET_SIDES) {
    addBox(72, 1.1, 0.35, materials.darkConcrete, 66, DECK_HEIGHT + 1.9, z, simpleOptions);
  }
}

/**
 * The fallen span has no collider, because it can be walked on. BRIDGE_RAMP in
 * physics/ground.js describes its surface: change both together.
 */
function buildCollapsedSpan() {
  const centreY = DECK_HEIGHT / 2 - 0.4;
  const slab = addBox(RAMP_LENGTH, 1.6, DECK_WIDTH, materials.concrete, RAMP_CENTRE_X, centreY, 0, simpleOptions);
  slab.rotation.z = RAMP_TILT;
  for (const z of PARAPET_SIDES) {
    const parapet = addBox(
      RAMP_LENGTH, 1.1, 0.35, materials.darkConcrete, RAMP_CENTRE_X, centreY + 1.1, z, simpleOptions,
    );
    parapet.rotation.z = RAMP_TILT;
  }
}

function buildRebarAndRubble() {
  const rebarMaterial = matteMaterial(0x5a3a28, { metalness: 0.4 });
  for (let i = 0; i < 12; i++) {
    const rod = addMesh(
      new THREE.CylinderGeometry(0.04, 0.04, randomBetween(1.5, 3.5), 4),
      rebarMaterial,
      29.5 + randomBetween(-0.3, 0.3),
      DECK_HEIGHT + randomBetween(-0.3, 0.8),
      randomBetween(-4, 4),
    );
    rod.rotation.z = randomBetween(-1.2, -0.4);
    rod.rotation.x = randomBetween(-0.4, 0.4);
  }
  for (let i = 0; i < 14; i++) {
    const size = randomBetween(0.6, 1.8);
    const chunk = addMesh(
      new THREE.DodecahedronGeometry(size, 0),
      materials.concrete,
      randomBetween(12, 31),
      size * 0.4,
      randomBetween(-6, 6),
    );
    chunk.rotation.set(randomBetween(0, 3), randomBetween(0, 3), randomBetween(0, 3));
    fallenChunks.push({ chunk, size });
  }
}

export function buildMetroViaduct() {
  buildStandingDeck();
  buildCollapsedSpan();
  buildRebarAndRubble();
}

/** A piece of the deck model, stretched to a length. Its origin is the middle of its underside. */
function createDeckSpan(length) {
  const span = createStaticProp('metroDeck', { length: 1, axis: 'x' });
  span?.scale.set(length, DECK_THICKNESS_SCALE, DECK_WIDTH / DECK_MODEL_WIDTH);
  return span;
}

function placeDeckModels() {
  for (const [startX, endX] of STANDING_SPANS) {
    const span = createDeckSpan(endX - startX);
    span.position.set((startX + endX) / 2, DECK_HEIGHT - 0.15, 0);
    world.add(span);
  }
  // Lower the fallen span along its own "up", so that its road surface is where people walk.
  const ramp = createDeckSpan(RAMP_LENGTH);
  const depth = DECK_MODEL_SURFACE * DECK_THICKNESS_SCALE;
  const surfaceY = groundHeight(RAMP_CENTRE_X, 0);
  ramp.position.set(RAMP_CENTRE_X + Math.sin(RAMP_TILT) * depth, surfaceY - Math.cos(RAMP_TILT) * depth, 0);
  ramp.rotation.z = RAMP_TILT;
  world.add(ramp);
}

function placePierModels() {
  for (const x of PIER_POSITIONS) {
    const pier = createStaticProp('metroPier', { height: DECK_HEIGHT, axis: 'z' });
    pier.position.x = x;
    world.add(pier);
  }
}

function replaceFallenChunks() {
  for (const { chunk, size } of fallenChunks) {
    const model = createStaticProp('concreteChunk', { length: size * 2 });
    if (!model) return;
    model.position.set(chunk.position.x, 0, chunk.position.z);
    model.rotation.set(randomBetween(-0.35, 0.35), randomBetween(0, 6), randomBetween(-0.35, 0.35));
    world.add(model);
    chunk.removeFromParent();
  }
}

/** Replaces the simple shapes by the loaded models. */
export function upgradeMetroViaduct() {
  replaceFallenChunks();
  if (!loadedModels.metroDeck || !loadedModels.metroPier) return;
  simpleViaduct.removeFromParent();
  placeDeckModels();
  placePierModels();
}

// The metro viaduct above the east road, with one span collapsed into a walkable ramp.
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { matteMaterial, materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addBox, addMesh } from './worldGroup.js';

const DECK_HEIGHT = 10;
const DECK_WIDTH = 8.5;
const PARAPET_SIDES = [-4.1, 4.1];

function buildStandingDeck() {
  for (const x of [36, 54, 72, 90]) {
    addBox(2.2, DECK_HEIGHT, 2.2, materials.concrete, x, DECK_HEIGHT / 2, 0);
    addBox(3.2, 1.2, 6, materials.concrete, x, DECK_HEIGHT - 0.4, 0);
    addCollider(x, 0, 1.3, 1.3, 0, DECK_HEIGHT);
  }
  addBox(72, 1.6, DECK_WIDTH, materials.concrete, 66, DECK_HEIGHT + 0.6, 0);
  for (const z of PARAPET_SIDES) addBox(72, 1.1, 0.35, materials.darkConcrete, 66, DECK_HEIGHT + 1.9, z);
}

/**
 * The fallen span has no collider, because it can be walked on. BRIDGE_RAMP in
 * physics/ground.js describes its surface: change both together.
 */
function buildCollapsedSpan() {
  const length = 17;
  const tilt = Math.atan2(DECK_HEIGHT - 0.2, length - 2) * 0.92;
  const centreX = 21.5;
  const centreY = DECK_HEIGHT / 2 - 0.4;

  addBox(length, 1.6, DECK_WIDTH, materials.concrete, centreX, centreY, 0).rotation.z = tilt;
  for (const z of PARAPET_SIDES) {
    addBox(length, 1.1, 0.35, materials.darkConcrete, centreX, centreY + 1.1, z).rotation.z = tilt;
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
  }
}

export function buildMetroViaduct() {
  buildStandingDeck();
  buildCollapsedSpan();
  buildRebarAndRubble();
}

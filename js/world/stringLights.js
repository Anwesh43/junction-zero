// Ropes across the roads with round glass bulbs hanging from them on cords.
// All bulbs together need only a few draw calls: every part is one instanced mesh.
//   InstancedMesh https://threejs.org/docs/pages/InstancedMesh.html
//   TubeGeometry  https://threejs.org/docs/pages/TubeGeometry.html
import * as THREE from 'three';
import { seededBetween, seededRandom, vec3 } from '../core/math.js';
import { glowTexture } from '../graphics/decalTextures.js';
import { matteMaterial } from '../graphics/materials.js';
import { createHangingCurve } from './hangingCurve.js';
import { addMesh, world } from './worldGroup.js';

const BULB_SPACING = 1.25; // metres
const BULB_RADIUS = 0.17;
const SOCKET_HEIGHT = 0.17;
const CORD_LENGTHS = [0.2, 0.95];
const BROKEN_BULB_CHANCE = 0.12;
const LIT_FILAMENT = new THREE.Color(0xffe0a0).multiplyScalar(1.6);
const BROKEN_FILAMENT = new THREE.Color(0x1c1815);

/** Start, end and sag of each rope. Both ends are on the wall of a building. */
const ROPES = [
  [vec3(-16, 7.4, -17), vec3(16, 7.4, -17), 1.1],
  [vec3(-16, 7.6, -16), vec3(16, 7, 16), 1.5],
  [vec3(-17, 7.2, -16), vec3(-17, 7.2, 16), 1.1],
  [vec3(17, 7, -16), vec3(17, 7, 16), 1.1],
  [vec3(-39, 7.6, -16), vec3(-39, 7.6, 16), 1.3],
];

const ropeMaterial = matteMaterial(0x8a6540);
const socketMaterial = matteMaterial(0x23211f, { metalness: 0.6, roughness: 0.4 });
const glassMaterial = new THREE.MeshStandardMaterial({
  color: 0xffdca8, emissive: 0xff9a40, emissiveIntensity: 0.25, roughness: 0.08,
  transparent: true, opacity: 0.32, depthWrite: false,
});
const filamentMaterial = new THREE.MeshBasicMaterial({ fog: false });

/** Hangs the rope and returns where its bulbs are: { top, cordLength, isBroken }. */
function addRope([start, end, sag]) {
  const curve = new THREE.CatmullRomCurve3(createHangingCurve(start, end, sag));
  addMesh(new THREE.TubeGeometry(curve, 40, 0.028, 5), ropeMaterial);

  const count = Math.floor(curve.getLength() / BULB_SPACING);
  return Array.from({ length: count - 1 }, (_, i) => ({
    top: curve.getPointAt((i + 1) / count),
    cordLength: seededBetween(...CORD_LENGTHS),
    isBroken: seededRandom() < BROKEN_BULB_CHANCE,
  }));
}

/** One mesh that repeats a shape at every bulb, `drop(bulb)` metres below the rope. */
function addParts(bulbs, geometry, material, drop, height = () => 1) {
  const parts = new THREE.InstancedMesh(geometry, material, bulbs.length);
  const matrix = new THREE.Matrix4();
  bulbs.forEach((bulb, i) => {
    matrix.makeScale(1, height(bulb), 1).setPosition(bulb.top.x, bulb.top.y - drop(bulb), bulb.top.z);
    parts.setMatrixAt(i, matrix);
  });
  world.add(parts);
  return parts;
}

function addGlow(bulbs, drop) {
  const positions = bulbs.flatMap((bulb) => [bulb.top.x, bulb.top.y - drop(bulb), bulb.top.z]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  world.add(new THREE.Points(geometry, new THREE.PointsMaterial({
    map: glowTexture, color: 0xff9a48, size: 1.5, opacity: 0.6, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  })));
}

export function buildStringLights() {
  const bulbs = ROPES.flatMap(addRope);
  const toBulb = ({ cordLength }) => cordLength + SOCKET_HEIGHT + BULB_RADIUS * 0.9;

  addParts(bulbs, new THREE.CylinderGeometry(0.018, 0.018, 1, 5), ropeMaterial,
    ({ cordLength }) => cordLength / 2, ({ cordLength }) => cordLength);
  addParts(bulbs, new THREE.CylinderGeometry(0.055, 0.07, SOCKET_HEIGHT, 8), socketMaterial,
    ({ cordLength }) => cordLength + SOCKET_HEIGHT / 2);
  const filaments = addParts(bulbs, new THREE.SphereGeometry(0.06, 8, 6).scale(1, 1.5, 1), filamentMaterial, toBulb);
  bulbs.forEach(({ isBroken }, i) => filaments.setColorAt(i, isBroken ? BROKEN_FILAMENT : LIT_FILAMENT));
  addParts(bulbs, new THREE.SphereGeometry(BULB_RADIUS, 14, 10), glassMaterial, toBulb);
  addGlow(bulbs.filter(({ isBroken }) => !isBroken), toBulb);
}

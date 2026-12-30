// Strings of coloured festival flags across the roads.
//   Custom BufferGeometry https://threejs.org/manual/#en/custom-buffergeometry
import * as THREE from 'three';
import { seededRandom, vec3 } from '../core/math.js';
import { createHangingCurve, createLine } from './hangingCurve.js';
import { world } from './worldGroup.js';

const FLAG_COLORS = [0x9a4fd0, 0xe6c229, 0xe46aa0, 0xe0702a, 0x3f8fd8].map((hex) =>
  new THREE.Color(hex).multiplyScalar(0.8),
);
const FLAG_LENGTH = 0.55;
const MISSING_FLAG_CHANCE = 0.18;

/** All flags of a string are triangles in one geometry, coloured per vertex. */
function addBunting(start, end, sag) {
  const points = createHangingCurve(start, end, sag, 40);
  const positions = [];
  const colors = [];
  for (let i = 0; i < points.length - 1; i++) {
    if (seededRandom() < MISSING_FLAG_CHANCE) continue;
    const left = points[i];
    const right = points[i + 1];
    const tip = left.clone().lerp(right, 0.5);
    tip.y -= FLAG_LENGTH;
    positions.push(...left.toArray(), ...right.toArray(), ...tip.toArray());
    const color = FLAG_COLORS[i % FLAG_COLORS.length].toArray();
    colors.push(...color, ...color, ...color); // one colour per corner
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const flags = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  flags.castShadow = true;
  world.add(flags, createLine(points, new THREE.LineBasicMaterial({ color: 0x222222 })));
}

export function buildBunting() {
  addBunting(vec3(-13, 6.6, -17), vec3(13, 6.6, -17), 1.0);
  addBunting(vec3(-12.4, 5.6, -12.4), vec3(12.4, 5.6, 12.4), 1.6);
  addBunting(vec3(-17, 6.4, -13), vec3(-17, 6.4, 13), 1.0);
  addBunting(vec3(17, 6.2, -13), vec3(17, 6.2, 13), 1.0);
  addBunting(vec3(-40, 7, -13), vec3(-40, 7, 13), 1.3);
}

// The buildings around the junction. They need no colliders: see buildWalkways() in ground.js.
//   BoxGeometry https://threejs.org/docs/pages/BoxGeometry.html
import * as THREE from 'three';
import { seededBetween, seededRandom } from '../core/math.js';
import { tileBoxUvs } from '../graphics/boxUv.js';
import { facadeMaterials, matteMaterial, materials } from '../graphics/materials.js';
import { addBox, addMesh } from './worldGroup.js';

const SHOP_FLOOR_HEIGHT = 4.2;

// Footprint (west/east/north/south edges), height and facade colour of every building.
const BUILDINGS = [
  // North-west: billboard tower and neighbours
  { west: -40, east: -16, north: -40, south: -16, height: 24, facade: 'white' },
  { west: -64, east: -42, north: -32, south: -16, height: 10, facade: 'orange' },
  { west: -96, east: -66, north: -30, south: -16, height: 15, facade: 'grey' },
  { west: -36, east: -16, north: -68, south: -42, height: 16, facade: 'beige' },
  { west: -34, east: -16, north: -100, south: -70, height: 11, facade: 'pink' },
  // North-east: phone store on the corner, glass tower behind it
  { west: 16, east: 34, north: -34, south: -16, height: 13, facade: 'blue' },
  { west: 16, east: 32, north: -60, south: -36, height: 20, facade: 'glass' },
  { west: 16, east: 34, north: -100, south: -62, height: 9, facade: 'white' },
  { west: 36, east: 60, north: -30, south: -16, height: 11, facade: 'grey' },
  { west: 62, east: 100, north: -28, south: -16, height: 15, facade: 'beige' },
  // South-east
  { west: 16, east: 32, north: 16, south: 38, height: 8, facade: 'white' },
  { west: 34, east: 60, north: 16, south: 30, height: 12, facade: 'pink' },
  { west: 62, east: 100, north: 16, south: 32, height: 7, facade: 'grey' },
  { west: 16, east: 30, north: 40, south: 100, height: 10, facade: 'beige' },
  // South-west
  { west: -34, east: -16, north: 16, south: 36, height: 9, facade: 'grey' },
  { west: -62, east: -36, north: 16, south: 30, height: 13, facade: 'white' },
  { west: -100, east: -64, north: 16, south: 28, height: 8, facade: 'orange' },
  { west: -30, east: -16, north: 38, south: 100, height: 12, facade: 'blue' },
];

/** Shuttered shops at street level, floors with windows above, a ledge and maybe a water tank. */
function addBuilding({ west, east, north, south, height, facade }) {
  const width = east - west;
  const depth = south - north;
  const centreX = (west + east) / 2;
  const centreZ = (north + south) / 2;

  const shopFloor = tileBoxUvs(
    new THREE.BoxGeometry(width, SHOP_FLOOR_HEIGHT, depth), width, SHOP_FLOOR_HEIGHT, depth, 16, 8.4,
  );
  addMesh(shopFloor, materials.shopShutters, centreX, SHOP_FLOOR_HEIGHT / 2, centreZ);

  const upperHeight = height - SHOP_FLOOR_HEIGHT;
  const upperFloors = tileBoxUvs(new THREE.BoxGeometry(width, upperHeight, depth), width, upperHeight, depth, 16, 14);
  const wall = facadeMaterials[facade];
  const { roof } = materials;
  addMesh(upperFloors, [wall, wall, roof, roof, wall, wall], centreX, SHOP_FLOOR_HEIGHT + upperHeight / 2, centreZ);
  addBox(width + 0.6, 0.35, depth + 0.6, materials.darkConcrete, centreX, SHOP_FLOOR_HEIGHT, centreZ);

  const hasWaterTank = seededRandom() < 0.7;
  if (hasWaterTank) {
    const x = centreX + seededBetween(-width / 4, width / 4);
    const z = centreZ + seededBetween(-depth / 4, depth / 4);
    addMesh(new THREE.CylinderGeometry(0.8, 0.8, 1.4, 10), matteMaterial(0x2b2b2b), x, height + 0.7, z);
  }
}

/** Hangs a flat sign just in front of a wall. It faces south unless rotated. */
function addWallSign(width, height, material, x, y, z, { rotationY = 0, receiveShadow = false } = {}) {
  const sign = addMesh(new THREE.PlaneGeometry(width, height), material, x, y, z, { castShadow: false, receiveShadow });
  sign.rotation.y = rotationY;
}

function addBillboardTowerDetails() {
  addWallSign(22, 15, materials.billboard, -28, 14, -15.9, { receiveShadow: true });
  addWallSign(22, 15, materials.billboard, -15.9, 14, -28, { rotationY: Math.PI / 2, receiveShadow: true });
  addBox(2.5, 1.5, 3, materials.darkConcrete, -20, 0.75, -15.2); // entrance steps
}

function addPhoneStoreDetails() {
  addWallSign(18, 2.2, materials.shopSign, 25, 4.9, -15.85);
  addWallSign(18, 2.2, materials.shopSign, 15.85, 4.9, -25, { rotationY: -Math.PI / 2 });
  addBox(18.6, 0.4, 18.6, matteMaterial(0x1f3f9c), 25, 6.1, -25); // blue band around the building
}

function addGlassTowerScreen() {
  addWallSign(12, 6.5, materials.emergencyScreen, 24, 12, -35.9);
}

export function buildBuildings() {
  BUILDINGS.forEach(addBuilding);
  addBillboardTowerDetails();
  addPhoneStoreDetails();
  addGlassTowerScreen();
}

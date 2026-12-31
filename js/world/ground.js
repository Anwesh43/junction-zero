// Road surface, raised walkways and everything painted on the road.
//   PlaneGeometry          https://threejs.org/docs/pages/PlaneGeometry.html
//   Material.polygonOffset https://threejs.org/docs/pages/Material.html
import * as THREE from 'three';
import { ROAD_HALF_WIDTH, WALKWAY_HEIGHT, WALKWAY_OUTER_EDGE } from '../core/constants.js';
import { createSkyReflection } from '../core/sky.js';
import { randomBetween } from '../core/math.js';
import { tileBoxUvs } from '../graphics/boxUv.js';
import { bloodPoolTextures, roadNameTexture, zebraCrossingTexture } from '../graphics/decalTextures.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { addMesh } from './worldGroup.js';

const GROUND_SIZE = 260;
const ROAD_TILE_SIZE = 8; // metres covered by one road texture tile

function buildRoad() {
  const geometry = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
  geometry.rotateX(-Math.PI / 2); // planes are created upright; lay it flat
  const uv = geometry.attributes.uv;
  const tileCount = GROUND_SIZE / ROAD_TILE_SIZE;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tileCount, uv.getY(i) * tileCount);
  materials.road.envMap = createSkyReflection();
  materials.road.envMapIntensity = 1.1;
  addMesh(geometry, materials.road, 0, 0, 0, { castShadow: false });
}

/** One raised walkway slab in each of the four corners between the roads. */
function buildWalkways() {
  const size = 110;
  const centre = ROAD_HALF_WIDTH + size / 2;
  const blockHalfSize = 60;
  const blockCentre = WALKWAY_OUTER_EDGE + blockHalfSize;
  const { curb, paver } = materials;
  const sideMaterials = [curb, curb, paver, curb, curb, curb]; // paving on the top face only

  for (const signX of [-1, 1]) {
    for (const signZ of [-1, 1]) {
      const geometry = tileBoxUvs(
        new THREE.BoxGeometry(size, WALKWAY_HEIGHT, size), size, WALKWAY_HEIGHT, size, 4,
      );
      addMesh(geometry, sideMaterials, signX * centre, WALKWAY_HEIGHT / 2, signZ * centre, { castShadow: false });
      // One big invisible block behind the walkway keeps everyone on the street, so the
      // buildings need no colliders of their own.
      addCollider(signX * blockCentre, signZ * blockCentre, blockHalfSize, blockHalfSize, 0, 9);
    }
  }
}

/** Lays a flat, transparent picture on the ground. */
function addDecal(texture, width, depth, x, z, rotation, y = 0.02) {
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    // Pulls the decal towards the camera in the depth test, so it does not flicker with the road.
    polygonOffset: true,
    polygonOffsetFactor: -2,
    roughness: 0.9,
  });
  const decal = addMesh(new THREE.PlaneGeometry(width, depth), material, x, y, z, { castShadow: false });
  decal.rotation.set(-Math.PI / 2, 0, rotation);
}

function paintRoad() {
  addDecal(roadNameTexture, 9, 2.2, 6, -17, -Math.PI / 2 + 0.25);

  const crossings = [
    { x: 0, z: -12.8, rotation: 0 },
    { x: 0, z: 12.8, rotation: 0 },
    { x: 12.8, z: 0, rotation: Math.PI / 2 },
    { x: -12.8, z: 0, rotation: Math.PI / 2 },
  ];
  for (const { x, z, rotation } of crossings) addDecal(zebraCrossingTexture, 20, 3.2, x, z, rotation);

  for (let i = 0; i < 9; i++) {
    const spreadX = i % 2 ? 1 : 4; // every other stain may land far down the side roads
    addDecal(
      bloodPoolTextures[0],
      randomBetween(1.5, 3.5),
      randomBetween(1.5, 3.5),
      randomBetween(-9, 9) * spreadX,
      randomBetween(-30, 10),
      randomBetween(0, 6),
      0.025,
    );
  }
}

export function buildGround() {
  buildRoad();
  buildWalkways();
  paintRoad();
}

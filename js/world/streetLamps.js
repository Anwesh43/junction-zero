// Street lamps. Every lamp shows a glowing bulb, a beam in the mist and a pool of light on the
// ground. Real light is expensive, so only the lamps nearest to the view have it:
// effects/streetLampEffects.js moves a few lights from lamp to lamp.
//   SpotLight https://threejs.org/docs/pages/SpotLight.html
//   Sprite    https://threejs.org/docs/pages/Sprite.html
import * as THREE from 'three';
import { randomBetween, vec3 } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { glowTexture, lampBeamTexture } from '../graphics/decalTextures.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { createHangingCurve, createLine } from './hangingCurve.js';
import { addBox, addMesh, world } from './worldGroup.js';

const POLE_HEIGHT = 8;
const ARM_LENGTH = 3.6;
const BULB_HEIGHT = 7.65;
const LAMP_COLOR = 0xffb469;
const BEAM_COLOR = 0xff9440; // redder, because the blue air behind it is added to it
const POOL_SIZE = 13; // metres
const LAMPS_WITH_LIGHT = matchMedia('(pointer: coarse)').matches ? 2 : 4; // phones and tablets, others

const LAMP_POSITIONS = [
  // Around the junction
  [11.7, -19.5], [-11.7, -29], [-18, 11.7], [18, 11.7], [-20, -11.7], [11.7, 19],
  // Further down the roads
  [11.7, -42], [-11.7, -55], [-37, 11.7], [38, -11.7], [44, 11.7], [-46, -11.7], [-62, 11.7],
];
const FLICKERING_LAMP = 1; // a loose contact
// Lights the middle of the junction, on a cable between two buildings.
const HANGING_LAMP = { x: 0, z: 0, from: [-16, 10, -16], to: [16, 7.8, 16], sag: 0.9 };

/** Every lamp: { x, z (of the bulb), bulb, beam, pool, isFlickering, seed }. */
export const streetLamps = [];

/** The real lights that are shared by all lamps. */
export const lampLights = Array.from({ length: LAMPS_WITH_LIGHT }, () => {
  const light = new THREE.SpotLight(LAMP_COLOR, 0, 28, 1.15, 0.85, 1.3);
  scene.add(light, light.target);
  return light;
});

export function setLampLightsOn(isOn) {
  for (const light of lampLights) light.visible = isOn;
}

const createGlowMaterial = (Material, map, color) =>
  new Material({ map, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

const poolGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** Light painted on the ground, for sources without a real light. */
export function addLightPool(x, z, size, color, opacity) {
  const material = createGlowMaterial(THREE.MeshBasicMaterial, glowTexture, color);
  material.opacity = opacity;
  const pool = addMesh(poolGeometry, material, x, 0.21, z, { castShadow: false, receiveShadow: false });
  pool.scale.setScalar(size);
  return pool;
}

function addStreetLamp([poleX, poleZ], index) {
  addMesh(new THREE.CylinderGeometry(0.08, 0.15, POLE_HEIGHT, 8), materials.metal, poleX, POLE_HEIGHT / 2, poleZ);
  addCollider(poleX, poleZ, 0.2, 0.2, 0, POLE_HEIGHT);

  // The arm reaches over the road that the lamp stands at.
  const isBesideNorthSouthRoad = Math.abs(poleZ) > Math.abs(poleX);
  const directionX = isBesideNorthSouthRoad ? -Math.sign(poleX) : 0;
  const directionZ = isBesideNorthSouthRoad ? 0 : -Math.sign(poleZ);
  const arm = addBox(0.09, 0.09, ARM_LENGTH, materials.metal,
    poleX + (directionX * ARM_LENGTH) / 2, POLE_HEIGHT - 0.1, poleZ + (directionZ * ARM_LENGTH) / 2);
  const x = poleX + directionX * ARM_LENGTH;
  const z = poleZ + directionZ * ARM_LENGTH;
  arm.rotation.y = Math.atan2(directionX, directionZ);
  addLampHead(x, z, { isFlickering: index === FLICKERING_LAMP });
}

/** The shining part: shade, bulb, beam and light on the ground. */
function addLampHead(x, z, { isFlickering = false } = {}) {
  addMesh(new THREE.ConeGeometry(0.42, 0.34, 12, 1, true), materials.lampShade, x, BULB_HEIGHT + 0.17, z);

  const bulb = addMesh(
    new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0, fog: false }),
    x, BULB_HEIGHT, z, { castShadow: false, receiveShadow: false },
  );
  const beam = new THREE.Sprite(createGlowMaterial(THREE.SpriteMaterial, lampBeamTexture, BEAM_COLOR));
  beam.center.set(0.5, 0.875); // the bulb in the picture
  beam.position.set(x, BULB_HEIGHT, z);
  beam.scale.set(8.7, 8.7, 1);
  world.add(beam);

  const pool = addLightPool(x, z, POOL_SIZE, LAMP_COLOR, 0);
  streetLamps.push({ x, z, bulb, beam, pool, isFlickering, seed: randomBetween(0, 50) });
}

export const LAMP_BULB_HEIGHT = BULB_HEIGHT;

export function buildStreetLamps() {
  LAMP_POSITIONS.forEach(addStreetLamp);

  const { x, z, from, to, sag } = HANGING_LAMP;
  const cable = createHangingCurve(vec3(...from), vec3(...to), sag);
  world.add(createLine(cable, new THREE.LineBasicMaterial({ color: 0x111111 })));
  addLampHead(x, z);
}

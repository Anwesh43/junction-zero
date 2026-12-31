// The shared material library. Reusing a material is cheaper than creating one per mesh.
//   MeshStandardMaterial https://threejs.org/docs/pages/MeshStandardMaterial.html
import * as THREE from 'three';
import {
  billboardTexture,
  directionSignTexture,
  emergencyScreenTexture,
  shopSignTexture,
} from './signTextures.js';
import { concreteTexture, createFacadeTexture, paverTexture, puddleTexture, shutterTexture } from './surfaceTextures.js';

/** A matte, non-metallic material. `options` overrides any MeshStandardMaterial setting. */
export const matteMaterial = (color, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...options });

const texturedMaterial = (map, roughness, options = {}) =>
  new THREE.MeshStandardMaterial({ map, roughness, ...options });

export const materials = {
  // Ground and buildings
  // Wet: the puddle picture makes it smooth in places. world/ground.js adds the reflected sky.
  road: texturedMaterial(concreteTexture, 1, {
    color: 0x80848e, roughnessMap: puddleTexture, aoMap: puddleTexture,
  }),
  paver: texturedMaterial(paverTexture, 0.95),
  curb: matteMaterial(0x9a958b),
  roof: matteMaterial(0x5b5650),
  concrete: matteMaterial(0xb2ada3),
  darkConcrete: matteMaterial(0x7f7a72),
  shopShutters: texturedMaterial(shutterTexture, 0.9),

  // Signs and lights
  billboard: texturedMaterial(billboardTexture, 0.85),
  shopSign: texturedMaterial(shopSignTexture, 0.7, { emissive: 0x0a1430 }),
  directionSign: texturedMaterial(directionSignTexture, 0.6),
  emergencyScreen: new THREE.MeshStandardMaterial({
    map: emergencyScreenTexture,
    emissive: 0xffffff,
    emissiveMap: emergencyScreenTexture,
    emissiveIntensity: 0.35,
  }),
  signBox: matteMaterial(0x2a2a2a),
  lampShade: matteMaterial(0x24262b, { metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide }),
  signalOff: matteMaterial(0x1d1b19),
  signalRed: new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2010, emissiveIntensity: 1.5 }),

  // Vehicles
  autoGreen: matteMaterial(0x1f7a3a, { roughness: 0.6 }),
  autoYellow: matteMaterial(0xe0b41c, { roughness: 0.6 }),
  carWhite: matteMaterial(0xe6e3dc, { roughness: 0.45 }),
  carRed: matteMaterial(0xb3262a, { roughness: 0.45 }),
  carGrey: matteMaterial(0x8d9196, { roughness: 0.45 }),
  busBlue: matteMaterial(0x2f57a6, { roughness: 0.6 }),
  busWhite: matteMaterial(0xdedbd2, { roughness: 0.6 }),
  darkGlass: matteMaterial(0x16191c, { roughness: 0.25, metalness: 0.3 }),
  tyre: matteMaterial(0x161514),
  black: matteMaterial(0x121212),
  burnt: matteMaterial(0x2a2420, { roughness: 1 }),
  burntRust: matteMaterial(0x5a3420, { roughness: 1 }),

  // Street objects
  metal: matteMaterial(0x3a3c3f, { metalness: 0.5, roughness: 0.6 }),
  rust: matteMaterial(0x6b3a22, { roughness: 1 }),
  bark: matteMaterial(0x4a3a2c),
  sandbag: matteMaterial(0x8f7a55),
  roadBlock: matteMaterial(0xc9c3b6),
};

const facadeMaterial = (wallColor, trimColor, options) =>
  texturedMaterial(createFacadeTexture(wallColor, trimColor, options), 0.9);

/** Building fronts by colour name, used by world/buildings.js. */
export const facadeMaterials = {
  white: facadeMaterial('#cfc8bb', '#a9a296'),
  grey: facadeMaterial('#8f8d88', '#6d6b66'),
  beige: facadeMaterial('#b9a78a', '#8e7d62'),
  orange: facadeMaterial('#c4622d', '#8e3f18'),
  blue: facadeMaterial('#7e8ea3', '#5a6678'),
  glass: facadeMaterial('#2a2f33', '#3c444a', { isGlassTower: true }),
  pink: facadeMaterial('#c99a95', '#9c706b'),
};

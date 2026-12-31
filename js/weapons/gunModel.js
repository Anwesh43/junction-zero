// 3D gun models: the glTF model when it has loaded, otherwise a simple gun made of boxes.
// Guns point along their own +z axis.
//   Object3D https://threejs.org/docs/pages/Object3D.html
import * as THREE from 'three';
import { createStaticProp, measureHeight } from '../assets/staticProp.js';
import { enableShadowCasting } from '../graphics/boxFigure.js';
import { matteMaterial } from '../graphics/materials.js';

/** Lengths of the simple guns, in metres. */
const GUN_LENGTHS = { pistol: 0.35, smg: 0.6, shotgun: 0.95, rifle: 0.9, lmg: 1.05 };

/**
 * The glTF guns. `grip` is where the hand holds the gun and `muzzleUp` is the height of the
 * barrel. Both are measured from the middle of the model, as a fraction of the gun's length.
 */
const GUN_MODELS = {
  pistol: { length: 0.32, grip: { along: -0.33, up: -0.08 }, muzzleUp: 0.25 },
  smg: { length: 0.66, grip: { along: -0.09, up: -0.07 }, muzzleUp: 0.11 },
  shotgun: { length: 1.0, grip: { along: -0.2, up: 0.02 }, muzzleUp: 0.08 },
  rifle: { length: 0.95, grip: { along: -0.18, up: -0.06 }, muzzleUp: 0.055 },
  lmg: { length: 1.15, grip: { along: -0.2, up: -0.06 }, muzzleUp: 0.04 },
};

const gunMetal = matteMaterial(0x262626, { metalness: 0.6, roughness: 0.45 });
const gunWood = matteMaterial(0x5a3a22);
const lmgAmmoBox = matteMaterial(0x4b5320);

/** An invisible marker at the end of the barrel, where flashes and tracers start. */
function attachMuzzle(gun, y, z) {
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, y, z);
  gun.add(muzzle);
  gun.userData.muzzle = muzzle;
}

/** The loaded model, moved so that the hand's position is at its grip. */
function createModelGun(weaponId) {
  const { length, grip, muzzleUp } = GUN_MODELS[weaponId];
  const model = createStaticProp(weaponId, { length, axis: 'z', flip: true }); // the models point along -z
  if (!model) return null;

  const gun = new THREE.Group();
  model.position.set(0, -measureHeight(model) / 2 - grip.up * length, -grip.along * length);
  gun.add(model);
  attachMuzzle(gun, (muzzleUp - grip.up) * length, (0.5 - grip.along) * length);
  return gun;
}

function createBoxGun(weaponId, length) {
  const isLmg = weaponId === 'lmg';
  const isShotgun = weaponId === 'shotgun';
  const gun = new THREE.Group();
  const addPart = (geometry, material, x, y, z) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    gun.add(part);
    return part;
  };

  addPart(new THREE.BoxGeometry(0.09, 0.13, length * 0.55), gunMetal, 0, 0, length * 0.2); // body
  const barrelGeometry = new THREE.CylinderGeometry(isShotgun ? 0.035 : 0.022, 0.025, length * 0.55, 6);
  addPart(barrelGeometry, gunMetal, 0, 0.03, length * 0.6).rotation.x = Math.PI / 2;
  addPart(new THREE.BoxGeometry(0.07, 0.16, 0.07), gunMetal, 0, -0.12, 0.02).rotation.x = 0.3; // grip

  if (weaponId !== 'pistol') {
    addPart(new THREE.BoxGeometry(0.07, 0.12, 0.3), isShotgun ? gunWood : gunMetal, 0, -0.02, -0.18); // stock
    if (isLmg) addPart(new THREE.BoxGeometry(0.06, 0.16, 0.2), lmgAmmoBox, 0.06, -0.15, length * 0.25);
    else addPart(new THREE.BoxGeometry(0.06, 0.2, 0.08), gunMetal, 0, -0.15, length * 0.25); // magazine
  }
  attachMuzzle(gun, 0.03, length * 0.88);
  enableShadowCasting(gun);
  return gun;
}

/** Creates a gun. Its muzzle marker is available as `gun.userData.muzzle`. */
export function createGun(weaponId) {
  const length = GUN_LENGTHS[weaponId];
  return createModelGun(weaponId) ?? createBoxGun(weaponId, length);
}

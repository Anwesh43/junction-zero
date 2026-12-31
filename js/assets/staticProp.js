// Copies of models that do not move: vehicles, guns and street clutter.
//   Object3D.clone / traverse https://threejs.org/docs/pages/Object3D.html
import * as THREE from 'three';
import { loadedModels } from './modelLoader.js';

/**
 * Copies a model, then turns, resizes and centres it. The result sits on y = 0, centred on x and z.
 * @param {string} modelKey key of MODEL_FILES in modelLoader.js
 * @param {object} options
 * @param {number} [options.length] wanted size of the longest horizontal side, in metres
 * @param {number} [options.height] wanted height; used when no length is given
 * @param {'x'|'z'} [options.axis] axis that the longest horizontal side should follow
 * @param {boolean} [options.flip] turn it half round, for a model whose front is at the wrong end
 * @returns {THREE.Group|null} null when the model did not load
 */
export function createStaticProp(modelKey, { length, height, axis = 'x', flip = false } = {}) {
  const source = loadedModels[modelKey];
  if (!source) return null;

  const model = source.scene.clone(true);
  const pivot = new THREE.Group();
  pivot.add(model);

  const measure = () => {
    pivot.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(model);
  };

  // 1. Turn it if its long side lies along the wrong axis.
  let size = measure().getSize(new THREE.Vector3());
  const longAxis = size.x >= size.z ? 'x' : 'z';
  if (longAxis !== axis) model.rotation.y = Math.PI / 2;

  if (flip) model.rotation.y += Math.PI;

  // 2. Resize it.
  size = measure().getSize(new THREE.Vector3());
  if (length) model.scale.multiplyScalar(length / Math.max(size.x, size.z));
  else if (height) model.scale.multiplyScalar(height / size.y);

  // 3. Centre it and put it on the ground.
  const bounds = measure();
  const centre = bounds.getCenter(new THREE.Vector3());
  model.position.x -= centre.x;
  model.position.z -= centre.z;
  model.position.y -= bounds.min.y;

  model.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });
  return pivot;
}

/**
 * The single mesh of a one-mesh model, for drawing many copies with an InstancedMesh.
 * @returns {THREE.Mesh|null} the loaded original, so do not change it; null when it did not load
 */
export function getSourceMesh(modelKey) {
  return loadedModels[modelKey]?.scene.getObjectByProperty('isMesh', true) ?? null;
}

/** Height of an object in metres, including its children. */
export const measureHeight = (object) => new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3()).y;

/** Multiplies a prop's colours by a tint. It gets its own materials, so other copies are unaffected. */
export function tintProp(prop, tintColor) {
  const tint = new THREE.Color(tintColor);
  prop.traverse((object) => {
    if (!object.isMesh) return;
    object.material = object.material.clone();
    object.material.color.multiply(tint);
  });
}

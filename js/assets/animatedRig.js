// Independent, animated copies of a character model.
//   Animation system overview https://threejs.org/manual/#en/animation-system
//   SkeletonUtils             https://threejs.org/docs/pages/module-SkeletonUtils.html
//   AnimationMixer            https://threejs.org/docs/pages/AnimationMixer.html
//   AnimationAction           https://threejs.org/docs/pages/AnimationAction.html
import * as THREE from 'three';
import { clone as cloneWithSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { loadedModels } from './modelLoader.js';

/**
 * @param {string} modelKey key of MODEL_FILES in modelLoader.js
 * @param {number} targetHeight height in metres
 * @returns {object|null} the rig, or null when the model did not load
 */
export function createAnimatedRig(modelKey, targetHeight) {
  const source = loadedModels[modelKey];
  if (!source) return null;

  // A normal clone() would share one skeleton, and every copy would move in lockstep.
  const model = cloneWithSkeleton(source.scene);
  model.scale.setScalar(targetHeight / source.height);
  const root = new THREE.Group();
  root.add(model);

  const materials = [];
  model.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.frustumCulled = false; // the bounds do not follow the animation
    object.material = object.material.clone(); // own material, so each copy can be tinted and flash
    materials.push(object.material);
  });

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of source.animations) actions[clip.name] = mixer.clipAction(clip);

  const rig = {
    root,
    model,
    materials,
    mixer,
    actions,
    currentAction: null,

    /**
     * Cross-fades to an animation clip. Does nothing if it is already playing or does not exist.
     * @param {string} clipName for example 'Walk' or 'Death'
     * @param {number} fadeSeconds
     * @param {boolean} playOnce stop on the last frame instead of looping
     */
    play(clipName, fadeSeconds = 0.2, playOnce = false) {
      const action = actions[clipName];
      if (!action || action === rig.currentAction) return;
      action.reset();
      action.timeScale = 1;
      if (playOnce) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      action.play();
      rig.currentAction?.crossFadeTo(action, fadeSeconds, false);
      rig.currentAction = action;
    },
  };
  return rig;
}

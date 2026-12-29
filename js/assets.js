// Loads the animated character models (glTF) and makes independent copies of them.
// Models: Quaternius "Zombie Apocalypse Kit", CC0 — see assets/CREDITS.txt
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const FILES = {
  player: 'Characters_Shaun_SingleWeapon',
  walker: 'Zombie_Basic',
  runner: 'Zombie_Arm',
  brute:  'Zombie_Chubby',   // also used (scaled up) for the giant
  dog:    'Characters_GermanShepherd',
  // static props (cloned with makeProp)
  car_sports: 'Vehicle_Sports', car_pickup: 'Vehicle_Pickup', truck: 'Vehicle_Truck',
  g_pistol: 'Pistol', g_smg: 'SMG', g_shotgun: 'Shotgun', g_rifle: 'Rifle',
  cone: 'TrafficCone_1', barrier: 'TrafficBarrier_1', trash1: 'TrashBag_1', trash2: 'TrashBag_2', tyres: 'Wheels_Stack',
};
export const models = {};    // key -> { scene, clips, height }

// Load every model once. Missing files are skipped; the game falls back to box people.
export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  const keys = Object.keys(FILES); let done = 0;
  await Promise.all(keys.map(async (k) => {
    try {
      const gltf = await loader.loadAsync(`assets/${FILES[k]}.gltf`);
      gltf.scene.updateMatrixWorld(true);
      const height = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y || 1.8;
      models[k] = { scene: gltf.scene, clips: gltf.animations, height };
    } catch (e) { console.warn('Model failed to load:', k, e); }
    onProgress?.(++done / keys.length);
  }));
}

// A "rig" is one independent, animated copy of a model scaled to `targetHeight` metres.
export function makeRig(key, targetHeight) {
  const m = models[key]; if (!m) return null;
  const inner = cloneSkinned(m.scene);          // own skeleton, so copies animate separately
  inner.scale.setScalar(targetHeight / m.height);
  const root = new THREE.Group(); root.add(inner);
  const mats = [];
  inner.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.frustumCulled = false;   // skinned bounds don't follow animation
      o.material = o.material.clone();                // per-copy material: tint + hit flash
      mats.push(o.material);
    }
  });
  const mixer = new THREE.AnimationMixer(inner);
  const actions = {}; for (const c of m.clips) actions[c.name] = mixer.clipAction(c);
  let current = null;
  function play(name, fade = 0.2, once = false) {
    const a = actions[name]; if (!a) return null;
    if (a === current) return a;
    a.reset(); a.timeScale = 1;
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    a.play(); if (current) current.crossFadeTo(a, fade, false);
    current = a; return a;
  }
  return { root, inner, mixer, actions, mats, play, get current() { return current; } };
}

// A static (non-animated) copy of a model, resized and centred so that:
//   - its longest horizontal side lies along `axis` ('x' or 'z'), optionally turned 180° (`flip`)
//   - it is `length` long (or `height` tall), centred on x/z, sitting on y = 0
export function makeProp(key, { length, height, axis = 'x', flip = false } = {}) {
  const m = models[key]; if (!m) return null;
  const obj = m.scene.clone(true);
  const pivot = new THREE.Group(); pivot.add(obj);
  const box = () => { pivot.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); };
  let size = box().getSize(new THREE.Vector3());
  if ((axis === 'x') !== (size.x >= size.z)) obj.rotation.y = Math.PI / 2;
  if (flip) obj.rotation.y += Math.PI;
  size = box().getSize(new THREE.Vector3());
  const s = length ? length / Math.max(size.x, size.z) : height ? height / size.y : 1;
  obj.scale.multiplyScalar(s);
  const b = box(), c = b.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return pivot;
}
// Give a prop its own darkened materials (burnt wrecks, tinted guns).
export function tintProp(obj, color) {
  const c = new THREE.Color(color);
  obj.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiply(c); } });
}

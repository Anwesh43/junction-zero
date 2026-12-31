// Loads every glTF model once, while the menu is showing.
// Models: made with Meshy (.glb), and Quaternius "Zombie Apocalypse Kit", CC0 (.gltf). See assets/CREDITS.txt.
//   GLTFLoader https://threejs.org/docs/pages/GLTFLoader.html
//   Box3       https://threejs.org/docs/pages/Box3.html
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Model key used in the code -> file name in assets/. */
const MODEL_FILES = {
  // Animated characters (copied with createAnimatedRig)
  player: 'Hero.glb',
  techie: 'Zombie_Techie.glb',
  conductor: 'Zombie_Conductor.glb',
  runner: 'Zombie_Runner.glb',
  constable: 'Zombie_Constable.glb',
  vendor: 'Zombie_Vendor.glb',
  dog: 'Characters_GermanShepherd.gltf',
  // Static props (copied with createStaticProp)
  autoRickshaw: 'Vehicle_AutoRickshaw.glb',
  bus: 'Vehicle_Bus.glb',
  kettle: 'Kettle.glb',
  sportsCar: 'Vehicle_Sports.gltf',
  pickupTruck: 'Vehicle_Pickup.gltf',
  truck: 'Vehicle_Truck.gltf',
  pistol: 'Pistol.glb',
  smg: 'SMG.glb',
  shotgun: 'Shotgun.glb',
  rifle: 'Hero_Rifle.glb',
  lmg: 'LMG.glb',
  ammoBox: 'AmmoBox.glb',
  bullet: 'Bullet.glb',
  heart: 'Heart.glb',
  tree: 'Tree.glb',
  rock: 'Rock.glb',
  concreteChunk: 'ConcreteChunk.glb',
  metroPier: 'MetroPier.glb',
  metroDeck: 'MetroDeck.glb',
  trafficCone: 'TrafficCone_1.gltf',
  trafficBarrier: 'TrafficBarrier_1.gltf',
  trashBagSmall: 'TrashBag_1.gltf',
  trashBagLarge: 'TrashBag_2.gltf',
  tyreStack: 'Wheels_Stack.gltf',
};

const FALLBACK_HEIGHT = 1.8;

/** Loaded originals: key -> { scene, animations, height }. Never add these to the scene; copy them. */
export const loadedModels = {};

/**
 * Loads all models in parallel. A file that fails is skipped: the game then uses simple box shapes.
 * @param {(progress: number) => void} [onProgress] called with 0..1 after each file
 */
export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  const keys = Object.keys(MODEL_FILES);
  let finishedCount = 0;

  await Promise.all(
    keys.map(async (key) => {
      try {
        const gltf = await loader.loadAsync(`assets/${MODEL_FILES[key]}`);
        gltf.scene.updateMatrixWorld(true);
        const size = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3());
        loadedModels[key] = { scene: gltf.scene, animations: gltf.animations, height: size.y || FALLBACK_HEIGHT };
      } catch (error) {
        console.warn('Model failed to load:', key, error);
      }
      finishedCount++;
      onProgress?.(finishedCount / keys.length);
    }),
  );
}

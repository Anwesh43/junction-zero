// Loads every glTF model once, while the menu is showing.
// Models: Quaternius "Zombie Apocalypse Kit", CC0. See assets/CREDITS.txt.
//   GLTFLoader https://threejs.org/docs/pages/GLTFLoader.html
//   Box3       https://threejs.org/docs/pages/Box3.html
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Model key used in the code -> file name in assets/ (without the extension). */
const MODEL_FILES = {
  // Animated characters (copied with createAnimatedRig)
  player: 'Characters_Shaun_SingleWeapon',
  walker: 'Zombie_Basic',
  runner: 'Zombie_Arm',
  brute: 'Zombie_Chubby', // also used, scaled up, for the giant
  dog: 'Characters_GermanShepherd',
  // Static props (copied with createStaticProp)
  sportsCar: 'Vehicle_Sports',
  pickupTruck: 'Vehicle_Pickup',
  truck: 'Vehicle_Truck',
  pistol: 'Pistol',
  smg: 'SMG',
  shotgun: 'Shotgun',
  rifle: 'Rifle',
  trafficCone: 'TrafficCone_1',
  trafficBarrier: 'TrafficBarrier_1',
  trashBagSmall: 'TrashBag_1',
  trashBagLarge: 'TrashBag_2',
  tyreStack: 'Wheels_Stack',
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
        const gltf = await loader.loadAsync(`assets/${MODEL_FILES[key]}.gltf`);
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

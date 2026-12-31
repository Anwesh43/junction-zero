// The three objects every three.js app needs: a renderer, a scene and a camera.
//   WebGLRenderer     https://threejs.org/docs/pages/WebGLRenderer.html
//   Scene             https://threejs.org/docs/pages/Scene.html
//   PerspectiveCamera https://threejs.org/docs/pages/PerspectiveCamera.html
import * as THREE from 'three';
import { byId } from './dom.js';

const MAX_PIXEL_RATIO = 1.25; // keeps high-density screens from rendering too many pixels
/** Also the colour of the sky at the horizon. */
export const HAZE_COLOR = 0x38447c;
const HAZE_START = 12;
const HAZE_END = 105;

/** Normal vertical field of view, in degrees. */
export const DEFAULT_FOV = 66;

export const canvas = byId('c');

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; // film-like contrast for bright lights
renderer.toneMappingExposure = 1.0;

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(HAZE_COLOR, HAZE_START, HAZE_END); // zombies emerge from this haze

export const camera = new THREE.PerspectiveCamera(DEFAULT_FOV, innerWidth / innerHeight, 0.1, 500);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// The sky is a huge sphere seen from the inside, coloured per vertex, with a sun disc on it.
//   SphereGeometry https://threejs.org/docs/pages/SphereGeometry.html
//   BufferGeometry https://threejs.org/docs/pages/BufferGeometry.html
import * as THREE from 'three';
import { scene, camera } from './renderer.js';

const SKY_RADIUS = 400;
const OVERHEAD_COLOR = new THREE.Color(0x3c3a3f);
const HORIZON_COLOR = new THREE.Color(0xb98d5e);
const BELOW_HORIZON_COLOR = new THREE.Color(0x6e5640);

/** Colour of the sky at a height from -1 (straight down) to 1 (straight up). */
function skyColorAt(height) {
  const color = HORIZON_COLOR.clone();
  return height > 0
    ? color.lerp(OVERHEAD_COLOR, Math.pow(height, 0.6))
    : color.lerp(BELOW_HORIZON_COLOR, Math.min(1, -height * 4));
}

function createSkyDome() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 32, 16);
  const positions = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const color = skyColorAt(positions.getY(i) / SKY_RADIUS);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const dome = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -10; // draw first, so everything else appears in front of it
  return dome;
}

function createSunDisc() {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(30, 32),
    new THREE.MeshBasicMaterial({ color: 0xffc48a, transparent: true, opacity: 0.55, fog: false, depthWrite: false }),
  );
  disc.position.set(-260, 70, 160);
  disc.lookAt(0, 0, 0);
  return disc;
}

const sky = createSkyDome();
sky.add(createSunDisc());
scene.add(sky);

/** Keeps the dome centred on the camera so its edge can never be reached. */
export function centreSkyOnCamera() {
  sky.position.copy(camera.position);
}

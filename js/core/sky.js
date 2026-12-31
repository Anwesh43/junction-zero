// The sky is a huge sphere seen from the inside, coloured per vertex, with a sun disc and a
// photo of clouds on it.
//   TextureLoader  https://threejs.org/docs/pages/TextureLoader.html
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

/** How visible the clouds are at a height from 0 (horizon) to 1 (overhead). */
function cloudOpacityAt(height) {
  const aboveHaze = THREE.MathUtils.smoothstep(height, 0.02, 0.22); // melt into the haze below
  const belowTop = 1 - THREE.MathUtils.smoothstep(height, 0.8, 0.97); // hide the pinched picture overhead
  return aboveHaze * belowTop;
}

/** The upper half of a slightly smaller sphere with the photo on it. Until it loads, the plain sky shows. */
function createCloudDome() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS * 0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    colors.push(1, 1, 1, cloudOpacityAt(positions.getY(i) / (SKY_RADIUS * 0.98))); // red, green, blue, opacity
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false,
  });
  const dome = new THREE.Mesh(geometry, material);
  dome.renderOrder = -9;
  dome.visible = false;
  new THREE.TextureLoader().load('assets/Sky.jpg', (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    // Twice round the horizon, the second time mirrored, so that there is no seam.
    texture.wrapS = THREE.MirroredRepeatWrapping;
    texture.repeat.x = 2;
    material.map = texture;
    material.needsUpdate = true;
    dome.visible = true;
  });
  return dome;
}

const sky = createSkyDome();
sky.add(createCloudDome());
sky.add(createSunDisc());
scene.add(sky);

/** Keeps the dome centred on the camera so its edge can never be reached. */
export function centreSkyOnCamera() {
  sky.position.copy(camera.position);
}

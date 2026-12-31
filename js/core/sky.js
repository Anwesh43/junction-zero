// The night sky: a huge sphere seen from the inside, coloured per vertex, with stars and a moon.
//   SphereGeometry https://threejs.org/docs/pages/SphereGeometry.html
//   Points         https://threejs.org/docs/pages/Points.html
//   PMREMGenerator https://threejs.org/docs/pages/PMREMGenerator.html
import * as THREE from 'three';
import { randomBetween } from './math.js';
import { camera, HAZE_COLOR, renderer, scene } from './renderer.js';

const SKY_RADIUS = 400;
const OVERHEAD_COLOR = new THREE.Color(0x111946);
const MIDDLE_COLOR = new THREE.Color(0x26367a);
const HORIZON_COLOR = new THREE.Color(HAZE_COLOR); // the street fades into the sky without an edge
const STAR_COUNT = 900;
const MOON_POSITION = [-250, 165, 190];

/** Colour of the sky at a height from -1 (straight down) to 1 (straight up). */
function skyColorAt(height) {
  const color = HORIZON_COLOR.clone();
  if (height <= 0) return color;
  color.lerp(MIDDLE_COLOR, THREE.MathUtils.smoothstep(height, 0.02, 0.3));
  return color.lerp(OVERHEAD_COLOR, THREE.MathUtils.smoothstep(height, 0.2, 0.85));
}

function createSkyDome() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 32, 32);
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

/** Stars of different brightness, fewer of them near the hazy horizon. */
function createStars() {
  const positions = [];
  const colors = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const height = randomBetween(0.08, 1);
    const angle = randomBetween(0, Math.PI * 2);
    const radius = Math.sqrt(1 - height * height);
    positions.push(Math.cos(angle) * radius * 390, height * 390, Math.sin(angle) * radius * 390);
    const brightness = randomBetween(0.15, 1) ** 2 * THREE.MathUtils.smoothstep(height, 0.05, 0.35);
    colors.push(brightness * 0.85, brightness * 0.92, brightness);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true,
    blending: THREE.AdditiveBlending, fog: false, depthWrite: false,
  }));
  stars.renderOrder = -9;
  return stars;
}

function createMoonDisc() {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(11, 40),
    new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false, depthWrite: false }),
  );
  disc.position.set(...MOON_POSITION);
  disc.lookAt(0, 0, 0);
  disc.renderOrder = -8;
  return disc;
}

const sky = createSkyDome();
sky.add(createStars(), createMoonDisc());
scene.add(sky);

/** The sky as wet surfaces mirror it. Made once, so it costs almost nothing while playing. */
export function createSkyReflection() {
  const generator = new THREE.PMREMGenerator(renderer);
  const onlySky = new THREE.Scene();
  onlySky.add(createSkyDome());
  const { texture } = generator.fromScene(onlySky, 0, 1, SKY_RADIUS * 2);
  generator.dispose();
  return texture;
}

/** Keeps the dome centred on the camera so its edge can never be reached. */
export function centreSkyOnCamera() {
  sky.position.copy(camera.position);
}

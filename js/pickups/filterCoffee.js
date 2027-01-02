// South Indian filter coffee: a brass tumbler with foam on top, standing in its dabarah (the wide
// bowl used to cool it). Both are outlines turned around an axis, with an engraved band.
//   LatheGeometry https://threejs.org/docs/pages/LatheGeometry.html
import * as THREE from 'three';
import { randomBetween } from '../core/math.js';
import { createCanvasTexture, drawSpeckles, fillBackground, fillCircle } from '../graphics/canvasTexture.js';

const SEGMENTS = 48;

/** One row of dots, a zigzag, and another row of dots, repeated around the metal. */
function drawEngraving(ctx, width, y) {
  const step = width / 32;
  ctx.fillStyle = ctx.strokeStyle = '#3d2507';
  ctx.lineWidth = 6;
  for (const rowY of [y - 32, y - 18, y + 18, y + 32]) {
    for (let x = step / 4; x < width; x += step / 2) fillCircle(ctx, x, rowY, 4.2);
  }
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) ctx.lineTo(i * step, y + (i % 2 ? 9 : -9));
  ctx.stroke();
}

/** Brushed brass with engraved bands at the given heights (0 = top, 1 = bottom). */
const createBrassTexture = (bands) =>
  createCanvasTexture(1024, 256, (ctx, w, h) => {
    fillBackground(ctx, w, h, '#f3c765');
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,225,150,.09)' : 'rgba(90,50,5,.09)';
      ctx.fillRect(0, Math.random() * h, w, randomBetween(0.5, 2));
    }
    for (const band of bands) drawEngraving(ctx, w, band * h);
  });

const createFoamTexture = () =>
  createCanvasTexture(256, 256, (ctx, w, h) => {
    fillBackground(ctx, w, h, '#cfa673');
    drawSpeckles(ctx, w, h, 5000, ['#dcb98a', '#c2955f', '#e6c99f'], 3);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const radius = randomBetween(1, 3) + (Math.random() < 0.08 ? randomBetween(2, 5) : 0);
      ctx.fillStyle = 'rgba(120,76,34,.5)';
      fillCircle(ctx, x, y, radius + 0.8);
      ctx.fillStyle = '#f0dab4';
      fillCircle(ctx, x - radius * 0.15, y - radius * 0.15, radius * 0.85);
    }
  });

/** Something bright for the metal to mirror: without it polished brass is nearly black at night. */
function createReflection() {
  const texture = createCanvasTexture(256, 128, (ctx, w, h) => {
    const light = ctx.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, '#fff1d0');
    light.addColorStop(0.45, '#c08a4a');
    light.addColorStop(0.56, '#8a5c2c');
    light.addColorStop(1, '#6a4420');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,248,225,.9)'; // windows and lamps give upright streaks
    for (const x of [30, 120, 205]) ctx.fillRect(x, 20, 16, 80);
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

const turn = (outline, material) =>
  new THREE.Mesh(new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), SEGMENTS), material);

/** The engraved wall, and the plain rest: base, rim that curls outwards, and inside. */
function createVessel({ bottom, top, height, rim }, engraved, plain) {
  const inside = top - 0.012;
  const vessel = new THREE.Group();
  vessel.add(
    turn([[bottom, 0.012], [top, height]], engraved),
    turn([[0, 0], [bottom - 0.01, 0], [bottom, 0.012]], plain),
    turn([
      [top, height], [top + rim * 0.35, height + 0.012], [top + rim * 0.8, height + 0.03], [top + rim, height + 0.042],
      [top + rim, height + 0.05], [top + rim * 0.75, height + 0.045], [inside, height + 0.012],
      [bottom - 0.01, 0.02], [0, 0.02],
    ], plain),
  );
  return vessel;
}

function buildFilterCoffee() {
  const envMap = createReflection();
  const metal = { envMap, metalness: 0.8, roughness: 0.28, side: THREE.DoubleSide };
  const createEngraved = (bands) => {
    const map = createBrassTexture(bands);
    return new THREE.MeshStandardMaterial({ ...metal, map, bumpMap: map, bumpScale: 0.6 });
  };
  const plain = new THREE.MeshStandardMaterial({ ...metal, color: 0xe0ac4a });

  const coffee = new THREE.Group();
  const dabarah = createVessel({ bottom: 0.27, top: 0.3, height: 0.25, rim: 0.085 }, createEngraved([0.3, 0.68]), plain);
  const tumbler = createVessel({ bottom: 0.15, top: 0.2, height: 0.42, rim: 0.05 }, createEngraved([0.35]), plain);
  tumbler.position.y = 0.06;
  const foam = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, SEGMENTS, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.12, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.55 }),
  );
  // Seen from above, so lay the picture flat on it.
  const { position, uv } = foam.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) * 2.4 + 0.5, position.getZ(i) * 2.4 + 0.5);
  foam.material.map = foam.material.bumpMap = createFoamTexture();
  foam.material.bumpScale = 2;
  foam.position.y = 0.475;
  coffee.add(dabarah, tumbler, foam);
  return coffee;
}

let original = null;

/** A copy that shares its shapes and materials with all others. */
export function createFilterCoffee() {
  original ??= buildFilterCoffee();
  return original.clone();
}

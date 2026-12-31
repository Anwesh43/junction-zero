// Textures with a transparent background: road paint, blood and smoke.
// A new canvas starts fully transparent, so none of these fill the background first.
import { clamp, lerp, randomBetween } from '../core/math.js';
import { createCanvasTexture, drawSpeckles, fillCircle } from './canvasTexture.js';

export const roadNameTexture = createCanvasTexture(512, 128, (ctx) => {
  ctx.fillStyle = 'rgba(235,235,230,.85)';
  ctx.font = '800 96px "Avenir Next Condensed",sans-serif';
  ctx.fillText('100 Feet Rd', 10, 100);
});

export const zebraCrossingTexture = createCanvasTexture(256, 64, (ctx, w, h) => {
  ctx.fillStyle = 'rgba(230,228,220,.55)';
  for (let x = 0; x < w; x += 32) ctx.fillRect(x + 4, 0, 18, h);
  drawSpeckles(ctx, w, h, 800, ['rgba(0,0,0,.5)'], 4);
});

/** Smooth random values between 0 and 1: a grid of random numbers, blended in between. */
export function createNoise(cells) {
  const grid = Array.from({ length: (cells + 1) ** 2 }, Math.random);
  const smooth = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = Math.min(u, 0.9999) * cells;
    const y = Math.min(v, 0.9999) * cells;
    const column = Math.floor(x);
    const row = Math.floor(y);
    const at = (i, j) => grid[(row + j) * (cells + 1) + column + i];
    const top = lerp(at(0, 0), at(1, 0), smooth(x - column));
    const bottom = lerp(at(0, 1), at(1, 1), smooth(x - column));
    return lerp(top, bottom, smooth(y - row));
  };
}

/** Uneven pool of blood: nearly black where it is deep, redder at its thin edge. */
const createBloodPoolTexture = () =>
  createCanvasTexture(256, 256, (ctx, w, h) => {
    const large = createNoise(4);
    const medium = createNoise(9);
    const fine = createNoise(26);
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = y / h;
        const edge = 0.33 + (large(u, v) - 0.5) * 0.24 + (medium(u, v) - 0.5) * 0.11 + (fine(u, v) - 0.5) * 0.025;
        const depth = edge - Math.hypot(u - 0.5, v - 0.5); // above 0 inside the pool
        const thickness = clamp(depth / 0.1, 0, 1);
        const i = (y * w + x) * 4;
        image.data[i] = lerp(92, 40, thickness);
        image.data[i + 1] = lerp(8, 2, thickness);
        image.data[i + 2] = lerp(6, 3, thickness);
        image.data[i + 3] = clamp(depth / 0.012, 0, 1) * lerp(205, 248, thickness);
      }
    }
    ctx.putImageData(image, 0, 0);
    ctx.fillStyle = 'rgba(84,6,5,.9)';
    for (let i = 0; i < 26; i++) {
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(88, 122);
      fillCircle(ctx, 128 + Math.cos(angle) * distance, 128 + Math.sin(angle) * distance, randomBetween(0.6, 2.6));
    }
  });
export const bloodPoolTextures = [createBloodPoolTexture(), createBloodPoolTexture(), createBloodPoolTexture()];

/** One landed drop: a small blot with a ragged edge and a few specks around it. */
export const bloodDropTexture = createCanvasTexture(64, 64, (ctx) => {
  ctx.fillStyle = 'rgba(66,4,4,.94)';
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const radius = i % 28 === 0 ? 15 : randomBetween(12, 18);
    ctx.lineTo(32 + Math.cos(angle) * radius, 32 + Math.sin(angle) * radius);
  }
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(20, 29);
    fillCircle(ctx, 32 + Math.cos(angle) * distance, 32 + Math.sin(angle) * distance, randomBetween(0.7, 2.2));
  }
});

/** Muzzle flash: a white-hot core with uneven spikes that fade to orange. */
export const flashTexture = createCanvasTexture(128, 128, (ctx) => {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2 + randomBetween(-0.2, 0.2);
    const length = randomBetween(24, 62);
    const width = randomBetween(4, 9);
    const gradient = ctx.createLinearGradient(64, 64, 64 + Math.cos(angle) * length, 64 + Math.sin(angle) * length);
    gradient.addColorStop(0, 'rgba(255,200,120,.8)');
    gradient.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(64 - Math.sin(angle) * width, 64 + Math.cos(angle) * width);
    ctx.lineTo(64 + Math.cos(angle) * length, 64 + Math.sin(angle) * length);
    ctx.lineTo(64 + Math.sin(angle) * width, 64 - Math.cos(angle) * width);
    ctx.fill();
  }
  const core = ctx.createRadialGradient(64, 64, 0, 64, 64, 34);
  core.addColorStop(0, 'rgba(255,250,225,1)');
  core.addColorStop(0.35, 'rgba(255,190,90,.7)');
  core.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 128, 128);
});

/** Lumpy white puff made of many faint blobs. The sprite material gives it its colour. */
export const smokeTexture = createCanvasTexture(128, 128, (ctx) => {
  for (let i = 0; i < 60; i++) {
    const angle = randomBetween(0, Math.PI * 2);
    const distance = Math.sqrt(Math.random()) * 34;
    const x = 64 + Math.cos(angle) * distance;
    const y = 64 + Math.sin(angle) * distance;
    const radius = randomBetween(10, 28);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const brightness = Math.floor(randomBetween(150, 255));
    gradient.addColorStop(0, `rgba(${brightness},${brightness},${brightness},.16)`);
    gradient.addColorStop(1, `rgba(${brightness},${brightness},${brightness},0)`);
    ctx.fillStyle = gradient;
    fillCircle(ctx, x, y, radius);
  }
});

/** Small round dot with a soft edge for sparks and embers. */
export const dotTexture = createCanvasTexture(32, 32, (ctx) => {
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,.9)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
});

/** Soft round patch of light. */
/** A bulb with a halo, and its beam in misty air. The bulb sits an eighth below the top edge. */
export const lampBeamTexture = createCanvasTexture(256, 256, (ctx, w, h) => {
  const x = w / 2;
  const y = h / 8;
  const beam = ctx.createLinearGradient(0, y, 0, h);
  beam.addColorStop(0, 'rgba(255,255,255,.075)');
  beam.addColorStop(0.45, 'rgba(255,255,255,.028)');
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  for (let halfWidth = 8; halfWidth <= 100; halfWidth += 8) { // many narrow beams give a soft edge
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x + halfWidth, h);
    ctx.lineTo(x - halfWidth, h);
    ctx.fill();
  }
  const halo = ctx.createRadialGradient(x, y, 0, x, y, y);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.2, 'rgba(255,255,255,.4)');
  halo.addColorStop(0.5, 'rgba(255,255,255,.1)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
});

export const glowTexture = createCanvasTexture(128, 128, (ctx) => {
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 63);
  gradient.addColorStop(0, 'rgba(255,255,255,.9)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,.4)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,.1)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
});

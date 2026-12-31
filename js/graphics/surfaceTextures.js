// Textures for the big surfaces: road, walkway, building fronts and shop shutters.
import * as THREE from 'three';
import { clamp, pickRandom, randomBetween } from '../core/math.js';
import {
  createCanvasTexture,
  drawCracks,
  drawDripStreaks,
  drawSpeckles,
  drawStains,
  fillBackground,
  strokeLine,
} from './canvasTexture.js';
import { createNoise } from './decalTextures.js';

/** Grey road slabs. One tile covers 8 m, with a seam every 4 m. */
export const concreteTexture = createCanvasTexture(1024, 1024, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#8b867d');
  drawSpeckles(ctx, w, h, 26000, ['#7d786f', '#97928a', '#837d74', '#a09b92', '#6f6a62']);
  drawStains(ctx, w, h, 22, 'rgba(40,32,24,.28)', 120);
  drawStains(ctx, w, h, 10, 'rgba(20,18,16,.45)', 60);

  // Seams between the slabs
  ctx.fillStyle = 'rgba(45,40,35,.75)';
  ctx.fillRect(0, 0, w, 4);
  ctx.fillRect(0, 0, 4, h);
  ctx.fillRect(0, h / 2, w, 3);
  ctx.fillRect(w / 2, 0, 3, h);

  // Tyre tracks
  ctx.strokeStyle = 'rgba(30,26,22,.12)';
  ctx.lineWidth = 26;
  for (let i = 0; i < 4; i++) strokeLine(ctx, randomBetween(0, w), 0, randomBetween(0, w), h);

  drawCracks(ctx, w, h, 14);
});

/**
 * Where the road is wet. Not a picture but two numbers per pixel: red = how much light from the
 * sky the surface scatters (puddles are darker), green = roughness (puddles are smooth).
 */
export const puddleTexture = createCanvasTexture(512, 512, (ctx, w, h) => {
  const large = createNoise(7);
  const medium = createNoise(17);
  const fine = createNoise(60);
  const image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const height = large(u, v) * 0.6 + medium(u, v) * 0.3 + fine(u, v) * 0.1;
      const water = clamp((height - 0.49) / 0.05, 0, 1);
      const i = (y * w + x) * 4;
      image.data[i] = 255 - water * 130;
      image.data[i + 1] = 190 - water * 172 + (1 - water) * fine(u, v) * 40;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
});
puddleTexture.colorSpace = THREE.NoColorSpace; // numbers, not colours
puddleTexture.wrapS = puddleTexture.wrapT = THREE.MirroredRepeatWrapping; // no seam between tiles
puddleTexture.repeat.set(0.25, 0.25); // four times the size of a road tile, so that it repeats less visibly

/** Interlocking walkway bricks. */
export const paverTexture = createCanvasTexture(512, 512, (ctx, w, h) => {
  const brickWidth = 64;
  const brickHeight = 32;
  fillBackground(ctx, w, h, '#6d665d');
  for (let y = 0; y < h; y += brickHeight) {
    const rowOffset = (y / brickHeight) % 2 ? brickWidth / 2 : 0;
    for (let x = 0; x < w; x += brickWidth) {
      ctx.fillStyle = pickRandom(['#8f8679', '#9a8d7c', '#857c71', '#a08470', '#7e776d']);
      ctx.fillRect(x + rowOffset + 1, y + 1, brickWidth - 2, brickHeight - 2);
      // Again on the left, so a brick that crosses the right edge tiles without a seam
      ctx.fillRect(x + rowOffset + 1 - w, y + 1, brickWidth - 2, brickHeight - 2);
    }
  }
  drawSpeckles(ctx, w, h, 5000, ['rgba(0,0,0,.15)', 'rgba(255,255,255,.06)']);
  drawStains(ctx, w, h, 8, 'rgba(30,25,20,.35)', 70);
  drawCracks(ctx, w, h, 6);
});

function drawBoards(ctx, x, y, width) {
  ctx.strokeStyle = '#3e2a17';
  ctx.lineWidth = 4;
  for (let board = 0; board < 4; board++) {
    strokeLine(ctx, x, y + 10 + board * 18, x + width, y + 14 + board * 18);
  }
}

function drawGlassReflection(ctx, x, y, width, height) {
  ctx.fillStyle = 'rgba(200,220,230,.12)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width * 0.6, y);
  ctx.lineTo(x, y + height * 0.7);
  ctx.fill();
}

function drawShatteredGlass(ctx, x, y, width, height) {
  ctx.strokeStyle = 'rgba(220,230,240,.5)';
  ctx.lineWidth = 1;
  const impactX = x + randomBetween(10, width - 10);
  const impactY = y + randomBetween(10, height - 10);
  for (let i = 0; i < 6; i++) {
    strokeLine(ctx, impactX, impactY, impactX + randomBetween(-40, 40), impactY + randomBetween(-40, 40));
  }
}

/** One window that is, at random, broken open, boarded up or still glazed. */
function drawWindow(ctx, x, y, isGlassTower) {
  const width = 80;
  const height = 72;
  const roll = Math.random();
  const isOpen = roll < 0.35;
  const isBoarded = !isOpen && roll < 0.5;

  ctx.fillStyle = 'rgba(0,0,0,.35)'; // recess around the frame
  ctx.fillRect(x - 4, y - 4, width + 8, height + 8);

  if (isGlassTower) ctx.fillStyle = '#1d2328';
  else if (isOpen) ctx.fillStyle = '#0c0b0a';
  else if (isBoarded) ctx.fillStyle = '#6b4a2c';
  else ctx.fillStyle = '#2b3236';
  ctx.fillRect(x, y, width, height);

  if (isBoarded) {
    drawBoards(ctx, x, y, width);
  } else if (!isOpen) {
    drawGlassReflection(ctx, x, y, width, height);
    if (Math.random() < 0.4) drawShatteredGlass(ctx, x, y, width, height);
  } else if (Math.random() < 0.3) {
    ctx.fillStyle = 'rgba(255,120,30,.15)'; // faint fire glow inside
    ctx.fillRect(x, y, width, height);
  }
}

/** A building front with 4 x 4 windows, a trim line under each floor and soot. */
export function createFacadeTexture(wallColor, trimColor, { isGlassTower = false } = {}) {
  const cellSize = 128;
  return createCanvasTexture(512, 512, (ctx, w, h) => {
    fillBackground(ctx, w, h, wallColor);
    drawSpeckles(ctx, w, h, 6000, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.05)']);
    for (let floor = 0; floor < 4; floor++) {
      ctx.fillStyle = trimColor;
      ctx.fillRect(0, floor * cellSize + 118, w, 10);
      for (let bay = 0; bay < 4; bay++) {
        drawWindow(ctx, bay * cellSize + 24, floor * cellSize + 26, isGlassTower);
      }
    }
    drawDripStreaks(ctx, w, h, 14, '20,15,10', 0.45, [4, 22], [100, h]);
    drawStains(ctx, w, h, 6, 'rgba(15,10,5,.35)', 90);
  });
}

/** Rolled-down shop shutters with graffiti. */
export const shutterTexture = createCanvasTexture(512, 256, (ctx, w, h) => {
  const shopWidth = 128;
  const signHeight = 40;
  fillBackground(ctx, w, h, '#4a4743');
  for (let x = 0; x < w; x += shopWidth) {
    ctx.fillStyle = pickRandom(['#6f716f', '#5d6467', '#7b6d5b', '#57615a']);
    ctx.fillRect(x + 8, signHeight, 112, h - signHeight);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; // slats
    for (let y = signHeight + 4; y < h; y += 7) ctx.fillRect(x + 8, y, 112, 2);
    ctx.fillStyle = 'rgba(120,60,20,.35)'; // rust near the ground
    ctx.fillRect(x + 8, h - 40, 112, 40);
  }
  ctx.fillStyle = '#2b2724';
  ctx.fillRect(0, 0, w, signHeight);

  const graffiti = ['RUN', 'NO ENTRY', 'HELP 2 INSIDE', 'DEAD ZONE', 'ಓಡಿ', 'GO EAST?'];
  ctx.font = 'bold 34px "Marker Felt",Impact,sans-serif';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(randomBetween(20, w - 160), randomBetween(90, h - 30));
    ctx.rotate(randomBetween(-0.2, 0.2));
    ctx.fillStyle = pickRandom(['#d4231c', '#e9e3d1', '#1d8f3a', '#e6b01d']);
    ctx.fillText(pickRandom(graffiti), 0, 0);
    ctx.restore();
  }
});

/** Scorched, rusting paint of an oil drum. Darker towards the top, where the fire is. */
export const rustyMetalTexture = createCanvasTexture(512, 256, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#5d3a26');
  drawStains(ctx, w, h, 40, 'rgba(140,72,30,.5)', 60);
  drawStains(ctx, w, h, 30, 'rgba(38,24,18,.6)', 50);
  drawStains(ctx, w, h, 9, 'rgba(52,84,92,.55)', 45); // what is left of the blue paint
  drawSpeckles(ctx, w, h, 5000, ['#3a2418', '#8a4c26', '#a8622f', '#2a1a14']);
  drawDripStreaks(ctx, w, h, 50, '18,12,10', 0.75, [3, 16], [60, 220]);
});

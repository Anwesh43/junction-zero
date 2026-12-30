// Textures are drawn with the 2D canvas API instead of being loaded from image files.
// This file has the canvas-to-texture helper and the "dirt brushes" shared by all of them.
//   CanvasTexture https://threejs.org/docs/pages/CanvasTexture.html
//   Texture       https://threejs.org/docs/pages/Texture.html
import * as THREE from 'three';
import { pickRandom, randomBetween } from '../core/math.js';

/**
 * Draws on an off-screen canvas and turns the result into a repeating texture.
 * @param {(ctx: CanvasRenderingContext2D, width: number, height: number) => void} draw
 */
export function createCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // canvas colours are sRGB; lighting needs linear
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8; // keeps the road sharp at shallow angles
  return texture;
}

export function fillBackground(ctx, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
}

export function fillCircle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function strokeLine(ctx, fromX, fromY, toX, toY) {
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

/** Scatters small squares, for grain. */
export function drawSpeckles(ctx, width, height, count, colors, maxSize = 3) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = pickRandom(colors);
    const size = Math.random() * maxSize + 0.5;
    ctx.fillRect(Math.random() * width, Math.random() * height, size, size);
  }
}

/** Scatters soft round blobs, for damp and grime. */
export function drawStains(ctx, width, height, count, color, maxRadius) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const radius = randomBetween(maxRadius * 0.3, maxRadius);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    fillCircle(ctx, x, y, radius);
  }
}

/** Draws jagged lines. */
export function drawCracks(ctx, width, height, count) {
  ctx.strokeStyle = 'rgba(30,25,20,.55)';
  for (let i = 0; i < count; i++) {
    ctx.lineWidth = randomBetween(0.8, 2);
    let x = Math.random() * width;
    let y = Math.random() * height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let segment = 0; segment < 8; segment++) {
      x += randomBetween(-30, 30);
      y += randomBetween(-30, 30);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/**
 * Draws dirt that ran down from the top edge and fades out towards the bottom.
 * @param {string} rgb for example '20,15,10'
 * @param {[number, number]} widthRange
 * @param {[number, number]} lengthRange
 */
export function drawDripStreaks(ctx, width, height, count, rgb, topOpacity, widthRange, lengthRange) {
  for (let i = 0; i < count; i++) {
    const x = randomBetween(0, width);
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgba(${rgb},${topOpacity})`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x, 0, randomBetween(...widthRange), randomBetween(...lengthRange));
  }
}

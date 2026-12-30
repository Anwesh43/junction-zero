// Textures with a transparent background: road paint, blood and smoke.
// A new canvas starts fully transparent, so none of these fill the background first.
import { randomBetween } from '../core/math.js';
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

export const bloodTexture = createCanvasTexture(128, 128, (ctx) => {
  for (let i = 0; i < 14; i++) {
    const x = 64 + randomBetween(-30, 30);
    const y = 64 + randomBetween(-30, 30);
    const radius = randomBetween(6, 26);
    const red = Math.floor(randomBetween(70, 110));
    ctx.fillStyle = `rgba(${red},5,5,${randomBetween(0.6, 0.95)})`;
    fillCircle(ctx, x, y, radius);
  }
});

/** Soft white puff. The sprite material gives it its colour. */
export const smokeTexture = createCanvasTexture(128, 128, (ctx, w, h) => {
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,.9)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,.35)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
});

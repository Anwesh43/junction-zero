// Textures with lettering: billboard, shop sign, road sign and the emergency screen.
import { pickRandom, randomBetween } from '../core/math.js';
import {
  createCanvasTexture,
  drawDripStreaks,
  drawStains,
  fillBackground,
  fillCircle,
  strokeLine,
} from './canvasTexture.js';

/** The landmark billboard on the north-west tower. */
export const billboardTexture = createCanvasTexture(1024, 768, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#e9e5dc');
  ctx.fillStyle = '#111';
  ctx.font = '900 118px "Avenir Next Condensed",Impact,sans-serif';
  ctx.fillText("INDIRANAGAR'S", 50, 190);
  ctx.fillText('LAST', 50, 320);
  ctx.fillText('LANDMARK.', 50, 450);
  ctx.fillStyle = '#c71f1f';
  ctx.font = '900 70px Impact,sans-serif';
  ctx.fillText('STILL STANDING', 50, 560);
  ctx.fillStyle = '#222';
  ctx.font = '600 34px sans-serif';
  ctx.fillText('— 100 FEET ROAD —', 60, 630);

  drawStains(ctx, w, h, 30, 'rgba(40,30,15,.35)', 140);

  // Tears in the canvas
  ctx.fillStyle = 'rgba(35,30,28,1)';
  for (let i = 0; i < 9; i++) {
    const x = randomBetween(0, w);
    const y = randomBetween(0, h);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let corner = 0; corner < 7; corner++) {
      ctx.lineTo(x + randomBetween(-120, 120), y + randomBetween(-120, 120));
    }
    ctx.fill();
  }

  drawDripStreaks(ctx, w, h, 20, '60,40,20', 0.5, [3, 12], [80, 500]);

  // Graffiti
  ctx.save();
  ctx.translate(560, 620);
  ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(200,10,10,.92)';
  ctx.font = 'bold 110px "Marker Felt",Impact,sans-serif';
  ctx.fillText('THEY COME', 0, 0);
  ctx.restore();
});

/** The blue band above the phone shop, in English and Kannada. */
export const shopSignTexture = createCanvasTexture(1024, 128, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#1f3f9c');
  ctx.fillStyle = '#fff';
  ctx.font = '800 64px "Avenir Next",sans-serif';
  ctx.fillText('MOBILES', 40, 88);
  ctx.fillText('MOBILES', 720, 88);
  ctx.font = '700 60px "Kannada Sangam MN","Noto Sans Kannada",sans-serif';
  ctx.fillText('ಮೊಬೈಲ್ಸ್', 380, 88);
  drawStains(ctx, w, h, 16, 'rgba(10,10,10,.5)', 60);
  ctx.fillStyle = 'rgba(20,20,20,.9)'; // missing panel
  ctx.fillRect(560, 0, 70, 128);
});

/** Green direction sign over the road. */
export const directionSignTexture = createCanvasTexture(512, 256, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#1d7a3c');
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#fff';
  ctx.font = '700 38px sans-serif';
  ctx.fillText('↑  100 Feet Road', 36, 80);
  ctx.fillText('←  Ulsoor', 36, 140);
  ctx.fillText('→  Old Madras Rd', 36, 200);
  drawStains(ctx, w, h, 10, 'rgba(30,20,10,.5)', 50);
  ctx.fillStyle = '#e9e3d1'; // bullet holes
  fillCircle(ctx, 420, 60, 9);
  fillCircle(ctx, 380, 180, 7);
});

/** Cracked LED screen with interference lines. */
export const emergencyScreenTexture = createCanvasTexture(512, 256, (ctx, w, h) => {
  fillBackground(ctx, w, h, '#08090b');
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = pickRandom(['rgba(255,0,80,.25)', 'rgba(0,255,200,.18)', 'rgba(255,255,255,.12)']);
    ctx.fillRect(0, randomBetween(0, h), w, randomBetween(1, 5));
  }
  const impactX = 300;
  const impactY = 120;
  ctx.strokeStyle = 'rgba(220,230,255,.5)';
  for (let i = 0; i < 14; i++) {
    strokeLine(ctx, impactX, impactY, impactX + randomBetween(-260, 260), impactY + randomBetween(-140, 140));
  }
  ctx.fillStyle = 'rgba(255,60,40,.85)';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('EMERGENCY: STAY INDOORS', 20, 60);
});

// Makes the fires built by world/fires.js burn, flicker, throw embers and smoke.
import { randomBetween } from '../core/math.js';
import { flameTime } from '../graphics/flameMaterial.js';
import { fires } from '../world/fires.js';
import { emitParticles } from './particles.js';
import { emitSmokePuff } from './smoke.js';

const LARGE_FIRE_SCALE = 1.3; // fires above this size smoke more
const LARGE_FIRE_SMOKE = { interval: 0.25, life: 6, riseSpeed: 2.2, opacity: 0.85 };
const SMALL_FIRE_SMOKE = { interval: 0.6, life: 3.5, riseSpeed: 1.3, opacity: 0.6 };

/** Uneven but smooth, unlike a new random value each frame, which looks like a loose contact. */
function flicker(fire) {
  if (!fire.light) return;
  const time = flameTime.value * 1.7 + fire.seed;
  const wave = Math.sin(time * 5.1) * 0.5 + Math.sin(time * 8.7 + 1.3) * 0.3 + Math.sin(time * 14.9 + 4.1) * 0.2;
  fire.light.intensity = fire.baseIntensity * (0.95 + wave * 0.18);
}

/** Glowing specks that the hot air carries up. */
function emitEmbers(fire, dt) {
  fire.emberTimer -= dt;
  if (fire.emberTimer > 0) return;
  fire.emberTimer = randomBetween(0.08, 0.35) / fire.scale;
  const origin = {
    x: fire.x + randomBetween(-1, 1) * fire.spread,
    y: fire.y + randomBetween(0.3, 1) * fire.scale,
    z: fire.z + randomBetween(-0.6, 0.6) * fire.spread,
  };
  emitParticles(origin, { count: 1, color: 0xff8a30, speed: 0.6, gravity: -0.8, life: 1.6, lift: 1.1 });
}

function emitSmoke(fire, dt) {
  fire.smokeTimer -= dt;
  if (fire.smokeTimer > 0) return;
  const { interval, ...smoke } = fire.scale > LARGE_FIRE_SCALE ? LARGE_FIRE_SMOKE : SMALL_FIRE_SMOKE;
  fire.smokeTimer = interval;
  emitSmokePuff(
    fire.x + randomBetween(-1, 1) * fire.spread,
    fire.y + 1.5 * fire.scale,
    fire.z + randomBetween(-0.6, 0.6) * fire.spread,
    { size: 1.2 * fire.scale, ...smoke },
  );
}

export function updateFires(dt) {
  flameTime.value += dt;
  for (const fire of fires) {
    flicker(fire);
    emitEmbers(fire, dt);
    emitSmoke(fire, dt);
  }
}

// Makes the fires built by world/fires.js flicker and smoke.
import { randomBetween } from '../core/math.js';
import { fires } from '../world/fires.js';
import { emitSmokePuff } from './smoke.js';

const LARGE_FIRE_SCALE = 1.3; // fires above this size smoke more
const LARGE_FIRE_SMOKE = { interval: 0.25, life: 6, riseSpeed: 2.2, opacity: 0.55 };
const SMALL_FIRE_SMOKE = { interval: 0.6, life: 3.5, riseSpeed: 1.3, opacity: 0.35 };

function flicker(fire) {
  for (const flame of fire.flames) {
    const width = randomBetween(0.75, 1.25);
    flame.scale.set(width, randomBetween(0.7, 1.4), width);
  }
  if (fire.light) fire.light.intensity = fire.baseIntensity * randomBetween(0.75, 1.15);
}

function emitSmoke(fire, dt) {
  fire.smokeTimer -= dt;
  if (fire.smokeTimer > 0) return;
  const { interval, ...smoke } = fire.scale > LARGE_FIRE_SCALE ? LARGE_FIRE_SMOKE : SMALL_FIRE_SMOKE;
  fire.smokeTimer = interval;
  emitSmokePuff(
    fire.x + randomBetween(-0.3, 0.3),
    fire.y + 1.4 * fire.scale,
    fire.z + randomBetween(-0.3, 0.3),
    { size: 1.2 * fire.scale, ...smoke },
  );
}

export function updateFires(dt) {
  for (const fire of fires) {
    flicker(fire);
    emitSmoke(fire, dt);
  }
}

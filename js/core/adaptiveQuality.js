// Keeps slow phones playable: when frames take too long, draws fewer pixels and then no shadows.
import { setSunShadows } from './lighting.js';
import { renderer } from './renderer.js';

const SLOW_FRAME_MS = 36; // about 28 frames per second. Power saving limits phones to 30, which is fine
const FRAMES_PER_CHECK = 60;
const SLOW_CHECKS_BEFORE_STEP = 2; // loading something for the first time is slow only once
const PAUSE_MS = 250; // a longer gap is a stall or a hidden tab, not a slow frame

/** From best to fastest. */
const STEPS = [
  { pixelRatio: 1.5, hasShadows: true },
  { pixelRatio: 1.1, hasShadows: true },
  { pixelRatio: 1.1, hasShadows: false },
  { pixelRatio: 0.8, hasShadows: false },
];

let step = -1;
let lastTime = 0;
let totalMs = 0;
let frames = 0;
let slowChecks = 0;

function goToNextStep() {
  step += 1;
  const { pixelRatio, hasShadows } = STEPS[step];
  renderer.setPixelRatio(Math.min(devicePixelRatio, pixelRatio));
  setSunShadows(hasShadows);
}

/** Call once per frame while playing on a phone. @param {number} now milliseconds */
export function adaptQuality(now) {
  if (step < 0) goToNextStep();
  const frameMs = now - lastTime;
  lastTime = now;
  if (frameMs > PAUSE_MS) return;
  totalMs += frameMs;
  frames += 1;
  if (frames < FRAMES_PER_CHECK) return;
  slowChecks = totalMs / frames > SLOW_FRAME_MS ? slowChecks + 1 : 0;
  if (slowChecks >= SLOW_CHECKS_BEFORE_STEP && step < STEPS.length - 1) {
    goToNextStep();
    slowChecks = 0;
  }
  totalMs = 0;
  frames = 0;
}

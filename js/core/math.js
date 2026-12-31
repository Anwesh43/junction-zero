// Small maths helpers shared by every other module.
import * as THREE from 'three';

/** Random float between min and max. */
export const randomBetween = (min, max) => min + Math.random() * (max - min);

/** Random element of an array. */
export const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

export const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

/** Linear interpolation: t = 0 gives `from`, t = 1 gives `to`. */
export const lerp = (from, to, t) => from + (to - from) * t;

/**
 * Blend factor for frame-rate independent smoothing: use it as the `t` of a lerp.
 * A higher `rate` reaches the target sooner.
 */
export const smoothingFactor = (rate, deltaSeconds) => 1 - Math.exp(-rate * deltaSeconds);

/** Shorthand for a new Vector3. */
export const vec3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// A tiny seeded generator. The street layout uses it instead of Math.random(), so
// trees, water tanks and string lights look the same on every page load.
let layoutSeed = 7;
export function seededRandom() {
  layoutSeed = (layoutSeed * 16807) % 2147483647;
  return (layoutSeed - 1) / 2147483646;
}
export const seededBetween = (min, max) => min + seededRandom() * (max - min);

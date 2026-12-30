// Zombie stats and how they grow with the level.

/**
 * speed is in metres per second, radius and height in metres. Reward points are multiplied
 * by the level number.
 *
 * `model` is a key of MODEL_FILES. walkClipSpeed and runClipSpeed are the speeds at which the
 * feet of a standard-sized model do not slide, and attackSeconds is how long its strike takes.
 */
export const ZOMBIE_TYPES = {
  walker: {
    name: 'THE TECHIE', model: 'techie', walkClipSpeed: 1.2, runClipSpeed: 3.6, attackSeconds: 0.7,
    health: 60, speed: 2.4, damage: 10, radius: 0.42, scale: 1, points: 10,
  },
  runner: {
    name: 'THE RUNNER', model: 'runner', walkClipSpeed: 1.6, runClipSpeed: 5.8, attackSeconds: 0.6,
    health: 42, speed: 4.4, damage: 7, radius: 0.38, scale: 0.95, points: 15,
  },
  brute: {
    name: 'THE CONDUCTOR', model: 'conductor', walkClipSpeed: 0.6, runClipSpeed: 3.6, attackSeconds: 0.9,
    health: 240, speed: 1.9, damage: 22, radius: 0.7, scale: 1.45, points: 40,
  },
  constable: {
    name: 'THE CONSTABLE', model: 'constable', walkClipSpeed: 1.2, runClipSpeed: 3.6, attackSeconds: 0.8,
    health: 110, speed: 2.6, damage: 15, radius: 0.44, scale: 1.05, points: 25,
  },
  vendor: {
    name: 'THE VENDOR', model: 'vendor', walkClipSpeed: 1.25, runClipSpeed: 3.6, attackSeconds: 0.8,
    health: 170, speed: 2.0, damage: 18, radius: 0.55, scale: 1.05, points: 30,
  },
  dog: {
    name: 'ZOMBIE DOG', model: 'dog', walkClipSpeed: 1.6, runClipSpeed: 4.5, attackSeconds: 0.7,
    health: 34, speed: 5.8, damage: 8, radius: 0.45, scale: 1, points: 15, height: 0.95,
  },
  giant: {
    name: 'THE GIANT', model: 'conductor', walkClipSpeed: 0.6, runClipSpeed: 3.6, attackSeconds: 1.3,
    health: 1600, speed: 2.0, damage: 35, radius: 1.1, scale: 2.4, points: 300,
  },
};

/** The zombie that makes its first appearance in a level. */
export const NEWCOMER_AT_LEVEL = { 1: 'walker', 2: 'brute', 3: 'runner', 4: 'constable', 5: 'vendor' };

/** Height of a human-sized zombie before scaling. */
export const STANDARD_ZOMBIE_HEIGHT = 1.85;

/** Multipliers for a level. `tier` (0 to 4) sets how dark and red the skin looks. */
export function getLevelModifiers(level) {
  const levelsGained = level - 1;
  return {
    health: 1 + 0.32 * levelsGained,
    damage: 1 + 0.18 * levelsGained,
    speed: Math.min(1.55, 1 + 0.05 * levelsGained),
    scale: Math.min(1.4, 1 + 0.045 * levelsGained),
    tier: Math.min(4, Math.floor(levelsGained / 2)),
  };
}

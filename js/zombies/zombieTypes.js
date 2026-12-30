// Zombie stats and how they grow with the level.

/**
 * speed is in metres per second, radius and height in metres. Reward points are multiplied
 * by the level number.
 */
export const ZOMBIE_TYPES = {
  walker: { health: 60, speed: 2.4, damage: 10, radius: 0.42, scale: 1, points: 10 },
  runner: { health: 42, speed: 4.4, damage: 7, radius: 0.38, scale: 0.95, points: 15 },
  brute: { health: 240, speed: 1.9, damage: 22, radius: 0.7, scale: 1.45, points: 40 },
  dog: { health: 34, speed: 5.8, damage: 8, radius: 0.45, scale: 1, points: 15, height: 0.95 },
  giant: { health: 1600, speed: 2.0, damage: 35, radius: 1.1, scale: 2.4, points: 300 },
};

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

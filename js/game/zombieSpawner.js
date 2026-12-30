// Sends in the zombies of a level, one at a time, until all have arrived and been killed.
import { pickRandom, randomBetween } from '../core/math.js';
import { countLivingZombies } from '../state/entities.js';
import { game, GamePhase } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { showToast } from '../ui/notifications.js';
import { spawnZombie } from '../zombies/zombieFactory.js';
import { completeLevel } from './levels.js';
import { SPAWN_POINTS } from './spawnPoints.js';

const GIANT_ARRIVES_AFTER = 8; // seconds into the level
const SAFE_SPAWN_DISTANCE = 20; // zombies do not appear closer to the player than this
const ROAD_SPREAD = 8.5;
const MOST_ZOMBIES_AT_ONCE = 36;

/** Chance that grows with the level, from `firstLevel` on, up to `max`. */
function chanceAtLevel(level, { firstLevel, base, perLevel, max }) {
  return level >= firstLevel ? Math.min(max, base + perLevel * level) : 0;
}

/** The rest are walkers. */
function pickZombieType(level) {
  const roll = Math.random();
  const brute = chanceAtLevel(level, { firstLevel: 3, base: 0.03, perLevel: 0.025, max: 0.22 });
  const runner = chanceAtLevel(level, { firstLevel: 2, base: 0.08, perLevel: 0.05, max: 0.35 });
  const dog = chanceAtLevel(level, { firstLevel: 2, base: 0.04, perLevel: 0.03, max: 0.22 });
  if (roll < brute) return 'brute';
  if (roll < brute + runner) return 'runner';
  if (roll < brute + runner + dog) return 'dog';
  return 'walker';
}

function sendGiant() {
  game.giantHandled = true;
  const { road, x, z } = pickRandom(SPAWN_POINTS);
  spawnZombie('giant', x, z);
  showToast(`⚠ A GIANT is coming down the ${road} road!`, '#ff4bff');
  game.cameraTrauma = 0.5;
}

function sendNextZombie() {
  const { level } = game;
  game.spawnTimer = Math.max(0.35, 1.4 - level * 0.08); // later levels spawn faster
  const farPoints = SPAWN_POINTS.filter(
    ({ x, z }) => Math.hypot(x - player.position.x, z - player.position.z) > SAFE_SPAWN_DISTANCE,
  );
  const point = pickRandom(farPoints.length ? farPoints : SPAWN_POINTS);
  const offset = randomBetween(-ROAD_SPREAD, ROAD_SPREAD);
  const x = point.spreadAxis === 'x' ? offset : point.x;
  const z = point.spreadAxis === 'z' ? offset : point.z;
  spawnZombie(pickZombieType(level), x, z);
  game.zombiesToSpawn--;
}

export function updateSpawning(dt) {
  if (game.phase !== GamePhase.PLAYING) return;
  const livingCount = countLivingZombies();
  const maxLiving = Math.min(MOST_ZOMBIES_AT_ONCE, 9 + game.level * 3);

  if (!game.giantHandled && game.time - game.levelStartTime > GIANT_ARRIVES_AFTER) sendGiant();

  game.spawnTimer -= dt;
  if (game.zombiesToSpawn > 0 && game.spawnTimer <= 0 && livingCount < maxLiving) sendNextZombie();

  // livingCount was taken before spawning, so a giant that has just arrived is not in it.
  if (game.zombiesToSpawn === 0 && livingCount === 0 && game.giantHandled) completeLevel();
}

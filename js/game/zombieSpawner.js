// Sends in the zombies of a level, one at a time, until all have arrived and been killed.
import { playCutscenes } from '../cutscenes/cutscenePlayer.js';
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

/**
 * How likely each type is: the chance grows with the level, from `firstLevel` on, up to `max`.
 * The rest are walkers, so all the `max` values together must stay below 1.
 */
const SPAWN_CHANCES = [
  { type: 'brute', firstLevel: 2, base: 0.03, perLevel: 0.025, max: 0.18 },
  { type: 'dog', firstLevel: 2, base: 0.04, perLevel: 0.03, max: 0.15 },
  { type: 'runner', firstLevel: 3, base: 0.05, perLevel: 0.05, max: 0.27 },
  { type: 'constable', firstLevel: 4, base: 0, perLevel: 0.03, max: 0.17 },
  { type: 'vendor', firstLevel: 5, base: -0.03, perLevel: 0.03, max: 0.14 },
];

function pickZombieType(level) {
  let roll = Math.random();
  for (const { type, firstLevel, base, perLevel, max } of SPAWN_CHANCES) {
    if (level < firstLevel) continue;
    roll -= Math.min(max, base + perLevel * level);
    if (roll < 0) return type;
  }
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
  spawnZombie(game.newcomer ?? pickZombieType(level), x, z); // a level opens with its new zombie
  game.newcomer = null;
  game.zombiesToSpawn--;
}

export function updateSpawning(dt) {
  if (game.phase !== GamePhase.PLAYING) return;
  const livingCount = countLivingZombies();
  const maxLiving = Math.min(MOST_ZOMBIES_AT_ONCE, 9 + game.level * 3);

  if (!game.giantHandled && game.time - game.levelStartTime > GIANT_ARRIVES_AFTER) {
    playCutscenes(['giant'], sendGiant);
    return;
  }

  game.spawnTimer -= dt;
  if (game.zombiesToSpawn > 0 && game.spawnTimer <= 0 && livingCount < maxLiving) sendNextZombie();

  if (game.zombiesToSpawn === 0 && livingCount === 0 && game.giantHandled) completeLevel();
}

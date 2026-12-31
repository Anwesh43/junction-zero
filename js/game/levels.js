// Starting a level, clearing it, and the break in between.
import { soundEffects } from '../audio/soundEffects.js';
import { playCutscenes } from '../cutscenes/cutscenePlayer.js';
import { pickRandom } from '../core/math.js';
import { spawnPickup } from '../pickups/pickupFactory.js';
import { findClearSpotNearPlayer } from '../pickups/pickupPlacement.js';
import { game, GamePhase } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { showBanner, showToast } from '../ui/notifications.js';
import { WEAPON_SLOTS, WEAPONS } from '../weapons/weaponCatalog.js';
import { getLevelModifiers, NEWCOMER_AT_LEVEL, ZOMBIE_TYPES } from '../zombies/zombieTypes.js';

const FIRST_LEVEL_ZOMBIES = 7;
const EXTRA_ZOMBIES_PER_LEVEL = 5;
const FIRST_SPAWN_DELAY = 2.2;
const GIANT_EVERY_LEVELS = 5;
const INTERMISSION_SECONDS = 7;

/** Level -> weapon whose crate appears in it. */
const WEAPON_UNLOCKS = { 1: 'smg', 2: 'shotgun', 3: 'rifle', 5: 'lmg' };
/** Every level after this one brings a crate with a random weapon. */
const LAST_UNLOCK_LEVEL = 5;

function announceLevel(level, hasGiant) {
  if (level === 1) {
    showBanner('LEVEL 1', 'They are coming from three roads. Hold the junction.');
    return;
  }
  const modifiers = getLevelModifiers(level);
  const gain = (modifier) => `+${Math.round((modifier - 1) * 100)}%`;
  const strength = `${gain(modifiers.health)} health, ${gain(modifiers.damage)} damage`;
  const newcomer = ZOMBIE_TYPES[NEWCOMER_AT_LEVEL[level]];
  const news = [newcomer && `New: ${newcomer.name}.`, hasGiant && 'A GIANT is coming.'].filter(Boolean).join(' ');
  showBanner(
    `LEVEL ${level}`,
    news
      ? `${news} Zombies are stronger: ${strength}`
      : `The dead grow stronger: ${strength}, ${gain(modifiers.speed)} speed`,
  );
}

function dropWeaponCrate(level) {
  const unlockedWeapon = WEAPON_UNLOCKS[level];
  if (unlockedWeapon && !player.weapons[unlockedWeapon]) {
    const { x, z } = findClearSpotNearPlayer(10, 22);
    spawnPickup('weapon', x, z, { weapon: unlockedWeapon });
    const message = `A ${WEAPONS[unlockedWeapon].name} crate dropped nearby. Check the radar.`;
    setTimeout(() => showToast(message, '#ffb02e'), 2400); // after the level banner
  } else if (level > LAST_UNLOCK_LEVEL) {
    const { x, z } = findClearSpotNearPlayer(10, 24);
    spawnPickup('weapon', x, z, { weapon: pickRandom(WEAPON_SLOTS.slice(1)) }); // never the pistol
  }
}

/** Shows the scenes that belong to a level, if they are new to the player, and then starts it. */
export function startLevel(level) {
  game.level = level; // the zombies in the scenes have the strength of this level
  const newcomer = NEWCOMER_AT_LEVEL[level];
  const scenes = [level === 1 && 'intro', newcomer].filter(Boolean);
  playCutscenes(scenes, () => beginLevel(level));
}

function beginLevel(level) {
  const hasGiant = level % GIANT_EVERY_LEVELS === 0;
  game.phase = GamePhase.PLAYING;
  game.zombiesToSpawn = FIRST_LEVEL_ZOMBIES + (level - 1) * EXTRA_ZOMBIES_PER_LEVEL;
  game.spawnTimer = FIRST_SPAWN_DELAY;
  game.newcomer = NEWCOMER_AT_LEVEL[level] ?? null;
  game.giantHandled = !hasGiant;
  game.levelStartTime = game.time;

  announceLevel(level, hasGiant);
  soundEffects.levelStart();
  dropWeaponCrate(level);
}

/** Starts the intermission: supplies, bonus score and a countdown to the next level. */
export function completeLevel() {
  const { level } = game;
  game.phase = GamePhase.INTERMISSION;
  game.intermissionTimer = INTERMISSION_SECONDS;
  soundEffects.levelCleared();
  showBanner(`LEVEL ${level} CLEARED`, `Grab the supplies. Next wave in ${INTERMISSION_SECONDS} seconds.`);

  // Coffee and hearts alternate; every third level brings both.
  const [mainTreat, extraTreat] = level % 2 ? ['coffee', 'heart'] : ['heart', 'coffee'];
  const supplies = ['ammo', 'medkit', 'power', mainTreat];
  if (level % 3 === 0) supplies.push(extraTreat);
  for (const type of supplies) {
    const { x, z } = findClearSpotNearPlayer(4, 14);
    spawnPickup(type, x, z);
  }
  game.score += 100 * level;
}

export function updateIntermission(dt) {
  if (game.phase !== GamePhase.INTERMISSION) return;
  game.intermissionTimer -= dt;
  if (game.intermissionTimer <= 0) startLevel(game.level + 1);
}

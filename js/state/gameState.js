// State shared by the whole game. An ES module cannot reassign a variable it imported, so
// anything that several files change lives as a property of an exported object.

/** The phases of a play session. Exactly one is active: see `game.phase`. */
export const GamePhase = Object.freeze({
  MENU: 'menu',
  CUTSCENE: 'cutscene',
  PLAYING: 'playing',
  INTERMISSION: 'intermission', // the break between two levels
  PAUSED: 'paused',
  DEAD: 'dead',
});

const BEST_SCORE_KEY = 'ffr_best';
const BEST_LEVEL_KEY = 'ffr_bestlvl';

export const game = {
  phase: GamePhase.MENU,
  /** Seconds of game time. Stops while paused and slows down during a hit-stop. */
  time: 0,

  level: 0,
  score: 0,
  kills: 0,
  bestScore: Number(localStorage.getItem(BEST_SCORE_KEY) || 0),
  bestLevel: Number(localStorage.getItem(BEST_LEVEL_KEY) || 0),

  /** Zombies of the current level that have not entered the street yet. */
  zombiesToSpawn: 0,
  spawnTimer: 0,
  intermissionTimer: 0,
  levelStartTime: 0,
  /** Type of zombie that is new in this level and has not entered yet, or null. */
  newcomer: null,
  /** True when this level's giant has arrived, or when the level has none. */
  giantHandled: false,

  /** Seconds of slow motion left after a big hit. */
  hitStopTimer: 0,
  /** Camera shake strength, 0 to 1. */
  cameraTrauma: 0,
};

const START_PITCH = -0.06;

/** Where the player is looking, in radians. */
export const view = { yaw: 0, pitch: START_PITCH };

export function resetView() {
  view.yaw = 0;
  view.pitch = START_PITCH;
}

/** True while the player can move and shoot. */
export const isActivePhase = () => game.phase === GamePhase.PLAYING || game.phase === GamePhase.INTERMISSION;

/** Adds camera shake. */
export function addCameraTrauma(amount) {
  game.cameraTrauma = Math.min(1, game.cameraTrauma + amount);
}

/** Stores the best score and level in the browser. Returns true for a new best score. */
export function saveBestResults() {
  const isNewBestScore = game.score > game.bestScore;
  if (isNewBestScore) {
    game.bestScore = game.score;
    localStorage.setItem(BEST_SCORE_KEY, game.bestScore);
  }
  if (game.level > game.bestLevel) {
    game.bestLevel = game.level;
    localStorage.setItem(BEST_LEVEL_KEY, game.level);
  }
  return isNewBestScore;
}

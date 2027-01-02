// Moving between the menu, the game, the pause screen and the game-over screen.
// Pointer lock hides the mouse and gives endless movement:
//   https://developer.mozilla.org/docs/Web/API/Pointer_Lock_API
import { initAudio, setSoundsPaused } from '../audio/audioEngine.js';
import { pauseMusic, playMusic, setMusicDucked } from '../audio/music.js';
import { byId, hideElement, showElement } from '../core/dom.js';
import { canvas } from '../core/renderer.js';
import { startNewGame } from '../game/newGame.js';
import { game, GamePhase, isActivePhase } from '../state/gameState.js';
import { inputMode, mouse } from '../state/inputState.js';

let phaseBeforePause = GamePhase.PLAYING;

export const isPointerLocked = () => document.pointerLockElement === canvas;

/** Asks the browser for pointer lock. If it refuses, the arrow keys still work for aiming. */
export function lockPointer() {
  try {
    canvas.requestPointerLock()?.catch?.(() => {}); // older browsers return no promise
  } catch {
    // Not supported: nothing else to do.
  }
}

/** On a phone: full screen and sideways, where the browser allows it (iPhones do not). */
export async function fillPhoneScreen() {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch {
    // Not supported: the page asks the player to turn the phone.
  }
}

function takeOverScreen() {
  if (inputMode.isTouch) fillPhoneScreen();
  else lockPointer();
}

/** True while the player plays or watches a scene. */
export const canPause = () => isActivePhase() || game.phase === GamePhase.CUTSCENE;

export function startFromMenu() {
  initAudio();
  playMusic();
  hideElement('menu');
  showElement('hud');
  startNewGame();
  takeOverScreen();
}

export function restart() {
  hideElement('over');
  startNewGame();
  takeOverScreen();
}

export function pause() {
  phaseBeforePause = game.phase;
  game.phase = GamePhase.PAUSED;
  mouse.isFiring = false;
  showElement('pause');
  setSoundsPaused(true); // a spoken line goes on where it stopped
  setMusicDucked(true);
  byId('resumeBtn').focus();
  if (isPointerLocked()) document.exitPointerLock(); // or the mouse could not reach the buttons
}

export function resume() {
  hideElement('pause');
  setSoundsPaused(false);
  game.phase = phaseBeforePause;
  setMusicDucked(game.phase === GamePhase.CUTSCENE);
  takeOverScreen();
}

/** A call, another app or another tab: pause, and be silent until the player is back. */
export function handlePageVisibility() {
  if (game.phase === GamePhase.MENU) return; // nothing has started yet
  if (document.hidden) {
    if (canPause()) pause();
    pauseMusic();
  } else {
    playMusic();
    if (game.phase !== GamePhase.PAUSED) setSoundsPaused(false);
  }
}

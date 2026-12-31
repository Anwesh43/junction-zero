// Moving between the menu, the game, the pause screen and the game-over screen.
// Pointer lock hides the mouse and gives endless movement:
//   https://developer.mozilla.org/docs/Web/API/Pointer_Lock_API
import { initAudio, setSoundsPaused } from '../audio/audioEngine.js';
import { playMusic, setMusicDucked } from '../audio/music.js';
import { byId, hideElement, showElement } from '../core/dom.js';
import { canvas } from '../core/renderer.js';
import { startNewGame } from '../game/newGame.js';
import { game, GamePhase } from '../state/gameState.js';
import { mouse } from '../state/inputState.js';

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

export function startFromMenu() {
  initAudio();
  playMusic();
  hideElement('menu');
  showElement('hud');
  startNewGame();
  lockPointer();
}

export function restart() {
  hideElement('over');
  startNewGame();
  lockPointer();
}

export function pause() {
  phaseBeforePause = game.phase;
  game.phase = GamePhase.PAUSED;
  mouse.isFiring = false;
  showElement('pause');
  setSoundsPaused(true); // a spoken line goes on where it stopped
  setMusicDucked(true);
  byId('resumeBtn').focus();
}

export function resume() {
  hideElement('pause');
  setSoundsPaused(false);
  game.phase = phaseBeforePause;
  setMusicDucked(game.phase === GamePhase.CUTSCENE);
  lockPointer();
}

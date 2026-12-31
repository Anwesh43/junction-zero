// Connects the keyboard, the mouse and the menu buttons to the game.
import { toggleMute } from '../audio/music.js';
import { skipCutscene } from '../cutscenes/cutscenePlayer.js';
import { byId, isElementHidden } from '../core/dom.js';
import { canvas } from '../core/renderer.js';
import { tryDash, tryJump } from '../player/playerMovement.js';
import { game, GamePhase, isActivePhase, view } from '../state/gameState.js';
import { heldKeys, inputMode, mouse, releaseAllInput } from '../state/inputState.js';
import { showToast } from '../ui/notifications.js';
import { WEAPON_SLOTS } from '../weapons/weaponCatalog.js';
import { cycleWeapon, startReload, switchWeapon } from '../weapons/weaponHandling.js';
import {
  canPause,
  fillPhoneScreen,
  handlePageVisibility,
  isPointerLocked,
  lockPointer,
  pause,
  restart,
  resume,
  startFromMenu,
} from './screens.js';

const MOUSE_SENSITIVITY = 0.0022; // radians per pixel
const LEFT_BUTTON = 0;

/** Keys that would otherwise scroll the page. */
const SCROLLING_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** Handles start, retry and pause. Returns true if the key was used up. */
function handleScreenKey(code) {
  if (code === 'Enter' && game.phase === GamePhase.DEAD && !isElementHidden('over')) {
    restart();
    return true;
  }
  if (code === 'Enter' && game.phase === GamePhase.MENU) {
    const isLoading = byId('startBtn').disabled;
    if (!isLoading) startFromMenu();
    return true;
  }
  if (code === 'Escape' || code === 'KeyP') {
    if (canPause()) pause();
    else if (game.phase === GamePhase.PAUSED && code === 'KeyP') resume();
    return true;
  }
  return false;
}

/** Actions that happen once per key press. Held keys (WASD, Shift, F) are read by the player code. */
const keyActions = {
  KeyR: startReload,
  KeyM: () => showToast(toggleMute() ? 'Sound off' : 'Sound on'),
  KeyQ: () => cycleWeapon(1),
};
/** The same, but ignored when the browser repeats a key that is held down. */
const singlePressActions = {
  Space: tryJump,
  KeyC: tryDash,
};

function handleGameKey(event) {
  keyActions[event.code]?.();
  if (!event.repeat) singlePressActions[event.code]?.();
  const slotWeapon = WEAPON_SLOTS[Number(event.key) - 1];
  if (slotWeapon) switchWeapon(slotWeapon);
}

/** During a cutscene any key skips, except mute and system shortcuts. */
function handleCutsceneKey(event) {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === 'KeyM') toggleMute();
  else skipCutscene();
}

function connectKeyboard() {
  addEventListener('keydown', (event) => {
    heldKeys[event.code] = true;
    if (SCROLLING_KEYS.includes(event.code)) event.preventDefault();
    if (handleScreenKey(event.code)) return;
    if (game.phase === GamePhase.CUTSCENE) handleCutsceneKey(event);
    else if (isActivePhase()) handleGameKey(event);
  });
  addEventListener('keyup', (event) => {
    heldKeys[event.code] = false;
  });
  // Without this, a key released in another window would stay "held".
  addEventListener('blur', releaseAllInput);
}

function connectMouse() {
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== LEFT_BUTTON || !canPause()) return;
    if (!isPointerLocked() && !inputMode.isTouch) lockPointer();
    if (game.phase === GamePhase.CUTSCENE) {
      skipCutscene();
      return;
    }
    mouse.isFiring = true;
  });
  addEventListener('mouseup', (event) => {
    if (event.button === LEFT_BUTTON) mouse.isFiring = false;
  });
  addEventListener('mousemove', (event) => {
    if (!isPointerLocked() || !isActivePhase()) return;
    view.yaw -= event.movementX * MOUSE_SENSITIVITY;
    view.pitch -= event.movementY * MOUSE_SENSITIVITY;
  });
  addEventListener(
    'wheel',
    (event) => {
      if (isActivePhase()) cycleWeapon(event.deltaY > 0 ? 1 : -1);
    },
    { passive: true },
  );
}

/** The browser releases the pointer when Escape is pressed. Treat that as a pause. */
function pauseWhenPointerIsReleased() {
  let wasLocked = false;
  document.addEventListener('pointerlockchange', () => {
    const isLocked = isPointerLocked();
    if (wasLocked && !isLocked && canPause()) pause();
    wasLocked = isLocked;
  });
}

/** The game needs a wide screen. index.html asks the player to turn an upright phone. */
function pauseWhenTurnedUpright() {
  matchMedia('(orientation: portrait)').addEventListener('change', ({ matches }) => {
    if (matches && inputMode.isTouch && canPause()) pause();
  });
}

export function connectControls() {
  connectKeyboard();
  connectMouse();
  pauseWhenPointerIsReleased();
  pauseWhenTurnedUpright();
  document.addEventListener('visibilitychange', handlePageVisibility);
  byId('turnBtn').onclick = fillPhoneScreen;
  byId('soundBtn').onclick = () => {
    byId('soundBtn').textContent = toggleMute() ? 'SOUND: OFF' : 'SOUND: ON';
  };
  byId('startBtn').onclick = startFromMenu;
  byId('resumeBtn').onclick = resume;
  byId('retryBtn').onclick = restart;
}

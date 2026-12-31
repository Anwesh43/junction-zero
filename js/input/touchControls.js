// Controls for phones and tablets: a stick on the left, looking around on the right, and buttons.
// They fill the same state and call the same actions as the keyboard and mouse in controls.js.
//   Pointer events https://developer.mozilla.org/docs/Web/API/Pointer_events
import { byId } from '../core/dom.js';
import { tryDash, tryJump } from '../player/playerMovement.js';
import { isActivePhase, view } from '../state/gameState.js';
import { inputMode, mouse, stick } from '../state/inputState.js';
import { cycleWeapon, startReload } from '../weapons/weaponHandling.js';
import { pause } from './screens.js';

const LOOK_SENSITIVITY = 0.0055; // radians per pixel
const STICK_RADIUS = 52; // pixels from the centre to full walking speed
const STICK_DEAD_ZONE = 0.15; // share of the radius that does nothing, so a resting thumb stands still
const SPRINT_DISTANCE = 1.45; // pushing this many radii forwards sprints
const SPRINT_MIN_FORWARD = 0.7; // 1 = only straight ahead

/** pointerId -> { move(event), end() } for every finger that is down. */
const fingers = new Map();

/** Calls `onDown` for each new finger on an element. It returns what to do when that finger moves or lifts. */
function onTouch(id, onDown) {
  byId(id).addEventListener('pointerdown', (event) => {
    event.preventDefault(); // no simulated mouse click afterwards
    if (!isActivePhase()) return;
    fingers.set(event.pointerId, onDown(event) ?? {});
  });
}

/** Turns the view by how far the finger has moved since the last event. */
function createLookDrag({ clientX, clientY }) {
  let lastX = clientX;
  let lastY = clientY;
  return (event) => {
    if (isActivePhase()) {
      view.yaw -= (event.clientX - lastX) * LOOK_SENSITIVITY;
      view.pitch -= (event.clientY - lastY) * LOOK_SENSITIVITY;
    }
    lastX = event.clientX;
    lastY = event.clientY;
  };
}

function showStick(x, y) {
  byId('knob').style.transform = `translate(${x}px, ${y}px)`;
  byId('stick').classList.toggle('sprint', stick.isSprinting);
}

/** The stick appears under the thumb, wherever it lands in the left part of the screen. */
function startStick({ clientX: centreX, clientY: centreY }) {
  const base = byId('stick');
  const area = byId('moveZone').getBoundingClientRect();
  base.style.left = `${centreX - area.left}px`;
  base.style.top = `${centreY - area.top}px`;
  base.classList.add('held');

  const move = ({ clientX, clientY }) => {
    const x = clientX - centreX;
    const y = clientY - centreY;
    const distance = Math.hypot(x, y) / STICK_RADIUS;
    const reach = Math.min(distance, 1);
    const speed = Math.max(0, (reach - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE));
    const angle = Math.atan2(y, x);
    stick.right = Math.cos(angle) * speed;
    stick.forward = -Math.sin(angle) * speed;
    stick.isSprinting = distance > SPRINT_DISTANCE && stick.forward > SPRINT_MIN_FORWARD;
    showStick(Math.cos(angle) * reach * STICK_RADIUS, Math.sin(angle) * reach * STICK_RADIUS);
  };
  const end = () => {
    Object.assign(stick, { right: 0, forward: 0, isSprinting: false });
    base.classList.remove('held');
    base.style.left = base.style.top = ''; // back to its resting place
    showStick(0, 0);
  };
  return { move, end };
}

/** A button that lights up while pressed. Dragging from it looks around, so a thumb can shoot and aim. */
function connectButton(id, onPress, onRelease) {
  onTouch(id, (event) => {
    byId(id).classList.add('held');
    onPress();
    const end = () => {
      byId(id).classList.remove('held');
      onRelease?.();
    };
    return { move: createLookDrag(event), end };
  });
}

function setTouchMode(isTouch) {
  inputMode.isTouch = isTouch;
  document.body.classList.toggle('touch', isTouch); // index.html shows the matching controls and help
}

export function connectTouchControls() {
  if (!document.fullscreenEnabled || !screen.orientation?.lock) byId('turnBtn').classList.add('hide');
  setTouchMode(matchMedia('(pointer: coarse)').matches);
  // A laptop with a touch screen has both: follow whatever was used last.
  addEventListener('pointerdown', ({ pointerType }) => setTouchMode(pointerType !== 'mouse'), { capture: true });

  onTouch('lookZone', (event) => ({ move: createLookDrag(event) }));
  onTouch('moveZone', startStick);
  connectButton('fireBtn', () => { mouse.isFiring = true; }, () => { mouse.isFiring = false; });
  connectButton('jumpBtn', tryJump);
  connectButton('dashBtn', tryDash);
  connectButton('reloadBtn', startReload);
  connectButton('swapBtn', () => cycleWeapon(1));
  connectButton('pauseBtn', pause); // not a click: browsers send none while another finger is down

  addEventListener('pointermove', (event) => fingers.get(event.pointerId)?.move?.(event));
  for (const type of ['pointerup', 'pointercancel']) {
    addEventListener(type, ({ pointerId }) => {
      fingers.get(pointerId)?.end?.();
      fingers.delete(pointerId);
    });
  }
  byId('lookZone').parentElement.addEventListener('contextmenu', (event) => event.preventDefault());
}

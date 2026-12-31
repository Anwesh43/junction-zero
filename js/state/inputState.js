// What the player is holding down right now. Written by input/controls.js and input/touchControls.js,
// read by the player code.

/** KeyboardEvent.code -> is it held? For example heldKeys.KeyW. */
export const heldKeys = {};

export const mouse = { isFiring: false };

/** The stick on a touch screen: each axis from -1 to 1. */
export const stick = { right: 0, forward: 0, isSprinting: false };

/** Is the game being played by touch? */
export const inputMode = { isTouch: false };


/** Returns 1, -1 or 0 depending on which of two opposite keys is held. */
export const keyAxis = (positiveKey, negativeKey) => (heldKeys[positiveKey] ? 1 : 0) - (heldKeys[negativeKey] ? 1 : 0);

/** Where the player wants to go, from the keys and the stick together. */
export const getMoveInput = () => ({
  forward: keyAxis('KeyW', 'KeyS') + stick.forward,
  right: keyAxis('KeyD', 'KeyA') + stick.right,
});

export const wantsToSprint = () =>
  stick.isSprinting || Boolean(heldKeys.KeyW && (heldKeys.ShiftLeft || heldKeys.ShiftRight));

export function releaseAllInput() {
  for (const code in heldKeys) heldKeys[code] = false;
  mouse.isFiring = false;
  Object.assign(stick, { right: 0, forward: 0, isSprinting: false });
}

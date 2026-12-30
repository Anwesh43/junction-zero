// What the player is holding down right now. Written by input/controls.js, read by the player code.

/** KeyboardEvent.code -> is it held? For example heldKeys.KeyW. */
export const heldKeys = {};

export const mouse = { isFiring: false };

export const isSprintKeyHeld = () => Boolean(heldKeys.ShiftLeft || heldKeys.ShiftRight);

/** Returns 1, -1 or 0 depending on which of two opposite keys is held. */
export const keyAxis = (positiveKey, negativeKey) => (heldKeys[positiveKey] ? 1 : 0) - (heldKeys[negativeKey] ? 1 : 0);

export function releaseAllInput() {
  for (const code in heldKeys) heldKeys[code] = false;
  mouse.isFiring = false;
}

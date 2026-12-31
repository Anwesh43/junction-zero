// Makes the items glow, makes them expire and lets the player collect them.
import { pickups } from '../state/entities.js';
import { game, GamePhase } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { removePickup, updateTakenItems } from './pickupFactory.js';
import { collectPickup } from './pickupRewards.js';

const COLLECT_DISTANCE = 1.5;
const BLINK_BEFORE_EXPIRY = 6;

function animatePickup(pickup, dt) {
  pickup.animationTime += dt;
  pickup.glow.material.opacity = 0.42 + Math.sin(pickup.animationTime * 2) * 0.12; // slow, like breathing
}

/** Counts down the item's life. Returns true when it is over. Items with infinite life never expire. */
function hasExpired(pickup, dt) {
  pickup.life -= dt;
  if (pickup.life < BLINK_BEFORE_EXPIRY) pickup.root.visible = Math.sin(pickup.life * 12) > 0;
  return pickup.life <= 0;
}

function isPlayerTouching(pickup) {
  return Math.hypot(player.position.x - pickup.x, player.position.z - pickup.z) < COLLECT_DISTANCE;
}

export function updatePickups(dt) {
  updateTakenItems(dt);
  // Backwards, because removing an item shifts the ones after it.
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pickup = pickups[i];
    animatePickup(pickup, dt);
    if (hasExpired(pickup, dt)) removePickup(pickup);
    else if (game.phase !== GamePhase.DEAD && isPlayerTouching(pickup)) collectPickup(pickup);
  }
}

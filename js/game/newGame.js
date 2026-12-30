// Clears the street and starts again from level 1.
import { removePickup } from '../pickups/pickupFactory.js';
import { equipGunModel } from '../player/playerModel.js';
import { pickups, zombies } from '../state/entities.js';
import { game, resetView } from '../state/gameState.js';
import { resetPlayer } from '../state/playerState.js';
import { removeZombie } from '../zombies/zombieFactory.js';
import { startLevel } from './levels.js';

export function startNewGame() {
  while (zombies.length) removeZombie(zombies[0]);
  while (pickups.length) removePickup(pickups[0]);
  resetPlayer();
  resetView();
  game.score = 0;
  game.kills = 0;
  game.cameraTrauma = 0;
  equipGunModel();
  startLevel(1);
}

// What happens when a zombie hits the player.
import { soundEffects } from '../audio/soundEffects.js';
import { endGame } from '../game/gameOver.js';
import { addCameraTrauma, game, GamePhase } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { showDamageDirection, showDamageVignette } from '../ui/combatFeedback.js';

const HEAL_DELAY_AFTER_HIT = 4;

/** @param {{x:number, z:number}} source where the hit came from */
export function hurtPlayer(damage, source) {
  if (player.invulnerableTimer > 0 || game.phase === GamePhase.DEAD) return;
  player.health -= damage;
  player.healthRegenDelay = HEAL_DELAY_AFTER_HIT;
  addCameraTrauma(0.45);
  soundEffects.playerHurt();
  showDamageDirection(source);
  showDamageVignette(damage);

  if (player.health <= 0) {
    player.health = 0;
    endGame();
  }
}

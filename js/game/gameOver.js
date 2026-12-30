// Ends the game: stores the best result and shows the "YOU FELL" screen.
import { soundEffects } from '../audio/soundEffects.js';
import { byId, showElement } from '../core/dom.js';
import { game, GamePhase, saveBestResults } from '../state/gameState.js';

const SCREEN_DELAY_MS = 900; // leaves a moment to see what happened

export function endGame() {
  game.phase = GamePhase.DEAD;
  soundEffects.playerDeath();
  document.exitPointerLock?.();

  const isNewBestScore = saveBestResults();
  byId('overS').textContent = `LEVEL ${game.level} · ${game.kills} KILLS · ${game.score} POINTS`;
  byId('overP').textContent = isNewBestScore
    ? 'New best score!'
    : `Best: ${game.bestScore} points (level ${game.bestLevel})`;

  setTimeout(() => {
    showElement('over');
    byId('retryBtn').focus();
  }, SCREEN_DELAY_MS);
}

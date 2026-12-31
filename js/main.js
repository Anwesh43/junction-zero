// Entry point: builds the level, loads the models and runs the frame loop.
// See architecture.md for how the modules fit together.
//   Timer                           https://threejs.org/docs/pages/Timer.html
//   WebGLRenderer.setAnimationLoop  https://threejs.org/docs/pages/WebGLRenderer.html
import * as THREE from 'three';
import { loadModels } from './assets/modelLoader.js';
import { loadSoundSamples } from './audio/soundSamples.js';
import { loadVoiceLines } from './audio/voiceLines.js';
import { updateDeathCamera, updateFollowCamera, updateMenuCamera } from './camera/cameraController.js';
import { adaptQuality } from './core/adaptiveQuality.js';
import { byId } from './core/dom.js';
import { camera, renderer, scene } from './core/renderer.js';
import { updateCutscene } from './cutscenes/cutscenePlayer.js';
import { updateEffects } from './effects/updateEffects.js';
import { startLevel, updateIntermission } from './game/levels.js';
import { updateSpawning } from './game/zombieSpawner.js';
import { connectControls } from './input/controls.js';
import { canPause } from './input/screens.js';
import { connectTouchControls } from './input/touchControls.js';
import { spawnPickup } from './pickups/pickupFactory.js';
import { updatePickups } from './pickups/updatePickups.js';
import { equipGunModel, upgradePlayerModel } from './player/playerModel.js';
import { updatePlayer } from './player/updatePlayer.js';
import { pickups, zombies } from './state/entities.js';
import { game, GamePhase, isActivePhase, view } from './state/gameState.js';
import { inputMode } from './state/inputState.js';
import { player } from './state/playerState.js';
import { updateCombatFeedback } from './ui/combatFeedback.js';
import { updateBanner } from './ui/notifications.js';
import { drawRadar } from './ui/radar.js';
import { updateStatusPanels } from './ui/statusPanels.js';
import { addLoadedModelsToWorld, buildWorld } from './world/buildWorld.js';
import { updateZombies } from './zombies/updateZombies.js';
import { spawnZombie } from './zombies/zombieFactory.js';

const MAX_FRAME_SECONDS = 0.05; // after a stall, continue slowly instead of making one huge step
const HIT_STOP_TIME_SCALE = 0.08;

const timer = new THREE.Timer();
timer.connect(document); // ignores the time during which the tab was hidden

/** Loads the models while the menu is showing. The start button waits for them. */
async function prepareStartButton() {
  const startButton = byId('startBtn');
  startButton.disabled = true;
  loadSoundSamples();
  loadVoiceLines();
  await loadModels((progress) => {
    startButton.textContent = `LOADING ${Math.round(progress * 100)}%`;
  });
  addLoadedModelsToWorld();
  upgradePlayerModel();
  startButton.disabled = false;
  startButton.textContent = 'START';
}

function showBestResult() {
  byId('bestTxt').textContent = game.bestScore
    ? `Best: ${game.bestScore} points · reached level ${game.bestLevel}`
    : '';
}

/** Seconds of game time that this frame covers. */
function getFrameSeconds() {
  timer.update();
  const frameSeconds = Math.min(Math.max(timer.getDelta(), 0), MAX_FRAME_SECONDS);
  if (game.phase === GamePhase.PAUSED || game.hitStopTimer <= 0) return frameSeconds;
  game.hitStopTimer -= frameSeconds;
  return frameSeconds * HIT_STOP_TIME_SCALE;
}

function updateGameplay(dt) {
  if (isActivePhase()) {
    updatePlayer(dt);
    updateIntermission(dt);
  }
  updateSpawning(dt);
  if (game.phase === GamePhase.CUTSCENE) return; // a scene has just begun
  updateZombies(dt);
  updatePickups(dt);
}

function updateCamera(dt) {
  if (game.phase === GamePhase.MENU) updateMenuCamera();
  else if (game.phase === GamePhase.DEAD) updateDeathCamera(dt);
  else updateFollowCamera(dt);
}

function updateInterface(dt) {
  updateCombatFeedback(dt);
  updateBanner(dt);
  if (game.phase === GamePhase.MENU || game.phase === GamePhase.DEAD || game.phase === GamePhase.CUTSCENE) return;
  updateStatusPanels();
  drawRadar();
}

/** Runs once per screen refresh. */
function runFrame(now) {
  const dt = getFrameSeconds();
  if (inputMode.isTouch && canPause()) adaptQuality(now);
  if (game.phase !== GamePhase.PAUSED) {
    game.time += dt;
    if (game.phase === GamePhase.CUTSCENE) {
      updateCutscene(dt);
    } else {
      if (game.phase !== GamePhase.MENU) updateGameplay(dt);
      if (game.phase !== GamePhase.CUTSCENE) updateCamera(dt);
    }
    updateEffects(dt);
    updateInterface(dt);
  }
  renderer.render(scene, camera);
}

buildWorld();
equipGunModel();
connectControls();
connectTouchControls();
showBestResult();
prepareStartButton();
renderer.setAnimationLoop(runFrame);

// For experiments in the browser console, for example __game.startLevel(5).
Object.assign(window, {
  renderer,
  scene,
  __game: { game, player, view, zombies, pickups, spawnZombie, spawnPickup, startLevel },
});

// Entry point: builds everything (by importing it) and runs the frame loop.
import * as THREE from 'three';
import { renderer, scene, camera } from './core.js';
import { upgradeVehicles, scatterProps } from './world.js';  // builds the junction on import
import { updateEffects } from './effects.js';
import { G, view, startLevel, updateSpawning } from './game.js';
import { P, pModel, equipModel, updatePlayer, upgradePlayerModel } from './player.js';
import { loadModels } from './assets.js';
import { zombies, spawnZombie, updateZombies } from './zombies.js';
import { pickups, spawnPickup, updatePickups } from './pickups.js';
import { updateCamera, menuCam } from './camera.js';
import { updateHud, updateHudFx, drawRadar } from './hud.js';
import './input.js';                       // wires keyboard/mouse/buttons
import { lerp, $ } from './utils.js';

const timer = new THREE.Timer(); timer.connect(document);
pModel.root.position.copy(P.pos); equipModel();
// load character models while the menu shows; Start waits for them
const startBtn = $('startBtn'); startBtn.disabled = true;
loadModels(p => startBtn.textContent = `LOADING ${Math.round(p * 100)}%`).then(() => {
  upgradeVehicles(); scatterProps(); upgradePlayerModel(); startBtn.disabled = false; startBtn.textContent = 'START';
});
$('bestTxt').textContent = G.best ? `Best: ${G.best} points · reached level ${G.bestLvl}` : '';

renderer.setAnimationLoop(() => {
  timer.update();
  let dt = Math.min(Math.max(timer.getDelta(), 0), .05);
  if (G.state === 'paused') { renderer.render(scene, camera); return; }
  if (G.hitstop > 0) { G.hitstop -= dt; dt *= .08; }
  G.time += dt;
  if (G.state === 'menu') { menuCam(G.time); updateEffects(dt); updateHudFx(dt); renderer.render(scene, camera); return; }
  if (G.state === 'playing' || G.state === 'intermission') {
    updatePlayer(dt);
    if (G.state === 'intermission') { G.interT -= dt; if (G.interT <= 0) startLevel(G.level + 1); }
  }
  updateSpawning(dt); updateZombies(dt); updatePickups(dt);
  if (G.state !== 'dead') updateCamera(dt);
  else { camera.position.y = lerp(camera.position.y, P.pos.y + 9, dt * .6); camera.lookAt(P.pos.x, 0, P.pos.z); }
  updateEffects(dt); updateHudFx(dt);
  if (G.state !== 'dead') { updateHud(); drawRadar(); }
  renderer.render(scene, camera);
});

// debug/test hooks
Object.assign(window, { renderer, scene, __game: { G, P, view, zombies, pickups, spawnZombie, spawnPickup, startLevel } });

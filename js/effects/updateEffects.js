// Runs every visual effect once per frame.
import { updateBlood } from './blood.js';
import { updateFallingAsh } from './fallingAsh.js';
import { updateFires } from './fireEffects.js';
import { updateGroundMist } from './groundMist.js';
import { updateParticles } from './particles.js';
import { updateSmoke } from './smoke.js';
import { updateStreetLamps } from './streetLampEffects.js';
import { updateTracers } from './tracers.js';

export function updateEffects(dt) {
  updateTracers(dt);
  updateFires(dt);
  updateSmoke(dt);
  updateParticles(dt);
  updateBlood(dt);
  updateFallingAsh(dt);
  updateGroundMist(dt);
  updateStreetLamps();
}

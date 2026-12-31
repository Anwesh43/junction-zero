// Gives the lamps nearest to the view a real light, and makes a faulty one flicker.
import { vec3 } from '../core/math.js';
import { camera } from '../core/renderer.js';
import { game } from '../state/gameState.js';
import { LAMP_BULB_HEIGHT, lampLights, streetLamps } from '../world/streetLamps.js';

const LIGHT_INTENSITY = 230;
const BEAM_OPACITY = 0.8;
const POOL_OPACITY = 0.5;
const LOOK_AHEAD = 9; // metres: lamps in front of the camera matter more than those behind it
const FADE_START = 0.85; // share of the distance at which another lamp takes over

/** Mostly steady, with short dips every few seconds. Never flashes fast. */
function lampBrightness({ isFlickering, seed }) {
  if (!isFlickering) return 1;
  const dip = Math.sin(game.time * 0.9 + seed) * Math.sin(game.time * 2.3 + seed * 2);
  return dip > 0.55 ? 0.35 : 1;
}

export function updateStreetLamps() {
  const ahead = camera.getWorldDirection(vec3()).multiplyScalar(LOOK_AHEAD).add(camera.position);
  for (const lamp of streetLamps) lamp.distance = Math.hypot(lamp.x - ahead.x, lamp.z - ahead.z);
  streetLamps.sort((a, b) => a.distance - b.distance);

  // A light is at zero when it moves to another lamp, and the painted pool replaces it meanwhile.
  const takeover = streetLamps[lampLights.length].distance;
  streetLamps.forEach((lamp, i) => {
    const light = lampLights[i];
    const share = light?.visible
      ? Math.min(1, Math.max(0, (takeover - lamp.distance) / (takeover * (1 - FADE_START))))
      : 0;
    const brightness = lampBrightness(lamp);
    if (light) {
      light.position.set(lamp.x, LAMP_BULB_HEIGHT, lamp.z);
      light.target.position.set(lamp.x, 0, lamp.z);
      light.intensity = LIGHT_INTENSITY * share * brightness;
    }
    lamp.pool.material.opacity = POOL_OPACITY * (1 - share) * brightness;
    lamp.beam.material.opacity = BEAM_OPACITY * brightness;
    lamp.bulb.material.color.setHex(brightness < 1 ? 0x7a5a38 : 0xffe2b0);
  });
}

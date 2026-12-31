// Loads the recorded-style sound effects (assets/sfx/) and plays them. Most sounds have several
// takes: playSample() never picks the same one twice in a row and varies the pitch a little, so
// that automatic fire does not sound like a loop.
//   AudioBufferSourceNode https://developer.mozilla.org/docs/Web/API/AudioBufferSourceNode
//   decodeAudioData       https://developer.mozilla.org/docs/Web/API/BaseAudioContext/decodeAudioData
import { clamp, randomBetween } from '../core/math.js';
import { audio, connectToOutput } from './audioEngine.js';

/** Number of takes of each sound: assets/sfx/pistol_1.mp3, pistol_2.mp3... */
const TAKES = {
  pistol: 3, smg: 4, shotgun: 3, rifle: 4, lmg: 3, empty: 2, reload: 3, switch: 1,
  flesh: 4, headshot: 3, impact: 3,
  groan: 4, zombie_death: 3, horde: 2,
  hurt: 2, player_death: 2, jump: 3, step: 4,
  ammo: 2, weapon: 3, medkit: 2, coffee: 2, bell: 1,
};

const buffers = {}; // name -> decoded takes
const lastTake = {};

/** Starts loading all sounds. A sound that is not ready yet, or fails to load, is just not heard. */
export function loadSoundSamples() {
  // Unlike a normal AudioContext, this one may be used before the player has clicked anything.
  const decoder = new OfflineAudioContext(1, 1, 44100);
  for (const [name, count] of Object.entries(TAKES)) {
    buffers[name] = [];
    for (let take = 1; take <= count; take++) {
      const file = `assets/sfx/${name}_${take}.mp3`;
      fetch(file)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.status))))
        .then((data) => decoder.decodeAudioData(data))
        .then((buffer) => buffers[name].push(buffer))
        .catch((error) => console.warn(`Could not load ${file}`, error));
    }
  }
}

function pickTake(name) {
  const takes = buffers[name];
  if (!takes?.length) return null;
  let index = Math.floor(Math.random() * takes.length);
  if (index === lastTake[name]) index = (index + 1) % takes.length;
  lastTake[name] = index;
  return takes[index];
}

/**
 * @param {string} name key of TAKES
 * @param {object} [options]
 * @param {number} [options.volume] 0 to 1
 * @param {number} [options.pan] -1 = left ear, 1 = right ear
 * @param {number} [options.pitch] 1 = as recorded; lower is deeper and slower
 * @param {number} [options.pitchRange] random change of the pitch, up or down
 * @param {number} [options.delay] seconds
 */
export function playSample(name, { volume = 1, pan = 0, pitch = 1, pitchRange = 0.05, delay = 0 } = {}) {
  if (!audio.context || audio.isMuted || volume < 0.01) return;
  const buffer = pickTake(name);
  if (!buffer) return;
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = pitch * randomBetween(1 - pitchRange, 1 + pitchRange);
  const gain = audio.context.createGain();
  gain.gain.value = volume * randomBetween(0.88, 1);
  const panner = audio.context.createStereoPanner();
  panner.pan.value = clamp(pan, -1, 1);
  source.connect(gain).connect(panner);
  connectToOutput(panner);
  source.start(audio.context.currentTime + delay);
}

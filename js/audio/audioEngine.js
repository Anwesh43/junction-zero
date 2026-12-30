// The Web Audio building blocks for the sound effects. No sound files are used for these:
// noise() and tone() create every effect from filtered noise and simple waves.
//   Web Audio API https://developer.mozilla.org/docs/Web/API/Web_Audio_API
import { randomBetween } from '../core/math.js';

const MASTER_VOLUME = 0.55;
const SILENCE = 0.0001; // exponential ramps cannot reach zero

export const audio = {
  /** @type {AudioContext|null} null until the player starts the game */
  context: null,
  isMuted: false,
};
let masterGain = null;
let noiseBuffer = null;

/** Browsers only allow sound after a click or key press, so call this from one. */
export function initAudio() {
  if (audio.context) return;
  const context = new (window.AudioContext || window.webkitAudioContext)();
  audio.context = context;
  masterGain = context.createGain();
  masterGain.gain.value = MASTER_VOLUME;
  masterGain.connect(context.destination);

  // One second of white noise, shared by all noise effects
  noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  startAmbientWind();
}

/** Looped noise through a low-pass filter that a slow oscillator opens and closes. */
function startAmbientWind() {
  const { context } = audio;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = createFilter('lowpass', 380);
  const volume = context.createGain();
  volume.gain.value = 0.11;

  const gusts = context.createOscillator();
  gusts.frequency.value = 0.07;
  const gustStrength = context.createGain();
  gustStrength.gain.value = 180;
  gusts.connect(gustStrength).connect(filter.frequency);
  gusts.start();

  source.connect(filter).connect(volume).connect(masterGain);
  source.start();
}

export function setSoundEffectsMuted(isMuted) {
  audio.isMuted = isMuted;
  if (masterGain) masterGain.gain.value = isMuted ? 0 : MASTER_VOLUME;
}

export function createFilter(type, frequency, resonance = 1) {
  const filter = audio.context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = resonance;
  return filter;
}

/** A volume control that rises to `peak` in `attack` seconds and dies away in `decay` seconds. */
export function createEnvelope(startTime, attack, peak, decay) {
  const envelope = audio.context.createGain();
  envelope.gain.setValueAtTime(SILENCE, startTime);
  envelope.gain.exponentialRampToValueAtTime(peak, startTime + attack);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, startTime + attack + decay);
  return envelope;
}

/** Sends a node to the speakers. */
export function connectToOutput(node) {
  node.connect(masterGain);
}

/** Plays a burst of filtered noise: gunshots, impacts, whooshes. */
export function noise(startTime, duration, filterType, frequency, resonance, peak) {
  const source = audio.context.createBufferSource();
  source.buffer = noiseBuffer;
  const envelope = createEnvelope(startTime, 0.003, peak, duration);
  source.connect(createFilter(filterType, frequency, resonance)).connect(envelope);
  connectToOutput(envelope);
  source.start(startTime, randomBetween(0, 0.5)); // random start, so repeats sound different
  source.stop(startTime + duration + 0.05);
}

/** Plays a wave that slides from one pitch to another: thumps, clicks, chimes. */
export function tone(startTime, waveType, fromFrequency, toFrequency, duration, peak) {
  const oscillator = audio.context.createOscillator();
  oscillator.type = waveType;
  oscillator.frequency.setValueAtTime(fromFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(toFrequency, 1), startTime + duration);
  const envelope = createEnvelope(startTime, 0.005, peak, duration);
  oscillator.connect(envelope);
  connectToOutput(envelope);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.05);
}

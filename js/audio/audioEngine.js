// The path that all sound effects take to the speakers, and the wind in the background.
//   Web Audio API https://developer.mozilla.org/docs/Web/API/Web_Audio_API
const MASTER_VOLUME = 0.8;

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
  // Holds back the peaks when many shots sound at once, which would otherwise crackle.
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  masterGain.connect(limiter).connect(context.destination);

  // One second of white noise, for the wind
  noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  startAmbientWind();
}

/** Looped noise through a low-pass filter that a slow oscillator opens and closes. */
function startAmbientWind() {
  const { context } = audio;
  const source = createNoiseLoop();
  const filter = createFilter('lowpass', 380);
  const volume = context.createGain();
  volume.gain.value = 0.07;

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

/** Endless white noise. Not started yet. */
export function createNoiseLoop() {
  const source = audio.context.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  return source;
}

/** Stops all sounds where they are, or lets them go on. The music is separate. */
export function setSoundsPaused(isPaused) {
  if (isPaused) audio.context?.suspend();
  else audio.context?.resume();
}

export function createFilter(type, frequency, resonance = 1) {
  const filter = audio.context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = resonance;
  return filter;
}

/** Sends a node to the speakers. */
export function connectToOutput(node) {
  node.connect(masterGain);
}

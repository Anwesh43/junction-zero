// Spoken lines of the cutscenes (assets/voice/).
//   BiquadFilterNode https://developer.mozilla.org/docs/Web/API/BiquadFilterNode
//   DelayNode        https://developer.mozilla.org/docs/Web/API/DelayNode
import { audio, connectToOutput, createFilter, createNoiseLoop } from './audioEngine.js';

const VOICES = [
  'intro_1', 'intro_2', 'intro_3', 'intro_4', 'intro_5', 'intro_6',
  'techie', 'conductor', 'runner', 'constable', 'vendor', 'giant_1', 'giant_2',
];
const VOICE_VOLUME = 1;
const RADIO_HISS = 0.02;
const ECHO_SECONDS = 0.27;
const ECHO_STRENGTH = 0.32;

const buffers = {};
let currentLine = null;

export function loadVoiceLines() {
  const decoder = new OfflineAudioContext(1, 1, 44100); // works before the first click
  for (const name of VOICES) {
    const file = `assets/voice/${name}.mp3`;
    fetch(file)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.status))))
      .then((data) => decoder.decodeAudioData(data))
      .then((buffer) => { buffers[name] = buffer; })
      .catch((error) => console.warn(`Could not load ${file}`, error)); // the subtitle still shows
  }
}

/** Thin sound of a small loudspeaker, with a little hiss. */
function addRadio(source, output, seconds) {
  const lowCut = createFilter('highpass', 450);
  const highCut = createFilter('lowpass', 2800, 1.5);
  source.connect(lowCut).connect(highCut).connect(output);
  const hiss = createNoiseLoop();
  const hissVolume = audio.context.createGain();
  hissVolume.gain.value = RADIO_HISS;
  hiss.connect(hissVolume).connect(lowCut);
  hiss.start();
  hiss.stop(audio.context.currentTime + seconds + 0.15);
}

/** Repeats that get weaker and duller, like a memory. */
function addEcho(source, output) {
  const delay = audio.context.createDelay();
  delay.delayTime.value = ECHO_SECONDS;
  const repeat = audio.context.createGain();
  repeat.gain.value = ECHO_STRENGTH;
  const dull = createFilter('lowpass', 1800);
  source.connect(output);
  source.connect(delay).connect(dull).connect(repeat).connect(output);
  repeat.connect(delay);
}

/** @param {'radio'|'echo'} [effect] */
export function playVoice(name, effect) {
  stopVoice();
  const buffer = buffers[name];
  if (!audio.context || !buffer) return;
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const volume = audio.context.createGain();
  volume.gain.value = VOICE_VOLUME;
  if (effect === 'radio') addRadio(source, volume, buffer.duration);
  else if (effect === 'echo') addEcho(source, volume);
  else source.connect(volume);
  connectToOutput(volume);
  source.start();
  currentLine = volume;
}

/** Fades the current line out quickly, for example when a scene is skipped. */
export function stopVoice() {
  if (!currentLine) return;
  const line = currentLine;
  currentLine = null;
  line.gain.setTargetAtTime(0, audio.context.currentTime, 0.03);
  setTimeout(() => line.disconnect(), 300);
}

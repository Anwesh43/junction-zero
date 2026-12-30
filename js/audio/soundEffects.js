// Every sound effect of the game, by name: soundEffects.reload(), soundEffects.gunshot('smg')...
import { clamp, randomBetween } from '../core/math.js';
import { audio, connectToOutput, createEnvelope, createFilter, noise, tone } from './audioEngine.js';

const GUNSHOT_BOOST = 1.8; // keeps gunshots louder than the music

const GUNSHOTS = {
  pistol: { brightness: 1800, duration: 0.12, volume: 0.5, thumpFrequency: 180 },
  smg: { brightness: 2400, duration: 0.08, volume: 0.35, thumpFrequency: 220 },
  shotgun: { brightness: 900, duration: 0.32, volume: 0.9, thumpFrequency: 90 },
  rifle: { brightness: 1500, duration: 0.16, volume: 0.6, thumpFrequency: 140 },
  lmg: { brightness: 1300, duration: 0.13, volume: 0.5, thumpFrequency: 120 },
};

/** Wraps an effect so it is skipped when sound is off, and gets the current audio time. */
const effect =
  (play) =>
  (...args) => {
    if (!audio.context || audio.isMuted) return;
    play(audio.context.currentTime, ...args);
  };

/** Plays notes one after the other. */
function playNotes(now, frequencies, gap, waveType, duration, volume, pitchSlide = 1) {
  frequencies.forEach((frequency, i) => {
    tone(now + i * gap, waveType, frequency, frequency * pitchSlide, duration, volume);
  });
}

export const soundEffects = {
  gunshot: effect((now, weaponId) => {
    const { brightness, duration, volume, thumpFrequency } = GUNSHOTS[weaponId];
    const loudness = volume * GUNSHOT_BOOST;
    noise(now, duration, 'lowpass', brightness, 0.7, loudness); // crack
    tone(now, 'sine', thumpFrequency, 40, duration * 1.2, loudness * 0.9); // thump
    noise(now + 0.02, duration * 2.5, 'bandpass', 600, 1, loudness * 0.15); // echo
  }),
  emptyClick: effect((now) => tone(now, 'square', 1600, 900, 0.03, 0.08)),
  reload: effect((now) => {
    tone(now, 'square', 700, 500, 0.04, 0.1);
    tone(now + 0.25, 'square', 900, 1200, 0.05, 0.12);
  }),

  zombieHit: effect((now, isHeadshot) => {
    noise(now, 0.08, 'bandpass', isHeadshot ? 2200 : 900, 2, 0.35);
    if (isHeadshot) tone(now, 'triangle', 1800, 2400, 0.06, 0.12);
  }),
  /**
   * @param {number} pan -1 = left ear, 1 = right ear
   * @param {number} volume 0 to 1
   * @param {number} depth higher values sound deeper, for big zombies
   */
  zombieGroan: effect((now, pan, volume, depth) => {
    if (volume < 0.02) return;
    const oscillator = audio.context.createOscillator();
    oscillator.type = 'sawtooth';
    const pitch = randomBetween(70, 120) / depth;
    oscillator.frequency.setValueAtTime(pitch, now);
    oscillator.frequency.linearRampToValueAtTime(pitch * randomBetween(0.6, 0.85), now + 0.9);
    const throat = createFilter('lowpass', randomBetween(400, 700), 6);
    const panner = audio.context.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    oscillator.connect(throat).connect(createEnvelope(now, 0.15, 0.22 * volume, 0.9)).connect(panner);
    connectToOutput(panner);
    oscillator.start(now);
    oscillator.stop(now + 1.2);
  }),

  playerHurt: effect((now) => {
    tone(now, 'sine', 140, 50, 0.25, 0.6);
    noise(now, 0.2, 'lowpass', 500, 1, 0.4);
  }),
  playerDeath: effect((now) => {
    tone(now, 'sawtooth', 200, 30, 1.5, 0.3);
    noise(now, 1.5, 'lowpass', 300, 1, 0.4);
  }),
  /** Also used for jumping. */
  dash: effect((now) => noise(now, 0.18, 'highpass', 1500, 1, 0.18)),

  pickup: effect((now) => playNotes(now, [660, 880, 1320], 0.07, 'triangle', 0.15, 0.18)),
  powerUp: effect((now) => playNotes(now, [330, 440, 660, 880], 0.06, 'sawtooth', 0.2, 0.09, 1.02)),
  levelStart: effect((now) => {
    playNotes(now, [220, 277, 330, 440], 0.12, 'sawtooth', 0.5, 0.08);
    noise(now, 1.2, 'lowpass', 200, 1, 0.4);
  }),
  levelCleared: effect((now) => playNotes(now, [523, 659, 784, 1046], 0.1, 'triangle', 0.35, 0.15)),
};

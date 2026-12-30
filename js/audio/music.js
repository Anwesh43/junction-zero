// Background music (assets/music.mp3, generated with ElevenLabs Music) and the mute switch.
import { audio, setSoundEffectsMuted } from './audioEngine.js';

const NORMAL_VOLUME = 0.15;
const PAUSED_VOLUME = 0.06;

const music = new Audio('assets/music.mp3');
music.loop = true;
music.volume = NORMAL_VOLUME;
music.preload = 'auto';

export function playMusic() {
  music.muted = audio.isMuted;
  music.play().catch(() => {}); // the game works without music if the browser refuses to play
}

/** Lowers the music while the game is paused. */
export function setMusicDucked(isDucked) {
  music.volume = isDucked ? PAUSED_VOLUME : NORMAL_VOLUME;
}

/** Turns all sound off or on. Returns true when it is now muted. */
export function toggleMute() {
  setSoundEffectsMuted(!audio.isMuted);
  music.muted = audio.isMuted;
  return audio.isMuted;
}

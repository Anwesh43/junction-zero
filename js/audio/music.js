// Background music (assets/music.mp3, generated with ElevenLabs Music) and the mute switch.
import { audio, setSoundEffectsMuted } from './audioEngine.js';

const NORMAL_VOLUME = 0.15;
const PAUSED_VOLUME = 0.06;

const music = new Audio('assets/music.mp3');
music.loop = true;
music.volume = NORMAL_VOLUME;
music.preload = 'auto';

let volumeControl = null;

/** iPhones ignore `music.volume`. There the music goes through a volume control of the sound engine. */
function connectVolumeControl() {
  if (music.volume === NORMAL_VOLUME || volumeControl || !audio.context) return;
  volumeControl = audio.context.createGain();
  volumeControl.gain.value = NORMAL_VOLUME;
  audio.context.createMediaElementSource(music).connect(volumeControl).connect(audio.context.destination);
}

export function playMusic() {
  connectVolumeControl();
  music.muted = audio.isMuted;
  music.play().catch(() => {}); // the game works without music if the browser refuses to play
}

/** Lowers the music while the game is paused. */
export function setMusicDucked(isDucked) {
  const volume = isDucked ? PAUSED_VOLUME : NORMAL_VOLUME;
  if (volumeControl) volumeControl.gain.value = volume;
  else music.volume = volume;
}

export const pauseMusic = () => music.pause();

/** Turns all sound off or on. Returns true when it is now muted. */
export function toggleMute() {
  setSoundEffectsMuted(!audio.isMuted);
  music.muted = audio.isMuted;
  return audio.isMuted;
}

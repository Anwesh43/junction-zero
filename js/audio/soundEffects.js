// Every sound effect of the game, by name: soundEffects.reload(), soundEffects.gunshot('smg')...
import { clamp } from '../core/math.js';
import { view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { playSample } from './soundSamples.js';

const GUNSHOT_VOLUMES = { pistol: 0.75, smg: 0.6, shotgun: 1, rifle: 0.8, lmg: 0.8 };
const HEARING_DISTANCE = 45;
const IMPACT_GAP_MS = 45; // the pellets of one shotgun blast make one sound

let lastImpactTime = 0;

/** Where a sound comes from: quieter when far away, and in the ear on that side of the view. */
function hearFrom({ x, z }) {
  const offsetX = x - player.position.x;
  const offsetZ = z - player.position.z;
  const distance = Math.hypot(offsetX, offsetZ);
  const side = distance < 0.5 ? 0 : (offsetX * Math.cos(view.yaw) - offsetZ * Math.sin(view.yaw)) / distance;
  return { pan: side * 0.8, volume: clamp(1 - distance / HEARING_DISTANCE, 0, 1) ** 1.5 };
}

function playAt(name, position, { volume = 1, ...options } = {}) {
  const heard = hearFrom(position);
  playSample(name, { ...options, pan: heard.pan, volume: volume * heard.volume });
}

export const soundEffects = {
  gunshot: (weaponId) => playSample(weaponId, { volume: GUNSHOT_VOLUMES[weaponId], pitchRange: 0.03 }),
  emptyClick: () => playSample('empty', { volume: 0.3 }),
  reload: () => playSample('reload', { volume: 0.4 }),
  switchWeapon: () => playSample('switch', { volume: 0.4 }),
  bulletImpact(position) {
    const now = performance.now();
    if (now - lastImpactTime < IMPACT_GAP_MS) return;
    lastImpactTime = now;
    playAt('impact', position, { volume: 0.4, pitchRange: 0.12 });
  },

  zombieHit(isHeadshot, position) {
    playAt(isHeadshot ? 'headshot' : 'flesh', position, { volume: isHeadshot ? 0.7 : 0.55, pitchRange: 0.1 });
  },
  /** @param {number} depth higher values sound deeper, for big zombies */
  zombieGroan: (position, depth) => playAt('groan', position, { volume: 0.4, pitch: 1 / depth, pitchRange: 0.14 }),
  zombieDeath: (position, depth) => playAt('zombie_death', position, { volume: 0.55, pitch: 1 / depth, pitchRange: 0.12 }),

  /** In a cutscene: close by, wherever the player is. */
  sceneGroan: (depth) => playSample('groan', { volume: 0.45, pitch: 1 / depth }),
  /** Footstep of something huge: a bullet impact, played very low. */
  heavyStep: (volume) => playSample('impact', { volume, pitch: 0.28 }),

  playerHurt: () => playSample('hurt', { volume: 0.6 }),
  playerDeath: () => playSample('player_death', { volume: 0.8, pitchRange: 0 }),
  /** Also used for jumping. */
  dash: () => playSample('jump', { volume: 0.35 }),
  footstep: (isSprinting) => playSample('step', { volume: isSprinting ? 0.26 : 0.17, pitchRange: 0.1 }),

  /** @param {'weapon'|'ammo'|'power'|'medkit'|'heart'|'coffee'} type what was picked up */
  pickup(type) {
    const sounds = { weapon: 'weapon', ammo: 'ammo', power: 'ammo', medkit: 'medkit', heart: 'medkit', coffee: 'coffee' };
    playSample(sounds[type], { volume: 0.5 });
  },
  levelStart: () => playSample('horde', { volume: 0.5 }),
  levelCleared: () => playSample('bell', { volume: 0.45, pitchRange: 0 }),
};

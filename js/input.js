import { $ } from './utils.js';
import { initAudio, toggleMute, playMusic, setMusicDucked } from './audio.js';
import { startReload, switchWeapon } from './combat.js';
import { canvas } from './core.js';
import { G, view, resetGame } from './game.js';
import { toast } from './hud.js';
import { P, tryDash, tryJump } from './player.js';
import { WORDER } from './weapons.js';

export const keys={};
export const input={mouseDown:false};
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(G.state==='dead'&&e.code==='Enter'&&!$('over').classList.contains('hide')){restart();return;}
  if(G.state==='menu'&&e.code==='Enter'){if(!$('startBtn').disabled)start();return;}
  if(e.code==='Escape'||e.code==='KeyP'){ if(G.state==='playing'||G.state==='intermission') pauseGame(); else if(G.state==='paused'&&e.code==='KeyP') resume(); return; }
  if(G.state!=='playing'&&G.state!=='intermission') return;
  if(e.code==='KeyR') startReload();
  if(e.code==='KeyM'){const mu=toggleMute();toast(mu?'Sound off':'Sound on');}
  if(e.code==='KeyQ'){const own=WORDER.filter(k=>P.weapons[k]);switchWeapon(own[(own.indexOf(P.cur)+1)%own.length]);}
  const n=+e.key; if(n>=1&&n<=5) switchWeapon(WORDER[n-1]);
  if(e.code==='Space'&&!e.repeat) tryJump();
  if(e.code==='KeyC'&&!e.repeat) tryDash();
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;input.mouseDown=false;});
canvas.addEventListener('mousedown',e=>{ if(e.button!==0) return; if((G.state==='playing'||G.state==='intermission')){ if(document.pointerLockElement!==canvas) lock(); input.mouseDown=true; } });
addEventListener('mouseup',e=>{if(e.button===0)input.mouseDown=false;});
addEventListener('mousemove',e=>{ if(document.pointerLockElement!==canvas) return; view.yaw-=e.movementX*.0022; view.pitch-=e.movementY*.0022; });
addEventListener('wheel',e=>{ if(G.state!=='playing'&&G.state!=='intermission')return; const own=WORDER.filter(k=>P.weapons[k]); const i=own.indexOf(P.cur); switchWeapon(own[(i+(e.deltaY>0?1:own.length-1))%own.length]); },{passive:true});
export let wasLocked=false;
document.addEventListener('pointerlockchange',()=>{ const l=document.pointerLockElement===canvas; if(wasLocked&&!l&&(G.state==='playing'||G.state==='intermission')) pauseGame(); wasLocked=l; });
export function lock(){ try{ const r=canvas.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(e){} }
export let pausedFrom='playing';
export function pauseGame(){ pausedFrom=G.state; G.state='paused'; input.mouseDown=false; $('pause').classList.remove('hide'); setMusicDucked(true); $('resumeBtn').focus(); }
export function resume(){ $('pause').classList.add('hide'); setMusicDucked(false); G.state=pausedFrom; lock(); }
export function start(){ initAudio(); playMusic(); $('menu').classList.add('hide'); $('hud').classList.remove('hide'); resetGame(); lock(); }
export function restart(){ $('over').classList.add('hide'); resetGame(); lock(); }
$('startBtn').onclick=start; $('resumeBtn').onclick=resume; $('retryBtn').onclick=restart;

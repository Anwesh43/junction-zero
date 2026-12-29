import { sfx } from './audio.js';
import { LIM } from './config.js';
import { toast, banner } from './hud.js';
import { pickups, spawnPickup, removePickup, freeSpot } from './pickups.js';
import { P, equipModel } from './player.js';
import { rand, pick, $ } from './utils.js';
import { WEAPONS, WORDER } from './weapons.js';
import { zombies, lvlMods, spawnZombie, removeZombie } from './zombies.js';

export const G={state:'menu',level:0,score:0,kills:0,toSpawn:0,spawnT:0,interT:0,best:+(localStorage.getItem('ffr_best')||0),bestLvl:+(localStorage.getItem('ffr_bestlvl')||0),hitstop:0,trauma:0,time:0,bossSpawned:false,levelStart:0};
export const view={yaw:0,pitch:-0.06};
export const SPAWNS=[{name:'north',x:0,z:-LIM+2,ax:'x'},{name:'east',x:LIM-2,z:0,ax:'z'},{name:'west',x:-LIM+2,z:0,ax:'z'}];

export function resetGame(){
  for(const z of zombies) removeZombie(z); zombies.length=0;
  while(pickups.length) removePickup(pickups[0]);
  Object.assign(P,{hp:100,maxHp:100,st:100,maxSt:100,dmgMult:1,inv:0,dashT:0,dashCd:0,reloadT:0,fireT:0,bloom:0,cur:'pistol',vy:0,grounded:true,weapons:{pistol:{mag:12,res:Infinity}},regenT:0});
  P.pos.set(0,0,6); P.vel.set(0,0,0); view.yaw=0; view.pitch=-0.06; G.score=0; G.kills=0; G.trauma=0; equipModel();
  startLevel(1);
}
export const UNLOCK={1:'smg',2:'shotgun',3:'rifle',5:'lmg'};
export function startLevel(n){
  G.level=n; G.toSpawn=7+(n-1)*5; G.spawnT=2.2; G.state='playing'; G.bossSpawned=n%5!==0; G.levelStart=G.time;
  const L=lvlMods(n);
  if(n===1) banner('LEVEL 1','They are coming from three roads. Hold the junction.');
  else banner('LEVEL '+n, n%5===0?'A GIANT is coming. Zombies are stronger: +'+Math.round((L.hp-1)*100)+'% health, +'+Math.round((L.dmg-1)*100)+'% damage':'The dead grow stronger: +'+Math.round((L.hp-1)*100)+'% health, +'+Math.round((L.dmg-1)*100)+'% damage, +'+Math.round((L.spd-1)*100)+'% speed');
  sfx.level();
  const w=UNLOCK[n]; if(w&&!P.weapons[w]){const [x,z]=freeSpot(10,22);spawnPickup('weapon',x,z,{weapon:w});setTimeout(()=>toast('A '+WEAPONS[w].name+' crate dropped nearby. Check the radar.','#ffb02e'),2400);}
  else if(n>5){const [x,z]=freeSpot(10,24);spawnPickup('weapon',x,z,{weapon:pick(WORDER.slice(1))});}
}
export function levelCleared(){
  G.state='intermission'; G.interT=7; sfx.clear();
  banner('LEVEL '+G.level+' CLEARED','Grab the supplies. Next wave in 7 seconds.');
  const drops=['ammo','medkit','power', G.level%2?'coffee':'heart'];
  if(G.level%3===0) drops.push(G.level%2?'heart':'coffee');
  for(const t of drops){const [x,z]=freeSpot(4,14);spawnPickup(t,x,z);}
  G.score+=100*G.level;
}
export function gameOver(){
  G.state='dead'; sfx.die(); document.exitPointerLock?.();
  const newBest=G.score>G.best; if(newBest){G.best=G.score;localStorage.setItem('ffr_best',G.best);} if(G.level>G.bestLvl){G.bestLvl=G.level;localStorage.setItem('ffr_bestlvl',G.level);}
  $('overS').textContent=`LEVEL ${G.level} · ${G.kills} KILLS · ${G.score} POINTS`;
  $('overP').textContent=newBest?'New best score!':`Best: ${G.best} points (level ${G.bestLvl})`;
  setTimeout(()=>{$('over').classList.remove('hide');$('retryBtn').focus();},900);
}

export function updateSpawning(dt){
  if(G.state!=='playing') return;
  const alive=zombies.filter(z=>!z.dead).length; const cap=Math.min(36,9+G.level*3);
  if(!G.bossSpawned&&G.time-G.levelStart>8){ G.bossSpawned=true; const s=pick(SPAWNS); spawnZombie('tank',s.x,s.z); toast('⚠ A GIANT is coming down the '+s.name+' road!','#ff4bff'); G.trauma=.5; }
  G.spawnT-=dt;
  if(G.toSpawn>0&&G.spawnT<=0&&alive<cap){
    G.spawnT=Math.max(.35,1.4-G.level*.08);
    const opts=SPAWNS.filter(s=>Math.hypot(s.x-P.pos.x,s.z-P.pos.z)>20); const s=pick(opts.length?opts:SPAWNS);
    const off=rand(-8.5,8.5); const x=s.ax==='x'?off:s.x, z=s.ax==='z'?off:s.z;
    const r=Math.random(); const rc=G.level>=2?Math.min(.35,.08+.05*G.level):0, bc=G.level>=3?Math.min(.22,.03+.025*G.level):0;
    const dc=G.level>=2?Math.min(.22,.04+.03*G.level):0; // zombie dogs from level 2
    spawnZombie(r<bc?'brute':r<bc+rc?'runner':r<bc+rc+dc?'dog':'walker',x,z); G.toSpawn--;
  }
  if(G.toSpawn===0&&alive===0&&G.bossSpawned) levelCleared();
}

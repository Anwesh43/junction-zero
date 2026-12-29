import { tmpV2 } from './combat.js';
import { ROAD, LIM, SOUTH } from './config.js';
import { camera } from './core.js';
import { G, view, SPAWNS } from './game.js';
import { pickups, PK } from './pickups.js';
import { P } from './player.js';
import { V, $ } from './utils.js';
import { WEAPONS, WORDER } from './weapons.js';
import { world } from './world.js';
import { zombies } from './zombies.js';

export function toast(txt,col='#fff'){const d=document.createElement('div');d.className='toast';d.style.color=col;d.textContent=txt;$('toasts').appendChild(d);setTimeout(()=>d.remove(),2300);while($('toasts').children.length>4)$('toasts').firstChild.remove();}
export let bannerT=0;
export function banner(t,s){$('bt').textContent=t;$('bs').textContent=s;$('banner').style.opacity=1;bannerT=3.2;}
export const numPool=[]; for(let i=0;i<30;i++){const d=document.createElement('div');d.className='num';d.style.display='none';$('nums').appendChild(d);numPool.push({d,life:0,p:V()});} let numIdx=0;
export function dmgNum(p,v,head){const n=numPool[numIdx];numIdx=(numIdx+1)%numPool.length;n.life=.75;n.p.copy(p);n.d.textContent=Math.round(v);n.d.style.color=head?'#ff4b3a':'#fff';n.d.style.fontSize=head?'21px':'16px';n.d.style.display='block';}
export const dirPool=[]; for(let i=0;i<6;i++){const d=document.createElement('div');d.className='dir';d.style.opacity=0;$('dirs').appendChild(d);dirPool.push({d,life:0,ang:0});} let dirIdx=0;
export function hurtDir(fromX,fromZ){const dx=fromX-P.pos.x,dz=fromZ-P.pos.z;const world=Math.atan2(dx,-dz);const n=dirPool[dirIdx];dirIdx=(dirIdx+1)%dirPool.length;n.life=1;n.ang=world;}
export let hitT=0;
export function hitMarker(head){const h=$('hit');h.className=head?'head':'';h.style.opacity=1;hitT=.12;}
export const radar=$('radar').getContext('2d');
export function drawRadar(){
  const R=85,S=R/45; radar.clearRect(0,0,170,170); radar.save(); radar.beginPath();radar.arc(R,R,R-1,0,7);radar.clip();
  radar.translate(R,R); radar.rotate(view.yaw); // forward up
  radar.translate(-P.pos.x*S,-P.pos.z*S);
  radar.fillStyle='rgba(160,150,135,.28)'; radar.fillRect(-ROAD*S,-LIM*S,ROAD*2*S,(LIM+SOUTH)*S); radar.fillRect(-LIM*S,-ROAD*S,LIM*2*S,ROAD*2*S);
  radar.fillStyle='rgba(255,60,40,.5)';
  for(const s of SPAWNS){radar.beginPath();radar.arc(s.x*S,s.z*S,5,0,7);radar.fill();}
  for(const p of pickups){radar.fillStyle='#'+PK[p.type].col.toString(16).padStart(6,'0');radar.fillRect(p.x*S-3.5,p.z*S-3.5,7,7);}
  for(const z of zombies){if(z.dead)continue;radar.fillStyle=z.type==='tank'?'#ff00ff':z.type==='brute'?'#ff7a00':'#ff2a2a';const r=z.type==='tank'?5:z.type==='brute'?3.5:2.5;radar.beginPath();radar.arc(z.pos.x*S,z.pos.z*S,r,0,7);radar.fill();}
  radar.restore();
  radar.fillStyle='#fff';radar.beginPath();radar.moveTo(R,R-7);radar.lineTo(R-5,R+5);radar.lineTo(R+5,R+5);radar.fill();
  radar.strokeStyle='rgba(255,255,255,.15)';radar.beginPath();radar.arc(R,R,R*.5,0,7);radar.stroke();
}
export let lastHud='';
export function updateHud(){
  const w=WEAPONS[P.cur], ws=P.weapons[P.cur];
  $('hpb').style.width=(P.hp/P.maxHp*100)+'%'; $('hpt').textContent=Math.ceil(P.hp)+' / '+P.maxHp;
  $('stb').style.width=(P.st/P.maxSt*100)+'%'; $('stt').textContent=Math.floor(P.st)+' / '+P.maxSt;
  const alive=zombies.filter(z=>!z.dead).length;
  const s=`${w.name}|${ws.mag}|${ws.res}|${P.reloadT>0}|${G.score}|${G.kills}|${P.dmgMult}|${G.level}|${alive}|${G.toSpawn}|${G.state}|${Object.keys(P.weapons).join()}|${Math.ceil(G.interT)}`;
  if(s===lastHud) return; lastHud=s;
  $('wname').textContent=w.name; $('ammo').innerHTML=`${ws.mag}<small> / ${ws.res===Infinity?'∞':ws.res}</small>`;
  $('reload').textContent=P.reloadT>0?'RELOADING…':(ws.mag===0&&ws.res===0?'NO AMMO: switch weapon':(ws.mag<=Math.ceil(w.mag*.25)?'Low ammo: press R':''));
  $('slots').innerHTML=WORDER.map(k=>`<span class="${P.weapons[k]?'own':''} ${k===P.cur?'cur':''}">${WEAPONS[k].key} ${k.toUpperCase()}</span>`).join('');
  $('stats').innerHTML=`SCORE <b>${G.score}</b><br>KILLS <b>${G.kills}</b><br>ATTACK <b>×${P.dmgMult.toFixed(2)}</b> · <span style="opacity:.8">${Math.round(w.dmg*w.pellets*P.dmgMult)} dmg/shot</span>`;
  $('lvlt').textContent='LEVEL '+G.level;
  $('lvls').textContent=G.state==='intermission'?`NEXT WAVE IN ${Math.ceil(G.interT)}`:`ZOMBIES LEFT: ${alive+G.toSpawn}`;
}

export function updateHudFx(dt){
  const w=innerWidth,h=innerHeight;
  for(const n of numPool){ if(n.life<=0) continue; n.life-=dt; if(n.life<=0){n.d.style.display='none';continue;} n.p.y+=dt*1.2; tmpV2.copy(n.p).project(camera);
    if(tmpV2.z>1){n.d.style.display='none';continue;} n.d.style.display='block'; n.d.style.left=((tmpV2.x+1)/2*w)+'px'; n.d.style.top=((1-tmpV2.y)/2*h)+'px'; n.d.style.opacity=Math.min(1,n.life*3); }
  for(const d of dirPool){ if(d.life<=0){d.d.style.opacity=0;continue;} d.life-=dt; d.d.style.opacity=d.life; d.d.style.transform=`rotate(${(d.ang+view.yaw)}rad)`; }
  const vg=$('vig'); vg.style.opacity=Math.max(0,(+vg.style.opacity||0)-dt*1.5);
  $('lowhp').style.opacity=P.hp<P.maxHp*.3&&G.state!=='menu'?(.6+Math.sin(G.time*6)*.3):0;
  if(hitT>0){hitT-=dt;if(hitT<=0)$('hit').style.opacity=0;}
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').style.opacity=0;}
  // crosshair spread
  const gap=6+(WEAPONS[P.cur].spread+P.bloom)*300+(P.vel.length()>6?6:0);
  $('ch1').style.left=(-gap-9)+'px';$('ch2').style.left=gap+'px';$('cv1').style.top=(-gap-9)+'px';$('cv2').style.top=gap+'px';
}

import { sfx } from './audio.js';
import { rayStatic } from './collision.js';
import { camera } from './core.js';
import { pts, emit, tracer, bloodDecal, flash, flashLight } from './effects.js';
import { G, view, gameOver } from './game.js';
import { toast, dmgNum, hurtDir, hitMarker } from './hud.js';
import { PK, spawnPickup, removePickup } from './pickups.js';
import { P, pModel, equipModel } from './player.js';
import { rand, pick, V, $ } from './utils.js';
import { WEAPONS } from './weapons.js';
import { zombies } from './zombies.js';

export const tmpV=V(),tmpV2=V();
export function camForward(out){return out.set(0,0,-1).applyQuaternion(camera.quaternion);}
export function rayZombie(z,o,d){ // vertical cylinder + top
  const r=z.r*1.05, h=z.h||1.85*z.scale; const ox=o.x-z.pos.x, oz=o.z-z.pos.z;
  const a=d.x*d.x+d.z*d.z; if(a<1e-9) return null; const b=2*(ox*d.x+oz*d.z), c=ox*ox+oz*oz-r*r; const disc=b*b-4*a*c; if(disc<0) return null;
  const sq=Math.sqrt(disc); const t1=(-b-sq)/(2*a), t2=(-b+sq)/(2*a); if(t2<0) return null;
  let t=t1; let y=o.y+d.y*t; if(y>=0&&y<=h) return {t,y:y/h};
  if(y>h&&d.y<0){const tt=(h-o.y)/d.y; if(tt>=t1&&tt<=t2) return {t:tt,y:1};}
  return null;
}
export function fire(){
  const w=WEAPONS[P.cur], ws=P.weapons[P.cur];
  if(P.reloadT>0||P.fireT>0) return;
  if(ws.mag<=0){ if(ws.res>0) startReload(); else {sfx.click();P.fireT=.25;} return; }
  ws.mag--; P.fireT=w.int; sfx.shot(P.cur);
  const muzzle=pModel.gun.userData.muzzle.getWorldPosition(V());
  const fwd=camForward(V()); const o=camera.position.clone();
  const pivot=P.pos.clone().add(V(0,1.6,0)); const tMin=Math.max(0,tmpV.subVectors(pivot,o).dot(fwd));
  const spread=w.spread+P.bloom+(P.vel.length()>6?.015:0);
  const right=V(1,0,0).applyQuaternion(camera.quaternion), up=V(0,1,0).applyQuaternion(camera.quaternion);
  const hitsBy=new Map();
  for(let k=0;k<w.pellets;k++){
    const d=fwd.clone().addScaledVector(right,rand(-1,1)*spread).addScaledVector(up,rand(-1,1)*spread).normalize();
    const o2=o.clone().addScaledVector(d,tMin);
    let best=rayStatic(o2,d,150), hitZ=null, hy=0;
    for(const z of zombies){ if(z.dead) continue; const h=rayZombie(z,o2,d); if(h&&h.t<best){best=h.t;hitZ=z;hy=h.y;} }
    const hp=o2.clone().addScaledVector(d,best);
    tracer(muzzle,hp);
    if(hitZ){ const head=hy>.8; const dmg=w.dmg*P.dmgMult*(head?2:1)*rand(.92,1.08);
      const e=hitsBy.get(hitZ)||{dmg:0,head:false,p:hp,dir:d}; e.dmg+=dmg; e.head=e.head||head; hitsBy.set(hitZ,e);
      emit(hp.x,hp.y,hp.z,head?14:7,0x8a0a0a,2.2,9.8,.5);
    } else if(best<150){ emit(hp.x,hp.y+.02,hp.z,5,0xffd080,3,9.8,.25); emit(hp.x,hp.y+.02,hp.z,4,0x9a9080,1,3,.6); }
  }
  for(const [z,e] of hitsBy) damageZombie(z,e.dmg,e.head,e.p,e.dir);
  flash.visible=true; flash.position.copy(muzzle); flash.rotation.z=rand(0,3); flash.scale.setScalar(P.cur==='shotgun'?1.6:1); flashLight.position.copy(muzzle); flashLight.intensity=P.cur==='shotgun'?40:22;
  setTimeout(()=>{flash.visible=false;flashLight.intensity=0;},40);
  P.bloom=Math.min(.06,P.bloom+w.kick*.6); view.pitch+=w.kick*(P.cur==='shotgun'?1.2:1); view.yaw+=rand(-1,1)*w.kick*.3;
  G.trauma=Math.min(1,G.trauma+(P.cur==='shotgun'?.25:.06));
  if(ws.mag===0&&ws.res>0) setTimeout(()=>{if(P.weapons[P.cur]===ws&&ws.mag===0)startReload();},180);
}
export function startReload(){const w=WEAPONS[P.cur],ws=P.weapons[P.cur]; if(P.reloadT>0||ws.mag>=w.mag||ws.res<=0) return; P.reloadT=w.reload; sfx.reload();}
export function finishReload(){const w=WEAPONS[P.cur],ws=P.weapons[P.cur]; const need=w.mag-ws.mag; const take=Math.min(need,ws.res); ws.mag+=take; if(ws.res!==Infinity) ws.res-=take;}
export function switchWeapon(k){ if(!P.weapons[k]||k===P.cur) return; P.cur=k; P.reloadT=0; P.fireT=.25; equipModel(); sfx.reload(); }
export function damageZombie(z,dmg,head,p,dir){
  z.hp-=dmg; z.flash=.08; z.stagger=Math.max(z.stagger,z.type==='tank'?.04:.12);
  if(z.type!=='tank'&&z.type!=='brute'){z.vel.x+=dir.x*1.8;z.vel.z+=dir.z*1.8;}
  dmgNum(V(p.x,p.y+.3,p.z),dmg,head); hitMarker(head); sfx.hit(head);
  if(z.hp<=0) killZombie(z,head,dir);
}
export function killZombie(z,head,dir){
  z.dead=true; z.deadT=0; z.fallDir=Math.atan2(dir.x,dir.z);
  G.kills++; const pts=Math.round(z.pts*G.level*(head?1.5:1)); G.score+=pts;
  emit(z.pos.x,1.2*z.scale,z.pos.z,22,0x7a0808,3,9.8,.7); bloodDecal(z.pos.x+dir.x,z.pos.z+dir.z,rand(1.4,2.4)*z.scale);
  if(head||z.type==='brute'||z.type==='tank'){G.hitstop=z.type==='tank'?.25:.05;}
  // drops
  const r=Math.random(); const ch=z.type==='tank'?1:z.type==='brute'?.5:.16;
  if(r<ch){ const t=z.type==='tank'?'heart':pick(['ammo','ammo','ammo','medkit','medkit','power','coffee','heart']); spawnPickup(t,z.pos.x,z.pos.z,{life:25}); }
  if(z.type==='tank'){spawnPickup('power',z.pos.x+2,z.pos.z,{life:40});spawnPickup('ammo',z.pos.x-2,z.pos.z,{life:40});}
}
export function collect(p){
  const ws=P.weapons;
  switch(p.type){
    case 'weapon':{const w=p.weapon; if(!ws[w]){ws[w]={mag:WEAPONS[w].mag,res:WEAPONS[w].start};P.dmgMult=+(P.dmgMult+.05).toFixed(2);switchWeapon(w);toast('NEW WEAPON: '+WEAPONS[w].name+' · ATTACK UP','#ffb02e');}
      else{ws[w].res+=WEAPONS[w].mag*2;P.dmgMult=+(P.dmgMult+.05).toFixed(2);toast(WEAPONS[w].name+' AMMO + ATTACK +5%','#ffb02e');} sfx.power(); break;}
    case 'ammo':{for(const k in ws){if(ws[k].res!==Infinity)ws[k].res+=Math.round(WEAPONS[k].mag*1.5);} toast('+ AMMO for every gun','#9acd32'); sfx.pickup(); break;}
    case 'power':{P.dmgMult=+(P.dmgMult+.15).toFixed(2); toast('POWER ROUNDS · ATTACK +15%','#ff5a3c'); sfx.power(); break;}
    case 'medkit':{P.hp=Math.min(P.maxHp,P.hp+45); toast('+45 HEALTH','#ffffff'); sfx.pickup(); break;}
    case 'heart':{P.maxHp=Math.min(400,P.maxHp+20); P.hp=Math.min(P.maxHp,P.hp+40); toast('MAX HEALTH +20','#ff3b6b'); sfx.power(); break;}
    case 'coffee':{P.maxSt=Math.min(300,P.maxSt+20); P.st=P.maxSt; toast('FILTER COFFEE · MAX STAMINA +20','#5fd4ff'); sfx.pickup(); break;}
  }
  emit(p.x,.8,p.z,24,PK[p.type].col,2.5,4,.6,1.5);
  G.score+=5; removePickup(p);
}
export function hurtPlayer(dmg,fromX,fromZ){
  if(P.inv>0||G.state==='dead') return;
  P.hp-=dmg; P.hurtCd=.35; P.regenT=4; G.trauma=Math.min(1,G.trauma+.45); sfx.hurt(); hurtDir(fromX,fromZ);
  $('vig').style.opacity=Math.min(1,.4+dmg/30);
  if(P.hp<=0){P.hp=0;gameOver();}
}

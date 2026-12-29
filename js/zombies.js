import { hurtPlayer } from './combat.js';
import { sfx } from './audio.js';
import * as THREE from 'three';
import { geo, buildBody } from './characters.js';
import { pushOut, surfaceY } from './collision.js';
import { LIM, SOUTH } from './config.js';
import { scene } from './core.js';
import { pts, flash } from './effects.js';
import { G, view } from './game.js';
import { M } from './materials.js';
import { makeRig } from './assets.js';
import { P } from './player.js';
import { rand, pick, clamp, V } from './utils.js';

export const skinMats=[0x7d8f6a,0x8a8f78,0x6f7d5c,0x9a9a7e,0x6a6e5a].map(c=>c);
export const shirtCols=[0xd8b4c4,0x2e4f8a,0x8a2c2c,0xd6d0c0,0x3f6d4a,0xa0662c,0x6a4a7a,0x30302e,0xc2b280];
export const pantCols=[0x2b2d33,0x3d3a36,0x55524a,0x1f2a40,0x6b5a45];
export const eyeMatsByTier=[0xffe066,0xff9a2a,0xff3020,0xc040ff,0x40ffd0].map(c=>new THREE.MeshBasicMaterial({color:c}));
export const zombies=[];
export const ZT={
  walker:{hp:60,spd:2.4,dmg:10,r:.42,scale:1,pts:10},
  runner:{hp:42,spd:4.4,dmg:7,r:.38,scale:.95,pts:15},
  brute:{hp:240,spd:1.9,dmg:22,r:.7,scale:1.45,pts:40},
  dog:{hp:34,spd:5.8,dmg:8,r:.45,scale:1,pts:15,h:.95},
  tank:{hp:1600,spd:2.0,dmg:35,r:1.1,scale:2.4,pts:300},
};
export function lvlMods(n){return{hp:1+.32*(n-1),dmg:1+.18*(n-1),spd:Math.min(1.55,1+.05*(n-1)),scale:Math.min(1.4,1+.045*(n-1)),tier:Math.min(4,Math.floor((n-1)/2))};}
export function spawnZombie(type,x,z){
  const T=ZT[type], L=lvlMods(G.level);
  const sc0=T.scale*L.scale*rand(.94,1.06);
  const rig=makeRig(type==='tank'?'brute':type, (T.h||1.85)*sc0);
  if(rig){
    // stronger levels: darker, redder skin
    const tint=new THREE.Color(1,1,1).lerp(new THREE.Color(0.75,0.45,0.4),L.tier/4);
    for(const m of rig.mats) m.color.multiply(tint);
    rig.play(type==='runner'?'Run':'Walk',0); rig.mixer.update(rand(0,1.5));
    rig.root.position.set(x,0,z); scene.add(rig.root);
    const hp=T.hp*L.hp*(G.level>=8&&type!=='tank'?1.15:1);
    const z0={type,rig,b:{root:rig.root},hp,maxHp:hp,spd:T.spd*L.spd*rand(.9,1.1),dmg:T.dmg*L.dmg,r:T.r*L.scale,scale:sc0,h:(T.h||1.85)*sc0,pos:V(x,0,z),vel:V(),
      atkCd:rand(.3,1),phase:0,dead:false,deadT:0,flash:0,stagger:0,yaw:0,groanT:rand(1,6),stuck:0,side:Math.random()<.5?1:-1,pts:T.pts,attackAnim:0,tier:L.tier};
    zombies.push(z0); return z0;
  }
  const skin=M(pick(skinMats)).clone(); skin.color.offsetHSL(0,0,-.05*L.tier);
  const shirt=M(pick(shirtCols)); shirt.color.multiplyScalar(.75);
  const pant=M(pick(pantCols));
  const b=buildBody(skin,shirt,pant);
  const eyes=new THREE.Mesh(geo.eyes,eyeMatsByTier[L.tier]);b.head.add(eyes);
  const jaw=new THREE.Mesh(geo.jaw,M(0x3a1515));b.head.add(jaw);
  // gore patches
  const blood=new THREE.Mesh(new THREE.BoxGeometry(.3,.25,.02),M(0x5a0e0e));blood.position.set(rand(-.12,.12),rand(.2,.55),.18);b.torso.add(blood);
  const sc=T.scale*L.scale*rand(.94,1.06);
  if(type==='brute'||type==='tank'){b.torso.scale.set(1.35,1.1,1.3);b.armL.scale.set(1.5,1.15,1.5);b.armR.scale.set(1.5,1.15,1.5);b.armL.position.x=-.52;b.armR.position.x=.52;}
  if(type==='runner'){b.torso.scale.set(.85,1,.85);}
  if(L.tier>=2&&type!=='runner'){b.torso.scale.x*=1.12;b.armL.scale.x*=1.2;b.armR.scale.x*=1.2;}
  b.root.scale.setScalar(sc); b.root.position.set(x,0,z); scene.add(b.root);
  const hp=T.hp*L.hp*(G.level>=8&&type!=='tank'?1.15:1);
  const z0={type,b,skin,shirt,hp,maxHp:hp,spd:T.spd*L.spd*rand(.9,1.1),dmg:T.dmg*L.dmg,r:T.r*L.scale,scale:sc,pos:V(x,0,z),vel:V(),
    atkCd:rand(.3,1),phase:rand(0,6),dead:false,deadT:0,flash:0,stagger:0,yaw:0,groanT:rand(1,6),stuck:0,lastD:999,side:Math.random()<.5?1:-1,pts:T.pts,attackAnim:0,id:Math.random()};
  zombies.push(z0); return z0;
}
export function removeZombie(z){scene.remove(z.b.root); if(z.rig){z.rig.mixer.stopAllAction(); for(const m of z.rig.mats) m.dispose();} else {z.skin.dispose();z.shirt.dispose();}}

export function updateZombies(dt){
  const L=lvlMods(G.level);
  for(let i=zombies.length-1;i>=0;i--){
    const z=zombies[i]; const b=z.b;
    if(z.dead&&z.rig){ if(z.deadT===0) z.rig.play('Death',.1,true); z.deadT+=dt; z.rig.mixer.update(dt);
      if(z.deadT>2.2) b.root.position.y=-(z.deadT-2.2)*.6*z.scale; if(z.deadT>3.6){removeZombie(z);zombies.splice(i,1);} continue; }
    if(z.dead){ z.deadT+=dt; const t=Math.min(1,z.deadT/.45); b.root.rotation.set(0,0,0); b.root.rotateY(z.fallDir); b.root.rotateX(t*Math.PI/2*.98);
      if(z.deadT>2.2) b.root.position.y=-(z.deadT-2.2)*.8*z.scale; if(z.deadT>3.4){removeZombie(z);zombies.splice(i,1);} continue; }
    const dx=P.pos.x-z.pos.x, dz=P.pos.z-z.pos.z; const dist=Math.hypot(dx,dz)||1;
    let dirx=dx/dist, dirz=dz/dist;
    // stuck avoidance: sidestep
    if(z.stuck>0.6){ const sx=-dirz*z.side, sz=dirx*z.side; dirx=dirx*.3+sx; dirz=dirz*.3+sz; const n=Math.hypot(dirx,dirz); dirx/=n; dirz/=n; if(z.stuck>2.2){z.stuck=0;z.side*=-1;} }
    // separation
    let sx=0,sz=0; for(const o of zombies){ if(o===z||o.dead) continue; const ex=z.pos.x-o.pos.x, ez=z.pos.z-o.pos.z; const rr=z.r+o.r+.15; const d2=ex*ex+ez*ez; if(d2<rr*rr&&d2>1e-6){const d=Math.sqrt(d2);sx+=ex/d*(rr-d);sz+=ez/d*(rr-d);} }
    let spd=z.spd*(dist>30?1.6:1); if(z.stagger>0){z.stagger-=dt;spd*=.25;}
    const reach=z.r+.75;
    if(dist<reach) spd=0;
    const before=z.pos.clone();
    z.pos.x+=(dirx*spd+z.vel.x)*dt+sx*.5; z.pos.z+=(dirz*spd+z.vel.z)*dt+sz*.5;
    z.vel.multiplyScalar(Math.exp(-6*dt));
    pushOut(z.pos,z.r); z.pos.x=clamp(z.pos.x,-LIM-6,LIM+6); z.pos.z=clamp(z.pos.z,-LIM-6,SOUTH);
    // don't overlap player
    const px=z.pos.x-P.pos.x, pz=z.pos.z-P.pos.z, pd=Math.hypot(px,pz), mind=z.r+.45; if(pd<mind&&pd>1e-4){z.pos.x=P.pos.x+px/pd*mind;z.pos.z=P.pos.z+pz/pd*mind;}
    const moved=before.distanceTo(z.pos); if(spd>0&&moved<spd*dt*.35) z.stuck+=dt; else z.stuck=Math.max(0,z.stuck-dt*2);
    if(surfaceY(z.pos.x,z.pos.z)>z.pos.y+.6){z.pos.x=before.x;z.pos.z=before.z;}
    z.pos.y=surfaceY(z.pos.x,z.pos.z);
    // attack
    z.atkCd-=dt; if(dist<reach+.15&&z.atkCd<=0){ z.atkCd=z.type==='tank'?1.6:1.1; z.attackAnim=z.rig?.7:.35; if(P.inv<=0) hurtPlayer(z.dmg,z.pos.x,z.pos.z); }
    // groan
    z.groanT-=dt; if(z.groanT<=0){ z.groanT=rand(3,8); const ang=Math.atan2(-dx,-dz)-(view.yaw); sfx.groan(-Math.sin(ang),clamp(1-dist/45,0,1),z.type==='tank'?2:z.type==='brute'?1.5:1); }
    // visuals
    const targetYaw=Math.atan2(dirx,dirz); let dy=targetYaw-z.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); z.yaw+=dy*Math.min(1,dt*8);
    b.root.position.set(z.pos.x,z.pos.y,z.pos.z); b.root.rotation.set(0,z.yaw,0);
    if(z.rig){ animateRig(z,spd,dt); continue; }
    z.phase+=dt*spd*(z.type==='runner'?2.4:2.0); const s=Math.sin(z.phase);
    b.legL.rotation.x=s*.6; b.legR.rotation.x=-s*.6;
    b.upper.rotation.x=(z.type==='runner'?.45:.22)+Math.sin(z.phase*.5)*.05; b.upper.rotation.z=Math.sin(z.phase*.5)*.08;
    const atk=z.attackAnim>0?Math.sin((z.attackAnim/.35)*Math.PI):0; z.attackAnim-=dt;
    b.armL.rotation.x=-1.35+Math.sin(z.phase+1)*.15-atk*.6; b.armR.rotation.x=-1.25+Math.sin(z.phase)*.15-atk*.6;
    b.head.rotation.z=Math.sin(z.phase*.7)*.2;
    if(z.flash>0){z.flash-=dt;z.skin.emissive.setHex(0xffffff);z.shirt.emissive.setHex(0xffffff);z.skin.emissiveIntensity=z.shirt.emissiveIntensity=.6;}
    else {z.skin.emissive.setHex(L.tier>=3?0x200000:0);z.shirt.emissive.setHex(0);}
  }
}

// Pick the animation that matches what the zombie is doing; scale playback to its speed.
function animateRig(z,spd,dt){
  const r=z.rig;
  if(z.attackAnim>0){ z.attackAnim-=dt; r.play(r.actions.Punch?'Punch':r.actions.Attack?'Attack':'Idle',.1); r.current.timeScale=1.4; }
  else if(spd<.1){ r.play(r.actions.Idle_Attack?'Idle_Attack':'Idle',.25); }
  else if(spd>3.2){ r.play('Run',.25); r.current.timeScale=clamp(spd/4.5,.7,1.8); }
  else { r.play('Walk',.25); r.current.timeScale=clamp(spd/1.6,.7,2.2); }
  r.mixer.update(dt);
  const glow=z.flash>0?0xffffff:(z.tier>=3?0x300000:0); if(z.flash>0) z.flash-=dt;
  for(const m of r.mats){ m.emissive.setHex(glow); m.emissiveIntensity=z.flash>0?.7:1; }
}

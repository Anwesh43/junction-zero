import * as THREE from 'three';
import { sfx } from './audio.js';
import { buildBody } from './characters.js';
import { pushOut, surfaceY } from './collision.js';
import { fire, finishReload } from './combat.js';
import { ROAD, LIM, SOUTH } from './config.js';
import { scene } from './core.js';
import { emit } from './effects.js';
import { G, view } from './game.js';
import { keys, input } from './input.js';
import { M } from './materials.js';
import { makeRig } from './assets.js';
import { camera } from './core.js';
import { clamp, V } from './utils.js';
import { WEAPONS, makeGun } from './weapons.js';

export const P={pos:V(0,0,6),vel:V(),hp:100,maxHp:100,st:100,maxSt:100,stDelay:0,dmgMult:1,inv:0,dashT:0,dashCd:0,dashDir:V(),
  weapons:{},cur:'pistol',vy:0,grounded:true,reloadT:0,fireT:0,bloom:0,walk:0,hurtCd:0,regenT:0};
export const pModel=buildBody(M(0x8d5a3b),M(0x4d5a35),M(0x2c2a35));
{ const cap=new THREE.Mesh(new THREE.BoxGeometry(.44,.12,.48),M(0x9a2a1f));cap.position.set(0,.24,.03);pModel.head.add(cap);
  const bp=new THREE.Mesh(new THREE.BoxGeometry(.5,.6,.25),M(0x5a4630));bp.position.set(0,.45,-.3);pModel.upper.add(bp);
  const scarf=new THREE.Mesh(new THREE.BoxGeometry(.42,.12,.42),M(0xb08a3a));scarf.position.y=-.2;pModel.head.add(scarf);
  pModel.root.traverse(o=>{if(o.isMesh)o.castShadow=true;}); }
scene.add(pModel.root);
pModel.armR.rotation.set(-1.45,0,0); pModel.armL.rotation.set(-1.35,0,.45);

export function equipModel(){
  if(pModel.gun) pModel.gun.removeFromParent();
  pModel.gun=makeGun(P.cur);
  if(pModel.rig) scene.add(pModel.gun);                       // follows the hand bone each frame
  else { pModel.gun.position.set(.1,.5,.45); pModel.upper.add(pModel.gun); }
}
// Swap the box figure for the animated survivor model (call after models load).
export function upgradePlayerModel(){
  const r=makeRig('player',1.8); if(!r) return;
  pModel.rig=r; pModel.body.visible=false; pModel.root.add(r.root);
  r.inner.traverse(o=>{ if(o.name==='SMG'){ o.visible=false; pModel.hand=o.parent; } });
  r.play('Idle_Gun',0); equipModel();
}
const _q=new THREE.Quaternion(), _flip=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);
function updateRig(dt,sp,sprint){
  const r=pModel.rig;
  r.play(!P.grounded?'Jump_Idle':sp<.6?'Idle_Gun':sprint?'Run_Gun':'Walk_Gun',.18);
  if(P.grounded&&sp>=.6) r.current.timeScale=sprint?1.1:Math.max(.8,sp/4);
  r.mixer.update(dt);
  // gun sits in the hand and points where the camera aims
  if(pModel.hand&&pModel.gun){
    pModel.root.updateMatrixWorld(true);
    pModel.hand.getWorldPosition(pModel.gun.position);
    _q.setFromEuler(new THREE.Euler(view.pitch,view.yaw,0,'YXZ')).multiply(_flip);
    pModel.gun.quaternion.copy(_q);
    pModel.gun.translateZ(.05);
  }
}

export function tryDash(){ if(P.dashCd>0||P.st<22) return; const mv=moveVec(); P.dashDir.copy(mv.lengthSq()>0?mv:V(-Math.sin(view.yaw),0,-Math.cos(view.yaw))); P.dashT=.2; P.dashCd=.45; P.inv=.3; P.st-=22; P.stDelay=.9; sfx.dash(); }
export function tryJump(){ if(!P.grounded) return; P.vy=8.5; P.grounded=false; sfx.dash(); }
export function moveVec(){ const f=(keys.KeyW?1:0)-(keys.KeyS?1:0), r=(keys.KeyD?1:0)-(keys.KeyA?1:0); const v=V(-Math.sin(view.yaw)*f+Math.cos(view.yaw)*r,0,-Math.cos(view.yaw)*f-Math.sin(view.yaw)*r); if(v.lengthSq()>0)v.normalize(); return v; }

export function updatePlayer(dt){
  // look via keys
  const turn=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0), tilt=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
  view.yaw+=turn*2.4*dt; view.pitch+=tilt*1.4*dt; view.pitch=clamp(view.pitch,-.55,.5);
  const mv=moveVec(); const moving=mv.lengthSq()>0;
  const sprint=(keys.ShiftLeft||keys.ShiftRight)&&moving&&P.st>1&&keys.KeyW;
  let speed=sprint?9:5.6; if(P.reloadT>0&&!sprint) speed*=.9;
  if(sprint){P.st=Math.max(0,P.st-24*dt);P.stDelay=.8;}
  P.stDelay-=dt; if(P.stDelay<=0) P.st=Math.min(P.maxSt,P.st+(20+P.maxSt*.05)*dt);
  P.vel.lerp(mv.multiplyScalar(speed),1-Math.exp(-14*dt));
  if(P.dashT>0){P.dashT-=dt;P.vel.copy(P.dashDir).multiplyScalar(19);emit(P.pos.x,.2,P.pos.z,2,0x9a8a70,1,2,.4);}
  P.dashCd-=dt; P.inv-=dt; P.hurtCd-=dt;
  const ox=P.pos.x, oz=P.pos.z;
  P.pos.x+=P.vel.x*dt; P.pos.z+=P.vel.z*dt; pushOut(P.pos,.45);
  P.pos.x=clamp(P.pos.x,-LIM,LIM); P.pos.z=clamp(P.pos.z,-LIM,SOUTH);
  // ground height under us (road, walkway or the fallen bridge); too-high edges block like walls
  let h=surfaceY(P.pos.x,P.pos.z);
  if(h>P.pos.y+.6){P.pos.x=ox;P.pos.z=oz;h=surfaceY(ox,oz);}
  // gravity + jumping
  P.vy-=24*dt; P.pos.y+=P.vy*dt;
  if(P.pos.y<=h){P.pos.y=h;P.vy=0;P.grounded=true;}
  else if(P.grounded&&P.vy<=0&&P.pos.y-h<.35){P.pos.y=h;P.vy=0;}   // stick to the slope walking down
  else P.grounded=false;
  // slow regen after not being hit
  P.regenT-=dt; if(P.regenT<=0&&P.hp<P.maxHp*.35) P.hp=Math.min(P.maxHp*.35,P.hp+2*dt);
  // weapons
  P.fireT-=dt; P.bloom=Math.max(0,P.bloom-dt*.12);
  if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0)finishReload();}
  if((input.mouseDown||keys.KeyF)&&G.state!=='dead') fire();
  // model
  pModel.root.position.copy(P.pos); pModel.root.rotation.y=view.yaw+Math.PI;
  const sp=P.vel.length(); P.walk+=dt*sp*1.6;
  if(pModel.rig){ updateRig(dt,sp,sprint); return; }
  const sw=Math.sin(P.walk)*Math.min(1,sp/5)*.7; pModel.legL.rotation.x=sw; pModel.legR.rotation.x=-sw;
  pModel.upper.rotation.x=-view.pitch*.5+(sprint?.15:0); pModel.body.position.y=Math.abs(Math.cos(P.walk))*.05*Math.min(1,sp/5);
  pModel.root.visible=true;
  const reloadDip=P.reloadT>0?Math.sin((P.reloadT/WEAPONS[P.cur].reload)*Math.PI)*.6:0;
  pModel.armL.rotation.x=-1.35+reloadDip; if(pModel.gun) pModel.gun.rotation.x=-reloadDip*.5;
}

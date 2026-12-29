import * as THREE from 'three';
import { pushOut } from './collision.js';
import { collect } from './combat.js';
import { LIM, SOUTH } from './config.js';
import { scene } from './core.js';
import { G } from './game.js';
import { M } from './materials.js';
import { P } from './player.js';
import { rand, V } from './utils.js';
import { makeGun } from './weapons.js';

export const pickups=[];
export const PK={
  weapon:{col:0xffb02e,label:'GUN'}, ammo:{col:0x9acd32,label:'AMMO'}, power:{col:0xff5a3c,label:'POWER'},
  medkit:{col:0xffffff,label:'MED'}, heart:{col:0xff3b6b,label:'HP+'}, coffee:{col:0x5fd4ff,label:'STA+'},
};
export const beamGeo=new THREE.CylinderGeometry(.5,.7,7,12,1,true); beamGeo.translate(0,3.5,0);
export const ringGeo=new THREE.RingGeometry(.8,1.05,32); ringGeo.rotateX(-Math.PI/2);
export function pickupModel(type,weapon){
  const g=new THREE.Group();
  if(type==='weapon'){const c=new THREE.Mesh(new THREE.BoxGeometry(1.1,.5,.6),M(0x4b5320));c.position.y=.25;g.add(c);const gm=makeGun(weapon);gm.scale.setScalar(1.3);gm.position.set(0,.68,0);gm.rotation.y=Math.PI/2;g.add(gm);}
  else if(type==='ammo'){const c=new THREE.Mesh(new THREE.BoxGeometry(.7,.4,.45),M(0x556b2f));c.position.y=.2;g.add(c);for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.25,6),M(0xd4a640,{metalness:.7,roughness:.3}));b.position.set(-.2+i*.1,.52,0);g.add(b);}}
  else if(type==='power'){for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.5,8),new THREE.MeshStandardMaterial({color:0xff6a2a,emissive:0xff3a10,emissiveIntensity:1.2,metalness:.6}));b.position.set(-.2+i*.2,.45,0);const tip=new THREE.Mesh(new THREE.ConeGeometry(.09,.18,8),b.material);tip.position.y=.34;b.add(tip);g.add(b);}}
  else if(type==='medkit'){const c=new THREE.Mesh(new THREE.BoxGeometry(.7,.45,.45),M(0xf2f2f2));c.position.y=.25;g.add(c);const r1=new THREE.Mesh(new THREE.BoxGeometry(.4,.12,.47),M(0xd01818));r1.position.y=.25;g.add(r1);const r2=new THREE.Mesh(new THREE.BoxGeometry(.12,.4,.47),M(0xd01818));r2.position.y=.25;g.add(r2);}
  else if(type==='heart'){const hm=new THREE.MeshStandardMaterial({color:0xff2050,emissive:0xa00020,emissiveIntensity:.8});const a=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),hm);a.position.set(-.16,.6,0);const b=a.clone();b.position.x=.16;const c=new THREE.Mesh(new THREE.ConeGeometry(.36,.5,12),hm);c.rotation.z=Math.PI;c.position.y=.38;g.add(a,b,c);}
  else if(type==='coffee'){const st=M(0xc8ccd0,{metalness:.9,roughness:.25});const d=new THREE.Mesh(new THREE.CylinderGeometry(.3,.26,.16,16),st);d.position.y=.1;const t=new THREE.Mesh(new THREE.CylinderGeometry(.16,.12,.4,16),st);t.position.y=.38;const cf=new THREE.Mesh(new THREE.CircleGeometry(.15,16),M(0x7a4a22));cf.rotation.x=-Math.PI/2;cf.position.y=.585;g.add(d,t,cf);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}
export function spawnPickup(type,x,z,opts={}){
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const m=pickupModel(type,opts.weapon); g.add(m);
  const col=PK[type].col;
  const beam=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));g.add(beam);
  const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));ring.position.y=.05;g.add(ring);
  const p={type,g,m,beam,ring,x,z,t:rand(0,6),life:opts.life||Infinity,weapon:opts.weapon};pickups.push(p);return p;
}
export function removePickup(p){scene.remove(p.g);pickups.splice(pickups.indexOf(p),1);}
export function freeSpot(minD,maxD,around=P.pos){
  for(let i=0;i<80;i++){const a=rand(0,Math.PI*2),d=rand(minD,maxD);const x=around.x+Math.cos(a)*d,z=around.z+Math.sin(a)*d;
    if(!walkable(x,z,1.2))continue; return [x,z];}
  return [rand(-6,6),rand(-6,6)];
}
export function walkable(x,z,r){ if(Math.abs(x)>LIM-2||z<-LIM+2||z>SOUTH-2)return false; const p=V(x,0,z); const o=p.clone(); pushOut(p,r); return p.distanceToSquared(o)<1e-6; }

export function updatePickups(dt){
  for(let i=pickups.length-1;i>=0;i--){ const p=pickups[i]; p.t+=dt; p.m.position.y=.25+Math.sin(p.t*2.5)*.12; p.m.rotation.y+=dt*1.5;
    p.ring.scale.setScalar(1+Math.sin(p.t*4)*.08); p.beam.material.opacity=.14+Math.sin(p.t*3)*.05;
    if(p.life!==Infinity){p.life-=dt; if(p.life<6) p.g.visible=Math.sin(p.life*12)>0; if(p.life<=0){removePickup(p);continue;}}
    if(G.state!=='dead'&&Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<1.5) collect(p); }
}

import * as THREE from 'three';
import { scene, camera } from './core.js';
import { G } from './game.js';
import { texBlood, texSmoke } from './textures.js';
import { rand } from './utils.js';
import { fires } from './world.js';

// generic points: sparks, blood, dust
export const PMAX=900;
export const pGeo=new THREE.BufferGeometry();
export const pPos=new Float32Array(PMAX*3), pCol=new Float32Array(PMAX*3);
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3)); pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
export const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.13,vertexColors:true,transparent:true,depthWrite:false}));
pts.frustumCulled=false; scene.add(pts);
export const parts=[]; for(let i=0;i<PMAX;i++){parts.push({life:0,vx:0,vy:0,vz:0,g:0});pPos[i*3+1]=-999;}
export let pIdx=0;
export function emit(x,y,z,n,col,spd,grav=9.8,life=.6,up=0){
  const c=new THREE.Color(col);
  for(let k=0;k<n;k++){const i=pIdx;pIdx=(pIdx+1)%PMAX;const p=parts[i];p.life=life*rand(.6,1.2);
    p.vx=rand(-1,1)*spd;p.vy=rand(-.2,1)*spd+up;p.vz=rand(-1,1)*spd;p.g=grav;
    pPos[i*3]=x;pPos[i*3+1]=y;pPos[i*3+2]=z;const v=rand(.7,1.1);pCol[i*3]=c.r*v;pCol[i*3+1]=c.g*v;pCol[i*3+2]=c.b*v;}
}
export function updateParts(dt){
  for(let i=0;i<PMAX;i++){const p=parts[i];if(p.life<=0)continue;p.life-=dt;
    if(p.life<=0){pPos[i*3+1]=-999;continue;}
    p.vy-=p.g*dt;pPos[i*3]+=p.vx*dt;pPos[i*3+1]+=p.vy*dt;pPos[i*3+2]+=p.vz*dt;
    if(pPos[i*3+1]<.02){pPos[i*3+1]=.02;p.vy*=-.2;p.vx*=.5;p.vz*=.5;}}
  pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true;
}
// falling ash
export const ASH=1400; export const ashGeo=new THREE.BufferGeometry(); export const ashPos=new Float32Array(ASH*3);
for(let i=0;i<ASH;i++){ashPos[i*3]=rand(-40,40);ashPos[i*3+1]=rand(0,25);ashPos[i*3+2]=rand(-40,40);}
ashGeo.setAttribute('position',new THREE.BufferAttribute(ashPos,3));
export const ash=new THREE.Points(ashGeo,new THREE.PointsMaterial({color:0xcfc3b0,size:.06,transparent:true,opacity:.7,depthWrite:false}));ash.frustumCulled=false;scene.add(ash);
// smoke sprites
export const smokes=[]; for(let i=0;i<70;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texSmoke,color:0x2a2420,transparent:true,opacity:0,depthWrite:false}));s.visible=false;scene.add(s);smokes.push({s,life:0,max:1,vx:0,vy:0,vz:0,size:1});}
export let smIdx=0;
export function puff(x,y,z,size,col=0x2a2420,life=4,vy=1.6,op=.5){const o=smokes[smIdx];smIdx=(smIdx+1)%smokes.length;o.s.visible=true;o.s.position.set(x,y,z);o.life=o.max=life;o.vx=rand(-.3,.3)+.4;o.vy=vy;o.vz=rand(-.3,.3);o.size=size;o.op=op;o.s.material.color.setHex(col);}
export function updateSmoke(dt){for(const o of smokes){if(o.life<=0)continue;o.life-=dt;if(o.life<=0){o.s.visible=false;continue;}const t=1-o.life/o.max;o.s.position.x+=o.vx*dt;o.s.position.y+=o.vy*dt;o.s.position.z+=o.vz*dt;const sc=o.size*(1+t*2.5);o.s.scale.set(sc,sc,1);o.s.material.opacity=o.op*Math.sin(t*Math.PI);}}
// tracers
export const tracerMat=new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
export const tracerGeo=new THREE.BoxGeometry(1,1,1); tracerGeo.translate(0,0,.5);
export const tracers=[]; for(let i=0;i<40;i++){const m=new THREE.Mesh(tracerGeo,tracerMat);m.visible=false;scene.add(m);tracers.push({m,life:0});}
export let trIdx=0;
export function tracer(a,b){const t=tracers[trIdx];trIdx=(trIdx+1)%tracers.length;t.m.visible=true;t.life=.05;t.m.position.copy(a);t.m.lookAt(b);t.m.scale.set(.035,.035,a.distanceTo(b));}
// blood decals
export const bloodDecals=[]; for(let i=0;i<40;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:texBlood,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,roughness:.4}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);bloodDecals.push(m);}
export let bdIdx=0;
export function bloodDecal(x,z,s){const m=bloodDecals[bdIdx];bdIdx=(bdIdx+1)%bloodDecals.length;m.visible=true;m.position.set(x,.03+bdIdx*.0005,z);m.rotation.z=rand(0,6);m.scale.set(s,s,1);}
// muzzle flash
export const flashMat=new THREE.MeshBasicMaterial({color:0xffd070,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
export const flash=new THREE.Group(); for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55),flashMat);p.rotation.z=i;p.rotation.y=i*Math.PI/3;flash.add(p);} flash.visible=false; scene.add(flash);
export const flashLight=new THREE.PointLight(0xffb050,0,12,2); scene.add(flashLight);

export function updateEffects(dt){
  for(const t of tracers){if(t.life>0){t.life-=dt;if(t.life<=0)t.m.visible=false;}}
  for(const f of fires){ for(const c of f.cones){const k=.75+Math.random()*.5;c.scale.set(k,.7+Math.random()*.7,k);} if(f.L)f.L.intensity=f.base*(.75+Math.random()*.4);
    f.smokeT-=dt; if(f.smokeT<=0){f.smokeT=f.s>1.3?.25:.6; puff(f.x+rand(-.3,.3),f.y+1.4*f.s,f.z+rand(-.3,.3),1.2*f.s,0x2a2420,f.s>1.3?6:3.5,f.s>1.3?2.2:1.3,f.s>1.3?.55:.35);} }
  updateSmoke(dt); updateParts(dt);
  // ash follows camera
  const cx=camera.position.x,cz=camera.position.z;
  for(let i=0;i<ASH;i++){let y=ashPos[i*3+1]-dt*(.5+(i%7)*.08);let x=ashPos[i*3]+Math.sin(G.time*.5+i)*dt*.3+dt*.4;let z=ashPos[i*3+2];
    if(y<0)y+=25; if(x-cx>40)x-=80; if(x-cx<-40)x+=80; if(z-cz>40)z-=80; if(z-cz<-40)z+=80; ashPos[i*3]=x;ashPos[i*3+1]=y;ashPos[i*3+2]=z;}
  ashGeo.attributes.position.needsUpdate=true;
}

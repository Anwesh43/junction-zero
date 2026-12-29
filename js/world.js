import * as THREE from 'three';
import { addCol } from './collision.js';
import { ROAD, WALK } from './config.js';
import { scene } from './core.js';
import { M, mat, fmats } from './materials.js';
import { makeProp, tintProp } from './assets.js';
import { texRoadText, texZebra, texBlood, boxUV } from './textures.js';
import { rand, sr, srand, V } from './utils.js';

export const world=new THREE.Group(); scene.add(world);
export function mesh(geo,m,x=0,y=0,z=0,parent=world,cast=true,recv=true){const me=new THREE.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=cast;me.receiveShadow=recv;parent.add(me);return me;}
// ground
{ const g=new THREE.PlaneGeometry(260,260); g.rotateX(-Math.PI/2); const uv=g.attributes.uv; for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*260/8,uv.getY(i)*260/8);
  mesh(g,mat.ground,0,0,0,world,false,true); }
// sidewalks in 4 corner quadrants
for(const sx of[-1,1])for(const sz of[-1,1]){
  const size=110, c=ROAD+size/2; const g=boxUV(new THREE.BoxGeometry(size,0.18,size),size,.18,size,4);
  mesh(g,[mat.curb,mat.curb,mat.paver,mat.curb,mat.curb,mat.curb],sx*c,0.09,sz*c,world,false,true);
  // solid block behind the walkway (keeps everyone on the street)
  const bc=WALK+60; addCol(sx*bc,sz*bc,60,60,0,9);
}
// decals
export function decal(tex,w,h,x,z,rot,y=0.02){const m=new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.9});const me=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,world,false,true);me.rotation.set(-Math.PI/2,0,rot);return me;}
decal(texRoadText,9,2.2,6,-17,-Math.PI/2+0.25);
for(const [x,z,r] of[[0,-12.8,0],[0,12.8,0],[12.8,0,Math.PI/2],[-12.8,0,Math.PI/2]]){const zb=decal(texZebra,20,3.2,x,z,r);}
for(let i=0;i<9;i++) decal(texBlood,rand(1.5,3.5),rand(1.5,3.5),rand(-9,9)*(i%2?1:4),rand(-30,10),rand(0,6),0.025);

// buildings
export function building(x0,x1,z0,z1,h,fac,opts={}){
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2; const gh=4.2;
  const lower=boxUV(new THREE.BoxGeometry(w,gh,d),w,gh,d,16,8.4);
  mesh(lower,opts.lowerMat||mat.shop,cx,gh/2,cz);
  if(h>gh){ const uh=h-gh; const up=boxUV(new THREE.BoxGeometry(w,uh,d),w,uh,d,16,14);
    const fm=fmats[fac]; mesh(up,[fm,fm,mat.roof,mat.roof,fm,fm],cx,gh+uh/2,cz);
    // ledge
    mesh(new THREE.BoxGeometry(w+0.6,0.35,d+0.6),mat.concreteDk,cx,gh,cz);
    // roof clutter: water tank
    if(srand()<.7){const t=mesh(new THREE.CylinderGeometry(.8,.8,1.4,10),M(0x2b2b2b),cx+sr(-w/4,w/4),h+0.7,cz+sr(-d/4,d/4));}
  }
}
// NW: billboard tower + neighbours
building(-40,-16,-40,-16,24,'white');
{ const b1=mesh(new THREE.PlaneGeometry(22,15),mat.bill,-28,14,-15.9,world,false,true);
  const b2=mesh(new THREE.PlaneGeometry(22,15),mat.bill,-15.9,14,-28,world,false,true); b2.rotation.y=Math.PI/2;
  mesh(new THREE.BoxGeometry(2.5,1.5,3),mat.concreteDk,-20,0.75,-15.2); // stairs block
}
building(-64,-42,-32,-16,10,'orange');
building(-96,-66,-30,-16,15,'grey');
building(-36,-16,-68,-42,16,'beige');
building(-34,-16,-100,-70,11,'pink');
// NE: blue phone store corner + glass tower + others
building(16,34,-34,-16,13,'blue');
{ const s1=mesh(new THREE.PlaneGeometry(18,2.2),mat.shopSign,25,4.9,-15.85,world,false,false);
  const s2=mesh(new THREE.PlaneGeometry(18,2.2),mat.shopSign,15.85,4.9,-25,world,false,false); s2.rotation.y=-Math.PI/2;
  mesh(new THREE.BoxGeometry(18.6,0.4,18.6),M(0x1f3f9c),25,6.1,-25); }
building(16,32,-60,-36,20,'glass');
{ const sc=mesh(new THREE.PlaneGeometry(12,6.5),mat.screen,24,12,-35.9,world,false,false); }
building(16,34,-100,-62,9,'white');
building(36,60,-30,-16,11,'grey');
building(62,100,-28,-16,15,'beige');
// SE
building(16,32,16,38,8,'white');
building(34,60,16,30,12,'pink');
building(62,100,16,32,7,'grey');
building(16,30,40,100,10,'beige');
// SW
building(-34,-16,16,36,9,'grey');
building(-62,-36,16,30,13,'white');
building(-100,-64,16,28,8,'orange');
building(-30,-16,38,100,12,'blue');

// metro viaduct along east road, with a collapsed span
{
  const deckY=10;
  for(const x of[36,54,72,90]){ mesh(new THREE.BoxGeometry(2.2,deckY,2.2),mat.concrete,x,deckY/2,0); mesh(new THREE.BoxGeometry(3.2,1.2,6),mat.concrete,x,deckY-0.4,0); addCol(x,0,1.3,1.3,0,deckY); }
  const deck=mesh(new THREE.BoxGeometry(72,1.6,8.5),mat.concrete,66,deckY+0.6,0);
  for(const z of[-4.1,4.1]) mesh(new THREE.BoxGeometry(72,1.1,0.35),mat.concreteDk,66,deckY+1.9,z);
  // broken span lying on the road
  const span=new THREE.Group(); world.add(span); span.position.set(22,0,0);
  const L=17; const ang=Math.atan2(deckY-0.2,L-2);
  const slab=mesh(new THREE.BoxGeometry(L,1.6,8.5),mat.concrete,0,0,0,span); slab.position.set(0,deckY/2-0.4,0); slab.rotation.z=ang*0.92; slab.position.x=-0.5;
  for(const z of[-4.1,4.1]){const pr=mesh(new THREE.BoxGeometry(L,1.1,0.35),mat.concreteDk,0,0,z,span);pr.position.copy(slab.position).add(V(0,1.1,z));pr.rotation.z=slab.rotation.z;}
  // no solid collider: the slab is a walkable ramp (see surfaceY in collision.js)
  // rebar
  const rb=M(0x5a3a28,{metalness:.4});
  for(let i=0;i<12;i++){const r=mesh(new THREE.CylinderGeometry(.04,.04,rand(1.5,3.5),4),rb,29.5+rand(-.3,.3),deckY+rand(-.3,.8),rand(-4,4));r.rotation.z=rand(-1.2,-.4);r.rotation.x=rand(-.4,.4);}
  // rubble chunks under the break
  for(let i=0;i<14;i++){const s=rand(.6,1.8);const r=mesh(new THREE.DodecahedronGeometry(s,0),mat.concrete,rand(12,31),s*.4,rand(-6,6));r.rotation.set(rand(0,3),rand(0,3),rand(0,3));}
}

// vehicles
export function wheel(parent,x,y,z,r=.38,w=.25){const m=mesh(new THREE.CylinderGeometry(r,r,w,12),mat.tyre,x,y,z,parent);m.rotation.x=Math.PI/2;return m;}
export function makeAuto(x,z,rot,wreck=0){
  const g=new THREE.Group(); world.add(g); g.position.set(x,0,z); g.rotation.y=rot;
  const body=wreck===2?mat.burnt:mat.autoGreen, top=wreck===2?mat.burntRust:mat.autoYellow;
  mesh(new THREE.BoxGeometry(2.7,.75,1.35),body,0,.7,0,g);
  mesh(new THREE.BoxGeometry(.9,.9,1.1),body,1.05,1.3,0,g); // front cowl
  mesh(new THREE.BoxGeometry(2.2,.12,1.45),top,-.2,2.05,0,g); // canopy roof
  const back=mesh(new THREE.BoxGeometry(.8,1.2,1.42),top,-1.0,1.45,0,g);
  mesh(new THREE.BoxGeometry(.08,.85,1.2),mat.glassDark,1.5,1.45,0,g);
  for(const zz of[-.5,.5]) mesh(new THREE.BoxGeometry(.06,1.2,.06),mat.black,.9,1.45,zz*1.3,g);
  wheel(g,1.25,.33,0,.33,.2); wheel(g,-1,.33,.62,.33,.2); wheel(g,-1,.33,-.62,.33,.2);
  if(wreck===1){g.rotation.z=Math.PI/2*0.98;g.position.y=0.72;}
  addCol(x,z,wreck===1?1.4:1.45,wreck===1?1.0:0.8,rot,2.1);
  return g;
}
export const vehicles=[];   // box cars, swapped for kit models by upgradeVehicles()
export function makeCar(x,z,rot,colMat,wreck=0){
  const g=new THREE.Group(); world.add(g); vehicles.push({g,kind:'car',wreck,len:4.4}); g.position.set(x,0,z); g.rotation.y=rot;
  const b=wreck===2?mat.burnt:colMat;
  mesh(new THREE.BoxGeometry(4.3,.8,1.85),b,0,.75,0,g);
  const cab=mesh(new THREE.BoxGeometry(2.3,.7,1.7),b,-.25,1.5,0,g);
  mesh(new THREE.BoxGeometry(2.36,.5,1.72),wreck===2?mat.black:mat.glassDark,-.25,1.45,0,g);
  mesh(new THREE.BoxGeometry(.1,.25,1.6),M(0x8a1a1a,{emissive:0x200000}),-2.15,.9,0,g);
  for(const [wx,wz] of[[1.35,.85],[1.35,-.85],[-1.35,.85],[-1.35,-.85]]) wheel(g,wx,.38,wz);
  if(wreck===1){g.rotation.x=Math.PI;g.position.y=1.9;}
  addCol(x,z,2.2,1.0,rot,1.9);
  return g;
}
export function makeBus(x,z,rot,wreck=0){
  const g=new THREE.Group(); world.add(g); g.position.set(x,0,z); g.rotation.y=rot;
  const lo=wreck?mat.burnt:mat.busBlue, hi=wreck?mat.burntRust:mat.busWhite;
  mesh(new THREE.BoxGeometry(11,1.3,2.6),lo,0,1.1,0,g);
  mesh(new THREE.BoxGeometry(11,1.5,2.6),hi,0,2.5,0,g);
  mesh(new THREE.BoxGeometry(10.4,.9,2.66),mat.glassDark,0,2.4,0,g);
  mesh(new THREE.BoxGeometry(11,.2,2.6),hi,0,3.3,0,g);
  for(const wx of[-3.6,3.4])for(const wz of[-1.15,1.15]) wheel(g,wx,.5,wz,.5,.35);
  addCol(x,z,5.5,1.3,rot,3.4);
  return g;
}
export function makeTempo(x,z,rot){
  const g=new THREE.Group(); world.add(g); vehicles.push({g,kind:'truck',wreck:0,len:5.6}); g.position.set(x,0,z); g.rotation.y=rot;
  mesh(new THREE.BoxGeometry(1.6,1.8,2),mat.autoGreen,2,1.3,0,g);
  mesh(new THREE.BoxGeometry(3.6,1.6,2.1),M(0x2d6a3a),-.7,1.5,0,g);
  mesh(new THREE.BoxGeometry(.1,.7,1.7),mat.glassDark,2.82,1.7,0,g);
  for(const wx of[1.9,-1.5])for(const wz of[-.9,.9])wheel(g,wx,.42,wz,.42,.25);
  addCol(x,z,2.8,1.1,rot,2.4);
}
// junction + roads
makeCar(8,4.5,0.9,mat.carWhite);
makeAuto(-6.5,-4,-0.6,1);
makeAuto(-7.5,-24,0.15+Math.PI/2);
makeAuto(-8,-33,Math.PI/2-0.1,2);
makeAuto(6,-40,-0.5,1);
makeCar(3,-55,0.3,mat.carRed,2);
makeTempo(-5,-63,Math.PI/2+0.1);
makeCar(-30,6.5,1.45,mat.carWhite);
makeAuto(-24,-7,1.7);
makeAuto(-46,-8,0.1,2);
makeBus(-58,3,0.08,1);
makeCar(42,7,0.1,mat.carGrey);
makeAuto(48,-7,0.2);
makeCar(64,-7.5,-0.15,mat.carWhite,1);
makeAuto(76,6,0.4,2);
// south barricade: crashed bus + cars + sandbags
makeBus(0,27,0.06,0);
makeCar(-8.5,25.5,0.7,mat.carWhite,2);
makeAuto(8.6,25,-0.8);
{ const sb=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,.35,.5),mat.sand,90); let k=0; const o=new THREE.Object3D();
  for(let row=0;row<3;row++)for(let i=0;i<30;i++){o.position.set(-11+i*.76+(row%2)*.38,.18+row*.34,23);o.rotation.set(0,rand(-.1,.1),0);o.updateMatrix();sb.setMatrixAt(k++,o.matrix);}
  sb.castShadow=sb.receiveShadow=true; world.add(sb); addCol(0,23,11.5,.3,0,1.1);
  for(const x of[-5,5]){const b=mesh(new THREE.BoxGeometry(2,1,.6),mat.barrier,x,.5,21.5);} }

// trees (rain trees)
export function makeTree(x,z,s=1,dead=false){
  const g=new THREE.Group(); world.add(g); g.position.set(x,0,z);
  const tr=mesh(new THREE.CylinderGeometry(.35*s,.5*s,5*s,7),mat.bark,0,2.5*s,0,g);
  for(let i=0;i<4;i++){const br=mesh(new THREE.CylinderGeometry(.12*s,.22*s,3.5*s,5),mat.bark,0,0,0,g);const a=i/4*Math.PI*2+sr(0,1);br.position.set(Math.cos(a)*1.1*s,5.6*s,Math.sin(a)*1.1*s);br.rotation.set(Math.sin(a)*.8,0,-Math.cos(a)*.8);}
  const n=dead?3:7; for(let i=0;i<n;i++){const r=sr(1.8,3)*s;const c=mesh(new THREE.IcosahedronGeometry(r,1),dead?mat.leafDead:(srand()<.3?mat.leafDead:mat.leaf),sr(-3,3)*s,sr(6.5,8.5)*s,sr(-3,3)*s,g);c.scale.y=.55;}
  addCol(x,z,.45*s,.45*s,0,5*s);
}
for(const [x,z,s,d] of[[-13.5,-22,1,0],[-13.5,-48,1.1,1],[13.5,-30,.9,0],[13.5,-66,1,0],[24,-13.5,1.3,0],[50,-13.5,1,1],[-30,-13.5,1,0],[-55,-13.5,.9,0],[-26,13.5,1.2,0],[-52,13.5,1,1],[30,13.5,1,0],[58,13.5,1.1,0],[13.5,30,1,0],[-13.5,34,1.1,1],[-13.6,-62,1,0],[84,13.5,1,0]]) makeTree(x,z,s,d);

// poles, signals, signs, lamps, wires, bunting
export const poleTops=[];
export function pole(x,z,h=7){mesh(new THREE.CylinderGeometry(.12,.15,h,6),mat.metal,x,h/2,z);addCol(x,z,.2,.2,0,h);poleTops.push(V(x,h-0.3,z));}
export function signal(x,z,rot){pole(x,z,5);const g=new THREE.Group();world.add(g);g.position.set(x,4.2,z);g.rotation.y=rot;
  mesh(new THREE.BoxGeometry(.45,1.3,.35),mat.signBox,0,0,.25,g);
  const l=mesh(new THREE.SphereGeometry(.12,8,6),mat.lightRed,0,.4,.44,g);
  mesh(new THREE.SphereGeometry(.12,8,6),mat.dark,0,0,.44,g);mesh(new THREE.SphereGeometry(.12,8,6),mat.dark,0,-.4,.44,g);}
signal(12.4,-12.4,Math.PI*1.25); signal(-12.4,12.4,Math.PI*.25); signal(-12.4,-12.4,Math.PI*1.75); signal(12.4,12.4,Math.PI*.75);
{ pole(13,-17,7); const s=mesh(new THREE.PlaneGeometry(4,2),mat.greenSign,11.2,6,-17,world,true,false); s.rotation.y=0;
  const back=mesh(new THREE.PlaneGeometry(4,2),mat.signBox,11.2,6,-17.02,world,false,false); back.rotation.y=Math.PI;
  pole(-13,17,7); const s2=mesh(new THREE.PlaneGeometry(4,2),mat.greenSign,-11.2,6,17,world,true,false); s2.rotation.y=Math.PI; }
for(const [x,z] of[[-13,-36],[13,-48],[-36,13],[36,-13],[60,13],[-60,-13],[13,44],[-13,-70]]){pole(x,z,8);const arm=mesh(new THREE.BoxGeometry(.1,.1,2),mat.metal,x,7.9,z-Math.sign(z)*0);arm.rotation.y=Math.atan2(-x,-z);}
// sagging wires between poles across roads
export function sagLine(a,b,sag,colr,segs=16){const pts=[];for(let i=0;i<=segs;i++){const t=i/segs;const p=a.clone().lerp(b,t);p.y-=Math.sin(t*Math.PI)*sag;pts.push(p);}return pts;}
{ const wm=new THREE.LineBasicMaterial({color:0x111111});
  const pairs=[[[-13,7.4,-36],[13,7.4,-48]],[[-13,6.7,-17],[13,6.7,-17]],[[-36,7.4,13],[-13,7.4,-36]],[[36,7.4,-13],[13,6.7,-17]],[[60,7.4,13],[36,7.4,-13]],[[-60,7.4,-13],[-36,7.4,13]],[[-13,6.7,17],[13,7.4,44]]];
  for(const [a,b] of pairs){ for(let k=0;k<2;k++){const pts=sagLine(V(...a).add(V(0,-k*.4,0)),V(...b).add(V(0,-k*.4,0)),1.2);world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),wm));} } }
// bunting strings
export function bunting(a,b,sag){
  const pts=sagLine(a,b,sag,0,40); const pos=[],col=[]; const cols=[0x9a4fd0,0xe6c229,0xe46aa0,0xe0702a,0x3f8fd8].map(c=>new THREE.Color(c).multiplyScalar(.8));
  for(let i=0;i<pts.length-1;i++){ if(srand()<.18) continue; const p=pts[i],q=pts[i+1]; const mid=p.clone().lerp(q,.5); mid.y-=.55; const c=cols[i%cols.length];
    pos.push(p.x,p.y,p.z,q.x,q.y,q.z,mid.x,mid.y,mid.z); for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9})); m.castShadow=true; world.add(m);
  world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x222222})));
}
bunting(V(-13,6.6,-17),V(13,6.6,-17),1.0);
bunting(V(-12.4,5.6,-12.4),V(12.4,5.6,12.4),1.6);
bunting(V(-17,6.4,-13),V(-17,6.4,13),1.0);
bunting(V(17,6.2,-13),V(17,6.2,13),1.0);
bunting(V(-40,7,-13),V(-40,7,13),1.3);
// scattered rubble/debris instanced
{ const n=420; const im=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.25,0),mat.concreteDk,n); const o=new THREE.Object3D(); const c=new THREE.Color();
  for(let i=0;i<n;i++){ let x,z; if(i%3===0){x=rand(-11,11);z=rand(-70,20);}else if(i%3===1){x=rand(-70,70);z=rand(-11,11);}else{x=rand(-15,15);z=rand(-15,15);}
    o.position.set(x,.05,z);o.rotation.set(rand(0,3),rand(0,3),rand(0,3));const s=rand(.3,1.6);o.scale.set(s,s*.6,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);
    im.setColorAt(i,c.setHSL(.08,rand(.05,.2),rand(.2,.5))); }
  im.receiveShadow=true; im.castShadow=true; world.add(im); }
// paper/litter
{ const n=260; const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(.35,.25),new THREE.MeshStandardMaterial({color:0xd8d0c0,side:THREE.DoubleSide}),n); const o=new THREE.Object3D(); const c=new THREE.Color();
  for(let i=0;i<n;i++){o.position.set(i%2?rand(-11,11):rand(-70,70),.03,i%2?rand(-70,20):rand(-11,11));o.rotation.set(-Math.PI/2,0,rand(0,6));o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setHSL(rand(0,1),rand(0,.4),rand(.5,.85)));}
  world.add(im); }

// fires (barrels + burning wrecks)
export const fires=[];
export const flameMat=new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
export const flameMat2=new THREE.MeshBasicMaterial({color:0xffd060,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false});
export function makeFire(x,y,z,s=1,light=true,barrel=false){
  if(barrel){mesh(new THREE.CylinderGeometry(.4,.4,1,10),mat.rust,x,.5,z);addCol(x,z,.42,.42,0,1);y=1;}
  const g=new THREE.Group();g.position.set(x,y,z);world.add(g);
  const cones=[];for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.35*s,1.4*s,6),i%2?flameMat2:flameMat);c.position.set(rand(-.2,.2)*s,.6*s,rand(-.2,.2)*s);g.add(c);cones.push(c);}
  let L=null; if(light){L=new THREE.PointLight(0xff7a2a,18*s,16*s,1.6);L.position.set(x,y+1.4*s,z);scene.add(L);}
  fires.push({g,cones,L,base:18*s,x,y,z,s,smokeT:0});
}
makeFire(12.6,0,13.2,1,true,true);
makeFire(-58,3.4,3,1.6,true);
makeFire(3,1.6,-55,1.2,true);
makeFire(-13.2,0,-14,0.9,false,true);
makeFire(76,1.5,6,1,false);

// ---- after the models load: real vehicles and street clutter ----
export function upgradeVehicles(){
  vehicles.forEach((v,i)=>{
    const key=v.kind==='truck'?'truck':(i%2?'car_pickup':'car_sports');
    const p=makeProp(key,{length:v.len,axis:'x'}); if(!p) return;
    v.g.clear(); if(v.wreck===2) tintProp(p,0x3a3028); v.g.add(p);
    if(v.wreck===1){ const h=new THREE.Box3().setFromObject(p).getSize(new THREE.Vector3()).y; v.g.position.y=h; }
  });
}
export function scatterProps(){
  const put=(key,x,z,rot,opts,col)=>{const p=makeProp(key,opts); if(!p) return; p.position.set(x,0,z); p.rotation.y=rot; world.add(p); if(col) addCol(x,z,col[0],col[1],rot,col[2]);};
  // cones and barriers where survivors once tried to hold the junction
  for(const [x,z] of [[-4,-14],[-1.5,-14.5],[2,-14.2],[5,-13.8],[14.5,3],[14.2,-2],[-14.5,1.5],[-14,-3]]) put('cone',x,z,rand(0,6),{height:.75});
  for(const [x,z,r] of [[-6,-19,0.1],[6.5,-20,-0.15],[19,-6,Math.PI/2],[-19,6,Math.PI/2+0.2],[-20,-5,Math.PI/2]]) put('barrier',x,z,r,{length:2.4,axis:'x'},[1.2,.35,1]);
  for(const [x,z,k] of [[-12.6,-9,'trash1'],[-12.4,-7.8,'trash2'],[12.6,9,'trash1'],[11.9,18,'trash2'],[-12.5,24,'trash1'],[13,-40,'trash2'],[-30,-12.4,'trash1']]) put(k,x,z,rand(0,6),{height:.8});
  for(const [x,z] of [[13.2,-8],[-13.2,10],[30,12.6]]) put('tyres',x,z,rand(0,6),{height:1.2},[.6,.6,1.2]);
}

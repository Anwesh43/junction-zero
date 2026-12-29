import * as THREE from 'three';
import { makeProp, tintProp } from './assets.js';
import { M } from './materials.js';

export const WEAPONS={
  pistol:{name:'PISTOL',key:1,dmg:26,int:.2,mag:12,reload:1.1,spread:.006,pellets:1,start:Infinity,auto:true,kick:.012},
  smg:{name:'SMG',key:2,dmg:17,int:.075,mag:32,reload:1.5,spread:.03,pellets:1,start:128,auto:true,kick:.008},
  shotgun:{name:'SHOTGUN',key:3,dmg:15,int:.75,mag:6,reload:1.9,spread:.085,pellets:9,start:24,auto:true,kick:.05},
  rifle:{name:'ASSAULT RIFLE',key:4,dmg:36,int:.105,mag:30,reload:1.8,spread:.012,pellets:1,start:90,auto:true,kick:.012},
  lmg:{name:'LMG "BEAST"',key:5,dmg:34,int:.065,mag:100,reload:3,spread:.026,pellets:1,start:200,auto:true,kick:.01},
};
export const WORDER=['pistol','smg','shotgun','rifle','lmg'];
export const gunMat=M(0x262626,{metalness:.6,roughness:.45}), gunWood=M(0x5a3a22);
// guns: kit models when loaded (LMG = a bigger, olive-tinted rifle), box models otherwise
export const GUN_FLIP={pistol:false,smg:false,shotgun:false,rifle:false,lmg:false};
export function makeGun(type){
  const g=new THREE.Group(); const L={pistol:.35,smg:.6,shotgun:.95,rifle:.9,lmg:1.05}[type];
  const prop=makeProp('g_'+(type==='lmg'?'rifle':type),{length:L*1.15,axis:'z',flip:GUN_FLIP[type]});
  if(prop){
    if(type==='lmg') tintProp(prop,0x6b7a3a);
    const h=new THREE.Box3().setFromObject(prop).getSize(new THREE.Vector3()).y;
    prop.position.y=-h*.45; g.add(prop);
    const mz=new THREE.Object3D(); mz.position.set(0,h*.2,L*.6); g.add(mz); g.userData.muzzle=mz;
    return g;
  }
  const b=new THREE.Mesh(new THREE.BoxGeometry(.09,.13,L*.55),gunMat);b.position.z=L*.2;g.add(b);
  const br=new THREE.Mesh(new THREE.CylinderGeometry(type==='shotgun'?.035:.022,.025,L*.55,6),gunMat);br.rotation.x=Math.PI/2;br.position.set(0,.03,L*.6);g.add(br);
  const gr=new THREE.Mesh(new THREE.BoxGeometry(.07,.16,.07),gunMat);gr.position.set(0,-.12,.02);gr.rotation.x=.3;g.add(gr);
  if(type!=='pistol'){const st=new THREE.Mesh(new THREE.BoxGeometry(.07,.12,.3),type==='shotgun'?gunWood:gunMat);st.position.set(0,-.02,-.18);g.add(st);
    const mg=new THREE.Mesh(new THREE.BoxGeometry(.06,type==='lmg'?.16:.2,type==='lmg'?.2:.08),type==='lmg'?M(0x4b5320):gunMat);mg.position.set(type==='lmg'?.06:0,-.15,L*.25);g.add(mg);}
  const mz=new THREE.Object3D();mz.position.set(0,.03,L*.88);g.add(mz);g.userData.muzzle=mz;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}

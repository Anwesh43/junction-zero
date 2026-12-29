import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const geo={
  leg:new THREE.BoxGeometry(.24,.85,.24).translate(0,-.425,0),
  arm:new THREE.BoxGeometry(.18,.72,.18).translate(0,-.36,0),
  torso:new THREE.BoxGeometry(.62,.75,.34).translate(0,.375,0),
  head:new THREE.BoxGeometry(.4,.42,.4),
  eyes:mergeGeometries([new THREE.BoxGeometry(.08,.05,.03).translate(-.09,.04,.2),new THREE.BoxGeometry(.08,.05,.03).translate(.09,.04,.2)]),
  jaw:new THREE.BoxGeometry(.3,.1,.1).translate(0,-.16,.18),
};
export function buildBody(skinM,shirtM,pantM){
  const root=new THREE.Group(); const body=new THREE.Group(); root.add(body);
  const legL=new THREE.Mesh(geo.leg,pantM);legL.position.set(-.15,.85,0); const legR=new THREE.Mesh(geo.leg,pantM);legR.position.set(.15,.85,0);
  const upper=new THREE.Group();upper.position.y=.85;
  const torso=new THREE.Mesh(geo.torso,shirtM);
  const head=new THREE.Mesh(geo.head,skinM);head.position.y=.98;
  const armL=new THREE.Mesh(geo.arm,shirtM);armL.position.set(-.41,.7,0); const armR=new THREE.Mesh(geo.arm,shirtM);armR.position.set(.41,.7,0);
  const handL=new THREE.Mesh(new THREE.BoxGeometry(.15,.15,.15),skinM);handL.position.y=-.75;armL.add(handL);
  const handR=handL.clone();armR.add(handR);
  upper.add(torso,head,armL,armR); body.add(legL,legR,upper);
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  return {root,body,legL,legR,upper,torso,head,armL,armR};
}

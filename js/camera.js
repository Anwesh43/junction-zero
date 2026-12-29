import * as THREE from 'three';
import { rayStatic } from './collision.js';
import { scene, camera, sunL } from './core.js';
import { G, view } from './game.js';
import { hitT } from './hud.js';
import { keys } from './input.js';
import { P } from './player.js';
import { lerp, V } from './utils.js';

export const camRig={dist:4.6};
export function updateCamera(dt){
  camera.quaternion.setFromEuler(new THREE.Euler(view.pitch,view.yaw,0,'YXZ'));
  const back=V(0,0,1).applyQuaternion(camera.quaternion);
  const rightFlat=V(Math.cos(view.yaw),0,-Math.sin(view.yaw));
  const pivot=P.pos.clone().add(V(0,1.75,0)).addScaledVector(rightFlat,-.75);
  const want=4.6; const hitT=rayStatic(pivot,back,want+.4); const target=hitT<want+.4?Math.max(.8,hitT-.4):want;
  camRig.dist=target<camRig.dist?target:lerp(camRig.dist,target,1-Math.exp(-5*dt));
  camera.position.copy(pivot).addScaledVector(back,camRig.dist); if(camera.position.y<.35)camera.position.y=.35;
  G.trauma=Math.max(0,G.trauma-dt*1.6); const sh=G.trauma*G.trauma;
  if(sh>0){ const t=G.time*40; camera.position.x+=Math.sin(t*1.3)*sh*.25; camera.position.y+=Math.sin(t*1.7+1)*sh*.2; camera.rotateZ(Math.sin(t*1.1+2)*sh*.03); }
  // FOV kick when sprinting
  const wantF=(keys.ShiftLeft||keys.ShiftRight)&&P.vel.length()>7?74:66; camera.fov=lerp(camera.fov,wantF,1-Math.exp(-6*dt)); camera.updateProjectionMatrix();
  scene.userData.sky.position.copy(camera.position);
  // shadow follows player
  const sx=Math.round(P.pos.x/2)*2, sz=Math.round(P.pos.z/2)*2; sunL.position.set(sx-60,80,sz+45); sunL.target.position.set(sx,0,sz);
}
// menu camera orbit
export function menuCam(t){ camera.position.set(Math.sin(t*.05)*16,6.5,14+Math.cos(t*.05)*6); camera.lookAt(0,3.5,-10); scene.userData.sky.position.copy(camera.position); sunL.position.set(-60,80,45);sunL.target.position.set(0,0,0); }

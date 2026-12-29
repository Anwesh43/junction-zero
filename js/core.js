import { $ } from './utils.js';
import * as THREE from 'three';

export const canvas=$('c');
export const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.0;
export const scene=new THREE.Scene();
export const FOGC=new THREE.Color(0x8a6f52);
scene.fog=new THREE.Fog(FOGC,18,105);
export const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,0.1,500);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

// sky dome
{
  const g=new THREE.SphereGeometry(400,32,16); const col=[]; const p=g.attributes.position;
  const top=new THREE.Color(0x3c3a3f), hor=new THREE.Color(0xb98d5e), low=new THREE.Color(0x6e5640);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/400; const c=y>0?hor.clone().lerp(top,Math.pow(y,0.6)):hor.clone().lerp(low,Math.min(1,-y*4)); col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const sky=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-10; scene.add(sky); scene.userData.sky=sky;
  const sun=new THREE.Mesh(new THREE.CircleGeometry(30,32),new THREE.MeshBasicMaterial({color:0xffc48a,transparent:true,opacity:.55,fog:false,depthWrite:false}));
  sun.position.set(-260,70,160); sun.lookAt(0,0,0); sky.add(sun);
}
export const hemi=new THREE.HemisphereLight(0xd8c2a4,0x4a3b2c,1.6); scene.add(hemi);
export const sunL=new THREE.DirectionalLight(0xffc591,2.6);
sunL.castShadow=true; sunL.shadow.mapSize.set(2048,2048);
export const SC=sunL.shadow.camera; SC.left=-55;SC.right=55;SC.top=55;SC.bottom=-55;SC.near=1;SC.far=220;
sunL.shadow.bias=-0.0006; sunL.shadow.normalBias=0.03;
scene.add(sunL); scene.add(sunL.target);

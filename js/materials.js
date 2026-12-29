import * as THREE from 'three';
import { texConcrete, texPaver, facadeTex, shutterTex, texBillboard, texShopSign, texGreenSign, texScreen } from './textures.js';

export const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.9,metalness:0},o));
export const mat={
  ground:new THREE.MeshStandardMaterial({map:texConcrete,roughness:.95}),
  paver:new THREE.MeshStandardMaterial({map:texPaver,roughness:.95}),
  curb:M(0x9a958b), roof:M(0x5b5650), dark:M(0x1d1b19), rust:M(0x6b3a22,{roughness:1}),
  metal:M(0x3a3c3f,{metalness:.5,roughness:.6}), black:M(0x121212), tyre:M(0x161514),
  glassDark:M(0x16191c,{roughness:.25,metalness:.3}), concrete:M(0xb2ada3), concreteDk:M(0x7f7a72),
  bark:M(0x4a3a2c), leaf:M(0x56603a,{flatShading:true}), leafDead:M(0x6e5a36,{flatShading:true}),
  burnt:M(0x2a2420,{roughness:1}), burntRust:M(0x5a3420,{roughness:1}),
  autoGreen:M(0x1f7a3a,{roughness:.6}), autoYellow:M(0xe0b41c,{roughness:.6}), autoBlack:M(0x1b1b1a),
  carWhite:M(0xe6e3dc,{roughness:.45}), carRed:M(0xb3262a,{roughness:.45}), carGrey:M(0x8d9196,{roughness:.45}),
  busBlue:M(0x2f57a6,{roughness:.6}), busWhite:M(0xdedbd2,{roughness:.6}),
  signBox:M(0x2a2a2a), lightRed:new THREE.MeshStandardMaterial({color:0x330000,emissive:0xff2010,emissiveIntensity:1.5}),
  sand:M(0x8f7a55), barrier:M(0xc9c3b6), stripe:M(0xd9a82a),
  shop:new THREE.MeshStandardMaterial({map:shutterTex(),roughness:.9}),
  bill:new THREE.MeshStandardMaterial({map:texBillboard,roughness:.85}),
  shopSign:new THREE.MeshStandardMaterial({map:texShopSign,roughness:.7,emissive:0x0a1430}),
  greenSign:new THREE.MeshStandardMaterial({map:texGreenSign,roughness:.6}),
  screen:new THREE.MeshStandardMaterial({map:texScreen,emissive:0xffffff,emissiveMap:texScreen,emissiveIntensity:.35}),
};
export const facades={
  white:facadeTex('#cfc8bb','#a9a296'), grey:facadeTex('#8f8d88','#6d6b66'), beige:facadeTex('#b9a78a','#8e7d62'),
  orange:facadeTex('#c4622d','#8e3f18'), blue:facadeTex('#7e8ea3','#5a6678'), glass:facadeTex('#2a2f33','#3c444a',{glass:true}),
  pink:facadeTex('#c99a95','#9c706b'),
};
export const fmats={}; for(const k in facades) fmats[k]=new THREE.MeshStandardMaterial({map:facades[k],roughness:.9});

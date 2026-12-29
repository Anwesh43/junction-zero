import * as THREE from 'three';

export const rand=(a,b)=>a+Math.random()*(b-a);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export let seed=7; export const srand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
export const sr=(a,b)=>a+srand()*(b-a);
export const $=id=>document.getElementById(id);
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

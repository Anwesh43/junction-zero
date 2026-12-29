import * as THREE from 'three';
import { geo } from './characters.js';
import { ROAD } from './config.js';
import { rand, pick } from './utils.js';

export function ctex(w,h,draw,srgb=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c); if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
export function speckle(g,w,h,n,cols,smax=3){for(let i=0;i<n;i++){g.fillStyle=pick(cols);const s=Math.random()*smax+0.5;g.fillRect(Math.random()*w,Math.random()*h,s,s);}}
export function stains(g,w,h,n,rgba,rmax){for(let i=0;i<n;i++){const x=Math.random()*w,y=Math.random()*h,r=rand(rmax*.3,rmax);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,rgba);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}}
export function cracks(g,w,h,n,col='rgba(30,25,20,.55)'){g.strokeStyle=col;for(let i=0;i<n;i++){g.lineWidth=rand(.8,2);let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<8;k++){x+=rand(-30,30);y+=rand(-30,30);g.lineTo(x,y);}g.stroke();}}
export const texConcrete=ctex(1024,1024,(g,w,h)=>{
  g.fillStyle='#8b867d';g.fillRect(0,0,w,h);
  speckle(g,w,h,26000,['#7d786f','#97928a','#837d74','#a09b92','#6f6a62']);
  stains(g,w,h,22,'rgba(40,32,24,.28)',120); stains(g,w,h,10,'rgba(20,18,16,.45)',60);
  // panel seams (4m panels on 8m tile)
  g.fillStyle='rgba(45,40,35,.75)';g.fillRect(0,0,w,4);g.fillRect(0,0,4,h);g.fillRect(0,h/2,w,3);g.fillRect(w/2,0,3,h);
  // tyre tracks
  g.strokeStyle='rgba(30,26,22,.12)';g.lineWidth=26;for(let i=0;i<4;i++){g.beginPath();g.moveTo(rand(0,w),0);g.lineTo(rand(0,w),h);g.stroke();}
  cracks(g,w,h,14);
});
export const texPaver=ctex(512,512,(g,w,h)=>{
  g.fillStyle='#6d665d';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=64){const off=(y/32)%2?32:0;g.fillStyle=pick(['#8f8679','#9a8d7c','#857c71','#a08470','#7e776d']);g.fillRect(x+off+1,y+1,62,30);g.fillRect(x+off+1-w,y+1,62,30);}
  speckle(g,w,h,5000,['rgba(0,0,0,.15)','rgba(255,255,255,.06)']); stains(g,w,h,8,'rgba(30,25,20,.35)',70); cracks(g,w,h,6);
});
export function facadeTex(base,trim,opts={}){
  return ctex(512,512,(g,w,h)=>{
    g.fillStyle=base;g.fillRect(0,0,w,h); speckle(g,w,h,6000,['rgba(0,0,0,.07)','rgba(255,255,255,.05)']);
    // 4 bays x 4 floors
    for(let fl=0;fl<4;fl++){ g.fillStyle=trim; g.fillRect(0,fl*128+118,w,10);
      for(let b=0;b<4;b++){ const x=b*128+24,y=fl*128+26,ww=80,hh=72; const r=Math.random();
        g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-4,y-4,ww+8,hh+8);
        if(opts.glass){g.fillStyle='#1d2328';}else g.fillStyle=r<.35?'#0c0b0a':r<.5?'#6b4a2c':'#2b3236';
        g.fillRect(x,y,ww,hh);
        if(r>=.35&&r<.5){g.strokeStyle='#3e2a17';g.lineWidth=4;for(let k=0;k<4;k++){g.beginPath();g.moveTo(x,y+10+k*18);g.lineTo(x+ww,y+14+k*18);g.stroke();}}
        else if(r>=.5){g.fillStyle='rgba(200,220,230,.12)';g.beginPath();g.moveTo(x,y);g.lineTo(x+ww*.6,y);g.lineTo(x,y+hh*.7);g.fill();
          if(Math.random()<.4){g.strokeStyle='rgba(220,230,240,.5)';g.lineWidth=1;const cx=x+rand(10,ww-10),cy=y+rand(10,hh-10);for(let k=0;k<6;k++){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+rand(-40,40),cy+rand(-40,40));g.stroke();}}}
        else if(Math.random()<.3){g.fillStyle='rgba(255,120,30,.15)';g.fillRect(x,y,ww,hh);}
      }}
    // soot streaks
    for(let i=0;i<14;i++){const x=rand(0,w);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(20,15,10,.45)');gr.addColorStop(1,'rgba(20,15,10,0)');g.fillStyle=gr;g.fillRect(x,0,rand(4,22),rand(100,h));}
    stains(g,w,h,6,'rgba(15,10,5,.35)',90);
  });
}
export function shutterTex(){
  return ctex(512,256,(g,w,h)=>{
    g.fillStyle='#4a4743';g.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=128){g.fillStyle=pick(['#6f716f','#5d6467','#7b6d5b','#57615a']);g.fillRect(x+8,40,112,h-40);
      for(let y=44;y<h;y+=7){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+8,y,112,2);}
      g.fillStyle='rgba(120,60,20,.35)';g.fillRect(x+8,h-40,112,40);}
    g.fillStyle='#2b2724';g.fillRect(0,0,w,40);
    const tags=['RUN','NO ENTRY','HELP 2 INSIDE','DEAD ZONE','ಓಡಿ','GO EAST?'];
    g.font='bold 34px "Marker Felt",Impact,sans-serif';
    for(let i=0;i<3;i++){g.save();g.translate(rand(20,w-160),rand(90,h-30));g.rotate(rand(-.2,.2));g.fillStyle=pick(['#d4231c','#e9e3d1','#1d8f3a','#e6b01d']);g.fillText(pick(tags),0,0);g.restore();}
  });
}
export const texBillboard=ctex(1024,768,(g,w,h)=>{
  g.fillStyle='#e9e5dc';g.fillRect(0,0,w,h);
  g.fillStyle='#111';g.font='900 118px "Avenir Next Condensed",Impact,sans-serif';
  g.fillText("INDIRANAGAR'S",50,190);g.fillText('LAST',50,320);g.fillText('LANDMARK.',50,450);
  g.fillStyle='#c71f1f';g.font='900 70px Impact,sans-serif';g.fillText('STILL STANDING',50,560);
  g.fillStyle='#222';g.font='600 34px sans-serif';g.fillText('— 100 FEET ROAD —',60,630);
  // grime + tears
  stains(g,w,h,30,'rgba(40,30,15,.35)',140);
  for(let i=0;i<9;i++){g.fillStyle='rgba(35,30,28,1)';g.beginPath();let x=rand(0,w),y=rand(0,h);g.moveTo(x,y);for(let k=0;k<7;k++)g.lineTo(x+rand(-120,120),y+rand(-120,120));g.fill();}
  for(let i=0;i<20;i++){const x=rand(0,w);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(60,40,20,.5)');gr.addColorStop(1,'rgba(60,40,20,0)');g.fillStyle=gr;g.fillRect(x,0,rand(3,12),rand(80,500));}
  g.save();g.translate(560,620);g.rotate(-.12);g.fillStyle='rgba(200,10,10,.92)';g.font='bold 110px "Marker Felt",Impact,sans-serif';g.fillText('THEY COME',0,0);g.restore();
});
export const texShopSign=ctex(1024,128,(g,w,h)=>{
  g.fillStyle='#1f3f9c';g.fillRect(0,0,w,h); g.fillStyle='#fff';g.font='800 64px "Avenir Next",sans-serif';
  g.fillText('MOBILES',40,88); g.font='700 60px "Kannada Sangam MN","Noto Sans Kannada",sans-serif';g.fillText('ಮೊಬೈಲ್ಸ್',380,88);
  g.font='800 64px "Avenir Next",sans-serif';g.fillText('MOBILES',720,88);
  stains(g,w,h,16,'rgba(10,10,10,.5)',60); g.fillStyle='rgba(20,20,20,.9)';g.fillRect(560,0,70,128);
});
export const texGreenSign=ctex(512,256,(g,w,h)=>{
  g.fillStyle='#1d7a3c';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);
  g.fillStyle='#fff';g.font='700 38px sans-serif';
  g.fillText('↑  100 Feet Road',36,80);g.fillText('←  Ulsoor',36,140);g.fillText('→  Old Madras Rd',36,200);
  stains(g,w,h,10,'rgba(30,20,10,.5)',50);
  g.fillStyle='#e9e3d1';g.beginPath();g.arc(420,60,9,0,7);g.arc(380,180,7,0,7);g.fill();
});
export const texRoadText=ctex(512,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(235,235,230,.85)';g.font='800 96px "Avenir Next Condensed",sans-serif';g.fillText('100 Feet Rd',10,100);});
export const texZebra=ctex(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let x=0;x<w;x+=32){g.fillStyle='rgba(230,228,220,.55)';g.fillRect(x+4,0,18,h);}speckle(g,w,h,800,['rgba(0,0,0,.5)'],4);});
export const texBlood=ctex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<14;i++){const x=64+rand(-30,30),y=64+rand(-30,30),r=rand(6,26);g.fillStyle=`rgba(${~~rand(70,110)},5,5,${rand(.6,.95)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
export const texSmoke=ctex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
export const texScreen=ctex(512,256,(g,w,h)=>{g.fillStyle='#08090b';g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.fillStyle=pick(['rgba(255,0,80,.25)','rgba(0,255,200,.18)','rgba(255,255,255,.12)']);g.fillRect(0,rand(0,h),w,rand(1,5));}
  g.strokeStyle='rgba(220,230,255,.5)';const cx=300,cy=120;for(let k=0;k<14;k++){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+rand(-260,260),cy+rand(-140,140));g.stroke();}
  g.fillStyle='rgba(255,60,40,.85)';g.font='bold 40px monospace';g.fillText('EMERGENCY: STAY INDOORS',20,60);});

export function boxUV(geo,w,h,d,unitU,unitV=unitU){
  const uv=geo.attributes.uv; const spans=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*spans[f][0]/unitU,uv.getY(i)*spans[f][1]/unitV);}
  uv.needsUpdate=true; return geo;
}

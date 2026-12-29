import { ROAD } from './config.js';
import { clamp } from './utils.js';

// oriented boxes on XZ: {x,z,hx,hz,c,s,h}
export const colliders=[];
export function addCol(x,z,hx,hz,rot=0,h=3){const c={x,z,hx,hz,c:Math.cos(rot),s:Math.sin(rot),h};colliders.push(c);return c;}
export function pushOut(p,r){ // p: Vector3 (x,z) modified
  for(const o of colliders){
    const dx=p.x-o.x,dz=p.z-o.z; if(Math.abs(dx)>o.hx+o.hz+r+0.5||Math.abs(dz)>o.hx+o.hz+r+0.5) continue;
    const lx=o.c*dx-o.s*dz, lz=o.s*dx+o.c*dz;
    const qx=clamp(lx,-o.hx,o.hx), qz=clamp(lz,-o.hz,o.hz);
    let ex=lx-qx, ez=lz-qz; const d2=ex*ex+ez*ez;
    if(d2>=r*r) continue;
    let px,pz;
    if(d2>1e-8){const d=Math.sqrt(d2);px=ex/d*(r-d);pz=ez/d*(r-d);}
    else{const ax=o.hx-Math.abs(lx), az=o.hz-Math.abs(lz); if(ax<az){px=Math.sign(lx||1)*(ax+r);pz=0;}else{px=0;pz=Math.sign(lz||1)*(az+r);}}
    p.x+=o.c*px+o.s*pz; p.z+=-o.s*px+o.c*pz;
  }
}
export function rayOBB(o,ox,oy,oz,dx,dy,dz){
  const rx=ox-o.x, rz=oz-o.z;
  const lox=o.c*rx-o.s*rz, loz=o.s*rx+o.c*rz, ldx=o.c*dx-o.s*dz, ldz=o.s*dx+o.c*dz;
  let tmin=-1e9,tmax=1e9;
  const slab=(oo,dd,mn,mx)=>{ if(Math.abs(dd)<1e-9){ if(oo<mn||oo>mx){tmin=1e9;} return; } let t1=(mn-oo)/dd,t2=(mx-oo)/dd; if(t1>t2)[t1,t2]=[t2,t1]; if(t1>tmin)tmin=t1; if(t2<tmax)tmax=t2; };
  slab(lox,ldx,-o.hx,o.hx); slab(oy,dy,0,o.h); slab(loz,ldz,-o.hz,o.hz);
  if(tmax<tmin||tmax<0) return Infinity; return tmin>=0?tmin:Infinity;
}
export function rayStatic(o,d,maxT){ let best=maxT; for(const c of colliders){const t=rayOBB(c,o.x,o.y,o.z,d.x,d.y,d.z); if(t<best)best=t;} if(d.y<0){const tg=-o.y/d.y; if(tg<best)best=tg;} return best; }
// Walkable top of the collapsed metro span on the east road (matches world.js geometry):
// it rises from the road at x≈14 to ≈9.8 m at x≈28.8, and is 8 m wide (|z| < 4).
export const RAMP={x0:12.2,x1:28.8,halfW:4.0};
export function surfaceY(x,z){
  if(Math.abs(z)<RAMP.halfW&&x>=RAMP.x0&&x<=RAMP.x1) return Math.max(groundY(x,z),4.6+0.588*(x-21.5)+0.93);
  return groundY(x,z);
}
export function groundY(x,z){return (Math.abs(x)>ROAD&&Math.abs(z)>ROAD)?.18:0;}

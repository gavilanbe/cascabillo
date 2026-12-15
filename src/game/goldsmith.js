// Talla y esmalte en las piezas pequeñas. Los moldes se hornean una vez por contexto.
import { MB } from '../engine/mesh.js';
import { M4, TAU, lerp } from '../engine/math.js';
import { sph, tube } from './models.js';
const {sin,cos,PI}=Math;
export const T=M4.trs, mul=M4.mul;
export const brass=0xe78a2a, sun=0xffc248, ivory=0xffed9b, snow=0xfffce5, soil=0x451f28, blue=0x114157, mint=0x61f5d6;
export const pair=[-1,1];
export const rgb=(c,k=1)=>[(c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255,1];
export const coat=c=>(x,y,z,t,a,nx,ny,nz)=>rgb(c,.847+.193*ny-.087*nx+.073*nz);
export function cache(g,name,build){
  const pool=g.G.smith||(g.G.smith={});
  return pool[name]||(pool[name]=build().build(g.r));
}
export function line(n,point){return Array.from({length:n+1},(_,i)=>point(i/n,i));}
export class Carving extends MB {
  turn(c,profile,n=20,opts={}){
    this.lathe(profile,n,{color:typeof c==='number'?coat(c):c,...opts});return this;
  }
  bead(c,x,y,z,w,h=w,d=w,yaw=0,rx=0,rz=0,res=5){
    const b=new Carving().turn(c,sph(1,1,res),res*2);
    return this.add(b,T(x,y,z,yaw,rx,rz,w,h,d));
  }
  wire(c,r,path,end=r,n=6){
    tube(this,path,u=>lerp(r,end,u),n,{color:(t,x,y,z)=>rgb(typeof c==='function'?c(t):c,.87+.19*y+.066*z-.084*x)});
    return this;
  }
  hoop(c,r,y,w,d=w,n=32){
    return this.wire(c,r,line(n,t=>[w*sin(TAU*t),y,d*cos(TAU*t)]));
  }
  loop(c,r,x,y,z,w,h=w,n=24){
    return this.wire(c,r,line(n,t=>[x+w*sin(TAU*t),y+h*cos(TAU*t),z]));
  }
  // Hoja lanceolada con pliegue y nervio, desde el peciolo hasta la punta.
  leaf(c,origin,rot,l,w,vein=ivory,bow=.14){
    const b=new Carving(), N=10;
    for(let i=0;i<=N;i++){
      const u=i/N,k=sin(PI*u),z=l*bow*k;
      for(const s of [-1,0,1]){
        const x=s*w*k**.82;
        b.v(x,l*u,z-.36*Math.abs(x),u,.5+s*.5,s*.4,-bow*PI*cos(u*PI),1,rgb(c,.86+.13*u-.135*s));
      }
      if(i){const j=(i-1)*3;b.quadI(j,j+1,j+4,j+3);b.quadI(j+1,j+2,j+5,j+4);}
    }
    b.wire(vein,w*.091,line(8,t=>[0,l*t,l*bow*sin(PI*t)+.002]),.001,4);
    return this.add(b,T(...origin,...rot));
  }
  star(c,x,y,z,r){
    for(const s of pair)this.bead(c,x,y,z,r*(s<0?.21:.73),r*(s<0?1:.19),r*.16,0,0,.137,4);
    return this;
  }
}

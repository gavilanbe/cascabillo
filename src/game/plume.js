// Cola del pañuelo: una sola superficie, con un pliegue a lo largo del raquis.
// La simulación corre en espacio de mundo, con subpasos y longitudes fijas.
import { M4, clamp, lerp } from '../engine/math.js';

const N = 12, length = 0.058;
const bands = [0,0,0,0,0,0,0,1,2,1,2,3,1];
const colors = [[48,139,255],[19,31,66],[112,210,255],[250,248,232]];

export class Plume {
  constructor() {
    this.p = new Float32Array((N+1)*9);
    this.u = new Float32Array((N+1)*6);
    this.n = new Float32Array(this.p.length);
    this.c = new Uint8Array((N+1)*12);
    this.i = new Uint16Array(N*12);
    for(let i=0;i<N;i++) {
      const v=i*3;
      this.i.set([v,v+1,v+4, v,v+4,v+3, v+1,v+2,v+5, v+1,v+5,v+4],i*12);
    }
    for(let i=0;i<=N;i++) for(let j=0;j<3;j++) {
      const color=colors[bands[i]], light=[0.78,1.08,0.94][j];
      const v=i*3+j;
      for(let k=0;k<3;k++) this.c[v*4+k]=Math.min(255,color[k]*light);
      this.c[v*4+3]=255;
      this.n[v*3+1]=1;
    }
  }
  draw(p,g,W,dt,vis,ov) {
    const a=M4.point(W,-0.13,0.317,-0.285), T=g.time;
    const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
    if(!this.nodes || Math.hypot(...a.map((v,i)=>v-this.anchor[i]))>1.8) {
      this.nodes=Array.from({length:N+1},(_,i)=>({
        x:a[0]-length*i*s, y:a[1], z:a[2]-length*i*c, vx:0,vy:0,vz:0
      }));
      this.anchor=a;
    }
    const nodes=this.nodes, steps=Math.ceil(dt*120), h=steps ? dt/steps : 0;
    const v=clamp(p.speed/5.5,0,1), floor=p.y+(p.swim?0.31:0.065);
    const drag=Math.exp(-7*h);
    for(let j=1;j<=steps;j++) {
      const t=T-dt+j*h, f=j/steps;
      nodes[0].x=lerp(this.anchor[0],a[0],f);
      nodes[0].y=lerp(this.anchor[1],a[1],f);
      nodes[0].z=lerp(this.anchor[2],a[2],f);
      for(let i=1;i<=N;i++) {
        const b=nodes[i-1], q=nodes[i], u=i/N;
        const side=-3.3+2.7*Math.sin(t*3.1-u*4)+2.5*v*Math.sin(t*9-u*5);
        const back=-4-5*v, lift=(p.swim?0.7:-2.8)+v*5.2+1.6*Math.cos(t*5-u*6);
        const x=q.x+(q.vx*drag+(c*side+s*back)*h)*h;
        const z=q.z+(q.vz*drag+(c*back-s*side)*h)*h;
        const y=Math.max(floor,q.y+(q.vy*drag+lift*h)*h);
        let dx=x-p.x, dz=z-p.z;
        const r=Math.hypot(dx,dz)||0.001;
        const avoid=Math.max(1,(0.412-0.18*Math.abs(y-p.y-0.5))/r);
        dx=p.x+dx*avoid-b.x; dz=p.z+dz*avoid-b.z;
        const dy=y-b.y, k=length/(Math.hypot(dx,dy,dz)||1);
        const X=b.x+dx*k, Y=b.y+dy*k, Z=b.z+dz*k;
        q.vx=(X-q.x)/h; q.vy=(Y-q.y)/h; q.vz=(Z-q.z)/h;
        q.x=X; q.y=Y; q.z=Z;
      }
    }
    this.anchor=a;
    if(!vis) return;
    // Transportar el eje anterior evita que la cinta se dé la vuelta en un viraje.
    let ax=c, ay=0, az=-s;
    for(let i=0;i<=N;i++) {
      const A=nodes[Math.max(0,i-1)], B=nodes[Math.min(N,i+1)], q=nodes[i];
      const x=B.x-A.x, y=B.y-A.y, z=B.z-A.z;
      const dot=(x*ax+y*ay+z*az)/Math.max(x*x+y*y+z*z,0.000001);
      ax-=x*dot; ay-=y*dot; az-=z*dot;
      let d=Math.hypot(ax,ay,az);
      if(d<0.001){ax=0; ay=1; az=0; d=1;}
      ax/=d; ay/=d; az/=d;
      const u=i/N, w=0.066+0.026*Math.sin(Math.PI*u);
      const roll=0.38*Math.sin(T*3-u*4)+0.15;
      const l=Math.max(0.001,Math.hypot(x,y,z));
      const bx=(ay*z-az*y)/l, by=(az*x-ax*z)/l, bz=(ax*y-ay*x)/l;
      for(let j=-1;j<=1;j++){
        const along=j*w*Math.cos(roll), fold=j?w*j*Math.sin(roll):0.018;
        const cut=i===N && j===0 ? -0.75 : 0;
        const k=i*9+(j+1)*3;
        this.p[k]=q.x+ax*along+bx*fold+x*cut;
        this.p[k+1]=q.y+ay*along+by*fold+y*cut;
        this.p[k+2]=q.z+az*along+bz*fold+z*cut;
      }
    }
    if(!this.mesh) this.mesh=g.r.mesh(this,true);
    else g.r.updateMesh(this.mesh,this,this.i.length);
    g.r.draw(this.mesh,g.mats.plainLit,undefined,ov);
  }
}

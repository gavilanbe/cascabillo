// Partículas translúcidas y luz aditiva. Ambas usan la misma lámina de motivos.
import { M4, smooth, clamp } from '../engine/math.js';
import { Currents } from './currents.js';
import { tile } from './flecks.js';

const MAXP=1050;
const {sin,cos,hypot}=Math;
const byte=x=>Math.round(clamp(x,0,1)*255);
class Pool{
  constructor(r,mat){
    this.r=r;this.mat=mat;this.list=[];
    this.p=new Float32Array(MAXP*12);this.u=new Float32Array(MAXP*8);
    this.n=new Float32Array(MAXP*12);this.c=new Uint8Array(MAXP*16);
    this.i=new Uint16Array(MAXP*6);
    for(let i=0;i<MAXP;i++){
      const k=i*4;
      this.i.set([k,k+1,k+2,k,k+2,k+3],6*i);
    }
    this.mesh=r.mesh(this,true);
  }
  update(dt){
    const L=this.list;
    for(let k=L.length-1;k>=0;k--){
      const q=L[k];q.t+=dt;
      if(q.t>=q.life){L[k]=L[L.length-1];L.pop();continue;}
      q.rot+=q.spin*dt;
      if(q.flow){
        const wind=q.flow,f=q.t/q.life;
        const a=q.phase+f*7.33+sin(f*6+q.phase)*.49;
        const r=q.radius*wind.r*(.28+.79*smooth(0,.35,f)+.27*smooth(.78,1,f));
        q.x=wind.x+sin(a)*r;q.z=wind.z+cos(a)*r;
        q.y=wind.y+q.base+(wind.h-q.base)*f;
        if(!q.flutter)q.rot=.48*sin(a*1.7);
        continue;
      }
      const d=Math.exp(-q.drag*dt);
      q.vy-=q.grav*dt;q.vx*=d;q.vz*=d;if(q.grav<=0)q.vy*=d;
      if(q.flutter&&q.spin){
        const phase=q.phase+q.t*(3.4+.14*q.spin);
        q.x+=1.38*cos(phase)*dt;q.z+=.92*sin(phase*.83)*dt;
        q.y+=.39*sin(phase*2)*dt;
      }
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
      if(q.surface!==undefined&&q.y<q.surface){
        if(q.ripple)q.ripple(q.x,q.surface,q.z);
        L[k]=L[L.length-1];L.pop();continue;
      }
      if(q.floor!==undefined&&q.y<q.floor){
        q.y=q.floor;q.vy=0;q.vx*=.5;q.vz*=.5;q.spin=0;
      }
    }
  }
  draw(cam){
    const P=this.p,C=this.c,U=this.u,v=cam.view,E=cam.eyeS;
    const rx=v[0],ry=v[4],rz=v[8],ux=v[1],uy=v[5],uz=v[9];
    let n=0;
    for(const q of this.list){
      const dx=q.x-E[0],dy=q.y-E[1],dz=q.z-E[2];
      const depth=-v[2]*dx-v[6]*dy-v[10]*dz;
      if(depth<.24||depth>65)continue;
      const f=q.t/q.life;
      let alpha=q.a*smooth(.24,1.42,depth)*smooth(65,49,depth);
      alpha*=smooth(0,q.fadeIn||.038,f)*smooth(1,q.hold??(q.flutter?.63:.22),f);
      if(q.flow)alpha*=q.flow.open;
      if(q.twinkle)alpha*=.72+.28*sin(q.phase+q.t*5.7);
      if(alpha<.006)continue;
      const s=q.size*(1+(q.grow||0)*f)*(q.shrink?1-f:1);
      const fold=q.flutter?.13+.87*Math.abs(cos(q.rot*.88+q.phase)):1;
      const vx=rx*q.vx+ry*q.vy+rz*q.vz,vy=ux*q.vx+uy*q.vy+uz*q.vz;
      const speed=hypot(vx,vy);
      const streak=q.kind==='spark'&&speed>3.32&&f<.67;
      const moving=streak||q.kind==='drop'||q.kind==='chip';
      const angle=moving?Math.atan2(vy,vx):q.rot;
      const stretch=moving?Math.min(2.48,.8+speed*.19):fold;
      const w=moving?.78:q.flutter?1+.13*sin(q.t*5):1;
      const cs=cos(angle)*s,sn=sin(angle)*s;
      const ax=(rx*cs+ux*sn)*stretch,ay=(ry*cs+uy*sn)*stretch,az=(rz*cs+uz*sn)*stretch;
      const bx=(-rx*sn+ux*cs)*w,by=(-ry*sn+uy*cs)*w,bz=(-rz*sn+uz*cs)*w;
      const o=n*12;
      P[o]=q.x-ax-bx;P[o+1]=q.y-ay-by;P[o+2]=q.z-az-bz;
      P[o+3]=q.x+ax-bx;P[o+4]=q.y+ay-by;P[o+5]=q.z+az-bz;
      P[o+6]=q.x+ax+bx;P[o+7]=q.y+ay+by;P[o+8]=q.z+az+bz;
      P[o+9]=q.x-ax+bx;P[o+10]=q.y-ay+by;P[o+11]=q.z-az+bz;
      const id=streak?tile.streak:q.tile,u=(id%4)/4,l=Math.floor(id/4)/3;
      const i=n*8;
      U[i]=U[i+6]=u;U[i+2]=U[i+4]=u+.25;
      U[i+1]=U[i+3]=l+1/3;U[i+5]=U[i+7]=l;
      const light=q.flutter?.92+.16*sin(q.rot*1.3):1;
      const a=byte(alpha),r=byte(q.r*light),g=byte(q.g*light),b=byte(q.b*light);
      for(let j=n*16;j<n*16+16;j+=4){
        C[j]=r;C[j+1]=g;C[j+2]=b;C[j+3]=a;
      }
      n++;
    }
    if(!n)return;
    this.r.updateDynamic(this.mesh,this,n*4,n*6,true);
    this.r.draw(this.mesh,this.mat);
  }
}
export class Fx{
  constructor(r,mats){
    this.pools={matter:new Pool(r,mats.flecks),light:new Pool(r,mats.lights)};
    this.currents=new Currents(r,mats.stream);
    this.serial=0;
  }
  add(kind,o){
    const bright=kind==='spark'||kind==='mote';
    const list=bright?this.pools.light.list:this.pools.matter.list;
    if(list.length>=MAXP)return;
    const nth=this.serial++,flutter=kind==='leaf';
    const variant=flutter?tile.leaf+nth%3:kind==='spark'&&nth%4===0?tile.diamond:tile[kind];
    list.push(Object.assign({kind,flutter,tile:variant,phase:nth*2.39996,twinkle:kind==='mote',
      t:0,life:.6,x:0,y:0,z:0,vx:0,vy:0,vz:0,grav:0,drag:0,size:.1,rot:0,spin:0,r:1,g:1,b:1,a:1},o));
  }
  // La velocidad de entrada decide el tamaño de la corona. Las gotas
  // grandes dibujan su propia onda al caer otra vez sobre el agua.
  splash(g,p,h){
    const pool=g.world.pool,[r,green,b]=pool.spray;
    const force=clamp(-p.vy/10,.22,1),n=g.opts.still?8:16+Math.round(force*12);
    const ripple=(x,y,z)=>{
      if(Math.abs(g.world.waterAt(x,z)-y)<.12)g.ripple(x,y+.027,z,.55);
    };
    for(let i=0;i<n;i++){
      const a=i*2.4+this.serial*.047;
      const d=(1.34+.94*force)*(1+.37*sin(i*3.79));
      const vy=1.27+(1.6+force*2.04)*(.5+.5*cos(i*4.29));
      this.add('drop',{x:p.x+.16*cos(a),z:p.z+.16*sin(a),y:h+.03,
        vx:d*cos(a)+.21*p.vx,vz:d*sin(a)+.21*p.vz,vy,grav:14,drag:.91,
        surface:h,ripple:i%6===0?ripple:null,life:.17+vy/7,hold:.72,
        size:.074+force*.044+(i%3)*.018,r,g:green,b});
    }
    this.burst('soft',p.x,h+.052,p.z,6,{speed:2.1,up:.9,col:pool.spray,size:.19,life:.35,grav:3,extra:{grow:1,a:.54}});
    g.ripple(p.x,h+.029,p.z,1.9+1.91*force,.8,force);
  }
  burst(kind, x, y, z, n, o = {}) {
    const { speed = 3, up = 2, col = [1, 1, 1], size = 0.12, life = 0.5, grav = 9, drag = 1, spread = 1, jitter = 0.4, extra = {} } = o;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, s = speed * (1 - jitter + Math.random() * jitter * 2) * spread, c = Array.isArray(col[0]) ? col[Math.floor(Math.random() * col.length)] : col;
      this.add(kind, Object.assign({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.5 + Math.random()), size: size * (0.7 + Math.random() * 0.6), life: life * (0.7 + Math.random() * 0.6), grav, drag, r: c[0], g: c[1], b: c[2], rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 10 }, extra));
    }
  }
  update(dt) { for (const k in this.pools) this.pools[k].update(dt); }
  draw(cam) { this.currents.draw(); for (const k in this.pools) this.pools[k].draw(cam); }
  clear() { for (const k in this.pools) this.pools[k].list.length = 0; }
}

// Dos líneas de corriente que recuerdan el recorrido real al virar.
// El agua se abre en una V. En el aire nacen en los lóbulos de la hoja.
const STEPS = 42;
export class Wake {
  constructor() {
    this.history = [];
    const size = (STEPS + 1) * 4;
    this.p = new Float32Array(size * 3);
    this.n = new Float32Array(size * 3);
    this.c = new Uint8Array(size * 4);
    this.u = new Float32Array(size * 2);
    this.i = new Uint16Array(STEPS * 12);
    for (let k = 0; k < STEPS * 2; k++) {
      const v = k * 2;
      this.i.set([v, v+1, v+5, v, v+5, v+4], k*6);
    }
    for (let k = 0; k < size; k++) {
      this.u[k*2] = 0.5;
      this.u[k*2+1] = k%2 ? 0.84 : 0.027;
      this.n[k*3+1] = 1;
    }
  }
  draw(p, g, leaf) {
    const water=p.swim,log=this.history,now=g.time,pool=g.world.pool;
    const flying=!p.onGround&&leaf;
    const moving=water ? p.effort>.028 : p.speed>=.55 || (p.upwind>.1&&p.vy>1.3);
    if(this.water!==water||(!water&&(!flying||!moving)))log.length=0;
    this.water=water;
    if(!water&&(!flying||!moving))return;
    if(moving&&(!log.length||now>log[0].t)){
      const drift=water&&p.x<pool.end?pool.speed:0;
      const yaw=water?Math.atan2(p.vx-drift,p.vz):p.yaw;
      const x=cos(yaw),z=-sin(yaw),prow=g.save.flags.leaf?.31:.083;
      const anchor=sd=>water?
        [p.x-z*prow+sd*.171*x, pool.low+g.world.waterOff, p.z+x*prow+sd*.171*z]:
        M4.point(leaf,sd*.2,.72,.025);
      const sample={t:now,x,z,drift,drive:p.effort,pair:[anchor(-1),anchor(1)]};
      if(log.length>1&&now-log[1].t<1/60)log.shift();
      log.unshift(sample);
    }
    const duration=water?.734:.32;
    while(log.length&&(log.length>STEPS+1||now-log[log.length-1].t>duration))log.pop();
    if(log.length<2)return;
    const liquid=water&&pool.sap?[255,185,69]:[158,241,247];
    for(let k=0;k<log.length;k++){
      const sample=log[k],age=now-sample.t,f=age/duration;
      const shape=water?smooth(0,.083,f)*smooth(1,.32,f)*sample.drive:sin(Math.PI*f);
      for(let j=0;j<2;j++){
        const sd=j*2-1,a=sample.pair[j],pulse=sin(now*10-f*7+j*1.7);
        const offset=water?(.61+.45*sample.drive)*Math.pow(f,.69)+pulse*shape*.064:.32*f+pulse*shape*.053;
        const w=(water?.198:.078)*shape;
        for(let b=0;b<2;b++){
          const v=k*4+j*2+b,d=(offset-w*b)*sd;
          this.p[v*3]=a[0]+sample.x*d+sample.drift*age;
          this.p[v*3+1]=water ? pool.low+g.world.waterOff+.044+.008*pulse : a[1]+f*(.12*pulse-.29)-w*b;
          this.p[v*3+2]=a[2]+sample.z*d;
          if(water)this.u[v*2]=f;
          else this.u[v*2]=.5;
          this.c.set(water?[...liquid,211*shape]:[255,247,192,220*shape*(.83+.17*pulse)],v*4);
        }
      }
    }
    if (!this.mesh) this.mesh = g.r.mesh(this, true);
    g.r.updateMesh(this.mesh, this, (log.length-1)*12);
    g.r.draw(this.mesh,water?g.mats.wake:g.mats.arc);
  }
}

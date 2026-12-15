// Piedra a escala de bellota. Las caras se tallan en el espacio del mapa
// para que una veta cruce dos planos contiguos sin volver a empezar.
import { TAU, clamp, lerp } from '../engine/math.js';
import { hex, rng } from '../engine/tex.js';
import { shade } from '../engine/mesh.js';
const {sin,cos,hypot,min,max}=Math;
const up=[0,1,0], uv=[[0,0],[1,0],[1,1],[0,1]];
const blend=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const stoneUV=([x,y,z])=>[(x+.87*z)*.206,-y*.229+x*.019-z*.037];
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k,c[3]??1];
function face(m,a,b,c,d,ca,cb,cc,cd){
  // En la punta de una rampa dos esquinas coinciden. El producto de
  // las diagonales conserva la normal del triángulo que sigue visible.
  const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const x=d[0]-b[0],y=d[1]-b[1],z=d[2]-b[2];
  const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
  const len=hypot(nx,ny,nz);
  if(len<.000001)return;
  const light=1+(.139*ny-.088*nx+.073*nz)/len;
  const P=[a,b,c,d];
  m.quad(P,P.map(stoneUV),[ca,cb,cc,cd].map(q=>tint(q,light)),[nx/len,ny/len,nz/len]);
}

// Cuarzo que nace dentro de la grieta. El color queda en la piedra,
// con sólo una cara clara en cada punta.
function quartz(set,x,y,z,size,rand,violet){
  const m=set('painted'),a=rand()*TAU;
  const base=hex(violet?0x372c56:0x193e54),mid=hex(violet?0x9875c0:0x419898);
  const frost=hex(violet?0xdfb2ef:0x9fe5d6);
  for(let i=0;i<5;i++){
    const d=a+i*2.39,dx=sin(d),dz=cos(d);
    const h=size*(i?.27+rand()*.41:1),r=h*.187;
    const spread=i?.149*size:0,tilt=i?.55:.181;
    const point=(k,t,radius)=>[x+dx*(spread+h*t*tilt)+r*radius*sin(d+k*TAU/5),
      y+t*h,z+dz*(spread+h*t*tilt)+r*radius*cos(d+k*TAU/5)];
    for(let n=0;n<5;n++){
      const n2=(n+1)%5;
      const lo=point(n,-.28,1),side=point(n2,-.28,1);
      const hi=point(n,.817,.94),end=point(n2,.817,.94);
      const f=.85+.25*sin(n*TAU/5+d),c=tint(mid,f);
      m.quad([lo,side,end,hi],uv,[base,base,c,c]);
      m.triP([hi,end,point(n,1,0)],uv,[c,tint(frost,f*.81),frost],up);
    }
  }
}

// Los extremos y el contorno conservan las esquinas de las dos celdas.
// En el interior los bloques se abren en biseles al pie de cada estrato.
export function cliff(w,set,A,B,C,D,dx,dz,seed,lit,hidden){
  const m=set('rock'),rand=rng(seed*2147483647);
  const h=max(A[1]-C[1],B[1]-D[1]),small=hidden||h<.57;
  const cave=w.def.theme==='burrow', green=w.def.theme==='moss';
  const mantle=!cave&&w.def.theme!=='meadow';
  const tintRock=(p,l,moss)=>{
    const col=shade(l,moss);
    if(cave){col[0]*=.939;col[2]*=1.09;}
    return lit(col,...p);
  };
  if(small){
    const c=p=>tintRock(p,.37,0);
    face(m,A,B,D,C,c(A),c(B),c(D),c(C));return;
  }
  const strata=min(5,max(1,Math.floor(h/1.49+rand()*.95)));
  const n=h>1.3?3:2;
  const cuts=Array.from({length:n+1},(_,i)=>i===0||i===n?i/n:(i+rand()*.47-.235)/n);
  const lip=mantle?.64+rand()*.32:0;
  let previous;
  function row(depth,relief,value,moss){
    const points=[];
    for(let i=0;i<=n;i++){
      const side=i===0||i===n;
      const t=side?cuts[i]:cuts[i]+.044*sin(i*25+depth*7+seed*15);
      const top=blend(A,B,t),foot=blend(C,D,t);
      const k=side?depth:clamp(depth+sin(t*3.1+depth*6+seed*27)*.11/strata*sin(Math.PI*depth),0,1);
      const p=blend(top,foot,k);
      const bump=side?0:relief*(.67+.55*rand())*min(1,h*.72);
      p[0]+=dx*bump;p[2]+=dz*bump;
      const cover=clamp(moss*(.77+.53*rand()),0,1);
      const c=tintRock(p,value+rand()*.116-(side?.097:0),cover);
      points.push({p,c});
      if(!previous||i===0)continue;
      const a=previous[i-1],b=previous[i],d=points[i-1];
      face(m,a.p,b.p,p,d.p,a.c,b.c,c,d.c);
    }
    previous=points;
  }
  row(0,0,.81,lip);
  for(let j=0;j<strata;j++){
    const t=j/strata,s=1/strata;
    const seam=green?.49*rand():mantle?.27*rand():0;
    const bulge=.102+rand()*.151;
    row(t+s*.137,bulge,.56-j*.038,j?seam:lip*.82);
    row(t+s*(.64+.16*rand()),bulge*.93,.37-j*.043,seam*.55);
    if(j+1<strata){
      row(t+s*.949,.075,.132,0);
      row(t+s,.021,.063,0);
    }
  }
  row(1,0,.071,green?.39:0);
  if(cave&&h>2.42&&rand()<.154){
    const t=.245+.51*rand(),base=blend(C,D,t);
    quartz(set,base[0]+dx*.126,base[1]+.125,base[2]+dz*.126,.62+rand()*.83,rand,w.def.id==='raices');
  }
}

// Grupo de hojas con pliegue. El alfa ancla la raíz durante las ráfagas.
export function sprig(m,x,y,z,size,rand,green,leaves=5){
  const root=[x,y-.034,z],dark=[.093,.218,.14,0];
  const a=rand()*TAU;
  for(let i=0;i<leaves;i++){
    const d=a+2.42*i,s=sin(d),c=cos(d);
    const r=size*(.52+rand()*.55),l=r*(.48+.45*rand()),h=r*(.43+.75*rand()),w=r*.18;
    const tip=[x+s*l,y+h,z+c*l],mid=[x+s*l*.34,y+h*.63,z+c*l*.34];
    const bright=hex(green?0x93d88b:0xe0dd56);
    const t=hex(green?0x218161:0x709a2f);
    const fold=[...t,.33],side=[...t.map(x=>x*.72),.31];
    for(const k of [-1,1]){
      const v=[mid[0]+c*w*k,y+h*.42,mid[2]-s*w*k];
      m.triP([root,mid,v],uv,[dark,fold,side],up);
      m.triP([mid,tip,v],uv,[fold,[...bright,.86],k<0?fold:side],up);
    }
  }
}

// Bordes de musgo rotos y ramitas de la flor del Arroyo. Sólo mueve el
// viento las puntas. El anclaje es el plano del corte, incluso al inclinarlo.
function rockGarden(set,point,r,rand,wet,moss){
  const blades=set('herb'),petals=set('wildflower'),lichen=set('plain');
  const a=rand()*TAU;
  for(let i=0;i<7;i++){
    const d=a+i*2.39,off=(.08+.235*rand())*r;
    const u=sin(d)*off,v=cos(d)*off;
    const h=(.061+.076*rand())*r;
    const O=point(u,v);
    O[1]+=h*.292;
    const dark=hex(moss?0x175e47:0x52762a),bright=hex(moss?0x54a664:0xa7bd38);
    const edge=t=>point(u+sin(t)*h,v+cos(t)*h*.837);
    for(let n=0;n<6;n++)lichen.triP([O,edge(n*TAU/6),edge((n+1)*TAU/6)],uv,[bright,n<3?bright:dark,dark],up);
    if(i===2||i===6)sprig(blades,...O,h*1.39,rand,moss,4);
  }
  if(!wet)return;
  for(let i=0;i<3;i++){
    const d=a+i*1.25,L=r*(i===0?.296:.215);
    const [x,y,z]=point(sin(d)*r*.212,cos(d)*r*.212);
    const X=x+L*.351*sin(d),Y=y+L,Z=z+L*.351*cos(d);
    const lo=[.22,.406,.076,0],hi=[.626,.724,.129,.73],t=.012*r;
    for(const [u,v] of [[t,0],[0,t]])blades.quad([[x-u,y-.02,z-v],[x+u,y-.02,z+v],[X+u,Y,Z+v],[X-u,Y,Z-v]],uv,[lo,lo,hi,hi],up);
    const gold=[1,.536,.076,.73],white=[1,.964,.787,.73],pink=[1,.52,.414,.73];
    for(let j=0;j<7;j++){
      const b=j*TAU/7;
      const petal=(l,w,f)=>[X+L*(sin(b)*l+cos(b)*w),Y+L*(f+.136*sin(b)*l),Z+L*(cos(b)*l-sin(b)*w)];
      petals.quad([petal(0,0,0),petal(.229,-.103,.04),petal(.316,.015,.1),petal(.176,.099,.037)],uv,[gold,i===2?pink:white,white,white],up);
      petals.triP([petal(0,0,.063),petal(.12,.066,.023),petal(.12,-.066,.023)],uv,[gold,gold,gold],up);
    }
  }
}

// Se conservan las tres muestras del generador del mapa. Los detalles
// usan otra secuencia para no cambiar las plantas ni los obstáculos vecinos.
export function outcrop(w,set,x,y,z,random,R){
  const rand=rng(random()*2147483647),height=R*(.93+random()*.5425),yaw=random()*TAU;
  const m=set('boulder'),cave=w.def.theme==='burrow',moss=w.def.theme==='moss';
  const stream=w.waterAt(x,z)>y+.15;
  function block(X,Y,Z,r,h,angle,main){
    const N=main?7+Math.floor(rand()*3):5;
    const tilt=(rand()-.5)*.58,lean=(rand()-.5)*.47;
    const split=rand(),axis=rand()*TAU;
    const X0=r*(rand()-.5)*.451,Z0=r*(rand()-.5)*.46;
    const lip=.452+rand()*.17;
    const plane=(u,v)=>Y+h+tilt*u+lean*v;
    const cap=cave?0:main?.677+rand()*.33:rand()*.77;
    const side=Array.from({length:N},(_,i)=>{
      const a=angle-(i+.55*rand())*TAU/N, size=r*(.842+.235*rand());
      return [cos(a)*size,sin(a)*size*(main?.95:.87),.86+rand()*.22,rand()];
    });
    let last;
    function ring(level,radius,value,green,tilted=true){
      const pts=side.map(([dx,dz,scale,q],i)=>{
        const u=dx*radius*(1+level*(scale-1))+level*X0;
        const v=dz*radius*(1+level*(scale-1))+level*Z0;
        const fault=(dx*sin(axis)+dz*cos(axis))/r;
        const t=tilted?level+(q-.5)*.135+.101*fault:level;
        const p=[X+u,Y+(plane(u,v)-Y)*t,Z+v];
        const c=shade(value+q*.16,clamp(green*(q*.83+.49+.36*fault),0,1));
        if(cave){c[0]*=.889;c[2]*=1.14;}
        return {p,c};
      });
      if(last)for(let i=0;i<N;i++){
        const j=(i+1)%N, a=last[i],b=last[j],c=pts[j],d=pts[i];
        face(m,a.p,b.p,c.p,d.p,a.c,b.c,c.c,d.c);
      }
      last=pts;
    }
    ring(-.24,.83,.052,0);
    ring(.23,1,.271,0);
    if(main&&(r>1||split>.29)){
      const k=r>1?.529+.06*rand():.392+.169*rand();
      ring(k-.067,.962,.384,.016);
      ring(k-.01,.819,.047,0);
      ring(k+.023,.894,.73,.02);
      ring(k+.091,.99,.474,.092);
    }
    ring(.724,.845+split*.101,.471,cap*.247);
    ring(.938,lip+.103,.731,cap*.784,false);
    ring(1,lip,.63,cap,false);
    const center=[X+X0,plane(X0,Z0),Z+Z0],top=shade(.72,cap);
    for(let i=0;i<N;i++){
      const a=last[i],b=last[(i+1)%N],P=[center,a.p,b.p];
      m.triP(P,P.map(([x,y,z])=>[x*.249,z*.249]),[top,a.c,b.c],up);
    }
    if(!main)return;
    // Líquenes en la cara del corte y una grieta que afina hacia el centro.
    const speck=set('plain');
    const on=(u,v)=>[X+u,plane(u,v)+.006,Z+v];
    for(let j=0;j<3;j++){
      const a=angle+j*2.39,dx=X0+.199*r*sin(a),dz=Z0+.199*r*cos(a);
      for(let k=0;k<6;k++){
        const u=dx+(rand()-.5)*.21*r,v=dz+(rand()-.5)*.21*r;
        const rad=(.021+rand()*.06)*r, c=hex(cave?0x79968c:moss?0x81dca2:0xbac854);
        const point=t=>on(u+sin(t)*rad,v+cos(t)*rad*.73);
        speck.quad([point(a),point(a+1.9),point(a+3.4),point(a+4.9)],uv,[tint(c,.68),c,c,tint(c,.79)],up);
      }
    }
    if(!cave)rockGarden(set,(u,v)=>on(X0+u,Z0+v),r,rng((x+z*13)*53),stream&&r>1,moss);
    if(!cave&&(split>.224||r>1)){
      for(let j=0;j<3;j++){
        const a=angle+.67*j;
        const u=X0+sin(a)*r*.248,v=Z0+cos(a)*r*.248;
        sprig(set('herb'),X+u,plane(u,v),Z+v,r*(j?.144:.224+rand()*.177),rand,moss,5);
      }
    }
    if(cave&&split>.209)quartz(set,center[0],center[1]-.067,center[2],r*(.53+rand()*.325),rand,w.def.id==='raices');
    const a=last[2].p,b=blend(a,center,.36),q=blend(b,center,.37);
    b[0]+=.052*r;
    const c=hex(0x302937),mid=on(b[0]-X+.026*r,b[2]-Z+.033*r);
    const high=p=>[p[0],plane(p[0]-X,p[2]-Z)+.012,p[2]];
    speck.triP([high(a),high(b),mid],uv,[c,c,c],up);
    speck.triP([mid,high(b),high(q)],uv,[c,c,c],up);
  }
  block(x,y,z,R,height,yaw,true);
  for(let i=0;i<(stream?4:3);i++){
    const a=yaw+i*2.14,d=R*(i?.849:.642),size=R*(i?.227:.46);
    block(x+sin(a)*d,y,z+cos(a)*d,size,height*(i?.21:.4+rand()*.302),a,false);
  }
}

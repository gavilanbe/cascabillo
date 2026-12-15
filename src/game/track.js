import { TAU, lerp } from '../engine/math.js';
import { hex, rng } from '../engine/tex.js';
import { sprig } from './stone.js';

const {sin,cos}=Math;
const up=[0,1,0],UV=[[0,0],[1,0],[1,1],[0,1]];
const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k,1];

// Cada sendero comparte las esquinas y los puntos medios con la celda vecina.
// El desgaste llega hasta el centro de los cruces más estrechos.
export function paving(m,P,uv,col,road,neighbors){
  const [a,b,c,d]=P;
  const nx=a[1]+d[1]-b[1]-c[1],nz=a[1]+b[1]-c[1]-d[1];
  const l=Math.hypot(nx,4,nz),N=[nx/l,4/l,nz/l];
  if(road===null){m.quad(P,uv,col,N);return;}
  const mid=list=>list[0].map((v,k)=>(v+list[1][k]+list[2][k]+list[3][k])*.25);
  const pigment=mid(col);
  pigment[3]=road?.926:.043;
  const k=m.v(...mid(P),...mid(uv),...N,pigment);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.v(...P[i],...uv[i],...N,col[i]);
    const edge=list=>blend(list[i],list[j],.5);
    const c=edge(col);
    c[3]=.17*c[3]+.415*(road+neighbors[i]);
    m.v(...edge(P),...edge(uv),...N,c);
  }
  for(let i=0;i<8;i++)m.tri(k,k+1+i,k+1+(i+1)%8);
}

// Cada lasca está hundida en la pendiente. Las pequeñas usan un único
// anillo y las losas mayores añaden la cara clara del canto y el bisel.
function shard(m,at,rand,x,z,r,d,h,angle,color){
  const big=r>.132,n=big?6:4,base=hex(color);
  const S=sin(angle),C=cos(angle);
  const p=at(x,z),k=m.v(p[0],p[1]+h,p[2],0,0,...up,tint(base,1.08));
  for(let i=0;i<n;i++){
    const a=TAU*(i+.22*rand())/n, u=cos(a)*r*(.8+.26*rand()),v=sin(a)*d;
    const dx=u*C+v*S,dz=v*C-u*S;
    const R=at(x+dx,z+dz);
    const f=.66+.23*rand();
    m.v(R[0],R[1]-.041,R[2],0,0,...up,tint(base,.37));
    if(big)m.v(R[0],R[1]+h*f*.68,R[2],0,0,...up,tint(base,.539+.147*sin(a)));
    m.v(R[0]-.147*dx,R[1]+h*f,R[2]-.147*dz,0,0,...up,tint(base,.934+.146*cos(a-angle)));
  }
  const stride=big?3:2;
  for(let i=0;i<n;i++){
    const a=k+1+i*stride,b=k+1+(i+1)%n*stride;
    for(let j=0;j<stride-1;j++)m.quadI(a+j,b+j,b+j+1,a+j+1);
    m.tri(a+stride-1,b+stride-1,k);
  }
}

// Las briznas se pliegan al pisarlas, con el mismo viento que las flores.
function fringe(m,at,rand,x,z,size,moss){
  const root=at(x,z),count=5+Math.floor(rand()*5);
  const lo=moss?[.067,.184,.146,0]:[.176,.273,.074,0];
  const top=moss?[.442,.793,.48,.67]:[.78,.837,.228,.67];
  const light=rand()*.45+.54;
  for(let i=0;i<count;i++){
    const a=TAU*rand(),s=sin(a),c=cos(a),h=size*(.46+.64*rand());
    const r=rand()*.15,w=h*.171;
    const x0=root[0]+s*r,y0=root[1]-.036,z0=root[2]+c*r;
    const tip=[x0+s*h*.54,y0+h,z0+c*h*.54];
    const hi=tint(top,light);hi[3]=.72;
    m.triP([[x0-c*w,y0,z0+s*w],[x0+c*w,y0,z0-s*w],tip],UV,[lo,lo,hi],up);
  }
}

const loam=[0xa06f45,0xcfa26a,0x927157,0xce9063,0xe1b478];
const scree=[0x69757a,0x7d867e,0x7e827e,0x838579,0xae9a7a];
const grit=[0x555769,0x68595d,0x7a7377,0x897765,0xb19a81];
const timber=[0x9a572a,0xc58942,0xba7936,0xe49d48,0xa65f2a];

export function scatter(w,set,P,i,j,path,ramp){
  const k=i+j*w.W;
  if(w.def.id==='cima')return;
  const {theme}=w.def,wood=theme==='canopy'||theme==='stump',cave=theme==='burrow';
  const rand=rng(k*6173+w.H+3157),moss=theme==='moss';
  const road=path[k],dirs=[1,-1,w.W,-w.W];
  const near=dirs.find(d=>path[k+d]),bank=dirs.some(d=>w.water[k+d]);
  const edge=dirs.find(d=>w.wall[k+d]||w.base[k+d]>w.base[k]+.6);
  const m=set('gravel'),leaf=set('herb');
  // Hundir los fragmentos en el relieve de las cuatro esquinas.
  const at=(x,z)=>{
    const u=.5+x*.5,v=.5+z*.5;
    return blend(blend(P[0],P[1],u),blend(P[3],P[2],u),v);
  };
  const border=(d,t,r)=>Math.abs(d)===1?[d*r,t]:[t,d/w.W*r];
  const stones=wood?timber:cave?grit:road?loam:scree;
  const color=()=>stones[Math.floor(rand()*stones.length)];
  if(ramp[k]){
    const a=ramp[k]>2?Math.PI*.5:0;
    for(const z of [-.61,.045,.67]){
      const x=rand()*.48-.24;
      const place=(u,v)=>[u*cos(a)+v*sin(a),v*cos(a)-u*sin(a)];
      shard(m,at,rand,...place(x,z),.39+rand()*.25,.151+rand()*.09,.062,a+rand()*.14,wood?0xce924f:cave?0x9c8b74:0xceab7d);
      shard(m,at,rand,...place(x<0?.69:-.69,z-.017),.16,.145,.05,a,color());
    }
    return;
  }
  if(!wood&&!cave&&!road){
    const clumps=near||bank||edge?5:rand()<.52?3:1;
    for(let q=0;q<clumps;q++){
      const [x,z]=q<2&&near?border(near,(rand()-.5)*1.59,.48+rand()*.353):[(rand()-.5)*1.62,(rand()-.5)*1.62];
      fringe(leaf,at,rand,x,z,.129+rand()*.153,moss);
    }
  }
  if(edge&&!wood&&rand()<.65){
    const [x,z]=border(edge,rand()-.5,.924);
    shard(m,at,rand,x,z,.53+rand()*.37,.268+rand()*.28,.284+rand()*.49,
      Math.abs(edge)===1?Math.PI*.5:0,cave?0x666677:0x758281);
    if(rand()<.68)sprig(leaf,...at(...border(edge,.51,.603)),.33+rand()*.38,rand,moss||cave);
  }
  if(rand()<(wood?.187:edge||bank?.826:near||road?.654:cave?.41:.185)){
    const [x,z]=edge||near?border(edge||near,rand()-.5,.624):[(rand()-.5)*1.24,(rand()-.5)*1.24];
    const a=rand()*TAU;
    for(let n=0;n<(wood?3:5);n++){
      const r=n===0?(road?.104+rand()*.105:.106+rand()*.176):.039+rand()*.069;
      const u=x+sin(n*2.39+a)*rand()*.334,v=z+cos(n*2.39+a)*rand()*.311;
      shard(m,at,rand,u,v,r,(wood?.22:.68)*r,r*(wood?.19:road?.31:.64),wood?rand()*.53:a+n,color());
    }
  }
  if(road&&!wood&&rand()<.228){
    const x=rand()-.5,z=rand()-.5;
    for(let t=0;t<3;t++){
      const a=t*TAU/3+.26;
      shard(m,at,rand,x+cos(a)*.268,z+sin(a)*.228,.154+rand()*.133,.154,.054,a,color());
    }
  }
}

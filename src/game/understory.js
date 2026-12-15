// Sotobosque. Semilla propia para que el decorado nunca altere la partida.
// Se hornea por material al cargar la zona. La cuarta componente es flexibilidad.
import { TAU, lerp } from '../engine/math.js';
import { rng, hex } from '../engine/tex.js';
import { props, tube } from './models.js';

const uv = [[0, 0], [1, 0], [1, 1], [0, 1]], up = [0, 1, 0];
const ink = (color, bend = 0) => [...hex(color), bend];
const root = ink(0x173b2b), mid = ink(0x498137, 0.4), tip = ink(0xbdd552, 1);
const bloom = [0xfff5bd, 0xffc239, 0xff7850, 0xfffbe0, 0x94cfff];

// Una mata se abre en abanico. Las hojas anchas se doblan por el nervio.
function rosette(m, x, y, z, size, rand, wide, moss) {
  const count = wide ? 7 : 6, phase = rand() * TAU;
  const end = moss ? ink(0x60dbad, 1) : wide ? ink(0xa6c945, 1) : tip;
  const side = moss ? ink(0x217563, 0.48) : ink(0x316933, 0.48);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + phase, c = Math.cos(a), s = Math.sin(a);
    const h = size * (0.54 + 0.6 * rand()), l = size * (0.27 + rand() * (wide ? 1.1 : 0.65));
    const w = size * (wide ? 0.29 : 0.135);
    const A = [x, y - 0.035, z], B = [x+c*l, y + h * (wide ? 0.68 : 1), z+s*l];
    if (wide) {
      const C = [x+c*l*0.52, y+h*0.78, z+s*l*0.52];
      for (const sign of [-1, 1]) {
        const D = [C[0]-sign*s*w, C[1]-w*0.54, C[2]+sign*c*w];
        m.triP([A,D,C], uv, [root,side,mid], up);
        m.triP([C,D,B], uv, [mid,side,end], up);
      }
    } else {
      m.triP([[x-s*w,y-0.045,z+c*w],[x+s*w,y-0.045,z-c*w],B], uv, [root,root,end], up);
    }
  }
}

function flower(m, x, y, z, h, color, rand) {
  const a = rand()*TAU, u = Math.sin(a), v = Math.cos(a), r = 0.095 + 0.095*rand();
  const X = x+u*h*0.23, Y = y+h, Z = z+v*h*0.23;
  const stem = ink(0xb4ca34, 1), heart = ink(0xff9825, 1), pollen = ink(0xffdf42, 1);
  m.quad([[x-0.017,y-0.04,z],[x+0.017,y-0.04,z],[X+0.017,Y,Z],[X-0.017,Y,Z]],uv,[root,root,stem,stem],up);
  m.quad([[x,y-0.04,z-0.017],[x,y-0.04,z+0.017],[X,Y,Z+0.017],[X,Y,Z-0.017]],uv,[root,root,stem,stem],up);
  for(const d of [-1,1]) {
    const b=[lerp(x,X,0.36),y+h*0.36,lerp(z,Z,0.36)];
    m.triP([b,[b[0]+d*0.14,b[1]+0.09,b[2]+d*0.13],[b[0]+d*0.13,b[1]+0.016,b[2]-d*0.013]],uv,[root,tip,mid],up);
  }
  const c = ink(color,1), under = ink(color === 0xff7850 ? 0xbe3855 : 0xfeb74d, 1);
  for (let k=0;k<6;k++) {
    const th = a + k*TAU/6, dx = Math.cos(th)*r, dz = Math.sin(th)*r;
    const edge = (l, w) => [X+dx*l-dz*w,Y+0.04*l+(u*dx+v*dz)*l*0.6,Z+dz*l+dx*w];
    m.quad([[X,Y,Z],edge(0.69,-0.41),edge(1,0),edge(0.69,0.41)],uv,[under,c,c,c],up);
    m.triP([[X,Y+0.066,Z],edge(0.28,-0.17),edge(0.28,0.17)],uv,[pollen,heart,heart],up);
  }
}

// Guirnaldas de hiedra en el borde real de la roca, incluso en los taludes.
function ivy(m, A, B, dx, dz, rand) {
  const n = Math.min(10, Math.floor((A[1]-B[1])/0.25));
  const len = Math.min(n, 3 + Math.floor(rand()*8)), ph = rand()*6;
  const point = (i,w,out) => {
    const t = i*0.22/(A[1]-B[1]), b = w + 0.1*Math.sin(i*0.8+ph);
    return [lerp(A[0],B[0],t)+dx*out-dz*b, A[1]+0.08-i*0.22, lerp(A[2],B[2],t)+dz*out+dx*b];
  };
  for (let k=0;k<len;k++) {
    const a = k % 2 ? 1 : -1, w = (0.87+rand()*0.5)*(1-0.5*k/len);
    const light = ink(k%3 ? 0x78b139 : 0xc3ca41, 0.9), dark = ink(0x195737,0.5);
    const A = point(k,0,0.12), B = point(k+1.9*w,0.33*a*w,0.31);
    const L = point(k+0.42*w,0.48*a*w,0.15), R = point(k+1.05*w,-0.06*a*w,0.19);
    m.triP([A,L,B],uv,[mid,light,mid],up);
    m.triP([A,B,R],uv,[mid,mid,dark],up);
  }
}

export function grow(w, set, path, ramp, pos, cell) {
  const { W, H, def, wall, vd, water, base, fch } = w;
  const rand = rng(3297 + W*3 + H), moss = def.theme === 'moss';
  const green = moss || ['forest','meadow'].includes(def.theme), cave = def.sky === 'skyDark';
  const foliage = set('herb'), petals = set('wildflower'), shade = set('groundShade');
  const patch = (x,y,z,r,alpha) => {
    const c = [1,1,1,alpha];
    shade.quad([[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]],uv,[c,c,c,c],up);
  };
  // El agua y los nenúfares reciben el mismo oleaje y la misma crecida.
  const pond=rng(332+W);
  const lily=(x,z,r) => {
    const m=set('lilies'), y=w.waterAt(x,z)+0.064, a=pond()*TAU;
    const edge=(angle,k=1)=>[x+Math.cos(angle)*r*k,y+.032*k+.014*Math.sin(5*angle)*k,z+Math.sin(angle)*r*k];
    const center=[x,y,z],base=ink(moss?0x0b5858:0x276241);
    for(let i=0;i<15;i++){
      const b=a+TAU*i/16,c=b+TAU/16;
      const lo=ink(moss?0x249787:0x65a238),hi=ink(moss?0x5cd2c2:0xb5ca48);
      m.triP([center,edge(b,.93),edge(c,.93)],uv,[base,lo,hi],up);
      m.quad([edge(b,.93),edge(b),edge(c),edge(c,.93)],uv,[lo,hi,hi,lo],up);
      if(i%2===0)m.triP([[x,y+.004,z],edge(b-.037,.92),edge(b+.027,.92)],uv,[hi,hi,lo],up);
    }
    if(r>.34){
      for(let j=0;j<2;j++)for(let i=0;i<7;i++){
        const b=a+TAU*i/7+j*.43;
        const pt=(d,v,h)=>[x+Math.cos(b)*d+Math.sin(b)*v,y+h,z+Math.sin(b)*d-Math.cos(b)*v];
        const tip=pt(.232-j*.114,0,.172+j*.112),mid=pt(.102-.063*j,0,.087);
        const root=ink(0xea607e),rim=ink(0xffbfd3),lit=ink(0xfff9e4);
        for(const s of [-1,1]){
          const side=pt(.106-.046*j,s*.066,.078+.016*j);
          m.triP([center,side,mid],uv,[root,rim,lit],up);
          m.triP([mid,side,tip],uv,[rim,rim,lit],up);
        }
      }
      tube(m,[[x,y,z],[x,y+.212,z]],.044,6,{color:()=>ink(0xffac20)});
    }
  };
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
    const k=j*W+i, x=(i+0.5)*cell, z=(j+0.5)*cell;
    if(green && water[k] && pond()<0.34 && dirs.some(([dx,dz])=>!water[k+dx+dz*W])){
      lily(x-0.19,z-0.11,0.32+pond()*0.13);
      lily(x+0.31,z+0.35,0.2+pond()*0.08);
    }
    if(vd[k] || ramp[k] || water[k]) continue;
    if(wall[k]){
      if(!green || base[k]<0) continue;
      for(const [dx,dz] of dirs){
        const q=k+dx+dz*W;
        if(i+dx<0 || i+dx>=W || wall[q] || !(base[k]>base[q]+1.2) || rand()<0.27) continue;
        const edge = (t,f) => {
          const X=i+0.5+dx*0.5, Z=j+0.5+dz*0.5;
          const a=pos(X-dz*0.5,Z+dx*0.5,t), b=pos(X+dz*0.5,Z-dx*0.5,t);
          return [lerp(a[0],b[0],f), t, lerp(a[1],b[1],f)];
        };
        for(let l=0;l<3;l++){
          const f=(l+rand())/3;
          const top=edge(base[k],f), low=edge(base[q],f);
          ivy(foliage,top,low,dx,dz,rand);
          rosette(foliage,top[0]-dx*0.2,top[1],top[2]-dz*0.2,0.58+rand()*0.5,rand,true,moss);
        }
      }
      continue;
    }
    const bank=dirs.some(([dx,dz])=>water[k+dx+dz*W]);
    const edge=dirs.some(([dx,dz])=>wall[k+dx+dz*W]);
    if ('TSrmfR'.includes(fch[k])) patch(x,w.hAt(x,z)+0.04,z,({T:3,S:2.55,r:1.55,R:2.4,m:0.86,f:1.2})[fch[k]],0.56);
    if(path[k]) continue;
    if(cave && edge && rand()<0.13) props.glowShroom(set,x,w.hAt(x,z),z,rand,0.27+rand()*0.24);
    if(!green && !cave && def.theme!=='canopy') continue;
    const density = cave ? (edge ? 2 : 0) : def.theme==='canopy' ? (edge ? 3 : 0) : (edge || bank ? 6 : 3);
    const color = bloom[Math.floor(rand()*bloom.length)];
    const cluster = !cave && (edge || rand()<0.23);
    for(let n=0;n<density;n++) {
      const X=x+(rand()-0.5)*1.76, Z=z+(rand()-0.5)*1.76, Y=w.hAt(X,Z);
      const wide = n===0 && (edge || bank || rand()<0.19);
      const s=(0.12+rand()*0.18)*(wide?1.95:1)*(bank||edge?1.45:1)*(cave?0.72:1);
      rosette(foliage,X,Y,Z,s,rand,wide,moss||cave);
      if(wide || s>0.23) patch(X,Y+0.025,Z,s*1.12,0.45);
      if(cluster && n<2) for(let d=0;d<3;d++){
        const a=rand()*TAU;
        flower(petals,X+Math.cos(a)*0.24,Y,Z+Math.sin(a)*0.24,0.24+rand()*0.27,color,rand);
      }
    }
  }
}

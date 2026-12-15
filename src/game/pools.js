import { shoals, schoolStep, schoolDraw } from './shallows.js';
import { Carving, T, line, cache } from './goldsmith.js';
import { carve } from './carving.js';
import { hex, rng } from '../engine/tex.js';
import { TAU, lerp, smooth } from '../engine/math.js';

// Tinta del centro, luz de los bajíos, velocidad del oleaje.
const watercolors={
  claro:      [0x09656a,0x54d6bd,.68],
  arroyo:     [0x075876,0x44c2cc,1.08],
  charca:     [0x13476a,0x3daeb4,.64],
  musgal:     [0x0d4059,0x29b5ae,.52],
  madriguera: [0x142849,0x239ca9,.45],
  raices:     [0x281e45,0x5269ab,.38],
  tocon:      [0x922811,0xffac2a,.23],
};

// Distancia a tierra en bajamar y en la crecida. Se interpola en el material.
// Se comparten los vértices para que las franjas de espuma no se corten en las juntas.
export function basin(w,set,cpos,cell,depth){
  const {W,H,water,flood,base,def}=w;
  const first=water.indexOf(1);
  if(first<0)return;
  const [ink,light,rate]=watercolors[def.id]||watercolors.claro;
  const info=w.pool={deep:hex(ink),shallow:hex(light),rate,speed:def.current?.[0]||0,
    end:def.currentEnd||0,low:base[first]+depth,patches:[]};
  info.rand=rng(404+H*W);
  info.sap=w.th.water==='resin';
  info.spray=info.sap?[1,.706,.227]:[.784,.966,1];
  shoals(w,set,cell);
  const m=set(w.th.water), points=new Map(), patches=new Set();
  function distance(i,j){
    let low=4, high=4;
    for(let b=Math.floor(j)-2;b<=j+2;b++)for(let a=Math.floor(i)-2;a<=i+2;a++){
      if(a<0||b<0||a>=W||b>=H)continue;
      const k=b*W+a;
      if(water[k])continue;
      const dx=Math.max(0,Math.abs(a+.5-i)-.5),dz=Math.max(0,Math.abs(b+.5-j)-.5);
      const d=dx*dx+dz*dz;
      low=Math.min(low,d);
      if(flood[k]<-50)high=Math.min(high,d);
    }
    return [Math.sqrt(low)*.5,Math.sqrt(high)*.5,0,1];
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=j*W+i;
    if(!water[k]&&flood[k]<-50)continue;
    const px=i>>2,pz=j>>2,key=px+pz*W;
    if(!patches.has(key)){
      patches.add(key);
      info.patches.push([(px*4+2)*cell,(pz*4+2)*cell]);
    }
    const a=cpos(i,j),b=cpos(i+1,j),c=cpos(i,j+1),d=cpos(i+1,j+1);
    const v=[];
    for(let row=0;row<=2;row++)for(let col=0;col<=2;col++){
      const u=col*.5,r=row*.5,idx=(i*2+col)+(j*2+row)*(W*2+1);
      if(!points.has(idx)){
        const pos=k=>lerp(lerp(a[k],b[k],u),lerp(c[k],d[k],u),r);
        const x=pos(0),z=pos(1);
        points.set(idx,m.v(x,info.low,z,x/5,z/5,0,1,0,distance(i+u,j+r)));
      }
      v.push(points.get(idx));
    }
    for(const n of [0,1,3,4])m.quadI(v[n],v[n+1],v[n+4],v[n+3]);
  }
}
export function waterFrame(g){
  const w=g.world, pool=w.pool;
  if(!pool)return null;
  pool.level=pool.low+w.waterOff;
  pool.tide=smooth(.087,.36,w.waterOff);
  pool.still=g.opts.still;
  pool.rings=g.rings;
  return pool;
}

// El chorro pasa por encima de la repisa, se estrecha al acelerar y
// se abre de nuevo al golpear la poza. Cada veta cae a distinta velocidad.
export function cascade(w,set,f){
  const rand=rng(257+f.z),b=new Carving(),dx=Math.sin(f.dir),dz=Math.cos(f.dir);
  const h=f.y1-f.y0;
  const point=(s,y,o)=>[f.x+dx*o+dz*s,y,f.z+dz*o-dx*s];
  const stone=(x,y,z,r,scale,c)=>{
    const a=rand()*.65;
    carve(b,'tile',c,x,y,z,r,r*scale,.73*r,a,0,(rand()-.5)*.24);
    carve(b,'tile',0x689342,x,y+r*scale*.72,z+.03,.94*r,r*scale*.41,.68*r,a);
  };
  // Labios húmedos y matas que se inclinan sobre el salto.
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const r=.31+.44*rand(),x=s*(f.w*.43+.23+i*.226);
      const y=f.y1+.31+.34*Math.cos(2.4+i*.99+s);
      stone(x,y,-.217+rand()*.38,r,.88+.44*rand(),i%2?0x405257:0x546a6a);
      const p=[x,y+.51*r,.33];
      for(let j=0;j<4;j++)b.leaf([0x397940,0x679335,0x6bb538,0xb0cc4f][j],p,
        [rand()-.5,.44+rand()*.66,(rand()-.5)*2.8],.44+rand()*.71,.112,0xa5cc52,.31);
      if(i%2===0){
        const len=.9+rand()*1.08;
        b.wire(0x45672a,.027,line(6,t=>[x-.142*s*Math.sin(t*5),y+.078-t*len,.431-.09*t]),.009);
        for(let j=1;j<=6;j++){
          const a=j/6;
          b.leaf(j%2?0x68912c:0x89b438,[x-.142*s*Math.sin(a*5),y+.078-a*len,.427-.09*a],
            [0,.086,j%2?-2.36:2.43],.474-a*.22,.113,0xbcd85f);
        }
      }
    }
    for(let i=0;i<4;i++)stone(s*(f.w*.5+.09+i*.28),f.y0+.13*rand(),.69+rand()*.25,.23+rand()*.43,.71,0x374855);
  }
  for(let i=-2;i<=2;i++)stone(i*f.w*.211,f.y1-.44,.01,.46,.91,0x31464b);
  set('plainLit').add(b,T(f.x,0,f.z,f.dir));
  const m=set('fall');
  function ribbon(offset,width,out,strength,phase){
    const base=m.count,n=16,bands=8;
    for(let j=0;j<=n;j++){
      const t=j/n;
      for(let i=0;i<=bands;i++){
        const u=i/bands, q=u-.5;
        const s=(offset+q*width)*f.w*(1-.123*Math.sin(Math.PI*t)+.18*t*t);
        const fold=Math.sin(s*9.23+phase+t*2.7);
        const lip=.064+.539*smooth(0,.27,t);
        const l=lip+out*t+.046*fold+.057*Math.cos(t*9.1+s*2.4);
        const y=f.y1+.083-(h+.241)*t*t-.066*q*q;
        const a=strength*smooth(0,.154,Math.min(u,1-u))*(1-.39*smooth(.84,1,t));
        m.v(...point(s,y,l),s*.61+phase,t*h*.48+phase,dx,.23,dz,[t,u,.5+.49*fold,a]);
        if(i&&j){
          const k=base+j*(bands+1)+i;
          m.quadI(k-bands-2,k-bands-1,k,k-1);
        }
      }
    }
  }
  ribbon(0,1.08,.69,.89,0);
  ribbon(-.241,.425,.812,.83,.33);
  ribbon(.273,.328,.934,.79,.71);
  for(let i=0;i<6;i++)ribbon((i-2.5)*.17,.034+rand()*.041,.79+rand()*.32,.57,rand());
  const [x,,z]=point(0,f.y0,1.39);
  w.pool.fall={x,z,dx,dz,width:f.w};
}

const {sin,cos,hypot,PI}=Math;

// Las patadas y el balanceo se guían por la velocidad respecto al agua.
// Si la corriente arrastra a Cascabillo, puede dejarse llevar en reposo.
export function stroke(g,p,wy,dt,leaf){
  const pool=g.world.pool;
  const drift=p.x<pool.end?pool.speed:0;
  const vx=p.vx-drift,vz=p.vz;
  const old=p.stroke||0;
  const pace=p.frozen?0:smooth(.38,leaf?4.1:2.7,hypot(vx,vz));
  p.effort=pace;
  p.stroke=old+dt*(leaf?4.4+10.1*pace:2.91+5.73*pace);
  const beat=Math.floor(p.stroke/PI);
  if(p.frozen||Math.floor(old/PI)===beat)return;
  if(pace<.1){
    if(beat%2===0)g.ripple(p.x,wy,p.z,1.22,.19);
    return;
  }
  const side=beat%2?1:-1, dx=sin(p.yaw),dz=cos(p.yaw);
  const off=(leaf?.202:.357)*side, back=leaf?.39:.156;
  const x=p.x-back*dx+off*dz,z=p.z-back*dz-off*dx;
  g.ripple(x,wy,z,1.16+.42*pace,.21+.155*pace);
  if(side>0&&pace>.37)g.sfx(pool.sap?'syrupStroke':'paddle');
  const [r,green,b]=pool.spray;
  for(let i=0;i<(g.opts.still?1:4);i++){
    const lateral=side*(.29+pool.rand()*.857);
    const v=.57+pace*pool.rand()*1.37;
    g.fx.add('drop',{x,z,y:wy+.049,vx:drift+dz*lateral-.19*vx,vz:-dx*lateral-.19*vz,
      vy:v,grav:9.1,drag:.72,surface:wy,life:.63,hold:.7,size:.054+pool.rand()*.081,r,g:green,b,a:.87});
  }
}

function splashRim(){
  const m=new Carving(),n=42;
  for(let k=0;k<=n;k++){
    const a=TAU*k/n, peak=.44+.28*sin(a*7)+.21*cos(a*11);
    for(const [r,y,alpha] of [[.62,0,.14],[.89,peak*.36,.78],[1+.28*peak,peak,.96]]){
      m.v(cos(a)*r,y,sin(a)*r,0,0,0,1,0,[.84+.16*y,1,1,alpha]);
    }
    const i=3*k;
    if(k){m.quadI(i-3,i-2,i+1,i);m.quadI(i-2,i-1,i+2,i+1);}
  }
  return m;
}

export function splashDraw(g){
  const pool=g.world.pool;
  if(!pool)return;
  const level=pool.low+g.world.waterOff;
  schoolDraw(g);
  for(const q of g.rings){
    if(!q.crown)continue;
    const k=q.t/(.285+q.crown*.178);
    if(k>=1)continue;
    const r=.21+(.73+.24*q.crown)*k*(1.71-.71*k);
    const h=(.237+.69*q.crown)*sin(PI*Math.sqrt(k));
    const scale=g.opts.still?.55:1;
    g.r.draw(cache(g,'sprayRim',splashRim),g.mats.drizzle,T(q.x+q.t*q.drift,level+.012,q.z,0,0,0,r,h*scale,r),
      {tint:[...pool.spray,.79*smooth(1,.38,k)]});
  }
}

// La espuma no depende del volumen del juego. En ambas cascadas nace
// a lo ancho de la cortina y las gotas que regresan dejan ondas pequeñas.
export function currents(g,dt){
  const w=g.world,pool=w.pool,p=g.player;
  if(!pool)return;
  schoolStep(g,dt);
  const {fall,rand}=pool;
  const h=pool.low+w.waterOff;
  if(fall&&hypot(fall.x-g.cam.eye[0],fall.z-g.cam.eye[2])<36){
    const {x,z,dx,dz,width}=fall;
    pool.mist=(pool.mist||0)+dt*(g.opts.still?15:54);
    while(pool.mist>=1){
      pool.mist--;
      const s=(rand()-.5)*width, o=(rand()-.27)*.73;
      const X=x+dx*o+dz*s,Z=z+dz*o-dx*s;
      const spray=rand()<.52;
      if(spray)g.fx.add('drop',{x:X,y:h+.022,z:Z,vx:dx*rand()*1.86+dz*s,vz:dz*rand()*1.86-dx*s,
        vy:1.04+rand()*2.2,grav:8.6,life:.76,surface:h,size:.065+rand()*.082,hold:.79,r:.78,g:1,b:.96,a:.9});
      else g.fx.add('soft',{x:X,y:h+.08,z:Z,vx:dx*.49+dz*s*.5,vz:dz*.49-dx*s*.5,vy:.54+rand()*.582,
        spin:rand()*1.5,size:.31+rand()*.19,grow:.96,life:.56+rand()*.43,r:.75,g:.94,b:1,a:.39});
      if(rand()<.062)g.ripple(X,h,Z,1.66+rand(),.47);
    }
  }
  // Pequeñas burbujas al subir la savia, o en los remansos subterráneos.
  const surge=Math.abs(w.waterT-w.waterOff);
  if(pool.sap||surge>.03||w.day<.6){
    if(rand()<dt*(pool.sap?5:1.9)+dt*surge*11){
      const x=p.x+rand()*15-7.5,z=p.z+rand()*15-7.5;
      if(w.waterAt(x,z)>w.hAt(x,z)+.13){
        const [r,green,b]=pool.spray;
        g.ripple(x,h,z,.46+rand()*.63,.42);
        g.fx.add('mote',{x,y:h+.038,z,vy:.16+rand()*.61,size:.082+rand()*.072,
          r,g:green,b,life:.89,fadeIn:.19,a:.65});
      }
    }
  }
}

export function waterSound(g){
  const w=g.world,p=g.player,pool=w.pool;
  if(!pool)return;
  const {fall}=pool;
  if(fall&&hypot(p.x-fall.x,p.z-fall.z)<10)g.sfx('cascade');
  let near=false;
  for(let i=0;i<8&&!near;i++){
    const a=TAU*i/8;
    for(const r of [3,6]){
      const x=p.x+r*sin(a),z=p.z+r*cos(a);
      if(w.waterAt(x,z)>w.hAt(x,z)){near=true;break;}
    }
  }
  if(!near&&!p.swim)return;
  if(pool.sap)g.sfx('seep');
  else if(w.day<.6){if(pool.rand()<.33)g.sfx('caveDrop');}
  else g.sfx(pool.speed?'brook':'lapping');
}

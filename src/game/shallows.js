// Piedra, junco y vida de la orilla. Sólo se ocupa el margen que ya es agua.
// El cauce y la colisión del jugador siguen perteneciendo a World.
import { TAU, angDamp, smooth } from '../engine/math.js';
import { rng } from '../engine/tex.js';
import { Carving, cache, T, mul, pair } from './goldsmith.js';
import { carve } from './carving.js';
const {sin,cos,hypot}=Math;

function reed(m,x,y,z,rand){
  const turn=rand()*TAU;
  for(let i=0;i<6;i++){
    const a=turn+2.42*i,s=sin(a),c=cos(a),h=.41+.84*rand(),r=.16+.27*rand();
    const root=[x+.064*s,y-.17,z+.064*c];
    m.leaf(i%2?0x69932c:0x9dab37,root,[a,.49+rand()*.28,0],h*.79,.058,0xb7c356,.27);
    if(i>1)continue;
    const top=[x+r*s,y+h*.63,z+r*c];
    m.wire(0x5c773b,.016,[root,[x+r*s*.37,y+.196,z+r*c*.37],top],.011,4);
    carve(m,'cuff',0x773016,...top,.048,.128,.045,a,.24);
    m.bead(0xffc969,top[0]+s*.03,top[1]+.118,top[2]+c*.03,.027,.039,.028,0,0,0,3);
  }
}
function shoal(pool,x,z,rand){
  for(let i=0;i<4;i++){
    const a=rand()*TAU;
    pool.fish.push({homeX:x,homeZ:z,x:x+.49*sin(a),z:z+.49*cos(a),yaw:a,turn:a,phase:rand()*8,
      size:.79+rand()*.53,h:.171+rand()*.074,flash:0,bright:i===0});
  }
}

export function shoals(w,set,cell){
  const {W,H,pool,water,def}=w;
  const rand=rng(W*97+H),plants=new Carving(),bed=new Carving();
  const day=def.sky!=='skyDark',fast=!!pool.speed;
  pool.fish=[];pool.drift=[];
  if(pool.sap)return;
  const edge=[[-1,0],[1,0],[0,-1],[0,1]];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(!water[i+j*W])continue;
    const x=(i+.5)*cell,z=(j+.5)*cell;
    if(day&&rand()<(fast?.16:.053))pool.drift.push({x,z,phase:rand()*TAU,size:rand()*.48+.63});
    const land=edge.filter(([a,b])=>i+a>=0&&i+a<W&&j+b>=0&&j+b<H&&!water[(j+b)*W+i+a]);
    if(!land.length){
      if(day&&rand()<(fast?.092:.034))shoal(pool,x,z,rand);
      continue;
    }
    const [dx,dz]=land[Math.floor(rand()*land.length)];
    const along=(rand()-.5)*1.13;
    const X=x+dx*.84+dz*along,Z=z+dz*.84-dx*along;
    if(day&&rand()<(fast?.24:.28))reed(plants,X,pool.low,Z,rand);
    if(rand()>.74)continue;
    for(let n=0;n<4;n++){
      const delta=rand()-.5,off=rand()*.62;
      const k=n===0?.296+rand()*.18:.098+rand()*.187;
      const high=n===0&&rand()<.36;
      const Y=pool.low-(high?.104:.55);
      const px=X+dz*delta-dx*off,pz=Z-dx*delta-dz*off;
      const c=day?[0x53756b,0x476665,0x738a74,0x9a8b61][n]:[0x333850,0x385475,0x42587a,0x645e6d][n];
      carve(bed,'tile',c,px,Y,pz,k,k*.62,k*.85,rand()*TAU,0,rand()*.4);
      if(high&&day)carve(bed,'tile',0x839c37,px-.02,Y+.48*k,pz,k*.77,k*.246,k*.648,.24);
    }
  }
  if(def.id==='claro')shoal(pool,37,19,rand);
  if(def.id==='arroyo')shoal(pool,24,41,rand);
  if(def.id==='charca')shoal(pool,24,36,rand);
  if(bed.count)set('plainLit').add(bed);
  if(plants.count)set('fronds').add(plants);
}

// Aletas a contratiempo y cola articulada. Los grupos vuelven a su remanso
// después de huir del nadador. No cruzan por debajo de un muro.
function fry(){
  const m=new Carving();
  carve(m,'keel',0xe88d37,0,0,0,.089,.224,.068,0,Math.PI/2);
  carve(m,'leaf',0xffda73,0,.033,.014,.046,.16,.053,0,Math.PI/2);
  for(const s of pair){
    carve(m,'gem',0x26162a,s*.051,.023,.131,.018,.018,.016);
    m.leaf(0xefa441,[s*.033,.011,.035],[s*2.15,1.56,0],.119,.038,0xffcf84,.05);
  }
  return m;
}
function fin(){
  const m=new Carving();
  for(const s of pair)m.leaf(0xf49238,[0,0,0],[s*2.59,1.546,0],.126,.04,0xffc64a,.02);
  return m;
}
function flotsam(){
  const m=new Carving();
  m.leaf(0xea8b22,[0,0,0],[0,1.55,0],.312,.098,0xffd368,-.083);
  return m.wire(0x896024,.01,[[0,.013,-.089],[0,0,.014]]);
}
function wet(w,x,z){
  return w.waterAt(x,z)>w.hAt(x,z)+.26;
}
export function schoolStep(g,dt){
  const w=g.world,pool=w.pool,p=g.player;
  for(const f of pool.fish){
    const dx=f.x-p.x,dz=f.z-p.z,dist=hypot(dx,dz);
    if(dist>23)continue;
    const escape=p.swim?smooth(2.77,.63,dist):0;
    const a=g.time*.53+f.turn;
    let dir=Math.atan2(f.homeX+1.94*sin(a)-f.x,f.homeZ+1.24*cos(a)-f.z);
    if(escape>.13)dir=Math.atan2(dx,dz);
    const clear=a=>wet(w,f.x+.59*sin(a),f.z+.59*cos(a));
    if(!clear(dir))dir=Math.atan2(f.homeX-f.x,f.homeZ-f.z);
    f.yaw=angDamp(f.yaw,dir,4.2+escape*5.45,dt);
    const move=dt*(.486+.116*cos(a)+escape*2.63);
    if(clear(f.yaw)){
      f.x+=sin(f.yaw)*move;
      f.z+=cos(f.yaw)*move;
    }else f.turn+=1.7*dt;
    f.phase+=dt*(6.55+escape*16);
    if(escape>.5&&f.flash<=0){
      g.ripple(f.x,pool.low+w.waterOff,f.z,.67,.23);
      f.flash=1.6;
    }
    f.flash-=dt;
  }
  for(const q of pool.drift){
    if(q.x>=pool.end)continue;
    const next=q.x+pool.speed*dt*.8;
    // La corriente sumerge la hoja antes de devolverla a la cabecera.
    if(next>=pool.end||!wet(w,next,q.z)){
      for(let x=q.x-.55;x>0&&wet(w,x,q.z);x-=.5)q.x=x;
      q.lift=0;
    }else{
      q.x=next;
      const sinking=next+.66>=pool.end||!wet(w,next+.66,q.z);
      q.lift=Math.max(0,Math.min(1,(q.lift??1)+(sinking?-1:1)*dt*2.35));
    }
  }
}
export function schoolDraw(g){
  const w=g.world,pool=w.pool;
  if(!pool)return;
  const h=pool.low+w.waterOff,eye=g.cam.eyeS;
  for(const q of pool.drift){
    const dist=hypot(eye[0]-q.x,eye[2]-q.z);
    if(dist>21)continue;
    const a=q.phase+.48*g.time,k=q.size*smooth(21,13,dist);
    const x=q.x+sin(a)*.091,z=q.z+.13*cos(a*1.6);
    const y=h-.031*sin(g.time*1.5+x*.8+z*.6)-.22*(1-(q.lift??1));
    g.r.draw(cache(g,'fallenPetal',flotsam),g.mats.painted,T(x,y+.039,z,q.phase+sin(a),.128*sin(a*2),0,k));
  }
  for(const f of pool.fish){
    const d=hypot(f.x-eye[0],f.z-eye[2]);
    if(d>16||f.h>h-w.hAt(f.x,f.z))continue;
    const k=f.size*smooth(16,10,d);
    const t=sin(f.phase),M=T(f.x,h-f.h+.025*cos(f.phase*.45),f.z,f.yaw+.105*t,.06*t,0,k);
    const tint=f.bright?[1.43,1.31,1.39,1]:[.63,.93,1.56,1];
    g.r.draw(cache(g,'minnow',fry),g.mats.painted,M,{tint});
    g.r.draw(cache(g,'tailFin',fin),g.mats.painted,mul(M,T(0,0,-.173,-.58*t)),{tint});
  }
}

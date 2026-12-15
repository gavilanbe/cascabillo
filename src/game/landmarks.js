// Cada lugar se reconoce primero por su perfil. Las fachadas, las cubiertas
// de escamas y las pequeñas barandillas se cuecen con la malla de la zona.
import { M4, TAU, smooth, clamp, lerp } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { hex, rng } from '../engine/tex.js';

const {sin,cos,PI}=Math,oak=0x663333,bark=0x48243a,cedar=0xab4928,gold=0xffb439,cream=0xffe6a1;
const tone=(c,k=1)=>[...hex(c).map(n=>Math.min(1,n*k)),1];
const tint=c=>(x,y,z,t,a,nx,ny)=>tone(c,.81+.27*ny+.094*nx+.053*sin(a*7+t*2));
function orb(b,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
  b.add(new MB().lathe(sph(1,1,5),10,{color:tint(c)}),M4.trs(x,y,z,ry,rx,rz,w,h,d));
}
function stick(b,c,p,r,end=r){
  tube(b,p,k=>lerp(r,end,k),6,{color:(t,nx,ny)=>tone(c,.82+ny*.24+nx*.105)});
}
function band(b,c,y,r,h,lean=0){
  b.lathe([[r*.9,y-h],[r,y-h*.51],[r,y+h*.54],[r*.89,y+h]],18,{color:tint(c),warp:(x,y,z)=>[x,y+lean*x,z]});
}
const uv=[[0,0],[1,0],[1,1],[0,1]];
function washingLine(m,l,p,q,sag,n){
  const at=t=>p.map((v,i)=>lerp(v,q[i],t)-(i===1?4*sag*t*(1-t):0));
  stick(m,oak,Array.from({length:19},(_,i)=>at(i/18)),.026);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,[x,y,z]=at(t);
    if(i%4===0){
      stick(m,bark,[[x,y,z],[x,y-.39,z]],.022);
      orb(l,0xffbc41,x,y-.57,z,.16,.213,.16);
      orb(m,cedar,x,y-.39,z,.21,.091,.21);orb(m,oak,x,y-.76,z,.107,.049,.107);
    }else{
      const c=[0xc53426,0x218b90,0xe4532c,0xffbd3a][i%4];
      m.triP([at(t-.334/n),at(t+.334/n),[x+.12,y-.49-i%3*.093,z+.1]],uv,[tone(c),tone(c),tone(c,.6)],[0,.6,.8]);
    }
  }
}
function windowFrame(wall,light,a,r,y,size){
  const xx=sin(a)*r,zz=cos(a)*r;
  const e=(b,c,o,x,h,d,t=0)=>orb(b,c,xx+o*sin(a),y,zz+o*cos(a),x*size,h*size,d*size,a,0,t);
  e(wall,bark,0,.32,.346,.12);e(wall,gold,.051,.267,.296,.113);
  e(light,0xffb54a,.105,.226,.255,.094);
  for(const z of [0,PI/2])e(wall,oak,.185,.021,.252,.024,z);
}
// Nueces huecas, con paredes acanaladas y tejas de hojas solapadas.
function cottage(w,x,y,z,a,s,kind){
  const b=new MB(),l=new MB(),M=M4.trs(x,y,z,a,0,0,s);
  const mill=kind===1, floating=kind===2;
  const h=mill?2.91:1.88;
  const tile=[[0xd83421,0xf25b25,0xff9f28],[0x9b291d,0xc3361a,0xe35b18],[0x0d5258,0x16877e,0x5db565],[0x17616e,0x20847b,0x74af4a]][kind];
  b.lathe([[.83,-.44],[1.04,.1],[1.02,.52],[.878,h*.65],[.96,h],[.012,h+.1]],28,{
    warp:(x,y,z,t,a)=>[x*(1+.032*sin(14*a)),y,z*(1+.032*sin(14*a))],
    color:(x,y,z,t,a,nx,ny)=>tone(mill?0xdf8a46:0xf9bc69,.81+.1*sin(a*7)+.09*nx+.11*sin(a*13+t))
  });
  for(let j=0;j<12;j++){
    const t=j*TAU/12;
    stick(b,j%3?cedar:oak,[[sin(t),0,cos(t)],[sin(t)*.96,h*.53,cos(t)*.96],[sin(t)*.99,h,cos(t)*.99]],.04,.084);
  }
  band(b,oak,.146,1.12,.151); band(b,oak,h-.1,1.09,.133);
  for(const d of [1,-1]){
    windowFrame(b,l,.98*d,.97,1,.95);windowFrame(b,l,2.38*d,.97,.91,.86);
  }
  orb(b,bark,0,.575,.968,.431,.829,.135);orb(b,kind===3?0xa03925:0x166067,0,.565,1.042,.351,.747,.119);
  for(let j=-2;j<=2;j++)stick(b,0x193b47,[[j*.108,.15,1.154],[j*.108,1.076,1.137]],.012);
  orb(b,gold,.2,.561,1.16,.07,.07,.074);
  for(let i=0;i<3;i++)orb(b,0x9b6849,0,.153-i*.063,1.08+i*.17,.49+i*.04,.087,.22);
  b.lathe([[.01,h-.04],[1.37,h-.03],[1.46,h+.143],[1.19,h+.37],[.8,h+.59],[.28,h+1.24],[.005,h+1.29]],24,{color:tint(tile[0])});
  for(let j=0;j<3;j++){
    const n=16-j*3,r=1.195-j*.31;
    for(let i=0;i<n;i++){
      const t=TAU*(i+.33*j)/n;
      orb(b,tile[(i%4===0)?Math.min(j+1,2):j],sin(t)*r,h+.192+j*.34+.048*sin(t*3),cos(t)*r,.345-j*.043,.11,.44,t,.5+j*.23,.08);
    }
  }
  orb(b,tile[1],0,h+1.14,0,.48,.303,.48);
  stick(b,oak,[[0,h+1.29,0],[.11,h+1.73,0],[.31,h+1.84,.02]],.155,.072);
  orb(b,0x8db93e,-.179,h+1.63,.045,.36,.078,.164,0,0,-.39);
  if(!floating){
    stick(b,bark,[[-.58,h+.46,-.2],[-.83,h+1.24,-.24],[-.82,h+1.48,-.25]],.173,.161);
    orb(b,cedar,-.82,h+1.47,-.25,.236,.125,.23);
    const [sx,sy,sz]=M4.point(M,-.82,h+1.53,-.25);
    w.smoke.push([sx,sy,sz]);
  }
  if(mill){
    const R=M4.mul(M,M4.trs(0,h-.23,1.604,-.04));
    stick(b,bark,[[0,h-.23,.48],[0,h-.23,1.74]],.105);
    w.motion.push({type:'mill',x,y,z,M:R});
  }
  if(floating){
    orb(b,0x1e6357,0,-.18,0,1.78,.18,1.83);
    for(let j=0;j<10;j++){
      const t=j*TAU/10;
      orb(b,j%2?0x579f47:0x87b64b,1.19*sin(t),-.006,1.19*cos(t),.51,.123,.87,t,-.16,.18);
    }
  }
  w.solid.add(b,M);w.fire.add(l,M);
  w.solids.push({x,z,r:s*(floating?1.47:1.02),camR:1.56*s,camTop:y+s*(h+1.63),cottage:true});
}
function rotor(){
  const m=new MB();
  for(let i=0;i<4;i++){
    const t=TAU*i/4,b=new MB();
    stick(b,oak,[[0,0,0],[0,2.16,0]],.064,.042);
    for(let j=0;j<7;j++){
      const y=.51+j*.21,r=.36+j*.049;
      b.quad([[.046,y,0],[r,y+.02,.076],[r+.04,y+.21,.116],[.046,y+.208,0]],uv,
        [tone(cream,.83),tone(cream),tone(j===5?0xd33c22:cream),tone(j===5?0xd33c22:cream,.87)]);
      if(j%2===0)stick(b,cedar,[[0,y,.034],[r+.08,y+.02,.14]],.028);
    }
    m.add(b,M4.trs(0,0,0,0,0,t));
  }
  orb(m,bark,0,0,.04,.258,.262,.225);orb(m,gold,0,0,.19,.175,.175,.175);return m;
}
function fern(b,x,y,z,s,a){
  const base=M4.trs(x,y,z,a,0,0,s),f=new MB(),at=t=>[0,.13+t*3.65-2.26*t*t,1.72*t];
  stick(f,0xb6cc42,Array.from({length:12},(_,i)=>at(i/11)),.057,.011);
  for(let i=2;i<=11;i++){
    const t=i/12,[,h,d]=at(t),w=.61*sin(t*PI)**.81;
    for(const k of [-1,1]){
      const root=[0,h,d],v=[k*w*.46,h+.12,d+.132],tip=[k*w,h+.055,d+.34];
      const dark=tone(0x125939),light=tone(i%3?0x76bd35:0x96ce43);
      for(const q of [-1,1])f.quad([root,[v[0],v[1]-.08,v[2]+q*.112],tip,v],uv,[dark,tone(0x388538),light,light],[k*.25,.87,q*.34]);
    }
  }
  const old=b.count;b.add(f,base);
  for(let i=old;i<b.count;i++)b.c[i*4+3]=255*clamp((b.p[3*i+1]-y)/s*.66,0,1);
}
function arcade(w,x,z,y,d,stone){
  const B=w.solid,L=w.fire;
  for(const s of [-1,1]){
    for(let j=-1;j<2;j++){
      const dx=s*d+j*.57;
      const pts=[[x+dx,y-.37,z+j*.4],[x+dx*.94,y+1.92,z],[x+dx*.974,y+5.25,z],[x+dx*.736,y+7.13,z],[x+dx*.31,y+8.54,z],[x,y+9.34+j*.65,z]];
      stick(B,j===0?stone:0x482335,pts,j===0?.735:.28,.27);
      stick(B,j===0?0xd47528:0x9a4231,pts.map(([a,b,c])=>[a-s*.21,b,c+(j===0?.54:.218)]),j===0?.103:.038,.036);
    }
    for(let k=0;k<4;k++){
      const h=y+4.8+.51*k;
      orb(B,0x80362c,x+s*d,h,z,.91,.19,.9);
    }
    const xx=x+s*d*.62;
    stick(B,0x532638,[[xx,y+7.9,z],[xx,y+5.48,z]],.033);
    orb(B,0xf3831f,xx,y+5.04,z,.36,.719,.36);
    orb(L,0xff9c28,xx,y+5.12,z+.08,.329,.568,.349);
    for(const k of [-1,1])orb(B,oak,xx,y+5.05+k*.55,z,.31,.14,.31);
  }
  for(let j=-2;j<=2;j++){
    const X=x+j*.58,h=y+6.84+Math.abs(j)*.42;
    stick(B,0x7d3822,[[X,y+9.16-Math.abs(j)*.45,z],[X,h,z]],.032);
    orb(L,0xffaf36,X,h,z,.153,.44,.177);
  }
}
function lampworm(){
  const m=new MB();
  for(let j=0;j<6;j++){
    const r=.127+.019*j;
    orb(m,j<2?0x2fb8d5:0x72f4d0,.078*sin(j*.91),-.166*j,0,r,r*.91,r);
  }
  for(const s of [-1,1])orb(m,0x162744,.08*s-.068,-.86,.19,.037,.057,.032);
  return m;
}
function petal(){
  const b=new MB();
  orb(b,0x429dd7,0,.312,0,.159,.345,.085);
  orb(b,0xf5c1f1,0,.492,.043,.115,.218,.048);
  stick(b,0x9dffff,[[0,0,.05],[0,.46,.092],[0,.687,.016]],.017,.006);return b;
}
export function landmarks(w,set){
  const id=w.def.id, r=rng(593), b=w.solid=set(id==='charca'?'raft':'painted'),l=w.fire=set(id==='charca'?'raftLight':'lantern');
  const hut=(x,z,a,s,k)=>cottage(w,x,k===2?w.waterAt(x,z)+.12:w.hAt(x,z),z,a,s,k);
  w.smoke=[];w.motion=[];
  if(id==='claro'){
    hut(15.7,12.67,.66,1.38,0);hut(13.13,15.5,1.22,.91,3);
    hut(31.19,11.38,-.74,1.15,3);hut(35.9,22.4,-1.69,1.21,0);
    washingLine(b,l,[15.7,5.75,12.67],[31.19,5.39,11.38],1.22,19);
    washingLine(b,l,[31.19,5.35,11.38],[35.9,5.52,22.4],.85,13);
    for(const [x,z] of [[15.1,34.9],[31.9,35.9]])hut(x,z,x<24?2.18:-2.3,.99,0);
  }
  if(id==='hondonada'){
    for(const [x,z,a,s] of [[45,18.16,2.26,1.44],[22,7.37,.96,1.05],[65,7.43,.78,.942],[34.27,107,2.52,1.31]])hut(x,z,a,s,1);
  }
  if(id==='charca'){
    for(const [x,z,a,s] of [[16.1,30.4,1.42,.83],[21.1,29,1.82,1.14],[23.52,32.73,.11,.686],[32,53,-.7,.76],[48,53,-2.36,1.27],[58,49,-2.15,.88],[62,29,-1.52,1.1]])hut(x,z,a,s,2);
    for(const [x,z,X,Z] of [[16.1,30.4,21.1,29],[48,53,58,49]])washingLine(b,l,[x,w.waterAt(x,z)+2.64,z],[X,w.waterAt(X,Z)+2.51,Z],.56,9);
  }
  if(id==='helechal'||id==='ramas'||id==='arroyo'){
    const f=set('fronds');
    for(let j=1;j<w.H-1;j++)for(let i=1;i<w.W-1;i++){
      const k=j*w.W+i,x=i*2+1,z=j*2+1;
      if(w.vd[k]||w.wall[k]||w.water[k]||!'.fg'.includes(w.fch[k]))continue;
      if(![1,-1,-w.W,w.W].some(q=>w.wall[k+q])&&!(w.fch[k]==='f'&&r()<.32))continue;
      if(r()>.55)continue;
      const s=(id==='helechal'?1.1:.68)*(.67+r()*1.34);
      for(let q=0;q<4;q++)fern(f,x,w.hAt(x,z)-.13,z,s*(.63+r()*.63),q*1.57+r()*.63);
    }
  }
  if(id==='tocon'){
    for(const z of [189,180,173,38,27,17])arcade(w,44,z,w.hAt(44,z),z>100?10.95:13.12,0x853724);
  }
  if(id==='madriguera'||id==='raices'){
    const pts=id==='madriguera'?[[25.4,124],[34.6,124],[27.49,111],[12,102],[40,105],[33,99],[22,95],[42,92]]:[[23,130],[47,128],[34,125],[39,125]];
    for(const [x,z] of pts){
      const y=w.hAt(x,z);
      if(y>50)continue;
      for(let i=0;i<5;i++){
        const X=x+(i-2)*.49,Z=z+sin(i)*.45,Y=y+3.46+r()*2.2;
        stick(b,0x2b3c58,[[x,y+10,z],[X,y+6.2,Z],[X,Y,Z]],.098,.013);
        w.motion.push({type:'worm',x:X,y:Y,z:Z,seed:r()*6});
      }
    }
  }
  if(id==='musgal'||id==='raices'){
    for(let i=0;i<60;i++){
      const x=id==='musgal'?76-i*1.13:13+i*.74,z=(id==='musgal'?46.9:132)+(i%2?1:-1)*(.97+r()*3);
      if(w.isWall(x,z)||w.waterAt(x,z)>w.hAt(x,z))continue;
      const y=w.hAt(x,z),h=.44+r()*.43;
      stick(b,0x1f7568,[[x,y-.04,z],[x+.053,y+h*.44,z],[x,y+h,z]],.043,.022);
      orb(l,0xffaf43,x,y+h,z,.105,.096,.105);
      w.motion.push({type:'bloom',x,y:y+h,z,seed:r()*7});
    }
  }
  delete w.solid;delete w.fire;
}
function piece(g,key,make){
  const bag=g.G.seasons||(g.G.seasons={});
  return bag[key]||(bag[key]=make().build(g.r));
}
export function weatherEffects(g,dt){
  const w=g.world;
  for(const [x,y,z] of w.smoke)if(Math.random()<dt*2.15){
    g.fx.add('soft',{x,y,z,vx:.357,vy:.881,vz:.093,size:.44,life:2.5,grav:-.038,spin:1.4,r:.92,g:.83,b:.66,a:.31,grow:1.77});
  }
  const p=g.player,rain=p.acting?.rain||0;
  if(rain>.1&&Math.random()<dt*rain*11){
    const x=p.x+(Math.random()-.5)*12,z=p.z+(Math.random()-.5)*12,y=w.waterAt(x,z);
    if(y>w.hAt(x,z))g.ripple(x,y,z,.72,.26);
  }
}
export function weatherDraw(g){
  const t=g.time,p=g.player,r=g.r,m=g.mats;
  for(const q of g.world.motion){
    const {x,y,z,seed}=q;
    if(Math.hypot(g.cam.eye[0]-x,g.cam.eye[2]-z)>46)continue;
    if(q.type==='mill'){
      r.draw(piece(g,'sail',rotor),m.painted,M4.mul(q.M,M4.trs(0,0,0,0,0,t*.53+.16*sin(.77*t)+x)));
    }else if(q.type==='worm'){
      r.draw(piece(g,'worm',lampworm),m.lantern,M4.trs(x,y,z,t*.93+seed,.16*sin(t*2+seed),.18*cos(t*1.65+seed),.84,.87+.124*sin(t*3+seed),.84));
    }else{
      const d=Math.hypot(p.x-x,p.z-z);
      const open=1-smooth(1.3,5.5,d);
      const mesh=piece(g,'petal',petal);
      for(let i=0;i<6;i++)r.draw(mesh,m.lantern,M4.trs(x,y,z,seed+i*TAU/6,.184+open*1.12+.05*cos(t*2+i),0,.77));
    }
  }
  const rain=p.acting?.rain||0;
  if(rain>.01){
    const shower=piece(g,'shower',()=>{
      const b=new MB(),rng1=rng(263);
      for(let j=0;j<250;j++){
        const x=(rng1()-.5)*19,y=(rng1()-.5)*16,z=(rng1()-.5)*19;
        stick(b,0xb4e3ed,[[x,y,z],[x-.06,y+.31,z]],.01,.003);
      }return b;
    });
    const base=2*(Math.floor(p.x/2)),z=2*Math.floor(p.z/2);
    for(let k=0;k<2;k++){
      const dy=(t*11.4)%16-16*k;
      r.draw(shower,m.drizzle,M4.trs(base+.18*dy,p.y+2-dy,z),{tint:[.83,.96,1,.44*rain]});
    }
  }
}

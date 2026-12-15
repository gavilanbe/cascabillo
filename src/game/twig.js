// En la raíz alta. La rama, su última hoja y el hilo comparten coordenadas
// con la escena jugable. La hoja se entrega al rig sólo al tocar la mano.
import { M4, TAU, smooth, lerp } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { hex } from '../engine/tex.js';

const {sin,cos,PI}=Math, trs=M4.trs, mul=M4.mul;
function mesh(g,key,make){
  const bag=g.G.springOak||(g.G.springOak={});
  return bag[key]||(bag[key]=make().build(g.r));
}
function bead(b,c,x,y,z,w,h,d,az=0,rx=0,rz=0){
  const rgb=hex(c);
  b.add(new MB().lathe(sph(1,1,6),10,{color:(x,y,z,t,a,nx,ny)=>[...rgb.map(k=>k*(.84+.23*ny)),1]}),
    trs(x,y,z,az,rx,rz,w,h,d));
  return b;
}
const twig=(b,c,points,width)=>tube(b,points,width,6,{color:()=>[...hex(c),1]});
function firefly(){
  const b=new MB(), ink=0x291e34;
  bead(b,ink,0,.026,0,.105,.132,.093);
  bead(b,0x0c6062,0,.107,-.004,.127,.1,.099);
  bead(b,0xffae38,0,.052,.025,.11,.08,.096);
  for(const s of [-1,1]){
    bead(b,ink,.05*s,.073,.105,.027,.039,.019);
    bead(b,0xfffee2,.048*s,.089,.125,.01,.01,.007);
    twig(b,ink,[[s*.05,.17,.04],[s*.079,.23,.09],[s*.125,.266,.09]],.009);
    bead(b,0xffd26e,.125*s,.266,.09,.019,.019,.019);
    bead(b,ink,s*.06,-.032,.069,.022,.032,.018);
  }
  return b;
}
function wing(){
  const b=bead(new MB(),0x409094,0,.105,0,.069,.143,.024);
  bead(b,0xffefb5,0,.11,.012,.049,.12,.02);
  twig(b,0xe68c47,[[0,0,.03],[0,.16,.03],[.01,.22,.022]],.005);
  return b;
}
function petals(){
  const b=new MB();
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    bead(b,0xffefd0,.067*cos(a),.067*sin(a),0,.047,.079,.03,0,0,a-PI*.5);
  }
  return bead(b,0xff8c21,0,0,.023,.052,.052,.028);
}
function garden(){
  const b=new MB();
  for(let i=0;i<31;i++){
    const a=i*2.39,r=.18+.49*(i%9)/9,x=-.259+r*cos(a),z=-1.173+r*sin(a);
    bead(b,i%3?0x608531:0x154e37,x,.042,z,.142,.086,.2,-a);
    for(let k=0;k<3;k++){
      const v=a+k*2.09;
      bead(b,k===0?0xa9d040:0x388452,x+.083*sin(v),.163,z+.083*cos(v),.055,.142,.024,v,.91);
    }
    if(i%4===0)b.add(petals(),trs(x,.26,z,a,-1,0,.61));
  }
  // Hebra del nido, enrollada en el tronco.
  const thread=[];
  for(let j=0;j<=54;j++){
    const u=j/54,a=TAU*3*u;
    thread.push([-.256+.27*sin(a),.31+.39*u+.046*cos(a),-1.153+.272*cos(a)]);
  }
  twig(b,0xe0a143,thread,.018);
  return b;
}
function glint(g,x,y,z,r,alpha,blue=false){
  const c=g.cam.eye;
  const ang=Math.atan2(c[0]-x,c[2]-z),pitch=Math.atan2(c[1]-y,Math.hypot(c[0]-x,c[2]-z));
  g.r.draw(g.G.quadXZ,g.mats.glowAdd,trs(x,y,z,ang,PI/2-pitch,0,r),{tint:blue?[.29,.87,1,alpha]:[1,.58,.128,alpha]});
}
function silk(g,A,B,k){
  if(k<=.01)return;
  const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],d=Math.hypot(dx,dy,dz);
  const thread=mesh(g,'silk',()=>new MB().lathe([[1,0],[1,1]],5,{color:()=>[.82,.95,1,1]}));
  g.r.draw(thread,g.mats.painted,trs(...A,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy),0,.009,d*k,.009));
}
function insect(g,l,v){
  const t=g.time,u=v.free||0,k=smooth(0,.52,u),fly=smooth(.99,2.52,u);
  if(u>2.54)return;
  const x=l.x+.42+.036*cos(t*4),z=l.z+.29+.041*sin(t*4),y=l.y+.896+.036*sin(t*5);
  const X=x+.47*k+.36*sin(u*4)*k-fly*4,Y=y+.487*k+.107*sin(u*8)*k+fly*3,Z=z+.78*k+fly*2;
  const scale=(1-.65*fly)*(.51+.49*smooth(0,.42,t-v.wake));
  if(u<.36){
    const knot=[x,y-.14,z], end=[x-.126,l.y+.04,z-.07],mid=[x-.081,l.y+.45,z-.047];
    silk(g,knot,mid,1-smooth(0,.31,u));silk(g,end,mid,1-smooth(0,.36,u));
    silk(g,[x-.02,y-.1,z],[x+.156,l.y+.11,z+.154],1-smooth(0,.23,u));
  }
  lamp(g,X,Y,Z,1.19-.24*cos(t*2)+u*1.94,scale,k);
}
// La luciérnaga que soltaron al conocerse acude al oír su llamada.
export function lamp(g,X,Y,Z,angle,scale,k=1){
  const t=g.time;
  const b=trs(X,Y,Z,angle,.09*cos(t*4),.15*sin(t*7),scale);
  const draw=(m,mat,M=b)=>g.r.draw(m,g.mats[mat],M);
  draw(mesh(g,'beetle',firefly),'painted');
  draw(mesh(g,'bulb',()=>bead(new MB(),0xffd037,0,-.116,0,.089,.117,.086)),'lantern');
  for(const s of [-1,1]){
    const flap=sin(t*(32+30*k));
    draw(mesh(g,'wing',wing),'painted',mul(b,trs(.081*s,.01,-.039,.41*s,flap*.59,-s*(.78+.38*flap+.41*k))));
  }
  glint(g,X,Y-.142*scale,Z,.546*scale,.51+.17*sin(t*7));
}
function veins(){
  const b=new MB();
  const at=(t,x=0)=>[x,.17+t*1.04,.1*sin(PI*t)-.09*t*t*t-Math.abs(x)*.405+.008];
  const stem=[];
  for(let i=0;i<=16;i++)stem.push(at(i/16));
  twig(b,0xffeb9a,stem,t=>.014-.011*t);
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const t=.056+.215*i,w=[.096,.142,.134,.07][i]*s;
    twig(b,0xffd65c,[at(t),at(t+.047,w*.55),at(t+.14,w)],t=>.009-t*.006);
  }
  return b;
}
export function gild(g,M,light,marks,curl=null){
  const r=g.r,m=g.mats;
  if(light>.02||curl)r.draw(mesh(g,'veins',veins),light>.02?m.lantern:m.painted,M,{curl,tint:[1,.79+.21*light,.61,1]});
  for(let i=0;i<marks&&i<3;i++){
    const a=2.4*i+g.time*1.6;
    const pos=mul(M,trs(.105*(i-1),.213+.035*Math.abs(i-1),.024+.012*cos(a),0,0,.24*sin(a)));
    r.draw(mesh(g,'tear',()=>bead(new MB(),0xff922c,0,0,0,.041,.052,.036)),m.lantern,pos);
    r.draw(mesh(g,'gleam',()=>bead(new MB(),0xfffbc3,-.011,.019,.032,.012,.016,.009)),m.lantern,pos);
  }
}
function leaf(g,l,v){
  const t=g.time,u=v.flight||0,a=v.tap||0,beat=Math.exp(-a*3)*sin(15*a);
  const wind=.24*sin(t*2.67)+.13*sin(t*1.6);
  const speak=g.ui.dialog?.name==='La Marcescente'&&!g.ui.dialog.done;
  let x=l.x,y=l.y+2.301,z=l.z;
  let twist=1.054+.37*sin(t*1.36),roll=PI+wind*.53+beat*.45+(speak?.08*sin(t*21):0),pitch=.19*wind;
  let sc=1.11;
  if(u>0){
    // Órbita, pausa en la visera o en la palma y un último giro de muñeca.
    const p=g.player,r=smooth(0,.72,u),theta=r*TAU,land=smooth(.64,1.31,u),grip=smooth(1.7,2.45,u);
    const hand=M4.point(trs(p.x,p.y,p.z,p.yaw),.415,.568,.275);
    const ax=p.x-.49*sin(theta),az=p.z-1.44*cos(theta);
    x=lerp(lerp(ax,v.hat?p.x+.051:hand[0],land),hand[0],grip);
    z=lerp(lerp(az,v.hat?p.z-.39:hand[2],land),hand[2],grip);
    y=lerp(lerp(l.y+2.30+.04*sin(r*PI)-1.018*r,v.hat?p.y+1.163:hand[1],land),hand[1],grip)+.047*sin(12*u)*(1-grip);
    roll=lerp(lerp(PI,TAU-1.33,r),v.hat?TAU+1.61:TAU-.86,land);
    roll=lerp(roll,TAU-.28,grip);
    pitch=lerp(.27*sin(theta),.042,grip);
    twist=lerp(1.14+theta,TAU+1.48,land);
    sc=lerp(1.11,1,land);
  }
  const M=trs(x,y,z,twist,pitch,roll,sc);
  g.r.draw(g.G.hero.blade,g.mats.blade,M);
  if(u>0)g.r.draw(g.G.hero.hilt,g.mats.painted,mul(M,trs(0,0,0,0,0,0,Math.max(.01,smooth(.38,1.05,u)))));
  gild(g,M,1,0);
  const heart=M4.point(M,0,.65,.065);
  const intensity=.21+.08*cos(t*3)+.36*Math.abs(beat);
  g.r.draw(g.G.hero.blade,g.mats.bladeGlow,M,{tint:[1,.47,.12,intensity]});
  glint(g,...heart,.67,intensity);
}
export function drawBough(g,l){
  if(Math.hypot(g.cam.eye[0]-l.x,g.cam.eye[2]-l.z)>40)return;
  const v=g.oath||{},t=g.time,ready=l.taken&&!g.oath;
  const base=trs(l.x,l.y,l.z);
  g.r.draw(mesh(g,'garden',garden),g.mats.painted,base);
  const flower=mesh(g,'flower',petals),count=g.save.flags.husks||0;
  // La rama florece por cada hermana que vuelve a tener nombre.
  for(let i=0;i<(ready?count:0)&&i<12;i++){
    const a=2.397*i;
    g.r.draw(flower,g.mats.painted,mul(base,trs(-.26+.73*cos(a),.254,-1.16+.73*sin(a),a,-.85,.13*i,.96)));
  }
  if(ready){
    for(let i=0;i<3;i++)g.r.draw(flower,g.mats.painted,mul(base,trs(.074*i,2.36+.07*sin(2*i),-.12*i,1.3,-.42,i,.62)));
    return;
  }
  if(!l.taken)leaf(g,l,v);
  const distance=Math.hypot(g.player.x-l.x,g.player.z-l.z);
  const near=1-smooth(3,14,distance);
  if(near>.02||g.oath){
    const pulse=.5+.5*cos(t*2.3);
    const gnd=trs(l.x,l.y+.094,l.z,0,0,0,1.22+.21*pulse);
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,gnd,{tint:[1,.61,.087,.29]});
    for(let i=0;i<13;i++){
      const ang=i*TAU/13+t*.23,rad=.981+.084*sin(4*ang+t);
      const x=l.x+rad*cos(ang),z=l.z+rad*sin(ang),y=g.world.hAt(x,z)+.078+.026*sin(t*3+i);
      const up=.118+.154*smooth(0,.37,v.tap||0)*(v.taps||0)*.5;
      g.r.draw(g.G.hero.blade,g.mats.blade,trs(x,y,z,ang*.5,1.27,.1*t+i,up*.86,up,up));
    }
  }
  if(g.oath&&v.insect)insect(g,l,v);
}

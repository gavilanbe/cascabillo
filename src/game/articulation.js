// Un pie plantado guarda su apoyo en el mundo. Al dar el siguiente paso
// se busca otra vez la altura local. La raíz sigue unida al cuerpo animado.
import {M4,clamp,smooth,lerp} from '../engine/math.js';
import {MB} from '../engine/mesh.js';
import {carve} from './carving.js';
const {sin,cos,hypot,PI}=Math,T=M4.trs,mul=M4.mul;
function part(g,id,make){
  const pool=g.G.limbs||(g.G.limbs={});
  if(!pool[id]){const m=new MB();make(m);pool[id]=m.build(g.r);}
  return pool[id];
}
function bone(g,from,to,width,key,ov){
  const shin=key==='shin',leg=part(g,key,b=>{
    carve(b,'keel',shin?0x321732:0x522138,0,.485,0,1,.57,.94);
    carve(b,'cuff',shin?0xe88430:0xdb3c2b,0,shin?.28:.78,0,1.022,.052,.979);
    carve(b,'tile',shin?0xb75c2c:0xc94833,.63,.57,0,.29,.26,.61);
  });
  const x=to[0]-from[0],y=to[1]-from[1],z=to[2]-from[2];
  const d=hypot(x,y,z);
  if(d<.003)return;
  g.r.draw(leg,g.mats.enamel,T(...from,Math.atan2(x,z),Math.atan2(hypot(x,z),y),0,width,d,width),ov);
}
function plant(g,e,i,target,contact,limit){
  const anchors=e.anchors||(e.anchors=[]);
  const x=target[0],z=target[2],y=g.world.hAt(x,z);
  if(!contact||Math.abs(y-e.y)>1.12){anchors[i]=null;return target;}
  const old=anchors[i];
  if(old&&hypot(old[0]-x,old[2]-z)<limit)return old;
  return anchors[i]=[x,y+.042,z];
}
export function webFeet(g,e,M,ov){
  const low=e.st==='low',grab=low?1:smooth(1.05,.42,e.y-e.gy);
  const t=g.time;
  for(let i=0;i<8;i++){
    const side=i<4?-1:1,row=i%4,a=(row-1.6)*.6;
    const phase=t*8.46+row*2.39+e.sway+(side<0?PI:0);
    const lift=smooth(.41,1,sin(phase));
    const x=side*cos(a),z=sin(a);
    const root=M4.point(M,.213*side,0,.1+z*.23);
    const dest=M4.point(M,x*1.17,-.37+.102*lift,.143+z*1.36+.044*cos(phase));
    const y=g.world.hAt(dest[0],dest[2]);
    if(Math.abs(y-e.gy)<.43)dest[1]=lerp(dest[1],y+.032+.137*lift,grab);
    const toe=plant(g,e,i,dest,grab>.87&&lift<.025,.18);
    const knee=M4.point(M,x*.749,.469+.11*lift,.1+z*.83);
    knee[1]+=.31*(toe[1]-dest[1])-.144*Math.exp(-10*e.t)*grab;
    bone(g,root,knee,.058,'thigh',ov);bone(g,knee,toe,.047,'shin',ov);
    g.r.draw(part(g,'spur',m=>carve(m,'crest',0xee4852,0,0,0,.054,.124,.065)),
      g.mats.enamel,T(...knee,a,-.31,-.59*side),ov);
  }
}
export function stagFeet(g,e,M,ov,stop){
  const fl=e.flipped,air=e.airY;
  const stride=e.st==='charge'?1:e.st==='stalk'&&e.pd>3.6?.76:0;
  const tuck=smooth(.1,2.1,air);
  const braced=e.st==='chargeWind'||e.st==='jumpWind';
  for(let j=0;j<6;j++){
    const side=j%2===0?1:-1,row=j>>1,z=[.72,0,-.78][row];
    const phase=(fl>.45?g.time*20:e.walkT)+((j+row)%2)*PI;
    const high=smooth(.027,.91,cos(phase)),lead=row===0?1:0;
    const reach=lead*.36*stop;
    const origin=M4.point(M,.68*side,.562,z);
    const knee=M4.point(M,side*(1.304-.177*tuck),.82+.14*stride*high+.12*lead*stop,z*1.32+.116*sin(phase)*stride);
    const step=.311*high*stride;
    const toe=M4.point(M,side*(1.665+.123*stop-.36*tuck),.053+step+.48*tuck+(fl>.3?.207*sin(phase):0),
      z*1.49+reach+.391*stride*sin(phase)+(braced?.12*lead:0));
    const onGround=fl<.05&&air<.046;
    const y=g.world.hAt(toe[0],toe[2]);
    if(onGround&&Math.abs(y-e.y)<.65)toe[1]=y+.052+step;
    const foot=plant(g,e,j,toe,onGround&&step<.05,.79);
    bone(g,origin,knee,.139,'thigh',ov);bone(g,knee,foot,.112,'shin',ov);
    g.r.draw(part(g,'stagKnee',b=>{
      carve(b,'scute',0x542139,0,0,0,.173,.188,.169);
      carve(b,'gem',0xe8a04a,0,.146,.039,.096,.069,.101);
    }),g.mats.enamel,T(...knee),ov);
    if(onGround&&step<.037)g.shadow(foot[0],foot[2],.239,foot[1]-.052);
  }
}
// La cochinilla se cierra desde la nuca hacia la última placa. El cuerpo
// interior se esconde mientras las siete costillas forman la circunferencia.
export function armor(g,bug,M,ov,c){
  const bend=smooth(.01,.98,c);
  for(let i=0;i<7;i++){
    const z=(i-3)*.199,f=(i-3)*.881;
    const k=smooth((6-i)*.043,.704+(6-i)*.047,c);
    const dy=(.244+.293*cos(f))*k;
    const dz=lerp(z,.284*sin(f),k);
    const A=T(0,.26+dy,dz,0,f*k,0,1-.093*k+.153*k*Math.abs(i-3),1-.296*bend,1);
    g.r.draw(bug['rib'+i],g.mats.enamel,mul(M,mul(A,T(0,-.26,-z))),ov);
  }
}
export function flinch(e,t){
  const w=e.wince;
  if(!w||t-w.time>.51)return 0;
  const a=t-w.time;
  return w.force*w.side*Math.cos(17*a)*Math.exp(-a*8.4);
}
export function brood(g,e,P){
  const t=g.time,u=e.t;
  if(e.st==='stalk'||e.st==='stun'||e.st==='shelter'){
    const tired=clamp(1-e.hp/e.maxHp,.16,1);
    const breath=(sin(t*3.86)+.42*sin(t*7.72))*tired;
    P.sy+=.059*breath;P.snout+=.19*tired+.122*breath;P.rx+=.063*tired;
    const young=g.ents.find(o=>o.nursery===e&&!o.dead);
    if(young){
      const a=Math.atan2(young.x-e.x,young.z-e.z)-e.yaw;
      P.snoutY=.53*sin(a);P.snout+=.16;P.rz+=.086*sin(a);P.front+=.171;
    }else if(e.savedYoung){
      P.snoutY-=.23*sin(u*3.6);P.front+=.096*(1+sin(u*2.1));
    }
  }
  if(e.st==='wind'){
    const lift=smooth(0,.18,u)*(1-smooth(.22,.38,u));
    P.front+=.41*lift;P.snoutY=.19*lift;
  }
  const impact=flinch(e,t);
  P.rz+=impact*.189;P.snoutY+=impact*.43;
}

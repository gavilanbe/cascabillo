import {M4,TAU,smooth,clamp} from '../engine/math.js';
import {MB} from '../engine/mesh.js';
import {tube} from './models.js';
import {hex} from '../engine/tex.js';
import {carve} from './carving.js';
import {keepsake,flowerOrder} from './entities.js';
const {sin,cos,hypot,PI}=Math,T=M4.trs,mul=M4.mul;
function piece(g,key,make){
  const bag=g.G.garden||(g.G.garden={});
  if(!bag[key]){const m=new MB();make(m);bag[key]=m.build(g.r);}
  return bag[key];
}
function cord(m,c,pts,r,end=r){
  const color=[...hex(c),1];
  tube(m,pts,t=>r+(end-r)*t,6,{color:()=>color});
}
// Un tallo de avellano doblado a mano, atado con dos vueltas de hilo de la pluma.
function pole(b){
  cord(b,0x54283a,[[0,-.076,0],[.02,.37,.036],[-.086,1.04,0],[-.034,1.371,0],[.18,1.54,0],[.43,1.506,0],[.54,1.367,0],[.425,1.314,0]],.069,.021);
  cord(b,0xb67039,[[.048,.116,0],[-.018,1.01,0],[.019,1.333,0],[.185,1.511,0]],.014,.006);
  for(const s of [-1,1]){
    carve(b,'leaf',s>0?0x9ca235:0x549436,s*.172,.73,0,.104,.257,.032,0,-.213,-s*.85);
    carve(b,'cuff',0x328797,0,.49+s*.044,0,.093,.027,.093,0,0,s*.14);
    carve(b,'leaf',0x467c32,-.042+s*.09,1.404,.008,.075,.165,.029,0,.1,-s*.97);
  }
  cord(b,0xfac156,[[.46,1.36,0],[.46,1.22,0]],.019);
}
function lamp(m){
  carve(m,'keel',0xee751b,0,-.154,0,.144,.204,.144);
  carve(m,'bell',0x773323,0,-.058,0,.16,.079,.161);
  for(let i=0;i<6;i++)carve(m,'leaf',0xffe185,.108*cos(i*TAU/6),-.171,.108*sin(i*TAU/6),.057,.132,.061);
  carve(m,'gem',0xffc248,0,-.374,0,.037,.063,.037);
}
function lantern(g,x,z,a,scale,k){
  const y=g.world.hAt(x,z),s=scale*k;
  if(s<.01||y>50||hypot(g.player.x-x,g.player.z-z)>34)return;
  const R=T(x,y,z,a,0,0,s),q=mul(R,T(.46,1.22,0,0,.073*sin(g.time*3+x),.168*sin(g.time*2+z)));
  const L=mul(q,T(0,-.205,0));
  g.r.draw(piece(g,'pole',pole),g.mats.painted,R);
  g.r.draw(piece(g,'lamp',lamp),g.mats.painted,q);
  const angle=Math.atan2(g.cam.eye[0]-L[12],g.cam.eye[2]-L[14]);
  g.r.draw(g.G.quadXZ,g.mats.glowAdd,T(L[12],L[13],L[14],angle,PI/2,0,1.13*s),{tint:[1,.493,.05,.248]});
  g.r.draw(g.G.quadXZ,g.mats.glowAdd,T(x,y+.046,z,0,0,0,s*1.52),{tint:[1,.491,.076,.136]});
  g.shadow(x,z,.264*s,y);
}
function lace(m){
  const cyan=0x44e5cb;
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    carve(m,'leaf',cyan,.19*cos(a),.19*sin(a),0,.085,.18,.034,0,0,a-1.57);
  }
  carve(m,'gem',0xffbb39,0,0,.052,.095,.095,.04);
}
// Mariposa de dos pares de alas. Alterna planeo, aleteo, visita a la
// flor y descanso. Se aparta cuando llega una bellota rodando.
function wing(m){
  for(const [x,z,r,a] of [[.184,.079,.22,-.43],[.128,-.09,.139,.5]]){
    carve(m,'leaf',0x331933,x,0,z,.115,r,.014,0,1.57,1.57+a);
    carve(m,'leaf',z>0?0xff8024:0xf85b17,x,.013,z,.085,r*.867,.013,0,1.57,1.57+a);
    carve(m,'gem',0xffeb9c,x*1.35,.025,z,.043,.027,.043);
  }
}
function butterfly(g,x,y,z,i){
  const p=g.player,d=hypot(p.x-x,p.z-z),t=g.time+i*3.08;
  if(d>19)return;
  const scare=1-smooth(.71,2.4,d),u=t*.79;
  const fly=Math.max(scare,smooth(-.32,.62,cos(u*.72)));
  const angle=u+.67*sin(u*1.26),r=.053+fly*(1.17+.59*sin(u*.77));
  const M=T(x+r*sin(angle),y+.081+fly*(.36+.264*sin(t*3)+.26*scare),z+r*cos(angle),
    angle+1.57,-.19+.23*sin(t*2.7),.39*sin(u*1.26),.8);
  const beat=fly*(.47+.79*sin(t*21))+(1-fly)*(.94+.135*sin(t*3.57));
  const tint=i%2?[.35,1.44,4.87,1]:[1,1,1,1];
  for(const s of [-1,1])g.r.draw(piece(g,'wing',wing),g.mats.painted,
    mul(M,T(0,0,0,0,0,s*beat,s,1,1)),{tint});
  g.r.draw(piece(g,'back',b=>carve(b,'barb',0x452236,0,0,0,.022,.149,.032,0,1.571)),g.mats.plainLit,M);
}
function snail(b){
  carve(b,'jaw',0xfab456,0,.048,0,.067,.053,.186);
  carve(b,'scute',0xbf6a32,0,.14,-.046,.101,.116,.129);
  for(const s of [-1,1]){
    cord(b,0xfbb353,[[s*.027,.06,.113],[s*.049,.175,.192]],.014);
    carve(b,'gem',0x2a1325,s*.049,.176,.192,.023,.024,.021);
    carve(b,'gem',0xffc456,s*.092,.133,-.047,.015,.062,.059);
  }
}
function ant(b){
  for(let i=-1;i<=1;i++)carve(b,'scute',0x552331,0,.052,i*.077,.045,.044,.058);
  for(const side of [-1,1])for(let n=-1;n<=1;n++)
    cord(b,0x381629,[[0,.049,n*.042],[side*.068,.065,n*.056],[side*.084,0,n*.071]],.009,.006);
}
function littleThings(g){
  const w=g.world,t=g.time,f=g.save.flags;
  if(f.h_claro1){
    const x=19.31+.27*sin(.47*t),z=34.13+.15*cos(.47*t);
    g.r.draw(piece(g,'snail',snail),g.mats.plainLit,T(x,w.hAt(x,z),z,t*.47+1.57,0,.04*sin(t*4.2),1.26));
  }
  if(f.h_claro2){
    for(let i=0;i<7;i++){
      const a=.27*t+.374*i,x=29+.94*sin(a),z=33+.67*cos(a);
      const R=T(x,w.hAt(x,z)+.011+.008*sin(21*t+i),z,a+1.57,0,.084*sin(21*t+i));
      g.r.draw(piece(g,'ant',ant),g.mats.plainLit,R);
      if(i%3===0)g.r.draw(piece(g,'crumb',b=>carve(b,'leaf',0x82a72b,0,.164,0,.069,.119,.019)),g.mats.painted,mul(R,T(0,0,0,0,-.59,.34*sin(t*4.81))));
    }
  }
}
// La corona de la Encina se lee a partir de las mismas marcas del cuaderno.
// Cada posición es fija, aunque se hayan recordado los nombres en otro orden.
export function homecoming(g){
  if(g.state!=='play'||g.story.scene||g.epilogue)return;
  const w=g.world,id=w.def.id,flags=g.save.flags,t=g.time;
  if(id==='claro'){
    littleThings(g);
    let known=0;
    for(let i=0;i<flowerOrder.length;i++){
      const name=flowerOrder[i];
      if(!flags['h_'+name])continue;
      known++;
      const side=i%2?1:-1,k=Math.floor(i/2);
      const x=24+side*(4.73-k*.716),z=34.42+.69*k-.052*k*k,y=w.hAt(x,z);
      const time=(g.echo?.t??9)-.072*i;
      const call=Math.exp(-((time-.39)**2)*76)+Math.exp(-((time-.643)**2)*96);
      keepsake(g,name,x,y,z,4+t,1.15+.16*sin(i*7)+.243*call);
      if(i%3===0)butterfly(g,x,y+.86,z,i);
      if(call>.01)g.r.draw(g.G.quadXZ,g.mats.glowAdd,T(x,y+.116,z,0,0,0,1.093),{tint:[1,.812,.253,.57*call]});
    }
    const seasons=clamp(Math.max(known/4,flags.ambers||0),0,3);
    const homes=[[17,34.4,1.97],[30.77,34.14,-1.82],[17,14.46,.32],[29.5,13.07,-.4],[34.24,21.63,-1.12],[13.93,16.75,.88]];
    for(let i=0;i<Math.ceil(seasons)*2;i++)lantern(g,...homes[i],1.27,1);
    // El remiendo azul en el alero de la escuela crece por ambos caminos.
    for(const s of [-1,1]){
      const done=flags[s<0?'trail_hondonada':'trail_helechal'];
      if(!done)continue;
      lantern(g,23+s*1.94,22.96,s>0?PI:0,1.1,1);
      g.r.draw(piece(g,'lace',lace),g.mats.painted,T(23+s*.54,2.38,22.65,.17*s,0,0,.54));
    }
  }else{
    for(const e of g.ents){
      if(!e.zone||e.zone!==id||!e.solids||e.open<.75||!flags[id+'_g'+e.id])continue;
      const k=smooth(.75,1,e.open);
      for(const s of [-1,1]){
        const x=e.x+s*2.24,z=e.z+1.35;
        if(w.isWall(x,z)||Math.abs(w.hAt(x,z)-e.y)>.48)continue;
        lantern(g,x,z,s>0?PI:0,.84,k);
        if(flags['trail_'+id])butterfly(g,x,w.hAt(x,z)+.97,z,e.id+s+1);
      }
    }
  }
}

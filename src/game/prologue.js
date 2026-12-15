// «¿Seguís ahí?» Todo (música, actores, cámara y rótulos) se rige por el
// mismo reloj. Saltar en mitad de un plano cancela también los golpes futuros.
import { lerp, smooth } from '../engine/math.js';
import { SONGS } from './music.js';
import { Boss } from './enemies.js';
import { X,Z,world,arrivals,family,jay,hungry,husks,nest,litter,blanket,share,breeze,knock } from './prologue-cast.js';

const {PI,sin,cos,max,min}=Math;
const glide=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
const rise=29.3, duration=37.3;
const words=[
  [.64,4.24,'«¿Seguís ahí?», preguntaba la *Encina* con dos golpes.'],
  [4.42,8.16,'«*Aquí*». Un golpe por cada hija.'],
  [8.52,12.85,'El *arrendajo* enterraba las más gordas para el invierno.'],
  [13.24,17.41,'Pero aquel otoño se helaron las *avellanas*.'],
  [17.71,20.89,'Los *gorgojos* tenían crías que alimentar.'],
  [21.15,24.81,'Y al anochecer… «*¿Seguís ahí?*»'],
  [25.16,28.99,'En el *Tocón Hueco*, Balanina aguzó el oído.'],
  [31.13,34.65,'«Aquí». Bajo un sombrero torcido, *Cascabillo*.']
];

const sfx=[
  [2.41,'call'],...arrivals.map(time=>[4.35+time,'reply']),
  [8.83,'jay'],[9.84,'land'],[10.95,'hat'],[11.86,'wind'],
  [13.08,'rustle'],[15.33,'brush'],[16.54,'hollow'],[17.03,'shell'],
  [18.36,'brush'],[19.42,'hollow'],[20.03,'hat'],[20.59,'wind'],[22.09,'call'],
  [23.49,'shell'],[26.23,'oakEcho'],[27.11,'creak'],
  [30.59,'firstAnswer'],[30.91,'rustle'],[32.24,'hat'],[33.55,'land'],
  [35.34,'brush'],[35.65,'land'],[36.15,'brush'],[36.52,'land']
];
function score(g,prev,t){
  const at=v=>prev<v&&t>=v;
  if(at(0))g.audio.play(SONGS.cuento,.42);
  if(at(12.81))g.audio.play(SONGS.tocon,1.52,true);
  if(at(19.72))g.audio.play(null,1.18);
  if(at(31.26))g.audio.play(SONGS.claro,2.4,true);
  for(const [time,id] of sfx)if(at(time))g.sfx(id);
}
// En formato estrecho se abre el plano manteniendo fija la línea de mirada.
function lens(g,scene,eye,aim,tone,amount=1,width=1){
  const aspect=g.r.iw/g.r.ih;
  const widen=1+max(0,width/aspect-1)*amount;
  const dolly=min(1.27,widen);
  const e=glide(aim,eye,dolly);
  const fov=2*Math.atan(Math.tan(g.cam.fov/2)*widen/dolly);
  const d=Math.hypot(...aim.map((v,i)=>e[i]-v));
  g.cam.cine={e:world(g,...e),t:world(g,...aim),fov};
  scene.lens=[d,aspect,tone,amount];
}
function dust(g,s,t,dt){
  if(g.opts.still||t>35)return;
  const cold=t>13&&t<24.95,inside=t>=24.95&&t<rise;
  s.air+=dt*(inside?12:t<4.4?31:cold?43:16);
  while(s.air>=1){
    s.air--;
    const rand=Math.random,x=rand()*11-5.5,z=rand()*5.32-1.6;
    const leaf=!cold&&!inside&&t<21&&rand()<.37;
    const [wx,wy,wz]=world(g,x,leaf?(t<4.4?11:3.85):rand()*(t<4.4?9:3.2),z);
    const color=cold?[.56,.84,1]:[1,.51+rand()*.31,.19];
    g.fx.add(leaf?'leaf':'mote',{x:wx,y:wy,z:wz,vx:cold?-.94:.21,vy:leaf?-1.49:cold?-.41:.24,vz:.037,
      grav:leaf ? .42:0,size:leaf ? .219:rand()*.054+.016,life:leaf?4:2.7,floor:world(g,0,0,0)[1]+.026,
      spin:leaf?3:0,r:color[0],g:color[1],b:color[2],a:leaf ? .94:.69});
  }
}
function wake(g,s,u){
  const p=g.player,quiet=g.opts.still;
  p.hidden=false;p.pose='firstLight';p.poseT=u;
  const hop1=smooth(5.18,5.67,u),hop2=smooth(6.01,6.52,u);
  const z=1.02*(hop1+hop2)+.26*smooth(6.44,6.89,u);
  p.z=Z+z;
  p.yaw=lerp(PI-.114,0,smooth(4.58,5.43,u))+PI*smooth(6.64,7.19,u);
  const pull=smooth(0,2.56,u),turn=smooth(4.96,7.91,u);
  const y=lerp(.436,.69,smooth(2.85,4.19,u));
  const target=[.35*(1-smooth(2.61,4.4,u)),lerp(y,.95,turn),z];
  const distance=lerp(quiet?2.54:lerp(3.41,1.92,pull)+.65*smooth(2.89,4.4,u),6.4,turn);
  const yaw=quiet ? (turn<.5 ? -.28 : -PI) : lerp(-.48+.38*pull,-PI,turn);
  const pitch=quiet ? (turn<.5 ? .22 : .42) : .62-.48*pull+.28*turn;
  const d=distance*cos(pitch);
  const eye=[target[0]+sin(yaw)*d,target[1]+distance*sin(pitch),z-cos(yaw)*d];
  if(quiet&&turn>=.5){eye[0]=0;eye[1]=.95+6.4*sin(.42);eye[2]=z+6.4*cos(.42);}
  lens(g,s,eye,target,lerp(-.4,.74,smooth(.7,3.21,u)),1-smooth(5.33,7.91,u),.88);
  s.rejoin=u>6.36;
  g.ui.barsT=u>6.75?0:1;
  s.render=()=>{
    const k=1-smooth(4.99,6.36,u);
    if(k>.01){litter(g,k);blanket(g,u);husks(g,3,k,true);}
  };
}
function shot(g,s,t){
  const quiet=g.opts.still;
  const track=(a,b)=>quiet ? .5 : smooth(a,b,t);
  const move=(a,b,x,y)=>glide(a,b,track(x,y));
  if(t<4.35){
    lens(g,s,move([-2.61,1.03,-5.7],[.24,1.42,-5.17],0,4.4),
      move([1.3,10.64,12],[0,2.37,7.2],.33,4.91),.98);
    s.render=null;
  }else if(t<8.35){
    lens(g,s,move([.99,1.42,-4.36],[-.44,.78,-3.36],4.35,8.4),
      move([.24,1.79,0],[0,.51,.15],4.36,5.61),.96,1,1.21);
    s.render=()=>{litter(g);family(g,t-4.35)};
  }else if(t<13.05){
    const lift=track(11.71,13.07);
    lens(g,s,move([-2.23,1.13,-5.38],[-1.46,1.06,-4.89],8.38,12.54),
      [1.01-.49*track(8.43,10.1)-1.81*lift,1.31+.72*(1-track(8.37,9.85))+.91*lift,.05],
      .87-.94*lift,1,1.17);
    s.render=()=>{litter(g);jay(g,t-8.35,s)};
  }else if(t<17.5){
    lens(g,s,move([.41,1.31,-4.11],[.61,.71,-2.36],13.08,17.59),
      move([-.32,.58,.28],[-.48,.404,-.06],13.28,17.39),-.94,1,1.16);
    s.render=()=>{litter(g);hungry(g,t-13.05)};
  }else if(t<21){
    lens(g,s,move([-1.53,.61,-1.98],[-1.23,.52,-1.68],17.5,21),
      [-.68,.37,-.43],-.38);
    s.render=()=>{litter(g);share(g,t-17.5)};
  }else if(t<24.95){
    lens(g,s,move([2.24,4.37,-2.22],[.55,1.44,-3.82],21,25),
      [0,.19,.41],-.83,1,1.12);
    s.render=()=>{litter(g);husks(g,t-21)};
  }else if(t<rise){
    lens(g,s,move([2.41,1.26,-6.29],[.59,.98,-4.23],24.95,rise),
      [0,.987+.28*track(26.19,27.48),-.24],1.29,1,1.08);
    s.render=()=>nest(g,t-24.95,s.boss);
  }else wake(g,s,t-rise);
}
export function* opening(g){
  const ui=g.ui,p=g.player,story=g.story;
  g.loadZone('claro','start');
  p.place(X,Z,PI,g);p.hidden=true;p.frozen=true;
  ui.black=1;ui.hud=ui.hudT=0;ui.barsT=ui.bars=1;
  g.audio.play(null,.33);
  const b=new Boss({x:X,y:p.y+.044,z:Z+.45});
  b.sc=2.1;
  const scene={boss:b,air:0,rejoin:false,render:null,
    draw(){this.render?.();breeze(g,this.t);knock(g,this.t);}
  };
  story.scene=scene;story.proOn=true;ui.skipHint=1;
  let t=0,prev=-1,skip=!!window.__botSkip;
  while(!skip && t<duration){
    if(g.input.hit('start')||g.input.hit('cancel')){skip=true;break;}
    if([13.05,24.95,rise].some(cut=>prev<cut&&t>=cut))g.fx.clear();
    const card=words.find(([a,b])=>t>=a&&t<b);
    ui.plate=card?{text:card[2],alpha:smooth(card[0],card[0]+.26,t)*(1-smooth(card[1]-.23,card[1],t))}:null;
    ui.black=1-smooth(.06,.91,t);
    scene.t=t;scene.interior=t>=24.95&&t<rise;
    score(g,prev,t);shot(g,scene,t);dust(g,scene,t,g.rawDt);
    yield;prev=t;t+=g.rawDt;
  }
  ui.plate=null;
  if(skip){
    const from=ui.black;
    g.sfx('next');
    // Si aún no hay plano, ya estamos en negro y no hay cámara que dibujar.
    if(prev>=0){
      for(let n=0;n<.23;n+=g.rawDt){ui.black=lerp(from,1,smooth(0,.23,n));yield;}
    }
    ui.black=1;
    g.audio.play(SONGS.claro,.55,true);
  }else g.save.flags.sawPrologue=1;
  story.scene=null;story.proOn=false;ui.skipHint=0;ui.barsT=0;
  g.fx.clear();
  p.hidden=false;p.pose=null;p.poseT=0;
  p.place(24,30.5,PI,g);
  g.cam.cine=null;g.cam.yaw=PI;g.cam.snap(p,g.world.def.cam);
  if(skip)for(let n=0;n<.58;n+=g.rawDt){ui.black=1-smooth(0,.58,n);yield;}
  ui.black=0;ui.hudT=1;p.frozen=false;
  g.save.flags.intro=1;ui.showZone(g.world.def.name);g.saveGame();
  yield 1.2;
  ui.toast={t:0,w:700,items:[['W A S D','Mover'],['Espacio','Saltar'],['K','Rodar'],['Q E','Cámara']]};
}

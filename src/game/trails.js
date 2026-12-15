import {M4,TAU,damp} from '../engine/math.js';
import {MB} from '../engine/mesh.js';
import {carve} from './carving.js';
import {tube} from './models.js';
const {sin,cos,hypot}=Math;

// Las carreras de Jara y el vuelo que prometieron a Malva.
// Cada huella se puede repetir. Nunca se cierra la solución de combate.
const tracks={
  hondonada:[[14,82],[14,89],[14,96]],
  helechal:[[59,38,11.1],[59,33,10.1],[59,28.6,9.1]]
};
function relief(g,key,build){
  if(!g.G[key]){const m=new MB();build(m);g.G[key]=m.build(g.r);}
  return g.G[key];
}
function settle(g){
  for(const e of g.ents){
    if(!e.enemy||e.dead||!inArena(e,g.world.def.arena))continue;
    if(g.player.lock===e)g.player.lock=null;
    Object.assign(e,{peace:true,doze:.92,hittable:false,flash:0,stun:0,t:0,air:0,kx:0,kz:0});
    if(e.thread!==undefined){e.st='hang';e.thread=1;}else e.st='idle';
  }
}
export function enterTrail(g,id){
  g.trail={id,k:0,age:0,fractures:[],avalanche:null};
  // El dosel es un descanso entre los dos barrancos.
  if(id==='ramas')g.ents=g.ents.filter(e=>!e.enemy);
  if(g.save.flags['trail_'+id]&&tracks[id])settle(g);
  g.player.lastContact=-100;g.player.wonDuel=false;
  g.player.mourning=g.player.shelter=g.player.victory=-100;
  g.player.glideBoost=0;
}
function aside(g,text){
  if(!g.ui.aside&&!g.ui.reminder)g.ui.aside={zone:g.world.def.id,t:0,text};
}
function wake(g,dt,r){
  const p=g.player;
  if(r.done||g.race||!g.save.flags.ball||(!r.avalanche&&g.save.flags.hondonada_g1))return;
  if(!r.avalanche&&p.z>=81&&p.z<84&&p.vz>3&&Math.abs(p.x-14)<4){
    r.avalanche={z:79.4,speed:5.7};g.sfx('creak');
  }
  const a=r.avalanche;
  if(!a)return;
  a.speed+=dt*3.1;a.z+=a.speed*dt;
  const y=g.world.hAt(14,a.z);
  if(a.z<98){
    if(hypot(p.x-14,p.z-a.z)<1.86&&p.y-y<1.53&&!a.bump){
      // La piña empuja a la bellota cuesta abajo. De un salto puede ponerse a salvo.
      a.bump=true;g.sfx('bonk');p.rig.capP.v+=4;p.vz+=6;
      if(p.state==='ball')p.ballV=Math.max(11,p.ballV);else p.vy=4.5;
    }
  }else if(!a.broke){
    a.broke=true;g.sfx('crash');g.cam.shake=.18;
    g.fx.burst('leaf',14,y+.5,a.z,14,{speed:4,up:3,col:[.58,.29,.12],size:.19,life:.8,grav:9});
    for(const e of g.ents)if(!e.dead&&e.trySmash&&hypot(e.x-14,e.z-a.z)<3.1)e.smash(g);
  }
  if(a.z>99){r.avalanche=null;r.done=true;}
}
export function trailStep(g,dt){
  const p=g.player,r=g.trail,id=r.id,f=g.save.flags;
  if(g.state!=='play'||g.epilogue||g.story.proOn||p.busy)return;
  if(f['trail_'+id])for(const e of g.ents)if(e.peace&&e.thread){
    e.y=damp(e.y,e.gy+e.hang+.12*sin(1.7*g.time+e.sway),3,dt);
  }
  if(id==='hondonada')wake(g,dt,r);
  const pts=tracks[id],fly=id==='helechal';
  if(!pts||g.race||f[id+'_g1']||!(fly?f.glide:f.ball))return;
  const [x,z,y]=pts[r.k];
  const d=hypot(p.x-x,p.z-z);
  if(!r.hint&&d<12&&!g.ui.reminder&&!g.ui.aside){
    aside(g,fly?'Los tres arcos de Malva. Si pasamos volando, las arañas pueden seguir durmiendo.':
      '¡Por las marcas de Jara! En bola hasta abajo y se abre la verja.');
    r.hint=true;
  }
  if(r.k&&((r.age+=dt)>5.5||d>14||fly&&p.onGround||!fly&&p.z<80)){r.k=0;r.age=0;return;}
  if(Math.abs(p.x-x)>2.17||Math.abs(p.z-z)>1.16)return;
  if(fly?(!p.glide||Math.abs(p.y+.74-y)>2.51):p.state!=='ball'||p.ballV<5.4)return;
  g.sfx(r.k?'tapHigh':'tapLow');g.input.rumble(.1,58);r.age=0;r.k++;
  g.ring(x,p.y+.13,z,3.8,[.48,1,.85]);
  if(fly){p.vy=Math.max(p.vy,-.44);p.glideBoost=.52;}
  if(r.k!==3)return;
  f[id+'_g1']=1;f['trail_'+id]=1;
  g.ents.find(e=>e.id===1&&e.set)?.set(g,true);
  // Los insectos dejan pasar a quien reconoce el camino.
  settle(g);
  g.ui.aside={zone:id,t:0,text:fly?'Malva, desde aquí se ve el valle entero.':'Jara también se olvidaba de frenar.'};
  g.saveGame();
}
export function inArena(e,[l,b,r,t]){return e.x>l&&e.x<r&&e.z>b&&e.z<t;}
// El paso abierto de las Ramas Bajas sólo sostiene el planeo a través
// del vano. Motas ámbar y un flujo ancho lo distinguen de los soplillos.
const crossing={x:52,y:5,z:27,r:3.9,h:5.35,draft:true,hue:[1,.79,.38],open:.72,puff:0};
function arch(m){
  for(const side of [-1,1]){
    let pts=[];
    for(let i=0;i<15;i++){
      const a=i/14*1.48;
      pts.push([side*2.35*cos(a),sin(a)*2.34,0]);
      if(i%3===2)carve(m,'leaf',i%2?0x60b7a0:0xc9f0c1,side*2.39*cos(a),sin(a)*2.39,0,.089,.294,.046,0,0,-side*(1.15-a));
    }
    tube(m,pts,.038,5,{color:()=>[.58,.94,.81,1]});
  }
  carve(m,'gem',0xfecc61,0,2.34,0,.12,.31,.076);
}
function cone(m){
  carve(m,'keel',0x542730,0,0,0,.81,1.42,.81);
  for(let i=0;i<6;i++)for(let j=0;j<9;j++){
    const a=TAU*(j+i*.52)/9,h=-1.05+i*.409,r=.79-.32*h*h;
    carve(m,'scute',i%2?0xac5426:0x863a21,r*sin(a),h,r*cos(a),.31,.37,.183,a,.69);
  }
}
export function trailDraw(g){
  const r=g.trail,p=g.player,id=r.id,pts=tracks[id],f=g.save.flags;
  if(g.state!=='play'||g.epilogue||g.story.proOn)return;
  if(r.avalanche&&!r.avalanche.broke){
    const z=r.avalanche.z;
    g.r.backstage=true;
    g.r.draw(relief(g,'rollingCone',cone),g.mats.plainLit,M4.trs(14,g.world.hAt(14,z)+1.08,z,0,z*.95,1.571,1.19));
    g.r.backstage=false;
    g.shadow(14,z,1.51);
  }
  if(pts&&!g.race&&!f[id+'_g1']&&(id==='helechal'?f.glide:f.ball)){
    for(let i=r.k;i<3;i++){
      const [x,z,h]=pts[i],y=h?h-.43:g.world.hAt(x,z)+.02;
      if(hypot(x-p.x,z-p.z)>39)continue;
      const mesh=relief(g,'archway',arch), tint=i===r.k?[1.24,1.44,1.41,1]:[.67,.95,.93,1];
      g.r.draw(mesh,g.mats.plainLit,M4.trs(x,y,z),{tint});
      if(h)g.r.draw(mesh,g.mats.plainLit,M4.trs(x,y,z,0,0,Math.PI),{tint});
    }
  }
  if(id==='ramas'&&hypot(p.x-52,p.z-27)<36){
    g.fx.currents.spiral(crossing,g,hypot(g.cam.eyeS[0]-52,g.cam.eyeS[2]-27),0);
    // Las semillas anuncian el viento ascendente sobre el vano entre las ramas.
    for(let i=0;i<(g.opts.still?6:14);i++){
      const a=i*2.4,t=(i*.123+g.time*.197)%1;
      const k=.134*sin(t*Math.PI);if(k<.002)continue;
      g.r.draw(g.G.hero.blade,g.mats.blade,M4.trs(52+2.6*sin(a+t*3),5+t*crossing.h,27+3*cos(a+t*3),a+t*6,1.4,.42,k,k,k));
    }
  }
  for(const q of r.fractures){
    const mesh=relief(g,'cracks',m=>{
      for(let j=0;j<6;j++){
        const a=j*2.4,s=sin(a),c=cos(a);
        tube(m,[[0,0,0],[s*.73,0,c*.73],[s*.98+c*.23,0,c*.98-s*.23],[s*1.79,0,c*1.79]],t=>.053*(1-t)+.003,4,{color:()=>[.21,.102,.107,1]});
      }
    });
    g.r.draw(mesh,g.mats.plain,M4.trs(q.x,q.y+.036,q.z,q.dir,0,0,.96));
  }
}

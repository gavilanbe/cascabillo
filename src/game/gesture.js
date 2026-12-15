// Gestos de viaje. Las decisiones se toman en el paso de simulación, nunca
// al dibujar, para poder pausar, omitir fotogramas o repetir el plano.
import {smooth,angDiff,damp,clamp} from '../engine/math.js';
const {sin,cos,hypot}=Math;
const cue=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));

export function gesture(g,dt){
  const p=g.player,w=g.world,id=w.def.id;
  if(g.grassWave&&(g.grassWave[3]+=dt)>.61)g.grassWave=null;
  if(g.state!=='play'||g.study||p.busy||p.pose||g.epilogue){
    p.gesture=null;return;
  }
  const a=p.gesture||(p.gesture={yaw:p.yaw,run:0,turn:0,brace:0,balance:0,
    turnT:1,capT:2,wind:0,curious:0,cold:0,guard:0,worry:0,behind:0,
    gaze:0,scarce:0,quiet:0,still:0,rest:0,exert:0,first:false});
  const idle=p.state==='idle'&&!p.swim, land=p.onGround&&idle;
  const running=land&&!p.lock&&!g.ui.dialog&&(p.pushing||0)<.1&&p.stride>.65;
  const dx=sin(p.yaw),dz=cos(p.yaw);
  const exert=clamp(p.pushing||0,0,1);
  a.exert=damp(a.exert,exert,13,dt);
  const delta=angDiff(a.yaw,p.yaw);
  a.yaw=p.yaw;
  a.turnT+=dt; a.capT+=dt;
  if(running&&Math.abs(delta)>dt*4.2&&a.turnT>.24){
    a.turnT=0;
    a.foot=Math.sign(delta);
    a.anchor=[p.x+dz*.155*a.foot+dx*.152,p.z-dx*.155*a.foot+dz*.152];
  }
  a.turn=damp(a.turn,running?clamp(delta/dt*.124,-1,1):0,14,dt);
  a.brace=running?cue(0,.026,.067,.154,a.turnT):0;
  let gap=0, dropping=false;
  if(land&&p.speed>.29){
    for(const side of [-1,1]){
      const span=id==='ramas'?2.31:.91;
      const x=p.x+dx*.28+dz*side*span,z=p.z+dz*.28-dx*side*span;
      if(w.hAt(x,z)<p.y-.65)gap++;
    }
    const x=p.x+dx*1.72,z=p.z+dz*1.72;
    dropping=w.hAt(x,z)<p.y-1.08;
  }
  a.balance=damp(a.balance,gap===2?1:gap?.54:0,9,dt);
  a.run=running?a.run+dt:Math.max(0,a.run-2*dt);
  if(a.run>3.74&&a.capT>5&&!gap){a.capT=0;a.run=0;}
  a.wind=damp(a.wind,Math.max(dropping&&running?1:0,p.upwind||0),10,dt);
  a.fix=cue(.09,.23,.46,.74,a.capT)*p.stride;
  a.slip=cue(0,.14,.245,.35,a.capT)*p.stride;
  a.flick=cue(.21,.32,.38,.55,a.capT)*p.stride;
  let threat=0,curious=0,gaze=0,big=0,leader=0;
  // La hoja mira antes que su portador. Sólo señala objetos ya visibles.
  for(const e of g.ents){
    if(e.dead||e.hidden||e.peace)continue;
    const x=e.x-p.x,z=e.z-p.z,dist=hypot(x,z);
    if(dist>8||Math.abs(e.y-p.y)>3.6)continue;
    const front=(x*dx+z*dz)/Math.max(.01,dist);
    if(e.enemy&&!e.flee){
      if(e.bestiaryId==='boss')leader=1;
      if(e.boss)big=Math.max(big,smooth(-.11,.61,front));
      if(e.st!=='sleep'&&e.hittable&&front<-.24)threat=Math.max(threat,1-smooth(2,7,dist));
    }
    if(!e.opened&&e.canInteract&&(e.style||e.hid&&!g.save.flags['h_'+e.hid])){
      const v=smooth(.04,.71,front)*(1-smooth(2,6,dist));
      if(v>curious){curious=v;gaze=clamp((x*dz-z*dx)/Math.max(.1,dist)*1.6,-1,1);}
    }
  }
  if(leader&&!a.first){a.first=true;a.quiet=1.18;}
  a.quiet=Math.max(0,a.quiet-dt);
  a.still=damp(a.still,a.quiet>0?1:0,12,dt);
  const dark=id==='madriguera'||id==='musgal'||id==='raices';
  const low=g.save.hp<=2;
  for(const [k,v] of Object.entries({behind:threat,curious,gaze,cold:+dark,
    worry:big,guard:dark||id==='tocon'?1:0,scarce:+low})){
    a[k]=damp(a[k],v,k==='behind'?13:6,dt);
  }
  if(p.lastContact!=null&&p.lastContact>=0)a.spent=true;
  const since=g.time-(p.lastContact??-50);
  a.rest=a.spent&&land&&!threat&&!p.lock?cue(.55,.93,1.56,2.4,since):0;
}
export function grip(p,a,T){
  const pause=a.still,breath=sin(T*4)*(1-pause);
  const back=a.behind,find=a.curious*(1-back);
  const care=a.guard*(1-find)*(1-back);
  const run=p.stride*(1-find);
  const lean=a.scarce+.52*care;
  return {
    hand:[.422+.11*find+.045*back,.443+.126*find+.12*care+.114*back+.02*breath-.091*a.scarce,
      .164+.191*find+.126*care-.34*back-.22*run],
    vector:[.36+.45*find*a.gaze-.24*care,.97-.31*back-.19*run-.198*lean,
      -.238+.87*find+.22*care-.92*back-.95*run-.24*lean+.062*breath],
    size:1+.105*find-.17*a.scarce
  };
}
export function flex(g,p,a,glide){
  const t=g.time,elapsed=t-(p.lastContact??-8),k=a||{};
  const swing=p.state==='attack'?(p.combo===1?-1:1):0;
  const flick=Math.exp(-9*elapsed)*Math.cos(29*elapsed);
  const cold=k.cold||0,low=k.scarce||0,wind=p.stride||0;
  const flutter=(g.opts.still?.024:.095+.12*wind+.123*cold)*(1-(k.still||0));
  const bow=glide?.12+.037*sin(t*9):.061*sin(t*4.3)*(1-(k.still||0))-.168*wind
    -.152*low-.16*cold+.095*(k.curious||0)+.27*swing*flick;
  return [bow,glide?.37:-.46*cold-.29*low+.27*swing*flick,Math.max(.001,flutter)];
}

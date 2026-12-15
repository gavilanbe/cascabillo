// Movimiento secundario del dúo. No modifica la orientación, la posición ni
// el estado de combate del jugador. Los tiempos avanzan con la simulación.
import { M4, smooth, clamp, damp, angDiff, lerp } from '../engine/math.js';
const {sin,cos,PI}=Math;
const cue=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
const danger=(g,p)=>g.ents.some(e=>e.enemy&&!e.peace&&!e.dead&&e.st!=='sleep'&&Math.abs(e.y-p.y)<3&&Math.hypot(e.x-p.x,e.z-p.z)<10);
export function mood(g,dt){
  const p=g.player,w=g.world,id=w.def.id;
  const a=p.acting||(p.acting={rest:0,turn:0,near:0,edge:0,fall:9,dry:9,stop:9,skid:0,
    cover:0,shiver:0,rain:0,speed:0,vy:0,water:false});
  if(g.state!=='play'||g.epilogue||g.study||p.busy||p.pose||g.ui.dialog){
    p.acting=null;return;
  }
  if(p.wonDuel&&!g.cam.cine&&!p.frozen){p.wonDuel=false;p.victory=g.time;}
  const grounded=p.onGround&&!p.swim, free=p.state==='idle'&&!p.lock&&!g.race&&!g.trial&&(p.pushing||0)<.1;
  const quiet=grounded&&free&&p.speed<.25&&!g.near;
  a.fall+=dt;a.dry+=dt;a.stop+=dt;
  if(p.swim)a.water=true;
  if(grounded&&a.water){a.water=false;a.dry=0;}
  if(grounded&&a.vy < -8.7 && p.state==='idle'){
    a.fall=0;a.strength=clamp(-a.vy/13,.48,1);
  }
  a.vy=p.vy;
  if(a.speed>4.5)a.skid=.2;
  else if(a.skid>0){
    a.skid-=dt;
    if(free&&grounded&&p.speed<1.6){a.stop=0;a.skid=0;}
  }
  a.speed=p.speed;
  let cliff=false;
  if(quiet){
    const x=p.x+sin(p.yaw)*.94,z=p.z+cos(p.yaw)*.94;
    const floor=w.hAt(x,z);
    cliff=!w.isWall(x,z)&&Math.max(floor,w.waterAt(x,z))<p.y-1.22;
  }
  a.edge=damp(a.edge,cliff?1:0,cliff?6:14,dt);
  const wet=id==='charca'||id==='musgal'||id==='arroyo';
  const weather=wet?cue(0,2,10,13,(g.time+(id==='musgal'?8:2))%34):0;
  let exposure=1;
  for (const arch of w.tunnels) {
    const dx=p.x-arch.x, dz=p.z-arch.z;
    const side=Math.abs(dx*arch.cd - dz*arch.sd) - arch.rad;
    const end=Math.abs(dx*arch.sd + dz*arch.cd) - arch.len*.5;
    exposure *= smooth(-.3,1.3,Math.max(side,end,p.y-arch.y-arch.rad));
  }
  a.rain=weather*exposure;
  const calm=!(g.echo&&g.echo.t<2.77)&&quiet&&!cliff&&a.fall>1&&a.dry>1&&!danger(g,p);
  const prev=a.rest;
  a.rest=calm?a.rest+dt:0;
  const t=a.rest%28,old=prev%28;
  if(g.save.flags.leafSpent&&a.rest>=6.28&&prev<6.28){
    g.save.flags.leafSpent=0;g.sfx('brush');g.sfx('reply');
    uiRest(g);
  }
  if(t<.25)a.nursing=false;
  a.tend=g.save.flags.leafSpent||a.nursing?cue(3.88,4.87,6.17,6.5,t):0;
  a.shield=cue(0,.082,.48,.91,g.time-p.shelter);
  a.loss=cue(0,.24,1.51,2.38,g.time-p.mourning);
  a.proud=cue(.2,.52,1.45,2.28,g.time-p.victory);
  a.inspect=pairedCheck(g,id)?cue(.34,.61,1.24,1.77,a.rest):0;
  const yaw=Math.atan2(g.cam.eye[0]-p.x,g.cam.eye[2]-p.z);
  if(prev<2.2&&a.rest>=2.2)a.sign=angDiff(p.yaw,yaw)<0?-1:1;
  let delta=angDiff(p.yaw,yaw);
  if(Math.abs(delta)>2.7&&delta*a.sign<0)delta+=a.sign*PI*2;
  const pose=calm?smooth(2.2,3.15,a.rest):0;
  a.turn=damp(a.turn,(delta-.16)*pose,calm?8:24,dt);
  a.near=damp(a.near,calm&&g.cam.manual<=0?smooth(2.5,5,a.rest):0,calm?3:6,dt);
  a.shiver=damp(a.shiver,(id==='musgal'||id==='raices'||id==='madriguera')?cue(.5,1.3,3.9,4.7,a.rest):0,8,dt);
  const paired=!!g.save.flags.leaf&&!p.dropBlade&&!p.noBlade;
  a.cover=damp(a.cover,paired&&quiet&&a.dry>1&&t<9.5?a.rain:0,8,dt);
  if(grounded&&free){
    if(a.fall> .33&&a.fall-dt<=.33)g.sfx('hat');
    if(a.dry>.14&&a.dry<.68){
      if(a.dry-dt<=.14)g.sfx('drips');
      for(let k=0;k<2;k++){
        const s=k*PI+a.dry*16;
        g.fx.add('soft',{x:p.x+.3*sin(s),z:p.z+.3*cos(s),y:p.y+.7,vx:sin(s)*2.8,vz:cos(s)*2.8,
          vy:1.6+cos(a.dry*31),life:.46,grav:10,r:.45,g:.86,b:1,size:.058,spin:3});
      }
    }
  }
  if(paired&&calm){
    for(const beat of [16.03,16.58])if(t>=beat&&old<beat)g.sfx('hat');
    if(t>=18&&old<18)g.sfx('fold');
  }
}
export function duet(a,paired){
  const u=a.rest%28;
  const nap=cue(13.45,14.55,22.3,23.17,u);
  const touch=sin(PI*smooth(15.78,16.28,u))+sin(PI*smooth(16.33,16.83,u));
  return {u,nap,touch:paired?touch:0,quilt:cue(17.65,18.86,21.94,22.79,u),
    observe:cue(3.12,3.61,4.34,4.94,u),catchLeaf:cue(5.5,6.35,7.44,8.35,u),
    quarrel:paired?cue(9.42,10.05,11.8,12.42,u):0,stretch:cue(22.84,23.5,24.3,25.11,u),
    fix:cue(.12,.35,.55,.92,a.fall)*(a.strength||0),stumble:cue(.01,.12,.19,.49,a.stop),
    shake:cue(0,.15,.61,.89,a.dry),breath:sin(u*2.35)};
}
// La Marcescente se suelta de la mano al caer el sueño. Las dos llamadas
// aterrizan en la visera y la hoja se curva sobre las rodillas al rendirse.
export function leafAct(a,b,h,d,n,k){
  if(!b)return [h,d,n,k,1];
  const {u,touch,quilt,quarrel}=b;
  const nod=sin(13*u)*quarrel;
  const idle=clamp(a.rest*2,0,1);
  d=[d[0]+idle*.082*sin(4*u)+.18*nod,d[1],d[2]+idle*.07*cos(2.7*u)+.4*quarrel];
  const rain=a.cover;
  const fly=cue(14.55,15.46,22.54,23.24,u);
  let width=1;
  const mix=(v,w,k)=>v.map((q,i)=>lerp(q,w[i],k));
  if(a.shield>.001){
    h=mix(h,[.12,.29,.581],a.shield);d=mix(d,[-.16,1,.15],a.shield);
    n=mix(n,[0,0,1],a.shield);width+=1.38*a.shield;
  }else if(a.tend>.001){
    h=mix(h,[.38,.42,.504],a.tend);d=mix(d,[-.94,.26,0],a.tend);
    n=mix(n,[0,1,.51],a.tend);
  }else if(fly>.001){
    const give=cue(16.87,17.42,17.75,18.35,u);
    const grip=[.85-.18*give,1.24-.21*touch+.04*sin(u*6)+.14*give,.15];
    h=mix(h,mix(grip,[.56,.235+.017*b.breath,.456],quilt),fly);
    d=mix(d,[-1,-.12-.12*touch+.21*give,.05],fly);
    n=mix(n,[0,1-.29*quilt,.5+.37*quilt],fly);
    width+=.24*quilt; k=lerp(k,.97,fly);
  }else if(rain>.01){
    h=mix(h,[.44,1.29,.032],rain*.33);
    d=mix(d,[-1,.1+.052*sin(u*5),.03],rain);
    n=mix(n,[0,1,.08],rain);width+=rain*.87;k+=.065*rain;
  }
  return [h,d,n,k,width];
}
export function catchLeaf(g,base,b){
  if(!b||aTending(g)||b.u<4.64||b.u>8.66||g.player.acting.cover>.25)return;
  const t=b.u,fall=smooth(4.64,6.86,t),miss=smooth(6.88,8.66,t);
  const x=-.54+.62*sin(t*4.3)*(1-fall)-1.77*miss,y=2.58-1.78*fall+sin(miss*PI)*.57-.67*miss;
  const k=.247*(1-smooth(8.13,8.66,t))*smooth(4.64,5.08,t);
  g.r.draw(g.G.hero.blade,g.mats.blade,M4.mul(base,M4.trs(x,y,.38+miss*.19,t*3,.83*sin(t*5),t*3.1,k*1.48,k,k)),{tint:[1,.46,.21,1]});
}

function pairedCheck(g,id){return g.save.flags.leaf&&['madriguera','tocon','raices'].includes(id);}
function aTending(g){return g.player.acting?.tend>.01||g.player.acting?.nursing;}
function uiRest(g){
  g.player.acting.nursing=true;
  g.ui.aside={zone:g.world.def.id,t:0,text:'Ya está. ¿Ves? Apenas se nota el doblez.'};
}

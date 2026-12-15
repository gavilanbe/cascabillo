// Cada camino desemboca en el punto de guardado de siempre. La cámara
// normal sigue calculando colisiones durante el plano de descubrimiento.
import {smooth,lerp} from '../engine/math.js';
import {SONGS} from './music.js';
import {prepareCanopy} from './canopy.js';

// Retroceso, altura, desplazamiento lateral, profundidad, altura y lateral del punto de interés.
const views = {
  claro:      [2.4, 3.2,  .8, 13, 1.4,  .5],
  arroyo:     [1.9, 3.2, -.8, 11, 1.3, -.9],
  hondonada:  [2.2, 2.45, .2, 16, -.4,-2.4],
  helechal:   [2.6, 3.2, -.4, 12,  .45, 4.7],
  helechal_east:[3.9, 2.36, 0, 15, 1.2, 1.6],
  arroyo_south:[1.6, 2.93, -.28, 12, 1.5, .76],
  charca:     [2.3, 3.9,  .9, 13,  .4, 1.6],
  tocon:      [1.9, 2.9, -.3, 16, 2.7, -.1],
  madriguera: [2.5, 2.8, 1.1, 12, 1.7,  .8],
  ramas:      [2.6, 2.28, .2, 16, 1.4,-1.5],
  musgal:     [2.6, 2.78, .35, 14, 1.4, .4],
  raices:     [2.2, 2.9, -.6, 10, .36,  .2],
};
function vista(id, p, spawn) {
  const [back,h,side,d,y,x]=views[id+"_"+spawn] || views[id] || views.claro;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  return {eye:[p.x-s*back+c*side,p.y+h,p.z-c*back-s*side],
    target:[p.x+s*d+c*x,p.y+y,p.z+c*d-s*x],weight:1};
}

// Comprueba todo el tramo, también al entrar por rampas o bajo una raíz.
function approach(w,p,dx,dz) {
  for(let i=1;i<=6;i++){
    const x=p.x+dx*i/6,z=p.z+dz*i/6;
    if(w.blocked(x,z,p.y,p.r,{noDrop:true,noWater:true}) ||
       w.solids.some(q=>!q.off && Math.hypot(x-q.x,z-q.z)<p.r+q.r))return false;
  }
  return true;
}
function walk(p,x,z,stride) {
  p.walk+=Math.hypot(p.x-x,p.z-z)*Math.PI/.92;
  p.entryStride=stride;
  p.x=x;p.z=z;
}
export function* cross(g,id,spawn) {
  const {player:p,cam,ui}=g, first=!g.save.flags['v_'+id], quiet=g.opts.still;
  const close=quiet?.21:first?.41:.26, reveal=quiet?.26:first?.59:.34;
  const duration=first&&!quiet?1.39:reveal;
  const trip=g.passage={id,first,quiet,close,reveal,t:-close};
  ui.zoneT=9;
  if(!quiet){
    trip.art=prepareCanopy(id);
    g.sfx('throughLeaves');
  }
  const x=p.x,z=p.z,dx=Math.sin(p.yaw)*.58,dz=Math.cos(p.yaw)*.58;
  const continueWalk=!quiet&&p.state==='idle'&&p.onGround&&approach(g.world,p,dx,dz);
  let speed=1;
  function advance(){
    if(g.input.hit('action')||g.input.hit('jump'))speed=3.6;
    return g.rawDt*speed;
  }
  while(trip.t<0){
    trip.t=Math.min(0,trip.t+advance());
    const k=1+trip.t/close;
    if(continueWalk)walk(p,x+k*dx,z+k*dz,lerp(p.stride,.55,k));
    yield;
  }
  // Un fotograma entero bajo las hojas antes de construir el otro lado.
  g.loadZone(id,spawn);
  cam.manual=cam.kx=cam.kz=cam.shake=cam.fovK=cam.duel=cam.pair=0;
  cam.rec=null;
  p.entryStride=0;p.glide=false;
  g.audio.play(SONGS[g.world.def.song],.76,true);
  if(!quiet)g.sfx(trip.art.sound);
  g.saveGame();
  ui.showZone(g.world.def.name,trip);
  const a=p.x,b=p.z,s=Math.sin(p.yaw)*1.44,c=Math.cos(p.yaw)*1.44;
  const discover=first&&!quiet;
  if(discover)trip.vista=vista(id,p,spawn);
  const steps=discover&&approach(g.world,p,-s,-c);
  while(trip.t<duration){
    trip.t=Math.min(duration,trip.t+advance());
    const k=trip.t/duration;
    if(trip.vista)trip.vista.weight=1-smooth(.16,1,k);
    if(steps){
      const u=1-smooth(.17,.95,k);
      walk(p,a-s*u,b-c*u,.72*Math.sin(Math.PI*(1-u))**.5);
    }
    yield;
  }
  // El rótulo continúa donde llegó incluso si se adelantó la entrada.
  ui.zoneT=duration;
  ui.hud=0;
  p.frozen=false;p.entryStride=0;
  g.passage=null;
}

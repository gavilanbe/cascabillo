// En la portada se está sobre la misma rodaja de Encina durante todo el
// travelling. El pedestal no se inserta en las colisiones ni en la partida.
import { M4, TAU, lerp, smooth } from '../engine/math.js';
import { shade } from '../engine/mesh.js';
import { rng } from '../engine/tex.js';
import { splitCover } from './cover-layout.js';
import { Carving, cache } from './goldsmith.js';
import { sprig } from './stone.js';
import { mushroom } from './habitats.js';
const {sin,cos,PI}=Math;
export const lift=.82;

export function titleCamera(g){
  const u=g.shotT,p=g.player,menu=g.ui.logoUp;
  const aspect=g.r.iw/g.r.ih,s=2*Math.tan(g.cam.fov/2);
  const split=+splitCover(aspect),move=g.opts.still?0:1;
  const sway=move*sin(.243*u),approach=move*(1-smooth(0,3.55,u));
  const anchor=.475+Math.min(.298,.524/aspect)*split;
  const aim=Math.atan((anchor-.5)*aspect*s);
  const turn=-.216+.12*sway-.051*menu+.393*approach;
  const depth=lerp(Math.max(4.65,2.1/aspect)+menu*1.72,Math.max(3.35,5.63/aspect)+.46*menu,split)+.064*sway+1.35*approach;
  const dist=depth/cos(aim),up=.91+.66*approach+.066*sway;
  const foot=lerp(.77-.175*menu,.814+.019*menu,split);
  const tilt=Math.atan((foot-.5)*s)-Math.atan(up/depth);
  const e=[p.x+dist*sin(turn),p.y+lift+up,p.z-dist*cos(turn)];
  const target=[e[0]+depth*sin(aim-turn),e[1]+depth*Math.tan(tilt),e[2]+depth*cos(aim-turn)];
  g.cam.cine={e,t:target};
  g.cover=[depth,aspect,anchor,split];
  p.yaw=PI-turn-.253+.117*move*sin(u*.77)+.406*approach;
}

function pedestal(){
  const m=new Carving(),rand=rng(7742),count=22;
  const R=Array.from({length:count},()=>1.188+.094*rand());
  m.lathe([[.5,-1.23],[1.23,-1.08],[1.05,-.51],[1.09,-.23],[1.104,-.067],[1.08,.003],[1.01,.021]],count,{
    warp:(x,y,z,t,a)=>{
      const r=R[Math.round(a*count/TAU)%count];
      return [x*r,y+.011*sin(4*a),z*r*.9];
    },uRep:4,vRep:.83,color:(x,y,z,t,a)=>shade(.17+.49*t+.137*cos(a*7))
  });
  return m;
}
function edge(){
  const m=new Carving();
  m.disc(1.31,.019,22,{color:(x,z)=>shade(.87-.4*Math.hypot(x,z))});
  return m;
}
function garden(g){
  const parts={plain:new Carving(),lantern:new Carving(),herb:new Carving()};
  const {plain,lantern,herb}=parts;
  const rand=rng(688);
  for(let i=0;i<51;i++){
    const a=TAU*(i+rand()*.65)/51,dx=sin(a),dz=cos(a);
    const r=1.167-.17*rand(),x=dx*r,z=dz*r;
    const h=(.19+.23*rand())*smooth(-1,.03,dz);
    plain.bead(i%3?0x51752c:0x728a32,x,0,z,.192+.092*rand(),.05+h*.12,.167,a,0,0,3);
    if(h<.085)continue;
    sprig(herb,x,.071,z,h,rand,i%4===0,6);
    if(i%5===3){
      const X=x-dz*.096,Y=h+.059;
      plain.wire(0x799439,.01,[[x,.02,z],[x,Y*.56,z],[X,Y,z]],.005,4);
      for(let j=0;j<7;j++){
        const d=TAU*j/7;
        plain.leaf(0xffedc2,[X,Y,z],[d,1.23,0],.118,.032,0xf4b94f,.065);
      }
      lantern.bead(0xffad25,X,Y+.016,z,.036,.027,.039,0,0,0,3);
    }
  }
  for(const [x,z,r] of [[.98,-.31,.351],[.86,-.52,.23],[-.823,-.657,.24],[-1.11,.16,.422]]){
    mushroom(plain,lantern,x,.043,z,r,false,rand);
  }
  return Object.entries(parts).map(([key,m])=>[key,m.build(g.r)]);
}
export function ledge(g){
  const p=g.player,r=g.r,m=g.mats;
  const base=M4.trs(p.x,p.y+lift-.022,p.z);
  r.draw(cache(g,'coverTree',pedestal),m.bark,base);
  r.draw(cache(g,'coverCut',edge),m.rings,base);
  g.G.dais??=garden(g);
  for(const [key,mesh] of g.G.dais)r.draw(mesh,m[key],base);
}

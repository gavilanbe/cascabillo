// Baldosas de pigmento. El grano, las lascas y las pinceladas se hornean
// al arrancar. La luz y los bordes de los caminos se calculan al dibujar.
import { fbm, vnoise, worley, hex, mix3, mul3, smooth, clamp } from '../engine/tex.js';
const {sin,abs,hypot,PI}=Math;
const dye=(a,b,f)=>mix3(hex(a),hex(b),clamp(f,0,1));
const stroke=(v,lo,hi)=>smooth(hi,lo,abs(v));
const wrap=v=>v-Math.floor(v);

// Tres grosores de brocha. Los toques claros sólo cubren uno de los
// dos lados de cada marca, como hojas caídas sobre las manchas de hierba.
function sward(u,v,shade){
  const n=fbm(u,v,19,4,4,3), wind=vnoise(u,v,5,4,21);
  const a=u+.043*wind+.014*sin(PI*v*6), b=v+.067*n;
  const blades=worley(a,b,24,17,34);
  const broad=vnoise(a,b,11,14,331);
  const h=smooth(.14,.78,n*.62+.23*wind+.15*broad);
  const base=shade?dye(0x13433c,0x538947,h):dye(0x256246,0xa9bb41,h);
  const tip=stroke(blades.ox+blades.oy*.58,.017,.127)*stroke(blades.oy,0,.47);
  const k=.894+.124*blades.id+.15*smooth(.42,.58,broad);
  return mix3(mul3(base,k),hex(shade?0x8bc441:0xd9df5b),tip*(.08+.39*blades.id));
}
function cushion(u,v){
  const n=fbm(u,v,377,5,5,3);
  const t=worley(u+.038*n,v-.036*n,14,11,17);
  let c=dye(0x154033,0x69923a,.7*n+.54*smooth(.53,.19,t.d1)-.15*t.oy);
  const d=worley(u,v,34,41);
  return mix3(c,hex(0xb9c343),smooth(.55,.13,d.d1)*smooth(.14,.79,n)*.65);
}
function grit(u,v,cave){
  const n=fbm(u,v,343,4,5,3),j=vnoise(u,v,13,16,39);
  const a=u+.049*n,b=v+.012*j;
  const grain=worley(a,b,15,381,22);
  const tone=n*.66+j*.17+grain.id*.17;
  let c=cave?dye(0x49302e,0x917455,tone):dye(0x8d4936,0xf2bc68,tone);
  // Tierra apisonada. Filetes de arcilla y pequeños cantos con una cara al sol.
  const seam=stroke(n+j*.099-.47,.005,.027)*smooth(.38,.77,j);
  c=mul3(c,1-seam*.27-.121*stroke(grain.d2-grain.d1,.01,.095));
  const fleck=smooth(.538,.85,grain.id);
  const d=Math.max(abs(grain.ox+.37*grain.oy),abs(grain.oy)*1.1,abs(grain.ox-grain.oy)*.65);
  c=mix3(c,hex(0x412c27),fleck*.69*smooth(.294,.112,d));
  return mix3(c,cave?hex(0xc1ab84):hex(0xffde96),fleck*.73*smooth(.244,.099,d)*smooth(.09,-.02,grain.oy));
}
function shale(u,v){
  const n=fbm(u,v,151,5,5,3),h=fbm(u,v,281,3,7,3);
  const a=u+.056*h,b=v+.079*n+.041*sin(u*PI*2);
  const seams=worley(a,b,4,315,7);
  const e=seams.d2-seams.d1;
  let c=dye(0x495160,0xa9aaa0,.32*seams.id+.53*h+.32*n-.13*seams.oy);
  const crack=stroke(e,.008,.075)*smooth(.34,.54,n);
  const lip=stroke(e-.093,0,.071)*smooth(.32,.54,n)*smooth(.05,-.33,seams.oy);
  const band=wrap(v*13+2.42*n+.34*h);
  const seam=stroke(band-.46,0,.129)*smooth(.42,.68,h);
  c=mul3(c,.93+.17*vnoise(a,b,11,32,115)-.53*crack+.26*lip-.207*seam);
  const thread=stroke(band-.296,.006,.081)*smooth(.5,.71,h);
  return mix3(c,hex(0xf3dba4),thread*.58);
}
function timber(u,v){
  const w=vnoise(u,v,3,3,811),cloud=fbm(u,v,721,3,7,3);
  const knot=worley(u,v,2,94,4);
  const k=hypot(knot.ox,knot.oy);
  const arch=knot.oy*smooth(.47,.0,k);
  const t=v*13+1.42*w+.72*cloud-12*arch;
  const band=wrap(t), hair=wrap(t*3+cloud*2);
  let c=dye(0x663425,0xc58245,.28*w+.54*cloud+.23*band);
  const amber=stroke(band-.84,.003,.079)*smooth(.45,.74,cloud);
  const grain=stroke(hair-.31,0,.124)*smooth(.26,.64,w);
  c=mul3(c,1-.225*stroke(band-.16,0,.16)-.16*grain-.42*smooth(.13,.01,k));
  return mix3(c,hex(0xffc767),amber*.66);
}
export function endGrain(u,v){
  const x=u-.48,z=v-.53,d=hypot(x,z);
  const a=Math.atan2(z,x)/(2*PI)+.5;
  const n=fbm(u,v,607,7,7,3), w=vnoise(a,d,9,6,808);
  const p=d*(31+3*n)+.395*w;
  const g=wrap(p), relief=stroke(g-.19,0,.14);
  const knot=wrap(11*a+.09*w+.08*n);
  const split=stroke(knot-.5,0,.027)*smooth(.05,.45,d)*smooth(.61,.13,w);
  const k=.12+.34*n+.41*smooth(.07,.82,g)+.13*sin(42*d);
  const c=dye(0x925323,0xfad389,k);
  return mul3(c,1-.18*relief+.16*stroke(g-.74,.0,.13)-.71*split-.37*smooth(.45,.5,d));
}
export function soilTextures(mk){
  mk('sole',48,64,(u,v)=>{
    const x=(u-.5)*2,z=(v-.5)*2;
    const d=Math.min(hypot(x/.64,(z-.278)/.53),hypot(x/.50,(z+.432)/.32));
    const wear=1-.43*stroke(z-.31+.18*abs(x),.008,.076);
    return [1,1,1,wear*smooth(1.09,.69,d)*(.74+.26*vnoise(u,v,9,12,105))];
  },{repeat:false},2);
  const tile=(key,f)=>mk(key,160,160,f,{},1);
  tile('grass',(u,v)=>sward(u,v,false));
  tile('mossFloor',(u,v)=>sward(u,v,true));
  tile('moss',cushion);
  tile('rock',shale);
  tile('dirt',(u,v)=>grit(u,v,false));
  tile('burrowFloor',(u,v)=>grit(u,v,true));
  tile('woodFloor',timber);
}

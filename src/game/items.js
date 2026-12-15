// Una silueta y un material por recurso. La misma pieza se usa en el campo,
// en las manos de Cascabillo, en el tenderete y en el cuaderno.
import { TAU, clamp, lerp } from '../engine/math.js';
import { Carving, cache, line, rgb, T, mul, pair, brass, sun, ivory, snow, soil, mint } from './goldsmith.js';
const {PI,sin,cos,abs}=Math;
const world=g=>(mesh,mat,M,opt)=>g.r.draw(mesh,mat,M,opt);
const paint=(a,b,f,k=1)=>rgb(a).map((v,i)=>i===3?1:k*lerp(v,rgb(b)[i],clamp(f,0,1)));
const jam=0x990c39;
function berry(fill){
  // Dos lóbulos, punta de corazón y una línea horizontal de savia para media vida.
  const b=new Carving(),n=28;
  for(let i=0;i<=14;i++){
    const u=i*PI/14,k=sin(u);
    for(let j=0;j<=n;j++){
      const a=TAU*j/n,x=.281*k*sin(a)**3;
      const y=.019+.0178*k*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
      const z=.181*cos(u),empty=fill===0||(fill===.5&&y>.002);
      const color=empty?paint(0x281a30,0x704032,.6+y):paint(jam,0xff4630,.79+y*1.52-x*.59,1.046-.31*k**6);
      b.v(x,y,z,i/14,j/n,sin(a)*k,cos(a)*k,cos(u),color);
      if(i&&j){const q=i*(n+1)+j;b.quadI(q-n-2,q-n-1,q,q-1);}
    }
  }
  for(const s of pair){
    const f=T(0,0,0,s===1?0:PI),a=new Carving();
    if(fill===1){
      a.bead(snow,-.125,.139,.149,.061,.031,.018,0,0,.55)
       .bead(0xffc4a4,-.203,.082,.113,.017)
       .star(ivory,.131,.035,.157,.045)
       .wire(0xffac57,.012,[[.048,-.163,.101],[.114,-.106,.13],[.177,-.058,.132]],.005);
    }else if(fill>0)a.wire(0xffb051,.014,line(12,t=>[(t-.5)*.479,-.007,.181*Math.sqrt(1-(t-.5)**2*3.1)]),.012);
    b.add(a,f);
  }
  return b;
}
function calyx(){
  const m=new Carving().wire(0x7e4521,.026,[[0,.105,0],[-.018,.26,.004],[.024,.354,.01],[.011,.465,0]],.018);
  m.leaf(0x8cce26,[0,.233,-.034],[.31,0,-1.02],.249,.083)
   .leaf(0x3e9c39,[0,.225,-.021],[-.09,0,1.06],.185,.071,0xcae44f)
   .bead(sun,0,.221,0,.067,.039,.065);
  return m;
}
export function sap(g,M,o={},draw=world(g)){
  const f=o.fill??1;
  draw(cache(g,'sap'+f,()=>berry(f)),g.mats.painted,M,o.tint?{tint:o.tint}:null);
  draw(cache(g,'sprig',calyx),g.mats.painted,M,f?null:{tint:[.58,.59,.56,1]});
}
export function glass(big){
  const m=new Carving();
  m.turn((x,y,z,t,a,nx,ny)=>paint(big?0x1833a8:0x03498d,big?0x53cafa:0x3df8ed,.47+ny*.334-x*1.57+.39*cos(9*t),1.013+.16*sin(a*3+4*t)),
    [[.001,-.153],[.084,-.139],[.143,-.096],[.169,-.045],[.172,-.014],[.153,.047],[.108,.109],[.056,.171],[.018,.237],[.001,.26]],18,
    {warp:(x,y,z)=>[x+.026*Math.max(0,y*5)**2,y,z]});
  for(const s of pair){
    const q=new Carving();
    q.wire(0xbafff7,.013,line(8,t=>[.145*sin(t*1.61-.75),-.103-.018*cos(t*PI),.134*cos(t*1.61-.75)]),.007)
     .bead(snow,-.078,.054,.126,.024,.058,.018,-.53,0,-.52)
     .bead(0xd0ffff,-.107,-.015,.139,.012)
     .star(snow,.061,-.036,.163,.039);
    m.add(q,T(0,0,0,s===1?0:PI));
  }
  if(big){
    m.hoop(0x47e9e9,.012,-.083,.174);
    for(let i=0;i<4;i++){
      const a=TAU*i/4;
      m.bead(mint,.205*sin(a),-.069,.205*cos(a),.039).bead(snow,.209*sin(a),-.046,.209*cos(a)+.022,.013);
    }
  }
  return m;
}
export function dew(g,M,o={},draw=world(g)){
  const big=!!o.big;
  draw(cache(g,big?'crownDrop':'drop',()=>glass(big)),g.mats.painted,M);
}
// El piñón conserva la escama del pino y una lámina dorada con su nervadura.
function kernel(){
  const b=new Carving();
  b.turn((x,y,z,t,a,nx,ny)=>paint(0xb94a0a,0xffdf39,.26+.61*abs(cos(3*a+.54))+.22*ny+.46*t),
    [[.002,-.37],[.061,-.324],[.123,-.234],[.197,-.037],[.193,.104],[.16,.206],[.086,.278],[.001,.31]],16,{squashZ:.78});
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    const m=new Carving().wire(i%2?0xa64c15:ivory,.011,[[0,-.343,.034],[0,-.227,.109],[0,-.034,.159],[0,.105,.154],[0,.199,.127]],.006);
    m.leaf(i%2?0x743420:0xaa5021,[0,.264,.063],[0,2.52,0],.18,.07,sun,.107);
    b.add(m,T(0,0,0,a,0,0,1,1,a%PI===0?1:1.04));
  }
  b.hoop(sun,.022,.206,.163,.139).bead(brass,0,.263,0,.119,.078,.11);
  for(const s of pair){
    const f=new Carving().bead(0xa0371b,0,.011,.158,.08,.102,.017)
     .star(0xfff3a5,0,.011,.175,.094).bead(snow,-.099,-.064,.135,.021,.047,.012,-.5,0,.28);
    b.add(f,T(0,0,0,s===1?0:PI));
  }
  b.leaf(0xffbd30,[0,.263,0],[.13,0,-.86],.342,.105,snow)
   .leaf(0x22876d,[.014,.269,0],[-.2,0,.66],.167,.078);
  return b;
}
export function pine(g,M,o={},draw=world(g)){
  draw(cache(g,'kernel',kernel),g.mats.painted,M,o.tint?{tint:o.tint}:null);
}
function resin(){
  const b=new Carving();
  b.turn((x,y,z,t,a,nx,ny)=>paint(0xb93a0a,0xffc22e,.26+ny*.27+.33*abs(sin(a*3+1.12))+.3*sin(t*PI)),
    [[.002,-.434],[.168,-.37],[.269,-.18],[.266,-.02],[.178,.162],[.086,.314],[.028,.418]],12);
  for(const s of pair){
    const f=new Carving();
    f.bead(0xffad22,0,-.091,.23,.186,.21,.062).bead(0xffde55,0,-.104,.253,.157,.165,.049);
    // Dentro de la resina, un brote de la Encina.
    f.wire(0x88341e,.018,[[0,-.22,.296],[-.017,-.12,.305],[.014,-.012,.302]],.01);
    f.leaf(0xb23b0d,[0,-.106,.306],[0,0,-.88],.139,.046)
     .leaf(0x85341c,[-.011,-.153,.309],[0,0,1.12],.132,.042);
    f.wire(ivory,.012,[[0,-.427,.02],[.177,-.366,.05],[.265,-.19,.084],[.262,-.013,.074],[.172,.182,.058],[.059,.341,.043]],.006);
    f.bead(snow,-.128,.065,.187,.041,.09,.019,-.42,0,-.44).bead(snow,-.174,-.049,.212,.017);
    b.add(f,T(0,0,0,s===1?0:PI));
  }
  b.turn(soil,[[.083,.3],[.112,.377],[.04,.446],[.001,.452]],12)
   .hoop(sun,.017,.333,.097).loop(brass,.027,0,.473,0,.069,.089);
  for(let i=0;i<5;i++)b.leaf(i%2?brass:sun,[0,.383,.01],[TAU*i/5,2.412,0],.151,.053);
  return b;
}
export function amber(g,M,o={},draw=world(g)){
  draw(cache(g,'amber',resin),g.mats.painted,M,o.tint?{tint:o.tint}:null);
  if(!o.still)for(let k=0;k<3;k++){
    const a=g.time*1.84+k*TAU/3,r=.391+.042*sin(g.time*3+k);
    draw(cache(g,'mote',()=>new Carving().bead(ivory,0,0,0,.025,.048,.025)),g.mats.lantern,
      mul(M,T(sin(a)*r,.167*sin(a*1.5+k),cos(a)*r,a,0,.443)));
  }
}
function ward(){
  const b=new Carving().loop(0x9b491f,.049,0,.226,0,.156,.162).loop(sun,.031,0,.226,.026,.153,.161)
    .wire(brass,.041,[[0,.082,0],[0,-.38,0]]).wire(ivory,.012,[[-.018,.063,.034],[-.018,-.354,.034]]);
  for(const y of [.018,-.069,-.368])b.hoop(sun,.014,y,.049);
  for(const y of [-.204,-.316]){
    b.wire(sun,.036,[[0,y,0],[.126,y,0],[.126,y-.049,0]]);
  }
  for(const s of pair)b.leaf(0x219c93,[0,.297,0],[0,0,-s*.908],.232,.057);
  b.bead(brass,0,.221,0,.092,.115,.069).bead(0x1de1bb,0,.225,0,.066,.085,.081)
    .bead(snow,-.022,.249,.077,.018);
  return b;
}
export const wardMesh=g=>cache(g,'resinKey',ward);
export function key(g,M,o={},draw=world(g)){draw(wardMesh(g),g.mats.painted,M);}
export const ITEMS={sap,amber,pine,dew,key};

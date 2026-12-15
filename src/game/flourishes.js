import { M4, TAU, clamp, smooth } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { hex } from '../engine/tex.js';
const {sin,cos,PI}=Math;
const memo=(g,k,b)=>{const a=g.G.trim||(g.G.trim={});return a[k]||(a[k]=b().build(g.r));};
const paint=c=>[...hex(c),1];
function oval(b,c,x,y,z,w,h,d,u=0,v=0,t=0){
  b.add(new MB().lathe(sph(1,1,6),10,{color:()=>paint(c)}),M4.trs(x,y,z,u,v,t,w,h,d));
}
// Dos crías se pasan una baya. Siguen el arco con la mirada y se esconden
// bajo sus sombreros cuando alguien pasa rodando.
function child(id){
  const m=new MB(),brown=0x472036,hat=id?0xd34522:0x107470;
  oval(m,brown,0,.196,0,.158,.185,.165);
  oval(m,0xffcb6d,0,.278,.047,.19,.162,.178);
  for(const d of [-1,1]){
    oval(m,brown,d*.087,.295,.185,.047,.069,.052);
    oval(m,0xfff9d1,d*.087,.324,.229,.015,.017,.013);
    oval(m,0xef784a,d*.123,.247,.165,.044,.022,.031);
    oval(m,brown,d*.09,.042,.026,.057,.044,.088);
  }
  oval(m,hat,0,.39,0,.276,.098,.267);
  oval(m,hat,-.029,.469,0,.205,.157,.194,0,0,.28);
  for(let i=0;i<8;i++){const a=i*.785;oval(m,0xffeda1,.179*cos(a)-.02,.504,.17*sin(a),.035,.035,.035);}
  return m;
}
function residents(g){
  const id=g.world.def.id;
  if(g.state!=='play'||g.epilogue||g.story.proOn||!['claro','hondonada','charca'].includes(id))return;
  const [x,z]=id==='claro'?[17.59,14.4]:id==='charca'?[44,38.2]:[49,16.9];
  const p=g.player,d=Math.hypot(p.x-x,p.z-z),t=g.time;
  if(d>22)return;
  const u=(t/1.35)%2,v=u%1,f=Math.floor(u),h=4*v*(1-v);
  const wary=1-smooth(1.46,2.52,d),panic=g.world.panic||0;
  if(!g.ui.pause)g.world.panic=Math.max(panic-g.dt*1.4,wary*(p.state==='ball'||p.state==='roll'||p.state==='attack'?1:0));
  const X=x+1.12*(f?-1:1)*(2*v-1),y=g.world.hAt(x,z)+.313+h*.97;
  const k=1-smooth(.09,.5,panic);
  if(k>.01)g.r.draw(memo(g,'berry',()=>{const b=new MB();oval(b,0xf0342a,0,0,0,.115,.124,.115);oval(b,0x68ab53,0,.116,0,.115,.044,.062);return b;}),g.mats.enamel,M4.trs(X,y,z,t*4,t*3,0,k));
  for(let i=0;i<2;i++){
    const sign=i?1:-1, xx=x+sign*1.21,Y=g.world.hAt(xx,z),a=Math.atan2(p.x-xx,p.z-z);
    const turn=Math.atan2(-sign*(1-wary)+wary*sin(a),.31*(1-wary)+wary*cos(a));
    const jump=Math.max(0,1-Math.abs(u-(i?1:Math.round(u*.5)*2))*4.8);
    const M=M4.trs(xx,Y+.164*jump*k,z,turn,-.246*h*k,.15*jump*sign+.05*sin(t*4+i),1+panic*.29,1+.067*sin(t*5+i)-.73*panic,1);
    g.r.draw(memo(g,'child'+i,()=>child(i)),g.mats.plainLit,M);
    for(const s of [-1,1]){
      const arm=M4.mul(M,M4.trs(s*.175,.135+.22*jump+.16*wary*(1+sin(t*12+i))*Number(s===sign),.127));
      g.r.draw(memo(g,'paw',()=>{const b=new MB();oval(b,0xffba57,0,0,0,.055,.056,.055);return b;}),g.mats.plainLit,arm);
    }
    g.shadow(xx,z,.275,Y);
  }
}
function streak(){
  const b=new MB();
  for(let i=0;i<=22;i++){
    const t=i/22,a=t*2.76,w=.04*sin(t*PI);
    for(const s of [-1,1])b.v(sin(a)*(1+s*w),s*w*.49+.064*t,cos(a)*(1+s*w),t,0,0,1,0,[.61,.55,.49,1]);
    if(i)b.quadI(2*i-2,2*i-1,2*i+1,2*i);
  }
  return b;
}
export function accent(g,x,y,z,kind){
  const marks=g.world.accents||(g.world.accents=[]);
  if(marks.length<12)marks.push({x,y,z,kind,start:g.time});
}
function lines(g,x,y,z,kind,u){
  const gust=kind==='gust',hat=kind==='hat',turn=kind==='spin',tint=hat?[.52,1,1,.87]:[1,.822,.31,.89];
  const a=1-smooth(.27,1,u);
  if(gust||turn){
    const R=(gust?3.7:1.75)*(.38+.81*Math.sqrt(u));
    for(let i=0;i<4;i++){
      const d=R*(1-i*.11);
      g.r.draw(memo(g,'brushstroke',streak),g.mats.streak,M4.trs(x,y+i*.065+.13*sin(u*PI),z,1.57*i-u*3.47,.05*sin(i),.08,d,d,d),{tint:[1,.92,.6,.81*a]});
    }
  }else{
    const yaw=Math.atan2(g.cam.eye[0]-x,g.cam.eye[2]-z),r=(.23+.6*u)*(hat?1.38:.97);
    for(let i=0;i<7;i++){
      const A=TAU*i/7+.32*u,rr=r*(1+.2*sin(i*7)),sz=.64*a;
      const origin=M4.trs(x,y,z,yaw,0,A);
      const M=M4.mul(origin,M4.trs(0,rr,.037,0,0,.079,sz*(i%2?.035:.052),sz*(i%2?.22:.35),.021*sz));
      g.r.draw(memo(g,'mark',()=>new MB().lathe([[.005,-1],[1,.14],[.005,1]],5)),g.mats.lantern,M,{tint});
    }
  }
}
export function flourishes(g){
  residents(g);
  const marks=g.world.accents;
  if(!marks)return;
  for(let i=marks.length-1;i>=0;i--){
    const {x,y,z,kind,start}=marks[i],u=(g.time-start)/(kind==='gust'?.43:kind==='spin'?.32:.227);
    if(u>=1){marks.splice(i,1);continue;}
    lines(g,x,y,z,kind,u);
  }
}

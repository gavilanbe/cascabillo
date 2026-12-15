// Reparto del prólogo. El suelo del plató es el camino del Claro.
// El eje +X apunta a la izquierda de la pantalla en el contraplano del árbol.
import { M4, TAU, lerp, smooth } from '../engine/math.js';
import { Carving, cache, line, T, mul, rgb } from './goldsmith.js';
import { drawBird } from './birds.js';
import { drawWeevil } from './chars.js';
import { rng } from '../engine/tex.js';

const {sin,cos,PI,abs,max,min}=Math;
export const X=24,Z=28.2;
export const world=(g,x,y,z)=>[X+x,g.world.hAt(X,Z)+y,Z+z];
const place=(g,x,y,z,...pose)=>T(...world(g,x,y,z),...pose);
const shadow=(g,x,z,r)=>g.shadow(X+x,Z+z,r,g.world.hAt(X,Z));
const pulse=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
const arc=(t,a,b)=>{const u=smooth(a,b,t);return 4*u*(1-u)};
const bark=0x552032,sun=0xffc15a;
const caps=[0xf2ba40,0xee6a34,0x98be53,0x58c4ae,0xf19483,0xeba044];

// La parte exterior y el interior tostado comparten el labio. El extremo
// inferior coincide con el origen incluso cuando la bellota se aplasta.
function shell(){
  const m=new Carving();
  m.turn(0xef913c,[[.001,0],[.082,.04],[.196,.13],[.274,.25],[.319,.404],[.316,.56],[.282,.672],[.241,.697]],22);
  m.turn(0xffcc79,[[.241,.697],[.193,.684],[.18,.647]],22);
  m.turn(0x612632,[[.18,.647],[.157,.531],[.115,.43],[.001,.4]],22);
  for(let i=0;i<17;i++){
    const a=TAU*i/17;
    m.wire(i%2?0xb75824:0xffba57,.009,[[.05*sin(a),.024,.05*cos(a)],[.197*sin(a),.133,.197*cos(a)],[.264*sin(a),.252,.264*cos(a)]],.002,4);
  }
  return m;
}
function ornament(id){
  const m=new Carving(),color=caps[id];
  const a=id%2?1:-1;
  m.leaf(0x74a844,[.034,.23,0],[0,-.18,.97*a],.323,.072,0xcde06b);
  m.leaf(color,[.048,.237,.01],[0,-.17,-.76*a],.229,.063);
  for(let j=0;j<(id%3)+1;j++)m.bead(color,.108*a+j*.072*a,.188,.186-j*.021,.053,.063,.048);
  return m;
}
function cap(g,M,id,tilt=0){
  const H=g.G.hero,m=g.mats;
  const L=mul(M,T(0,.656,0,0,.033,tilt,.793));
  const color=id%2?[1.02,.76,.62,1]:[.91,.93,.79,1];
  for(const a of [H.cap,H.scales])g.r.draw(a,m.cap,L,{tint:color});
  g.r.draw(cache(g,'bud'+id,()=>ornament(id)),m.plainLit,L);
}
function face(closed){
  const m=new Carving();
  for(const s of [-1,1]){
    if(closed)m.wire(0x341828,.011,[[s*.063,.434,.316],[s*.109,.413,.303],[s*.154,.433,.284]]);
    else{
      m.bead(0x341828,s*.112,.428,.297,.046,.069,.023,s*.316);
      m.bead(0xfff9cd,s*.112-.009,.456,.317,.014);
    }
    m.bead(0xed5e27,s*.19,.366,.247,.043,.017,.012,s*.64);
  }
  m.wire(bark,.013,[[-.052,.37,.31],[0,.352,.317],[.05,.37,.31]],.01);
  return m;
}
function seed(g,M,id,{smile=true,closed=false,tilt=0,empty=0,hat=true}={}){
  const tint=[1-.49*empty,1-.42*empty,1-.21*empty,1];
  g.r.draw(cache(g,'littleOak',shell),g.mats.plainLit,M,{tint});
  if(smile)g.r.draw(cache(g,closed?'littleNap':'littleSmile',()=>face(closed)),g.mats.plainLit,M);
  if(hat)cap(g,M,id,tilt);
}
const sisters=[[.05,-.18,.93,0],[1.27,.68,.81,.56],[-1.42,.51,1.04,.98],
  [-.52,1.65,.83,1.4],[2.53,-.42,.97,1.73],[-2.63,-.61,.87,2.1]];
export const arrivals=sisters.map(s=>s[3]+.82);

export function family(g,t){
  for(const [i,[x,z,s]] of sisters.entries()){
    const age=t-arrivals[i];
    if(age<-.81)continue;
    const h=age<0?8.7*age*age+.78*(-age):.19*arc(age,0,.31)+.046*arc(age,.31,.49);
    const squash=age<0?1.06:1-.23*cos(age*22)*Math.exp(-age*7);
    const wobble=age<0?age*4.74:.24*sin(age*12)*Math.exp(-age*3.2);
    const tip=.14*sin(3*t+i)*smooth(0,.64,age);
    const M=place(g,x+.37*min(age,0),h,z,PI+x*.19+tip,wobble,.049*sin(t*4+i),s/Math.sqrt(squash),s*squash,s);
    shadow(g,x,z,s*.405/(1+h*.28));
    seed(g,M,i,{closed:age<.13||abs(age-1.459)<.083,tilt:-wobble*.24+.09*sin(i+2*t)});
  }
}

// El pico se calcula con las mismas matrices que la cabeza y las alas.
// Se fija el rabito en la punta y el fruto oscila por debajo de ella.
const size=1.31,small=.68;
const birdAngles={fly:0,flap:0,nod:.94,lean:.56,beak:1};
function bill(g,x,y,z,q){
  const B=place(g,x,y,z,-PI/2-.157,0,0,size);
  const H=drawBird(g,'jay',B,q,q.measure?()=>{}:undefined);
  return M4.point(H,0,-.14,.757);
}
function landing(g){
  const [x,y,z]=bill(g,0,0,0,{...birdAngles,measure:true});
  return [x-X,y-world(g,0,0,0)[1],z-Z];
}
export function jay(g,t,scene){
  const u=smooth(-.2,1.45,t),out=smooth(3.43,5.16,t);
  const fly=1-smooth(.65,1.52,t)+smooth(3.39,3.98,t);
  const bend=pulse(t,1.97,2.55,2.68,3.13);
  const grab=smooth(2.49,2.57,t),crouch=.12*arc(t,1.38,1.84)+.175*arc(t,3.08,3.51);
  const x=1.41+4.18*(1-u)-8.6*out,y=(1-u)*3.1+out*4.9,z=.02+1.91*(1-u)+.28*out;
  const q={fly,flap:t*12.35+.3,amp:.77,lean:.56*bend+.45*fly,
    nod:.94*bend+.198*arc(t,1.53,1.97)-.092*smooth(2.71,3.3,t),
    look:.31*arc(t,1.25,2.05),tilt:.24*arc(t,1.43,2.08),blink:arc(t,1.41,1.59)+arc(t,2.39,2.62),
    beak:pulse(t,2.12,2.4,2.56,2.75)*.68+.26*grab,crest:1-bend,tail:.32+.66*(1-u),crouch};
  if(!scene.beak)scene.beak=landing(g);
  const tip=bill(g,x,y,z,q);
  const [dx,dy,dz]=scene.beak;
  const origin=world(g,1.41+dx,0,.02+dz);
  const held=tip.map((val,i)=>lerp(origin[i]+(i===1?dy:0),val,grab));
  const angle=grab*(.23*sin((t-2.57)*10)*Math.exp(-max(0,t-2.57)*2)-.42*out);
  const anchor=mul(T(...held,0,0,angle),T(0,-dy,0,PI,0,0,small));
  seed(g,anchor,2,{closed:t>2.42&&t<2.86,tilt:.04});
  shadow(g,x,z,.98/(1+y*.45));
  shadow(g,held[0]-X,held[2]-Z,.29/(1+abs(held[1]-origin[1]-dy)));
  for(const [i,px,pz] of [[1,-2,1.21],[3,2.7,1.46],[4,-.54,2.32]]){
    shadow(g,px,pz,.31);
    seed(g,place(g,px,0,pz,PI+sin(t+i)*.38,0,0,.78),i);
  }
}

function weevil(g,x,z,yaw,s,t,walk,reach=0,listen=0,young=false){
  const step=t*16+x*2;
  const P={walk:step,amp:walk*.78,rx:.084*walk-.27*reach-.17*listen,
    rz:.048*sin(step)*walk+.087*listen,sy:1+.04*cos(3.5*t)-.128*reach,
    yb:walk*.039*abs(sin(step)),snout:-.39*reach+.134*sin(4*t)-.28*listen,
    snoutY:.217*sin(t*4.53)*(1-reach),front:.55*reach+.48*listen,zb:.069*reach,
    enemy:{st:young?'idle':'forage',doze:young ? .75*(1-listen):0}};
  const nose=drawWeevil(g,place(g,x,0,z,yaw,0,0,s),P,young?{tint:[1.23,1.21,.93,1]}:null);
  shadow(g,x,z,.56*s);
  return M4.point(nose,0,-.145,.38);
}
function kernel(){
  const m=new Carving();
  m.bead(0xffbd56,0,0,0,.148,.113,.139);
  m.bead(0xffedb5,-.047,.062,.025,.089,.073,.102);
  m.wire(0xd07021,.01,[[0,-.075,.099],[.022,.028,.143],[.059,.086,.06]],.005);
  return m;
}
export function hungry(g,t){
  for(const [i,x,z,a,start] of [[4,-2.16,1.61,1.85,-.37],[1,1.95,1.95,-1.96,.21],[0,-.04,0,1.42,0]]){
    const u=t-start,k=1-(1-smooth(-.62,2.95,u))**1.5;
    const d=1.19+(1-k)*3.22;
    const investigate=arc(u,2.58,3.23);
    const push=pulse(u,3.24,3.64,4.14,4.49);
    const pry=smooth(3.5,4.22,u);
    const retreat=smooth(4.14,4.61,u);
    const wx=x-sin(a)*(d-.18*push+.34*retreat),wz=z-cos(a)*d;
    const facing=a+.18*sin(u*4+i)*(1-k)-.56*retreat;
    const bite=pulse(u,3.3,3.73,4,4.27);
    const tip=weevil(g,wx,wz,facing,1.04,u,1-smooth(2.05,2.78,u)+.48*arc(u,4.2,4.98),push,investigate);
    const tilt=(.064*sin(u*48)*bite+1.31*pry)*sin(a);
    // El labio y la punta se apoyan en el suelo al volcar, sin levantar la base.
    const lift=max(0,.26*sin(abs(tilt))-.216*cos(tilt));
    const at=place(g,x+.139*pry*sin(a),lift,z,PI,0,tilt,.94);
    seed(g,at,i,{smile:false,hat:false,empty:pry});
    const flip=smooth(3.57,4.32,u),side=sin(a);
    const hx=x+side*(1.16*flip+.14*smooth(4.32,4.57,u));
    const hy=.616*(1-flip)+.38*sin(PI*flip)+.052*arc(u,4.32,4.57);
    const hat=mul(place(g,hx,hy+.038,z-.48*flip,PI,-.069,side*(.064*sin(u*48)*bite+1.41*sin(PI*flip)),.94),T(0,-.656,0));
    cap(g,hat,i);
    shadow(g,x,z,.39);
    if(flip>.42)shadow(g,hx,z-.48*flip,.348);
    if(u>3.64){
      const k=smooth(3.64,4.16,u);
      const base=world(g,x,.45,z);
      const food=base.map((v,j)=>lerp(v,tip[j],k));
      food[1]+=.22*sin(PI*k)-.083*k;
      g.r.draw(cache(g,'oakKernel',kernel),g.mats.plainLit,T(...food));
    }
  }
}

export function husks(g,t,fade=1,hero=false){
  for(const [i,[x,z,s]] of sisters.entries()){
    if(i===2)continue;
    const rock=.082*sin(i+t*6)*(1-smooth(.7,3.1,t));
    const a=1.35+rock,r=s*fade;
    const sx=x+(i?0:hero?-1.52:-.78);
    shadow(g,sx,z,r*.38);
    seed(g,place(g,sx,(.319*sin(a)-.404*cos(a))*r,z,i*2.7+1.1,a,0,r),i,{smile:false,empty:1,hat:false});
    const lid=place(g,sx+(hero&&!i?-.52:.43)*r,-.618*r,z-.47*r,i*.7,0,0,r);
    cap(g,lid,i,.06);
  }
}

// El interior del Tocón se monta alrededor de un nido. Ninguno de sus
// habitantes entra en el sistema de combate ni marca la zona como visitada.
function hollow(){
  const m=new Carving(),rand=rng(881);
  for(let i=0;i<26;i++){
    const a=PI*(i/25-.5)*1.31,x=sin(a)*6,z=cos(a)*5;
    const r=.93+rand()*.65;
    m.bead(i%3?0x582235:0x39182d,x,3,z,r,9,r*.68,a,0,(rand()-.5)*.24,6);
    m.bead(0x4c2631,x*.74,.09,z*.75,1.52,.62,.94,a);
    m.wire(0x6a2e2e,.28,[[x*.4,.057,z*.4],[x*.64,.22,z*.69],[x*.75,.42,z*.73],[x*.95,2.8,z*.92]],.07);
    m.wire(0x9d482e,.11,[[x*.66,0,z*.67],[x*.83,1,z*.79],[x*.91,4,z*.82],[x,8,z]],.029);
    for(let j=0;j<3;j++){
      const y=rand()*6+.86;
      m.bead(0xd17a38,x*.755,y,z*.76,.31,.078,.256,a,.185);
      m.bead(0xa4422c,x*.755,y+.048,z*.76,.28,.085,.244,a,.185);
    }
  }
  m.turn(0x652936,[[.02,-.6],[12,-.4],[12,.055],[.01,.055]],28);
  for(let i=0;i<96;i++){
    const a=rand()*TAU,r=2.83+rand()*2.21;
    const x=r*sin(a),z=r*cos(a);
    m.leaf(i%2?0x812d29:0x9e431c,[x,.055,z],[a,1.22,0],.57,.14,0x9e552e,-.199);
  }
  for(let i=0;i<32;i++){
    const a=TAU*i/32;
    m.leaf(i%2?0xa24623:0x842238,[2.13*sin(a),.067,1.52*cos(a)],[a,1.15,0],.904,.29,0xcd7932,-.146);
  }
  for(let j=0;j<16;j++){
    const a=j*TAU/16;
    m.wire(j%3?0x9d552c:0xed963a,.067,line(14,k=>{
      const v=a+k*2.7,r=2.41+.36*k+.099*cos(3*v+j);
      return [r*sin(v),.12+.128*sin(v*4+j),r*.69*cos(v)];
    }),.021);
  }
  return m;
}
function amber(){
  const m=new Carving();
  m.turn(0xff9134,[[.01,0],[.086,.092],[.108,.178],[.061,.244],[.004,.426]],9);
  return m;
}
export function nest(g,t,boss){
  g.r.draw(cache(g,'nest',hollow),g.mats.plainLit,place(g,0,0,0));
  for(let i=0;i<21;i++){
    const a=(i-10)*.136;
    const x=sin(a)*3.81,z=cos(a)*3.27,y=.78+(i*1.9)%4.8;
    g.r.draw(cache(g,'sapLights',amber),g.mats.gold,place(g,x,y,z,0,0,0,.62+(i%4)*.26));
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,place(g,x,y+.14,z-.15,PI,PI/2,0,.83+.17*sin(t*3+i)),{tint:[1,.412,.078,.48]});
  }
  const listen=smooth(1.13,1.9,t),turn=smooth(1.64,2.77,t);
  boss.yaw=PI+.53-.89*turn;
  boss.st=listen<.27?'sleep':'idle';
  boss.storyPose={
    rx:lerp(.19,-.108,listen),front:.66*arc(t,1.26,2.09)+.31*turn,
    rz:.094*turn,snout:.53-.986*listen+.077*sin(4*t),snoutY:-.198*turn,
    sy:.88+.161*listen+.027*sin(3.2*t),yb:-.046+.108*listen,curl:-.183*(1-listen)
  };
  boss.draw(g);
  for(const [i,x,z,s] of [[0,1.28,-.85,.56],[1,.77,-1.12,.42],[2,-.92,-.94,.55]]){
    const awake=smooth(1.72+i*.24,2.17+i*.24,t);
    weevil(g,x,z,PI+x*.43+awake*.89,s,t+i,0,0,awake,true);
  }
  g.r.draw(cache(g,'oakKernel',kernel),g.mats.plainLit,place(g,1.04,.159,-1.35));
}

// Unas hojas secas organizan la profundidad al ras de tierra.
function bed(){
  const m=new Carving(),rand=rng(653);
  for(let i=0;i<62;i++){
    const a=i*2.4,r=1.38+rand()*2.64;
    const x=sin(a)*r,z=cos(a)*r*.64;
    m.leaf([0xc35528,0xe68c24,0xb8a139,0x842932][i%4],
      [x,.012,z],[a+rand()*2,1.32+rand()*.262,0],.26+rand()*.55,.08+rand()*.095,0xf1ad44,-.163);
  }
  return m;
}
export function litter(g,fade=1){
  if(fade>.01)g.r.draw(cache(g,'leafBed',bed),g.mats.plainLit,place(g,0,-.31*(1-fade),0));
}
export function blanket(g,t){
  const lifted=smooth(1.03,1.91,t),fall=smooth(1.77,3.05,t);
  const x=.11+lifted*.362+fall*.94,y=.67+lifted*.64-fall*1.29;
  const drift=.069*sin(4.6*t)+.18*arc(t,.86,1.3);
  const leaf=cache(g,'fallingOak',oak);
  g.r.draw(leaf,g.mats.plainLit,place(g,x,y,-.15+.16*lifted,PI+.91*fall,-.68-.84*fall,1.22+drift+fall*4.82));
}

// El pequeño se acerca sólo cuando el mayor deja la almendra en el camino.
export function share(g,t){
  const down=smooth(.3,1.27,t),back=smooth(1.47,2.38,t);
  const approach=smooth(1.07,2.45,t),eat=smooth(2.42,3.21,t);
  const tip=weevil(g,-1.58-.218*back,-.24,1.92+.19*back,1.01,t,.41*arc(t,1.45,2.52),1-down,.51*eat);
  const mouth=weevil(g,.49-.504*approach,-.6,-1.47,.495,t,.96*arc(t,.94,2.54),.44*eat,1,true);
  const ground=world(g,-.53,.129,-.57);
  const food=ground.map((v,i)=>lerp(lerp(tip[i],v,down),mouth[i],eat));
  food[1]=max(ground[1]-.044*eat,food[1]-.096*(1-down)-.029*eat);
  const M=T(...food,0,-.8*down,0,1-.67*eat);
  g.r.draw(cache(g,'oakKernel',kernel),g.mats.plainLit,M);
  shadow(g,food[0]-X,food[2]-Z,.156);
}

// Hoja lobulada para el primer término. Se dobla a ambos lados de la nervadura.
function oak(){
  const m=new Carving();
  const widths=[.009,.12,.17,.13,.19,.228,.226,.139,.208,.213,.164,.094,.127,.106,.061,.003];
  for(let i=0;i<widths.length;i++){
    const u=i/(widths.length-1),y=u-.5,z=.13*sin(PI*u);
    for(const side of [-1,0,1]){
      const x=side*widths[i];
      m.v(x,y,z-.26*abs(x),u,.5+.5*side,side*.26,-.33*cos(PI*u),1,rgb(side<0?0xd4671f:0xffae33,.84+u*.16));
    }
    const j=i*3;
    if(i){m.quadI(j-3,j-2,j+1,j);m.quadI(j-2,j-1,j+2,j+1);}
  }
  for(let i=3;i<13;i+=3){
    const u=i/(widths.length-1),y=u-.5,z=.13*sin(PI*u);
    for(const side of [-1,1]){
      m.wire(0xfaa04a,.007,[[0,y-.113,z-.026],[side*widths[i]*.87,y,z-.18*widths[i]]],.002,4);
    }
  }
  m.wire(0xffcd6b,.014,line(12,u=>[0,u-.5,.13*sin(PI*u)]),.002,5);
  m.wire(0xb24b25,.018,[[0,-.51,0],[.037,-.655,-.07]],.011,5);
  return m;
}
export function breeze(g,t){
  if(g.opts.still)return;
  // La ráfaga acompaña la salida del arrendajo y cruza el corte al frío.
  const wind=t>12;
  if((wind&&(t<12.5||t>13.79))||(!wind&&t>4.99))return;
  const V=g.cam.view,eye=g.cam.eyeS;
  const f=Math.tan(g.cam.cine.fov/2),aspect=g.r.iw/g.r.ih;
  for(let i=0;i<(wind?16:9);i++){
    const u=wind?(t-12.5-i*.029)/.798:(t+.52-.391*i)/2.12;
    if(u<0||u>1)continue;
    const d=1.3+(i*3.71)%3.4;
    const x=wind?lerp(-1.36,1.36,u):sin(i*4.77)*.85+.149*cos(8*u+i);
    const y=wind ? .66*sin(i*1.72)-.22*u+.147*cos(u*6+i):1.21-2.42*u;
    const pos=eye.map((v,k)=>v+d*(x*f*aspect*V[k*4]+y*f*V[k*4+1]-V[k*4+2]));
    const s=f*d*(wind ? .31+.11*(i%4) : .138+.084*(i%3));
    const a=sin(i*318+u*6);
    g.r.draw(cache(g,'fallingOak',oak),g.mats.plainLit,T(...pos,a*.93,cos(i+7*u),u*6+i,s));
  }
}
// La savia ilumina por un instante el recorrido de cada llamada.
export function knock(g,t){
  for(const time of [2.41,2.615,22.09,22.295,26.23,26.435,30.59]){
    const age=t-time;
    if(age<0||age>.91)continue;
    const hero=time>=30,fromNest=time>=26&&time<30;
    const u=age/.91;
    const alpha=(1-u)**2;
    const size=(hero ? .24:fromNest ? .76:1.75)+Math.sqrt(u)*(hero?1.12:fromNest?3.11:6.11);
    const z=hero?0:fromNest ? .1:time<10?10:1.73;
    const y=time<10?4.92:.066;
    if(!g.opts.still)g.r.draw(g.G.quadXZ,g.mats.ringFx,place(g,0,y,z,0,time<10?1.57:0,0,size),{tint:[1,.62,.18,alpha*.47]});
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,place(g,0,y,z,PI,time<10?1.57:0,0,size*.83),{tint:[1,.478,.128,alpha*.51]});
  }
}

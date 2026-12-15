// Cada portón conserva la huella de quien lo hizo y de lo que mueve su cerrojo.
// El frente está en +Z. Un mismo batiente, reflejado, encaja en ambos quicios.
import { TAU, clamp, lerp, smooth } from '../engine/math.js';
import { carve } from './carving.js';
import { Carving, cache, line, T, mul, rgb, pair, brass, sun, ivory, mint } from './goldsmith.js';
import { key } from './items.js';

const { PI, sin, cos, abs } = Math;
const iron = 0x241823, bronze = 0x924022, gold = 0xffca65, hinge = 1.87;
const patterns = {
  hondonada: { 1:'roll' }, helechal: { 1:'wing' }, arroyo: { 9:'home' },
  charca: { 1:'mill' }, ramas: { 1:'mill' }, musgal: { 1:'cone' },
  madriguera: { 1:'cone', 2:'bell', 3:'mill' },
  raices: { 1:'mill', 2:'bell', 3:'stag' },
  tocon: { 1:'thorn', 3:'bell', 4:'key', 5:'mill', 6:'queen' },
};
// Corazón de la madera, borde, esmalte, follaje.
const dyes = {
  hondonada:[0x983722,0xe3973f,0x469d87,0xdaa32c], helechal:[0x22624a,0x92ac38,0xacd442,0x81ae3d],
  arroyo:[0x783920,0xdda435,0xff8423,0x789627], charca:[0x18605d,0x46aa83,0x45e6cb,0x8cb840],
  ramas:[0x933125,0xdb8238,0xffb426,0xd66a18], musgal:[0x24526a,0x3c8786,0x55e4d1,0x429883],
  madriguera:[0x873944,0xbe6b43,0xff9749,0xc35746], raices:[0x374374,0x48839c,0x77d6ff,0x557caf],
  tocon:[0x7d3021,0xd5682e,0xff8521,0xc35b18]
};
const sockets = [[-.95,1.63],[.95,1.63],[0,2.44]];
const uv = [[0,0],[1,0],[1,1],[0,1]];
const crown = (type,x) => {
  const u = x / hinge;
  switch(type) {
    case 'bell': return 2.45 + 1.13 * (1-u)**1.9;
    case 'mill': return 2.23 + 1.04 * Math.sqrt(Math.max(0,1-u*u));
    case 'cone': return 2.65 + .42 * Math.min(1,(1-u)*2.2);
    case 'wing': return 2.76 + .75 * u**2 - .24*sin(u*PI);
    case 'queen': return 2.44 + .86*(1-u)**.68 + .18*cos(9*u);
    case 'stag': case 'thorn': return 2.94 + .38 * cos(u*TAU) - .2*u;
    case 'home': return 2.15 + 1.21 * (1-u**1.5);
    default: return 2.59 + .81*(1-u);
  }
};

// Tablas con cantos biselados. Las vetas siguen el ensanchamiento de cada tabla.
function boards(b,type,[wood,rim]){
  const n = type==='cone'?4:5, step = hinge/n;
  for(let j=0;j<n;j++){
    const l=j*step+.014,r=l+step-.024,high=crown(type,(l+r)*.5);
    const depth=.108+.019*sin(2.1*j),tone=.85+.16*cos(j*2.7);
    for(const s of pair){
      const edge=(x,d)=>[[x,-.15,s*d],[x,crown(type,x),s*d]];
      const strips=[[l,0,.32],[l,depth-.03,.6],[l+.044,depth,1.13],[r-.044,depth,.89],[r,depth-.03,.56],[r,0,.32]];
      for(let i=1;i<strips.length;i++){
        const [x,z,k]=strips[i-1],[a,d,h]=strips[i];
        const pts=[...edge(x,z),...edge(a,d).reverse()];
        b.quad(pts,uv,[rgb(wood,k*tone*.46),rgb(wood,k*tone),rgb(wood,h*tone),rgb(wood,h*tone*.46)],[0,0,s]);
      }
      for(let i=0;i<4;i++){
        const x=l+(.17+i*.21)*step;
        b.wire(i===1?rim:iron,.002,line(10,u=>{
          const v=u*.53+.055+.26*(1+sin(7*j+2*i))*.5;
          return [x+.019*sin(16*v+j)+.024*cos(7*v+i+j),v*high,s*(depth+.004)];
        }),.008,3);
      }
    }
  }
}

function panel(type,palette){
  const b=new Carving(),[,rim,enamel,leaf]=palette;
  boards(b,type,palette);
  const top=line(12,t=>[t*hinge,crown(type,t*hinge),0]);
  b.wire(iron,.142,top,.11,8);
  for(const s of pair){
    const curve=(x,y,z)=>[x,y,s*z];
    const trim=(dy,z)=>top.map(([x,y])=>curve(x,y+dy,z));
    b.wire(rim,.055,trim(.013,.108),.034)
      .wire(sun,.024,trim(.047,.142),.016)
      .wire(bronze,.065,[[.064,-.09,.135*s],[.064,top[0][1],.135*s]])
      .wire(gold,.016,[[.052,.09,.19*s],[.052,top[0][1],.19*s]]);
    // Zuncho con clavos de latón y una nervadura que se bifurca por la hoja.
    for(const level of [.29,1.46]){
      const arc=line(7,t=>curve(t*hinge,level+.095*sin(t*PI),.157));
      b.wire(iron,.126,arc,.158,8).wire(bronze,.085,arc.map(([x,y])=>curve(x,y,.23)))
        .wire(gold,.019,arc.map(([x,y])=>curve(x,y+.059,.29)));
      for(const x of [.32,.83,1.4,1.73])b.bead(sun,x,level+.095*sin(x*PI/hinge),.31*s,.051,.056,.036,0,0,0,3);
    }
    const fork=[[.09,.39],[.45,.62],[.83,.78],[1.16,1.09],[1.37,1.59],[1.35,1.89],[1.18,2.21],[.84,2.35],[.65,2.34]];
    b.wire(iron,.101,fork.map(([x,y])=>curve(x,y,.17)),.03)
      .wire(rim,.058,fork.map(([x,y])=>curve(x,y,.234)),.016);
    for(const [x,y,a,l] of [[.98,.9,-1.23,.71],[1.32,1.79,-.67,.67],[1.22,2.12,.85,.67],[.42,.61,-.19,.47]]){
      b.leaf(enamel,curve(x,y,.19),[0,0,a],l,.108,gold,.077*s);
    }
    if(type==='home'){
      for(const [i,[x,y]] of [sockets[1],sockets[2]].entries()){
        const root=[[.65,.08],[.39,.51],[.46,1.04],[x,y-.23],[x,y]];
        b.wire(0x402022,.162,root.map(([u,v])=>curve(u,v,.28+i*.1)),.096,8)
          .wire(0xba692e,.062,root.map(([u,v])=>curve(u,v,.412+i*.1)),.031);
      }
    }
    for(let i=0;i<4;i++){
      const x=.29+i*.42;
      carve(b,'gem',gold,x,crown(type,x)-.22,s*.15,.039,.08,.028);
    }
  }
  if(type==='queen'){
    for(let i=0;i<5;i++){
      const x=.16+i*.322,y=crown(type,x);
      b.leaf(i%2?0xa51e20:0x5e1627,[x,y-.16,0],[0,0,-.18-i*.132],.918-.08*i,.211,gold);
      b.bead(gold,x+.155,y+.72-i*.092,.045,.045);
    }
  }
  if(['thorn','stag','wing'].includes(type)){
    for(let i=0;i<5;i++){
      const x=.16+i*.383, h=crown(type,x);
      carve(b,'barb',iron,x,h+.078,0,.17,.27,.12,0,0,-.29);
      carve(b,'leaf',i%2?rim:leaf,x+.06,h+.12,.026,.126,.253,.124,0,0,-.29);
    }
  }
  return b;
}

function jamb(type,[wood,rim,enamel,leaf]){
  const b=new Carving(),h=crown(type,hinge)+.32;
  // El pie echa raíces en el suelo. Arriba, una yema de resina recoge la luz.
  const path=[[2.13,-.28,0],[2.01,.31,0],[1.955,.86,0],[1.94,h-.47,0],[1.91,h,.02]];
  b.wire(iron,.419,path,.227,9).wire(wood,.23,path.map(([x,y])=>[x-.04,y,.113]),.18,7);
  for(const level of [.48,1.66,h-.17]){
    carve(b,'cuff',bronze,1.94,level,0,.32,.115,.35);
    carve(b,'cuff',sun,1.94,level+.028,0,.332,.05,.363);
  }
  for(const s of pair){
    for(let i=0;i<2;i++){
      const branch=[[1.97,1.02,s*.128],[1.94,.62,s*.29],[1.76+.53*i,.29,s*.43],[1.51+.95*i,-.12,s*.73]];
      b.wire(0x412028,.188,branch,.065).wire(rim,.022,branch.map(([x,y,z])=>[x-.04,y+.045,z+s*.149]),.005);
    }
    for(const level of [.48,1.66,h-.17]){
      b.bead(iron,1.885,level,s*.326,.094,.1,.049,0,0,0,3);
    }
    for(let i=0;i<3;i++){
      const a=i*.69-.43;
      b.leaf(i===0?rim:leaf,[1.95,h-.12,s*.14],[0,s*.19,-a],.57+.26*i,.137,gold,.17*s);
    }
  }
  carve(b,'gem',bronze,1.88,h+.024,0,.268,.369,.27);
  carve(b,'gem',enamel,1.88,h+.108,0,.197,.311,.202);
  return b;
}

// El bocallave, las aspas y el badajo son piezas independientes de las tablas.
function escutcheon(type){
  const b=new Carving(),field=type==='key'?0xf79521:0x12313a;
  b.bead(iron,0,0,0,.784,.784,.113,0,0,0,10)
    .loop(bronze,.088,0,0,.048,.665).loop(gold,.032,0,0,.124,.673)
    .bead(field,0,0,.056,.628,.628,.084,0,0,0,9)
    .loop(brass,.027,0,0,.136,.546);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    carve(b,'gem',i%3?sun:ivory,.613*sin(a),.613*cos(a),.151,.027,i%3?.031:.076,.025,0,0,-a);
  }
  if(type==='key'){
    b.bead(iron,0,.088,.15,.167,.167,.046,0,0,0,7);
    b.quad([[-.073,.04,.173],[.073,.04,.173],[.152,-.307,.173],[-.152,-.307,.173]],uv,Array(4).fill(rgb(iron)));
    b.wire(ivory,.021,[[-.152,-.316,.177],[.152,-.316,.177],[.09,-.065,.177]],.012);
  }else if(type==='mill'){
    for(let i=0;i<4;i++){
      const a=i*PI/2-.23;
      const pts=[[.036,0],[.097,.443],[-.16,.393],[-.097,.136]].map(([x,y])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),.178]);
      b.quad(pts,uv,[brass,ivory,i%2?mint:sun,i%2?0x299e8b:brass].map(c=>rgb(c)));
      b.wire(gold,.023,pts.slice(0,2),.014);
    }
    b.bead(sun,0,0,.201,.105).bead(ivory,-.023,.022,.279,.043);
  }else if(type==='bell'){
    b.loop(gold,.028,0,.321,.17,.082).bead(sun,0,-.277,.19,.102);
    b.add(new Carving().turn(sun,[[.34,-.23],[.35,-.181],[.255,-.12],[.2,.163],[.152,.24],[.005,.305]],14,{squashZ:.28}),T(0,0,.18))
      .wire(bronze,.025,[[-.269,-.112,.239],[0,-.13,.263],[.269,-.112,.239]])
      .wire(ivory,.025,[[-.125,.167,.225],[-.162,-.042,.24]],.012);
  }else if(type==='cone'){
    for(let i=0;i<4;i++)for(let j=0;j<(i%2?2:3);j++){
      const x=(j-(i%2?.5:1))*.178;
      carve(b,'scute',i%2?brass:sun,x,.242-.149*i-abs(x)*.25,.182+i*.021,.103,.119,.047);
    }
    b.wire(mint,.033,[[-.263,-.352,.18],[.263,-.352,.18]]);
  }else if(type==='queen'){
    for(const s of pair){
      b.wire(gold,.024,[[.068*s,.203,.18],[.16*s,.362,.18],[.233*s,.397,.18]],.014);
      carve(b,'keel',brass,.163*s,-.056,.191,.14,.278,.047,0,0,s*.377);
      carve(b,'gem',gold,.188*s,-.06,.244,.056,.092,.03,0,0,.297*s);
    }
    b.bead(iron,0,.168,.227,.162,.148,.055).bead(sun,0,.185,.24,.137,.107,.056);
    b.wire(ivory,.04,[[0,.163,.281],[0,-.071,.317],[.008,-.36,.259]],.017);
  }else if(type==='roll'){
    b.wire(ivory,.021,line(27,t=>[(.054+.37*t)*cos(10*t),(.054+.37*t)*sin(10*t),.211]),.066);
    for(let i=0;i<3;i++)carve(b,'leaf',sun,-.24+.12*i,-.26+.12*i,.183,.043,.115,.036,0,0,.73);
  }else if(type==='wing'){
    for(let i=0;i<5;i++)b.leaf(i%2?mint:sun,[-.236,-.23,.19],[0,0,.11-i*.327],.46+.33*sin(.74*i),.086,ivory,.07);
  }else{
    const stag=type==='stag';
    for(const s of pair){
      const antler=[[.02,-.138],[.24,.043],[.369,.205],[.317,.39]];
      b.wire(gold,.08,antler.map(([x,y])=>[s*x,y,.176]),.014);
      b.wire(ivory,.04,[[.221*s,.043,.2],[.166*s,.217,.2],[.19*s,.377,.2]],.012);
      if(!stag)b.leaf(brass,[.116*s,-.193,.191],[0,0,-s*1.1],.31,.089);
    }
    carve(b,stag?'keel':'barb',stag?ivory:sun,0,-.144,.228,.136,.283,.085);
  }
  return b;
}

function setting(){
  const b=new Carving();
  carve(b,'wedge',iron,0,0,0,.37,.45,.112);
  carve(b,'wedge',gold,0,0,.052,.32,.412,.092);
  carve(b,'wedge',0x401a12,0,0,.098,.25,.365,.105);
  for(const s of pair)b.leaf(brass,[0,-.415,.054],[0,0,-s*1.1],.482,.091);
  return b;
}
function tear(){
  const b=new Carving();
  carve(b,'wedge',0xff9221,0,0,0,.218,.314,.122);
  carve(b,'wedge',gold,0,-.06,.08,.157,.207,.061);
  return b.star(ivory,-.1,.054,.14,.079);
}

const glow=(g,m,x,y,z,r,color,a,mat=g.mats.glowAdd)=>{
  if(a<.01)return;
  g.r.draw(g.G.quadXZ,mat,mul(m,T(x,y,z,0,PI/2,0,r)),{tint:[...color,a]});
};
const honey=[1,.55,.13],ice=[.37,1,.91];
const fall = k => smooth(.21,.93,k) - .033*sin(smooth(.08,.27,k)*PI);
const swing = k => smooth(.26,.9,k) + .032*sin(smooth(.79,1,k)*TAU);

export class Gate {
  constructor(s,g,id,open){
    const zone=g.world.def.id, type=patterns[zone]?.[id]||'thorn';
    Object.assign(this,{x:s.x+1,y:s.y,z:s.z,id,zone,type,side:zone==='hondonada'?-1:1,
      open:open?1:0,target:open?1:0,duration:type==='home'?2.31:type==='key'?1.91:1.26});
    this.solids=[-1.3,0,1.3].map(o=>({x:this.x+o,z:this.z,r:.85,ent:this,off:!!open}));
    g.world.solids.push(...this.solids);
  }
  set(g,open,quiet=false){
    if(quiet){
      this.open=this.target=+open;
      this.sync();
      return;
    }
    if(this.target===+open)return;
    this.target=+open;
    g.sfx(!open?'gateHinge':this.type==='key'?'keyShank':this.type==='home'?'reply':'gateBolt');
  }
  // Tiempo del herraje y tiempo de los batientes. La llave entra antes de girar.
  get motion(){
    return clamp((this.open*this.duration-(this.duration-1.26))/1.26,0,1);
  }
  sync(){
    const k=this.motion;
    const gap=this.type==='bell'?2.01*swing(k):hinge*(1-cos(1.71*swing(k)));
    const dropped=this.type==='cone'&&fall(k)>.65;
    for(const [i,s] of this.solids.entries()){
      s.off=dropped||(this.type!=='cone'&&gap>(i===1 ? .59 : 1.55));
      if(i!==1&&this.type!=='cone')s.r=clamp(1.49-gap,.22,.85);
    }
  }
  update(g,dt){
    if(this.target===this.open)return;
    const prev=this.motion,old=this.open*this.duration;
    this.open=clamp(this.open+dt*(this.target?1/this.duration:-1.55),0,1);
    const k=this.motion,now=this.open*this.duration;
    this.sync();
    if(this.target){
      if(this.type==='home'){
        for(const [i,[x,y]] of sockets.entries()){
          const beat=.18+i*.337;
          if(old<beat&&now>=beat){
            g.sfx(['tearLow','tearMid','tearHigh'][i]);
            g.fx.burst('mote',this.x+x,this.y+y,this.z+.74,g.opts.still?3:12,
              {speed:1.35,up:1.36,col:honey,size:.19,life:.63,grav:1});
          }
        }
      }
      if(!prev&&k>0&&this.duration>1.26)g.sfx('gateBolt');
      if(prev<.26&&k>=.26){
        g.sfx(this.type==='cone'||this.type==='bell'?'gateSlide':'gateHinge');
        g.input.rumble(.15,95);
        g.fx.burst('spark',this.x,this.y+1.52,this.z+.63*this.side,g.opts.still?3:8,
          {speed:1.83,up:1.4,col:[honey,[1,.92,.6]],size:.119,life:.59,grav:4.7});
      }
    }
    if((prev<.83&&k>=.83)||(prev>.29&&k<=.29)){
      g.sfx(this.target?'gateRest':'gateSlam');
      g.input.rumble(this.target?.19:.36,113);
      if(!g.opts.still)g.cam.shake=Math.max(g.cam.shake,this.target?.048:.126);
      for(const s of pair){
        const x=this.x+s*(this.target?1.67:.42);
        g.fx.burst('dust',x,this.y+.14,this.z,g.opts.still?2:6,
          {speed:1.28,up:.9,col:[.84,.61,.41],size:.24,life:.57,grav:1.74,extra:{a:.45,grow:.49}});
        if(!g.opts.still)g.fx.burst('leaf',x,this.y+2.35,this.z,5,
          {speed:1,up:.45,col:rgb(dyes[this.zone][3]),size:.149,life:1.36,grav:3.64});
      }
    }
  }
  // Las campanillas conservan su posición de izquierda a derecha. Sólo brilla
  // el engaste de la campanilla que aún está sonando.
  lights(g,m,scale){
    const {type}=this;
    let active;
    if(type==='bell'){
      this.chimes??=g.ents.filter(e=>e.kind==='chime').sort((a,b)=>a.x-b.x||a.z-b.z);
      active=this.chimes.map(e=>e.ring>0);
    }else if(type==='wing'||type==='roll')active=[0,1,2].map(i=>g.trail?.k>i);
    else if(type==='key')active=[g.save.flags.tkey];
    else if(type==='cone')active=[g.ents.some(e=>e.held)];
    else return;
    const stud=cache(g,'gateStud',()=>carve(new Carving(),'gem',ivory,0,0,0,.091,.143,.056));
    for(let i=0;i<active.length;i++){
      const on=this.target||active[i], x=(i-(active.length-1)/2)*.34,y=.565+abs(x)*.27;
      g.r.draw(stud,g.mats.painted,mul(m,T(x,y,.329,0,0,0,scale)),{tint:on?[.65,1.37,1.86,1]:[.61,.35,.27,1]});
      if(on)glow(g,m,x,y,.397,.255*scale,ice,.43*scale);
    }
  }
  seal(g,m,s,k){
    const t=this.duration*this.open;
    for(const [i,[x,y]] of sockets.entries()){
      if((x>0?1:-1)!==s)continue;
      const a=smooth(i*.337,i*.337+.19,t), pulse=sin(PI*smooth(i*.337,i*.337+.52,t));
      const slot=mul(m,T(x-(i===2?.51:0)*smooth(.06,.27,k),y,.54));
      g.r.draw(cache(g,'resinSetting',setting),g.mats.painted,slot);
      const full=(g.save.flags.ambers||0)>i;
      if(full||a)g.r.draw(cache(g,'resinTear',tear),g.mats.painted,
        mul(slot,T(0,.034*a,.178+a*.057,0,0,0,.89+.18*pulse)),{tint:[1.03+.86*a,.82+.62*a,.77+.28*a,1]});
      glow(g,slot,0,0,.407,.69+pulse*.57,honey,(full?.25:0)+pulse*.8+.29*a);
      glow(g,slot,-.064,.04,.438,.52,honey,pulse,g.mats.partAdd);
    }
  }
  draw(g){
    const {x,y,z,type,zone,side}=this, k=this.motion, t=this.open*this.duration;
    const base=T(x,y,z,side<0?PI:0), palette=dyes[zone],id='gate_'+zone+'_'+type;
    const distance=Math.hypot(x-g.cam.eyeS[0],z-g.cam.eyeS[2]);
    if(distance>g.r.env.fogP[1]+6)return;
    const near=distance<19;
    const post=cache(g,id+'_j',()=>jamb(type,palette));
    const show=this.open<1||!['cone','bell'].includes(type);
    const board=show&&cache(g,id+'_b',()=>panel(type,palette));
    const bolt=smooth(.057,.265,k);
    const color=type==='mill'||type==='bell'?ice:honey;
    // Un reflejo corre por el pasador hasta los dos pernos.
    const run=smooth(.098,.394,k), flare=sin(PI*run);
    const u=swing(k),slide=type==='bell'?2.01*u:0;
    const drop=type==='cone'?-3.43*fall(k):0;
    for(const s of pair){
      g.r.draw(post,g.mats.plainLit,mul(base,T(0,0,0,0,0,0,s,1,1)));
      if(near){
        const high=crown(type,hinge)+.45;
        glow(g,base,s*1.88,high,.242,.55,rgb(palette[2]).slice(0,3),.28+.5*this.open);
      }
      if(!show)continue;
      const angle=type==='bell'||type==='cone'?0:-s*(1.71*u+.017*sin(PI*bolt));
      const m=mul(base,mul(T(s*(hinge+slide),drop,0,angle),T(-s*hinge,0,0)));
      g.r.draw(board,g.mats.painted,mul(m,T(0,0,0,0,0,0,s,1,1)));
      if(near&&flare>.01&&!g.opts.still){
        const x=s*(.143+1.605*run),y=1.47+.086*flare;
        glow(g,m,x,y,.392,.47,color,flare*.66);
        glow(g,m,x,y,.402,.225,color,flare*.85,g.mats.partAdd);
      }
      if(type==='home'){this.seal(g,m,s,k);continue;}
      if(s>0)continue;
      // El pestillo se recoge en el batiente izquierdo antes de que éste gire.
      const turn=type==='mill'?-TAU*smooth(0,.59,k):type==='bell'?.36*sin(TAU*bolt):type==='cone'?0:
        type==='key'?-PI*.5*smooth(.28,.65,t):-.52*bolt;
      const pressing=type==='cone';
      const badge=mul(m,T(pressing?0:-.881*bolt,1.534-(pressing?.28*bolt:0),.412+.09*sin(PI*bolt),0,0,turn,1-.23*bolt));
      g.r.draw(cache(g,'clasp_'+type,()=>escutcheon(type)),g.mats.painted,badge);
      if(!near)continue;
      if(type==='key'&&t>0&&t<.98){
        const insert=smooth(.04,.371,t),size=1.38*smooth(0,.176,t)*smooth(.98,.68,t);
        key(g,mul(badge,T(.14*(1-insert),.094,.97-.604*insert,0,PI/2-.49*(1-insert),0,size)),{},
          (mesh,mat,model)=>g.r.draw(mesh,mat,model,{tint:[1.58,1.49,1.38,1]}));
      }
      const flash=sin(PI*smooth(.052,.51,k));
      glow(g,badge,0,0,.31,1.03,color,flash*.39);
      if(bolt<1)this.lights(g,m,1-bolt);
    }
  }
}

// En la salida a la Cima las tres lágrimas ya no cierran nada. La grieta
// se abre como una vaina al acercarse y las semillas quedan suspendidas.
function husk(){
  const b=new Carving(),rim=[[.38,-.24,0],[.96,.28,0],[1.29,1.35,0],[1.17,2.1,0],[.73,2.86,0],[.04,3.54,0]];
  b.wire(0x54211b,.236,rim,.066,8)
    .wire(brass,.075,rim.map(([x,y])=>[x-.102,y,.058]),.03)
    .wire(ivory,.031,rim.map(([x,y])=>[x-.144,y,.101]),.016);
  for(const [x,y,a,l] of [[.63,.02,-.92,1.38],[1.24,1.04,-.54,1.41],[1.14,2,-.37,1.03],[.82,2.71,-.25,1.01],[.36,3.24,-.56,.69]]){
    b.leaf(0x97411c,[x,y,0],[0,.12,a-.32],l,.223,gold);
    b.leaf(0xe08422,[x,y,.04],[0,.11,a],l*.91,.177,ivory);
  }
  return b;
}
export function summit(g,e){
  const approach=smooth(7,1.9,Math.hypot(g.player.x-e.x,g.player.z-e.z));
  const sway=g.opts.still?0:sin(g.time*1.72);
  const base=T(e.x,e.y,e.z-.42,0,0,0,1,g.opts.still?1:smooth(0,.92,e.t),1);
  for(const s of pair){
    const part=mul(base,T(0,0,0,0,0,-s*.145*approach,s,1,1));
    g.r.draw(cache(g,'seedHusk',husk),g.mats.painted,part);
  }
  for(const s of [-1,0,1]){
    const x=s*(.76+approach*.39), y=3.23-abs(s)*.59+.077*sway;
    g.r.draw(cache(g,'resinTear',tear),g.mats.lantern,mul(base,T(x,y,.19,0,0,-s*.51,.77)));
    glow(g,base,x,y,.34,.82,honey,.46+.09*sway);
  }
  glow(g,base,0,1.73,0,2.31,honey,.29+.17*approach);
}

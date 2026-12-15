// Cada tesoro se abre por un sitio distinto. Origen en el suelo, +Z hacia el broche.
import { TAU, smooth, clamp } from '../engine/math.js';
import { Carving as C, line, rgb, T, mul, pair, brass, sun, ivory, snow, soil, mint, blue } from './goldsmith.js';
const {sin,cos,PI}=Math;
const fern=0x187660, jade=0x49b469, indigo=0x29304c, wood=0x853724, dark=0x502331;
const A=(m,...p)=>mul(m,T(...p));
const every=(n,f)=>{for(let i=0;i<n;i++)f(TAU*i/n,i);};
function gem(b,x,y,z,r,c){
  b.bead(soil,x,y,z,r*1.29,r*1.26,r*.57).loop(sun,r*.15,x,y,z+r*.39,r*1.016)
   .bead(c,x,y,z+r*.47,r*.94,r*.94,r*.52).bead(snow,x-r*.28,y+r*.28,z+r*.957,r*.217);
}
function studs(b,n,y,r,c,w){
  every(n,(a,i)=>b.bead(i%2?c:sun,sin(a)*r,y,cos(a)*r,w,w*1.1,w));
}
function bowl(b,c,y,r,hue=brass,n=24){
  b.turn(c,[[.001,.036],[r*.71,.036],[r*.89,.115],[r,y*.91],[r,y],[r*.87,y],[r*.6,.131],[.001,.131]],n)
   .hoop(soil,.047,.079,r*.826).hoop(hue,.035,.114,r*.878)
   .hoop(hue,.044,y,r).hoop(ivory,.011,y+.025,r+.03);
  b.turn(0x2e1b34,[[.001,.127],[r*.682,.142],[r*.867,y-.006],[r*.835,y],[r*.65,.184],[.001,.184]],n);
}
// Una escama curvada y abombada. Perfil en el plano YZ, desde la bisagra.
function shell(c,edge,profile,mark){
  const b=new C(), N=10;
  const sample=(i,v)=>{
    const [y,z,w]=profile[i];
    return [w*v,y,z-.36*w*v*v];
  };
  profile.forEach((pt,i)=>{
    for(let j=0;j<=N;j++){
      const v=2*j/N-1,u=i/(profile.length-1);
      const p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+1)];
      const l=Math.hypot(q[1]-p[1],q[0]-p[0])||1;
      b.v(...sample(i,v),v,u,v*.6,(p[1]-q[1])/l,(q[0]-p[0])/l,rgb(c,.68+.46*u+.15*cos(v*PI)-.12*v));
      if(i&&j){const t=i*(N+1)+j;b.quadI(t-N-2,t-N-1,t,t-1);}
    }
  });
  for(const s of pair){
    b.wire(edge,.021,profile.map((q,i)=>sample(i,s)),.012);
    for(let i=1;i<profile.length-2;i++){
      const [x,y,z]=sample(i,0),[a,h,k]=sample(i+1,s*.84);
      b.wire(mark,.011,[[x,y,z],[a*.48,(h+y)*.5,(z+k)*.5+.029],[a,h,k]],.004,4);
    }
  }
  b.wire(mark,.023,profile.map((q,i)=>sample(i,0)),.01);
  return b;
}
function basket(){
  const base=new C(),lid=new C(),handle=new C();
  bowl(base,0xb9692e,.435,.521,0xffbd53);
  // Doble trenzado de juncos, con las montantes por encima y por debajo.
  every(16,(a,i)=>{
    base.wire(i%2?0xa25823:0x803520,.032,line(12,u=>{
      const r=.454+.062*u+.026*sin(TAU*2*u+i*PI);
      return [r*sin(a),.102+.334*u,r*cos(a)];
    }));
  });
  for(let i=0;i<4;i++){
    const d=.47+.016*i;
    base.wire(i%2?0xe5913b:0xf9b34c,.032,line(64,u=>{
      const a=TAU*u,r=d+.018*cos(8*a+i*PI);
      return [r*sin(a),.168+.064*i,r*cos(a)];
    }));
  }
  for(const s of pair){
    const knot=new C();
    knot.bead(fern,0,.353,.508,.137,.158,.044);
    gem(knot,0,.367,.554,.078,0x21ddee);
    knot.bead(mint,0,.462,.557,.031,.067,.028);
    for(const k of pair)knot.leaf(jade,[.076*k,.357,.511],[k*.395,.12,-k*1.22],.186,.066);
    base.add(knot,T(0,0,0,s===1?0:PI));
  }
  every(7,(a,i)=>lid.leaf(i%2?fern:jade,[.49*sin(a),.01,.49*cos(a)],[a,-1.21,.06],.539,.237,0xbce988,.128));
  lid.bead(0x28dfeb,0,.24,0,.113,.138,.113).bead(snow,-.049,.298,.084,.026);
  handle.wire(0x784022,.039,line(20,t=>[.5*cos(PI*t),.531*sin(PI*t),0]));
  handle.wire(sun,.022,line(20,t=>[.5*cos(PI*t),.531*sin(PI*t),.022]));
  for(let i=-3;i<=3;i++)handle.bead(fern,i*.045,.533-.002*i*i,0,.024,.051,.056,0,0,-.076*i);
  return {base,lid,handle};
}
function bud(){
  const base=new C(),cup=new C();
  bowl(base,fern,.256,.426,0x74c446);
  every(10,(a,i)=>base.leaf(i%2?0x398941:0x74b338,[.173*sin(a),.07,.173*cos(a)],[a,1.116,.17],.571,.187,0xd7e556,.11));
  const lobe=shell(0xf23454,0xff9358,[[0,0,.132],[.113,.223,.261],[.34,.323,.318],[.541,.306,.316],[.701,.193,.279],[.819,.04,.219],[.89,-.169,.144],[.838,-.307,.003]],0xffb64a);
  const sepals=shell(0x238949,0x72cf54,[[0,0,.099],[.14,.242,.261],[.325,.367,.207],[.528,.361,.002]],0xd7f454);
  for(const s of pair){
    lobe.bead(ivory,.123*s,.569,.297,.025,.048,.019,0,0,-s*.43);
    lobe.bead(0xffdf98,.182*s,.489,.284,.015);
  }
  lobe.bead(0xffce73,0,.869,-.125,.048,.053,.044);
  every(8,(a,i)=>{
    cup.wire(0xfba51d,.017,[[0,0,0],[.197*sin(a),.21,.197*cos(a)],[.24*sin(a),.42,.24*cos(a)]]);
    cup.bead(i%2?ivory:sun,.24*sin(a),.42,.24*cos(a),.049,.074,.049);
  });
  return {base,lobe,sepals,cup};
}
function safe(){
  const base=new C(),lid=new C(),dial=new C();
  bowl(base,indigo,.629,.681,brass,8);
  base.hoop(sun,.043,.157,.614,.614,8).hoop(soil,.034,.53,.664,.664,8);
  every(8,(a,i)=>{
    const q=new C();
    q.wire(0xaf5622,.079,[[0,.079,.53],[0,.217,.611],[0,.61,.674]]);
    q.wire(sun,.017,[[0,.083,.607],[0,.241,.694],[0,.61,.753]]);
    q.bead(0xfdb243,0,.177,.684,.068);
    const plate=new C().bead(0x456482,0,.34,.582,.166,.163,.027);
    plate.star(0xe38d34,0,.348,.613,.107);
    base.add(q,T(0,0,0,a)).add(plate,T(0,0,0,a+PI/8));
  });
  lid.turn(blue,[[.001,-.034],[.647,-.03],[.683,.035],[.518,.249],[.396,.32],[.001,.32]],8)
     .hoop(sun,.04,.02,.678,.678,8).hoop(brass,.043,.283,.456,.456,8);
  every(8,a=>lid.wire(brass,.037,[[.673*sin(a),.049,.673*cos(a)],[.519*sin(a),.262,.519*cos(a)],[.391*sin(a),.322,.391*cos(a)]]));
  lid.turn(sun,[[.284,.322],[.294,.381],[.25,.416],[.001,.416]],12);
  lid.wire(soil,.071,line(16,t=>[.18*cos(t*PI),.394+.176*sin(t*PI),0]));
  lid.wire(ivory,.032,line(16,t=>[.18*cos(t*PI),.402+.176*sin(t*PI),.049]));
  dial.bead(soil,0,0,0,.287,.287,.073).loop(brass,.043,0,0,.052,.25)
     .loop(ivory,.012,0,0,.087,.226).bead(0xf8a736,0,0,.081,.187,.187,.041);
  every(12,a=>dial.bead(ivory,.256*sin(a),.256*cos(a),.094,.019));
  dial.bead(0x211933,0,.052,.116,.068,.068,.029).wire(0x211933,.033,[[0,.019,.13],[0,-.111,.134]],.061,8);
  lid.hoop(brass,.026,-.036,.462,.462,8);
  every(8,a=>lid.leaf(brass,[.09*sin(a),-.061,.09*cos(a)],[a,1.58,0],.273,.054,ivory,.015));
  return {base,lid,dial};
}
function maple(){
  const base=new C(),spindle=new C();
  bowl(base,0x163f54,.427,.534,0xc57832);
  base.hoop(mint,.021,.18,.483).hoop(0x32aa92,.042,.244,.49);
  studs(base,16,.307,.523,ivory,.027);
  const blade=shell(0x17a89e,0xffbe4c,[[0,0,.136],[.178,.234,.308],[.391,.272,.355],[.608,.188,.328],[.812,-.063,.207],[.913,-.319,.008]],0xaffbe0);
  const wing=shell(0x82e6b5,0xffbf4f,[[0,0,.022],[.214,.274,.14],[.421,.424,.173],[.71,.602,.189],[.916,.691,.143],[1.121,.673,.003]],0xf8ffc4);
  for(let i=0;i<4;i++)wing.bead(0xffffff,.083,.331+.136*i,.352+.097*i,.017);
  spindle.turn(0x623127,[[.002,.316],[.34,.355],[.261,.412],[.112,.693],[.126,.809],[.002,.825]]);
  spindle.hoop(sun,.026,.756,.133);
  for(let i=0;i<3;i++)spindle.leaf(i===0?ivory:mint,[0,.78,0],[i*TAU/3,1.14,0],.352,.109,0xffe6a3);
  gem(blade,0,.373,.282,.088,0x50fcec);
  return {base,blade,wing,spindle};
}
function shrine(){
  const base=new C(),lid=new C(),clasp=new C(),root=new C(),beacon=new C();
  bowl(base,dark,.651,.68,0xe68c34);
  base.hoop(0xffc15c,.023,.191,.631).hoop(0xc56b22,.043,.571,.678);
  every(12,(a,i)=>{
    const panel=new C();
    panel.bead(i%2?0x9a4933:0x7d3129,0,.378,.613,.185,.236,.065,0,.14)
     .wire(brass,.019,[[0,.211,.657],[-.077,.311,.671],[0,.49,.695],[.073,.32,.671],[0,.211,.657]]);
    base.add(panel,T(0,0,0,a));
  });
  // Las raíces se aflojan para dejar salir la voz de la abuela.
  root.wire(0x542029,.107,[[0,-.224,.317],[.074,-.162,.184],[.029,.056,.046],[-.033,.247,.094],[0,.547,.009]],.046,9);
  root.wire(0xc06527,.029,[[.012,-.207,.392],[.086,-.136,.26],[.046,.072,.126],[-.034,.261,.162],[0,.563,.043]],.013);
  for(const s of pair){
    root.wire(brass,.04,[[0,.102,.069],[s*.121,.231,.087],[s*.166,.418,.016]],.016);
    root.leaf(sun,[s*.134,.304,.062],[0,.031,-s*.85],.194,.058);
  }
  lid.turn(wood,[[.001,-.017],[.699,0],[.716,.076],[.671,.215],[.55,.314],[.284,.406],[.001,.427]],24);
  lid.hoop(brass,.052,.026,.713).hoop(ivory,.017,.065,.719);
  every(14,(a,i)=>{
    const tile=new C();
    tile.bead(i%2?0x913126:0xb04a25,0,.217,.524,.164,.338,.087,0,-1.035);
    tile.wire(0xf6a735,.017,[[0,.421,.247],[.128,.261,.609],[.159,.107,.702]],.014);
    tile.bead(sun,0,.196,.663,.042,.058,.032,0,-.43);
    lid.add(tile,T(0,0,0,a));
  });
  lid.hoop(sun,.054,.416,.297).hoop(soil,.043,.467,.247);
  const carving=new C().wire(0x6a2c2d,.078,[[0,.435,0],[-.078,.579,0],[.042,.808,0],[0,.957,0]],.031);
  for(const s of pair){
    carving.wire(brass,.048,[[0,.566,0],[s*.212,.641,.013],[s*.373,.851,0],[s*.383,.955,0]],.023);
    for(let i=0;i<3;i++)carving.leaf(i===0?0xf66b13:0xffbb27,[s*(.196+.066*i),.612+.086*i,0],[.146*s,0,-s*(1.46-i*.49)],.266-i*.028,.081,ivory);
  }
  lid.add(carving);
  gem(lid,0,.745,.021,.127,0xff8423);
  clasp.bead(soil,0,0,0,.269,.304,.069).loop(brass,.038,0,0,.054,.249,.297)
    .loop(ivory,.011,0,0,.085,.222,.266);
  for(const s of pair){
    clasp.leaf(sun,[0,-.242,.077],[0,0,-s*1.17],.342,.066);
    clasp.bead(sun,s*.245,0,.091,.052);
  }
  const drop=new C().turn(0xff9a18,[[.001,-.173],[.1,-.143],[.137,-.051],[.117,.041],[.02,.216],[.001,.235]],10,{squashZ:.65});
  drop.star(0xffed86,0,-.031,.094,.084).bead(snow,-.046,.037,.081,.017);
  beacon.add(drop,T(0,0,.098));
  lid.hoop(brass,.027,-.034,.519).hoop(0x9b491f,.021,-.039,.46);
  every(12,a=>lid.leaf(0xe37720,[.143*sin(a),-.055,.143*cos(a)],[a,1.57,.14],.247,.072,ivory,.021));
  lid.bead(sun,0,-.041,0,.108,.042,.108);
  return {base,lid,root,clasp,beacon};
}

const moulds={dew20:basket,heart:bud,key:safe,samara:maple,amber:shrine};
export const nests={
  dew20: {name:'Cestillo de rocío',color:[.27,.96,1],h:.663,r:.59,delay:.14,span:.5,noise:'reed'},
  heart: {name:'Flor de savia',color:[1,.34,.23],h:.938,r:.79,delay:.37,span:.73,noise:'bud'},
  key:   {name:'Caja de resina',color:[1,.76,.19],h:1.027,r:.79,delay:.54,span:.67,noise:'latch'},
  samara:{name:'Vaina del arce',color:[.42,1,.71],h:1.27,r:.86,delay:.65,span:.96,noise:'wingCase'},
  amber: {name:'Relicario de la Encina',color:[1,.54,.132],h:1.351,r:1,delay:.98,span:1.06,noise:'oak'}
};
function cast(g,id){
  const pool=g.G.cases||(g.G.cases={});
  if(!pool[id]){
    const pieces=moulds[id]();
    for(const k in pieces)pieces[k]=pieces[k].build(g.r);
    pool[id]=pieces;
  }
  return pool[id];
}
export function drawChest(g,e){
  const {x,y,z,content:id}=e,t=g.time,style=nests[id],m=g.mats,r=g.r;
  const kit=cast(g,id),D=(name,M,mat=m.painted,ov)=>r.draw(kit[name],mat,M,ov);
  const k=clamp(e.open,0,1),sh=e.shake||0,sq=e.sq||0;
  const alive=e.opened?0:1,wait=e.busy?0:alive;
  const pulse=.5+.5*cos(t*2.7+x*.72),b=.014*pulse*wait;
  const M=T(x,y,z,e.yaw+sh*.021*sin(t*39),0,.017*sh*sin(t*32),1+sq*.08-b*.55,1-sq*.133+b,1+sq*.08-b*.55);
  const open=smooth(0,1,k);
  D('base',M);
  if(id==='dew20'){
    D('handle',A(M,0,.398,0,0,open*1.91+wait*.094*sin(t*1.7+x)));
    D('lid',A(A(M,0,.441,-.456,0,-1.991*open,0),0,0,.456));
  }else if(id==='heart'){
    every(6,(a,i)=>{
      const u=smooth(i*.043,.744+i*.049,k);
      D('lobe',A(A(M,0,.26,0,a),0,0,.304,0,1.67*u+.045*pulse*wait));
      D('sepals',A(A(M,0,.166,0,a+PI/6),0,0,.254,0,.913*smooth(0,.71,k)));
    });
    D('cup',A(M,0,.112,0,t*.29,0,0,.48+.52*open));
  }else if(id==='key'){
    const turn=(e.opened?1:sh)*PI*.5;
    D('lid',A(A(M,0,.634,-.657,0,-1.793*smooth(.21,1,k),0),0,0,.657));
    for(const s of pair)D('dial',A(A(M,0,0,0,s===1?0:PI),0,.526-.246*smooth(0,.32,k),.715,0,.74*open,turn,.99-.32*open));
  }else if(id==='samara'){
    every(5,(a,i)=>{
      const u=smooth(.04*i,.774+.04*i,k);
      D('blade',A(A(M,0,.417,0,a+1.23*open),0,0,.26,0,1.408*u+.047*pulse*wait));
    });
    for(const s of pair)D('wing',A(A(M,0,.433,0,s*PI/2),0,0,.316,0,1.165*open+wait*.087*sin(t*2.75+x)));
    D('spindle',A(M,0,.197*sin(PI*open),0,open*9+t*.146));
  }else{
    every(5,(a,i)=>D('root',A(A(M,0,.267,0,a+PI/5),0,0,.632,0,1.164*smooth(.019*i,.476+i*.053,k))));
    const u=smooth(.261,1,k);
    D('lid',A(A(M,0,.674,-.633,0,-1.938*u,0),0,0,.633));
    for(const s of pair){
      const lock=A(A(M,0,0,0,s===1?0:PI),0,.652-.309*smooth(0,.37,k),.762,0,open*.63,0,1-.387*open);
      D('clasp',lock);
      if(!e.opened||k<.32)D('beacon',lock,m.lantern,{tint:[.91+.2*pulse,.76+.24*pulse,.8,1]});
    }
  }
  const light=(e.glow||0)+alive*(.142+.091*pulse)*(1+sh);
  if(light>.018){
    const col=style.color,amount=style.r;
    r.draw(g.G.quadXZ,m.glowAdd,A(M,0,.064,0,0,0,0,amount*2.97),{tint:[...col,.61*light]});
    if(e.glow>.02){
      r.draw(g.G.rays,m.rays,A(M,0,style.h+2.92,0,t*1.79,0,0,1.143,-3.18,1.143),{tint:[...col,.352*e.glow]});
      r.draw(g.G.quadXZ,m.glowAdd,T(x,y+.61,z,g.cam.yaw,1.5,0,amount*1.47),{tint:[...col,e.glow*.52]});
    }
    if(alive){
      const n=id==='amber'?6:id==='dew20'?2:4;
      for(let j=0;j<n;j++){
        const a=t*.852+TAU*j/n,f=(t*.43+.618*j+x)%1,s=.158*sin(PI*f);
        if(s<.004)continue;
        r.draw(g.G.quadXZ,m.partAdd,T(x+sin(a)*amount*.9,y+.29+f*(style.h+.264),z+cos(a)*amount*.9,g.cam.yaw,1.44,a,s),{tint:[...col,.86]});
      }
    }
  }
  if(e.item&&e.itemS>.002){
    const a=Math.atan2(g.cam.eye[0]-x,g.cam.eye[2]-z);
    const lift=e.reveal||0;
    e.item(g,T(x,y+e.itemY,z,a+.31*sin(t*4.3)+(1-lift)**2*TAU*(id==='samara'?2:1),id==='samara'?1.09:0,.085*sin(t*3),e.itemS));
  }
  g.shadow(x,z,style.r*1.172);
}

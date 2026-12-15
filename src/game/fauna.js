// Cada especie tiene una silueta, un material de caparazón y un gesto de aviso.
// Las piezas son las mismas en el campo y en el cuaderno. Eje +Z hacia el hocico.
import { carve, inlay } from './carving.js';
import { MB } from '../engine/mesh.js';
import { M4, TAU, lerp, smooth } from '../engine/math.js';
import { sph, tube } from './models.js';

const sides=[-1,1], ink=0x25192e, plum=0x472443, sun=0xffad33, ivory=0xffefb4, mint=0x6eedcd;
const {sin,cos,PI}=Math;
const dye=(hex,k=1)=>[Math.min(1,(hex>>16)*k/255),Math.min(1,((hex>>8)&255)*k/255),Math.min(1,(hex&255)*k/255),1];
const shell=c=>(x,y,z,t,a,nx,ny,nz)=>dye(c,.78+.22*ny+.09*nz-.07*nx);
function oval(m,c,x,y,z,w,h=w,d=w,yaw=0,rx=0,rz=0,res=5){
  const b=new MB().lathe(sph(1,1,res),res*2,{color:typeof c==='number'?shell(c):c});
  m.add(b,M4.trs(x,y,z,yaw,rx,rz,w,h,d));
}
function cord(m,c,r,pts,end=r,n=6){
  tube(m,pts,t=>lerp(r,end,t),n,{color:(t,x,y,z)=>dye(typeof c==='function'?c(t):c,.88+.17*y+.07*z)});
}
// Élitros con una quilla central y dos costillas de ámbar. Los dos faldones
// nacen de los mismos cortes para que no quede una zanja en el lomo.
function elytra(m,color,trim,y,z,w,h,d){
  const sections=[[-1.21,.018,-.22],[-1.06,.37,-.14],[-.74,.72,-.028],
    [-.3,.96,.04],[.18,1,.04],[.52,.94,0],[.83,.66,-.061],[1,.035,-.086]];
  const ribs=[[0,.97],[.042,1],[.37,.91],[.67,.76],[.71,.712],[.94,.39],
    [1,.083],[.96,-.13],[.927,-.18],[.723,-.47],[.04,-.69],[0,-.69]];
  const pos=(i,j,side)=>{
    const [u,r,lift]=sections[i],[x,v]=ribs[j];
    return [side*w*x*r,y+(v*r+lift)*h,z+d*(u-.174*x*r)];
  };
  for(const side of sides){
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<ribs.length-1;j++){
      const c=j===0||j>=9?ink:j===7||j===3&&i!==1?trim:color;
      const pts=[pos(i,j,side),pos(i+1,j,side),pos(i+1,j+1,side),pos(i,j+1,side)];
      if(side<0)pts.reverse();
      m.quad(pts,[[0,0],[1,0],[1,1],[0,1]],pts.map(p=>dye(c,.78+.238*(p[1]-y)/h+.067*(p[2]-z)/d)));
    }
    for(const i of [3,4,5]){
      const [x,b,a]=pos(i,5,side);
      carve(m,'gem',i===4?ivory:trim,x,b,a,w*.087,h*(i===4?.214:.134),d*.063,side*1.1,0,-side*.55);
    }
  }
}
// Placas encajadas, con labio delantero y una punta sobre cada pata.
function shellPlate(m,col,rim,x,y,z,w,h,d,pitch=0){
  const arch=new MB().lathe([[.01,-1],[.77,-.88],[.99,-.48],[1,.37],[.99,.57],[.96,.625],[.97,.78],[.83,.84],[.01,.92]],16,{
    warp:(x,u,v)=>[x*(1-.139*u),u-.19*Math.abs(x),v<.32?v:.32+.49*(v-.32)],
    color:(x,u,v,t,a)=>dye(u>.59&&u<.79?rim:u<-.51?ink:col,.849-.224*v+.042*cos(8*a))
  });
  m.add(arch,M4.trs(x,y,z,0,PI/2+pitch,0,w,d,h));
}
function frond(m,from,to,w,c,tip=ivory){
  const d=to.map((v,i)=>v-from[i]),l=Math.hypot(...d),p=d.map((v,i)=>from[i]+v*.5);
  carve(m,'leaf',c,...p,w,l*.564,w*.281,Math.atan2(d[0],d[2]),Math.acos(d[1]/l));
  cord(m,tip,w*.115,[from,p,to],w*.035,4);
}
// Parejas de ojos sobre una pieza independiente que se cierra, se entorna y se abre.
function eyes(m,x,z,r,col,kind){
  const gaze=m.gaze=new MB();
  const [aspect,height,pupil,brow]={
    weevil:[.84,.85,.77,0],boss:[.94,.97,.68,.46],wasp:[1.31,.86,.61,0],
    gall:[.91,1,.43,.57],sapgall:[.9,1.14,.65,-.13],pillbug:[1.02,.72,.72,0],
    bigbug:[.9,1.13,.53,-.42],spider:[.72,.89,.73,0],burrower:[.94,.78,.59,.22],
    centipede:[1.08,.69,.38,0],stag:[1.17,.71,.67,.59]
  }[kind];
  for(const s of sides){
    const E=new MB();
    const keen=kind==='wasp'||kind==='stag'||kind==='boss'||kind==='gall';
    const shy=kind==='bigbug'||kind==='weevil'||kind==='sapgall';
    const slant=keen?.32:shy?-.17:.07;
    const lens=M4.trs(s*x,0,z,s*.57,0,s*slant,aspect*r,height*r,r);
    const pupilMesh=new MB(),pw=keen?.36:pupil*.83,ph=keen?.549:pupil*.731+.081;
    // El ojo de la avispa se compone de facetas oscuras. El reflejo gira
    // con la mirada. La araña tiene tres pares auxiliares sin cejas.
    if(kind==='wasp'){
      inlay(E,ink,0,0,.22,1.043,1.15,.257,.16);
      for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){
        carve(E,'gem',j===0?0x174157:0x376f74,j*.464,k*.48+.136*(j===0),.489,.257,.278,.093,0,0,.3);
      }
      inlay(pupilMesh,0xd4ffed,-s*.174,.129,.61,.082,.484,.033,.31);
      m.add(E,lens);gaze.add(pupilMesh,lens);continue;
    }
    if(kind==='spider')for(let j=0;j<3;j++)
      carve(E,'gem',0xff8058,s*(.2+.887*j),1.37-.196*j,.077-.127*j,.31,.441,.285,0,.195,-s*.25);
    inlay(E,ink,0,0,.26,1.103,.943,.217,.227);
    inlay(E,kind==='weevil'?0xc87c3d:col,0,-.072,.443,.943,.744,.172,.177);
    inlay(pupilMesh,0x23162a,-s*.093,-.064,.659,pw,ph,.079);
    if(kind!=='centipede'&&kind!=='spider')inlay(pupilMesh,0xfff8d3,-.129-s*.102,.149,.754,.115,.143,.049);
    gaze.add(pupilMesh,lens);
    if(kind==='weevil'||kind==='burrower')
      cord(E,kind==='weevil'?0xf3943b:0xc9a663,.068,[[-1,.19,.427],[-.52,-.729,.437],[.18,-.891,.436],[.759,-.531,.444],[1,.192,.421]],.027);
    if(kind==='boss'){
      for(let j=0;j<2;j++)carve(E,'crest',ink,s*(.791+.194*j),.771-j*.174,.31,.141,.46,.085,0,0,-s*.934);
    }
    if(kind==='pillbug')carve(E,'tile',0x4389a1,0,.76,.345,1.05,.42,.13,0,0,.15*s);
    else if(brow)cord(E,ink,.166,[[s*-.942,.813-brow*.43,.438],[s*.101,.98,.354],[s*1.32,.82+brow*.63,-.135]],.039);
    m.add(E,lens);
  }
}
function weevil(queen){
  const body=new MB(),face=new MB(),nose=new MB(),leg=new MB(),frill=new MB();
  oval(body,plum,0,.4,-.14,.32,.29,.42,0,0,0,8);
  elytra(body,queen?0x84274c:0x97372c,queen?0xffb946:0xbc7c3d,.465,-.16,.362,.323,.445);
  oval(body,ink,0,.405,.205,.28,.266,.24,0,0,0,8);
  carve(body,'cuff',queen?0xd0632a:0xfea634,0,.415,.245,.301,.104,.261,0,1.466);
  carve(body,'keel',queen?0x582043:0x503047,0,.417,.439,.239,.21,.215);
  eyes(face,.135,.58,.103,queen?0xff8c32:ivory,queen?'boss':'weevil');
  for(const s of sides){
    cord(frill,t=>t>.7?sun:ink,.017,[[s*.108,0,.45],[s*.19,.16,.43],[s*.32,.23,.33],[s*.36,.215,.255]],.011);
    carve(frill,'crest',sun,s*.356,.215,.251,.031,.083,.024,-s*.55,-1.73);
    carve(body,'gem',0xe3754a,s*.191,.371,.558,.016,.047,.013,s*.67,0,-s*.59);
    if(!queen){
      carve(body,'scute',0x502231,s*.244,.419,.173,.11,.187,.134,.53*s,-.41,-s*.37);
      carve(body,'barb',0xb35d29,s*.262,.509,.175,.057,.168,.042,.65*s,-.613,-s*.51);
    }
    if(queen){
      for(let j=0;j<3;j++)frond(body,[s*.18,.54,.24],[s*(.632-.149*j),.616+.22*j,.17-j*.1],.104,j===1?0xea6232:0xb73040,sun);
      cord(body,sun,.026,[[0,.54,.659],[s*.128,.609,.562],[s*.201,.646,.44]],.019);
      oval(body,0xffde75,s*.20,.65,.44,.037);
    }
  }
  if(!queen){
    // Una bellotita de las que roba en el Claro, sujeta con dos briznas.
    oval(body,0xe68c30,.016,.802,-.263,.132,.199,.135,0,-.52,-.32,7);
    oval(body,0x69323c,.059,.923,-.331,.159,.087,.164,0,-.52,-.32,7);
    cord(body,plum,.029,[[.064,.944,-.336],[.092,1.052,-.391],[.167,1.063,-.438]],.022);
    frond(body,[.091,1.022,-.376],[-.196,1.087,-.443],.083,0x86b233,0xffdf53);
    for(const s of sides)cord(body,ivory,.011,[[s*.357,.584,-.143],[s*.293,.718,-.19],[s*.112,.812,-.224],[0,.91,-.168]],.008,4);
  }
  carve(body,'gem',queen?sun:0xff9634,0,.578,.566,.048,.083,.027,0,-.8);
  cord(nose,0x6e3540,.093,[[0,0,0],[0,.008,.103],[0,-.023,.21],[0,-.094,.316],[0,-.144,.38]],.05,10);
  oval(nose,0xd78b42,0,-.097,.318,.066,.028,.064,0,-.94);
  carve(nose,'boot',ink,0,-.145,.38,.061,.084,.057,0,2.29);
  cord(leg,plum,.062,[[0,0,0],[.12,.102,0],[.188,.076,0],[.245,-.028,0],[.289,-.2,0]],.03);
  carve(leg,'tile',0xca5930,.19,.081,0,.044,.086,.041,0,0,.61);
  carve(leg,'boot',ink,.294,-.221,.019,.055,.045,.092);
  return {body,face,nose,leg,frill};
}
function wasp(){
  const body=new MB(),face=new MB(),tail=new MB(),feet=new MB(),frill=new MB(),wing=new MB();
  oval(body,ink,0,0,0,.18,.165,.19);
  carve(body,'cuff',0xb65821,0,0,.092,.204,.082,.182,0,PI/2);
  for(const side of sides){
    for(let j=0;j<3;j++)frond(body,[.078*side,.099,.085],[side*(.326-j*.058),.064+j*.089,-.159],.084,j===1?0xdf6a24:0xffc634,ivory);
  }
  carve(body,'keel',0xe8a027,0,.027,.25,.238,.211,.152);
  carve(body,'tile',0x3e2535,0,.09,.38,.185,.092,.051,0,-.26);
  eyes(face,.126,.367,.104,0x82e0d1,'wasp');
  for(const s of sides){
    cord(frill,ink,.018,[[s*.07,0,.256],[s*.133,.15,.25],[s*.22,.19,.175]],.011);
    frond(frill,[s*.194,.18,.19],[s*.26,.212,.12],.027,0xe4652c);
    cord(body,ink,.026,[[s*.066,-.051,.367],[s*.048,-.146,.46]],.007);
    for(let i=0;i<3;i++){
      const z=.123-i*.11;
      cord(feet,ink,.019,[[s*.074,-.07,z],[s*(.19+i*.03),-.151,z-.05],[s*.19,-.295,z-.232]],.012);
      carve(feet,'crest',sun,s*.19,-.295,z-.232,.017,.046,.021,0,-2.36);
    }
  }
  tail.add(new MB().lathe([[.021,-.59],[.108,-.49],[.129,-.45],[.159,-.44],[.191,-.363],[.191,-.347],
    [.2,-.33],[.207,-.245],[.198,-.23],[.189,-.217],[.166,-.138],[.153,-.131],[.118,-.093],[.057,-.005]],12,{
    color:(x,y,z,t,a)=>dye((y<-.45||y>-.346&&y<-.221||y>-.134)?ink:0xffb91b,.881-.161*sin(a))
  }),M4.trs(0,0,0,0,PI/2));
  cord(tail,0x461e32,.071,[[0,0,-.48],[0,0,-.616],[0,-.04,-.777]],.003);
  for(let j=0;j<2;j++){
    const edge=(t,y)=>[(.948-j*.371)*t,.05*t,-.22*j*t-.253*t-.083*j+y*Math.sin(Math.PI*t)**.52*(.123-j*.038)];
    for(let i=0;i<12;i++){
      const a=i/12,b=(i+1)/12,C=[.95,1,1,1];
      wing.quad([edge(a,1),edge(b,1),edge(b,-1),edge(a,-1)],[[a,0],[b,0],[b,1],[a,1]],[C,C,C,C]);
    }
  }
  return {body,face,tail,feet,frill,wing};
}
function bloom(sap){
  const body=new MB(),face=new MB(),lips=new MB(),frill=new MB(),petal=sap?0x238b97:0xc62640;
  carve(body,sap?'crest':'jaw',sap?0x194462:0x802337,0,.557,0,.399,.43,.392);
  for(let i=0;i<9;i++){
    const a=TAU*i/9,x=sin(a),z=cos(a),back=1-z;
    const l=.22+back*.106;
    carve(body,'leaf',i%2?petal:sap?0x38baa9:0xef5034,x*.316,.46+.081*back,z*.316,.211,l,.094,a,.136+back*.178);
    if(i>0&&i!==8)carve(body,'leaf',sap?mint:0xffae36,x*.422,.454+.101*back,z*.422,.033,l*.67,.016,a,.159+back*.186);
    frond(body,[0,.23,0],[x*(sap?.454:.558),.201+.061*(i%2),z*(sap?.454:.558)],.154,i%2?0x4b8c37:0x8db539,0xd4e96e);
    const r=sap?.143+.074*(i%2):.34+.076*(i%2);
    frond(frill,[x*.039,-.055,z*.039],[x*r,(sap?.373:.143)+.067*sin(i*3),z*r],sap?.086:.118,sap?mint:0xffac20);
  }
  cord(body,0x498927,.107,[[0,0,0],[.047,.17,0],[0,.327,0]],.073);
  eyes(face,.176,.35,.117,sap?mint:ivory,sap?'sapgall':'gall');
  lips.lathe([[.081,0],[.117,.01],[.136,.069],[.164,.157],[.159,.176],[.11,.168],[.082,.064],[.001,.061]],9,{
    color:(x,y,z,t)=>dye(t>.72?ink:sap?mint:0xffa53e,.786+y)
  });
  const cheek=new MB();
  carve(cheek,'tile',sap?0x37a4af:0xff6935,0,0,0,.114,.181,.076,0,.057,-.078);
  carve(cheek,'gem',sap?mint:0xffc460,0,.025,.077,.034,.082,.012);
  return {body,face,lips,frill,cheek};
}
function pill(big){
  const body=new MB(),face=new MB(),frill=new MB(),ball=new MB();
  const rim=big?0xd4a265:0x87bbb2,plate=big?0xb34331:0x39739a;
  oval(body,ink,0,.235,0,.454,.213,.685,0,0,0,8);
  oval(body,ivory,0,.084,0,.366,.093,.61);
  const ribs={};
  for(let i=0;i<7;i++){
    const body=ribs['rib'+i]=new MB();
    const z=(i-3)*.199,w=Math.sqrt(1-z*z*1.64);
    shellPlate(body,i%2?plate:big?0x813144:0x35527a,rim,0,.26,z,.532*w,.359*w,.214,-.18);
    for(const s of sides){
      carve(body,'scute',i%2?plate:big?0x802734:0x2c4667,.438*s*w,.239,z,.129*w,.202*w,.164,.073*s,-.43,s*.22);
      carve(body,'barb',rim,.495*s*w,.209,z,.041,.132,.093,.12*s,2.62,s*.57);
    }
    if(big)cord(body,t=>t>.49?ivory:sun,.087,[[0,.41*w+.13,z],[0,.56*w+.13,z-.067],[0,.65*w+.13,z-.173]],.004);
  }
  carve(body,'jaw',big?plum:0x223152,0,.241,.668,.292,.236,.21);
  eyes(face,.14,.822,.101,rim,big?'bigbug':'pillbug');
  for(const s of sides){
    cord(frill,big?sun:ink,big?.046:.024,[[s*.1,.01,.691],[s*.154,.19,.788],[s*.272,.226,.92],[s*.329,.17,.974]],.012);
    carve(frill,'tile',rim,s*.329,.17,.974,.033,.066,.024,0,2.14,-s*.44);
    if(big)frond(body,[s*.07,.236,.879],[s*.388,.267,.904],.072,ivory);
  }
  if(!big){
    // El rocío se queda atrapado entre las placas.
    for(const [x,y,z,r] of [[-.19,.583,-.17,.063],[.12,.627,.037,.086],[.254,.526,.266,.048]]){
      oval(body,0x46c9bd,x,y,z,r);
      oval(body,ivory,x-r*.34,y+r*.73,z+r*.48,r*.28);
    }
  }
  if(big){
    // Un remiendo mal cosido en la coraza que aún le arregla el tío.
    oval(body,0x27647b,-.427,.326,.128,.057,.127,.186,.06,-.13,-.25);
    for(let i=0;i<5;i++)oval(body,ivory,-.483,.268+.031*i,.255-i*.06,.011,.036,.009,0,.55,0);
  }
  oval(ball,ink,0,0,0,.492,.492,.492);
  for(let k=0;k<10;k++){
    const a=k*TAU/10,y=cos(a),z=sin(a);
    shellPlate(ball,k%2?plate:big?0x822d41:0x35527a,rim,0,y*.301,z*.301,.469,.246,.224,a);
    if(big)cord(ball,sun,.06,[[0,y*.48,z*.48],[0,y*.66,z*.66]],.006);
  }
  return {body,face,frill,ball,...ribs};
}
function spider(){
  const body=new MB(),face=new MB(),limbs={};
  carve(body,'scute',0x341e41,0,.11,-.084,.434,.403,.523,0,-.18);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    carve(body,'tile',i%2?0xb8374c:0x612042,.324*sin(a),.233,-.08+.371*cos(a),.146,.174,.059,a,-.34,.12);
  }
  // La araña se ha tejido un cuello de encaje sobre el abdomen.
  const knot=(a,k)=>[.426*sin(a)*k,.091+.412*Math.sqrt(1-k*k),-.08+.481*cos(a)*k];
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    cord(body,0xffba8e,.01,[knot(a,.1),knot(a,.4),knot(a,.69),knot(a,.876)],.016,4);
    for(const k of [.48,.79])cord(body,ivory,.01,[knot(a,k),knot(a+PI/8,k*.88),knot(a+PI/4,k)],.009,4);
  }
  carve(body,'gem',0xffb950,0,.505,-.08,.084,.12,.038,0,PI/2);
  carve(body,'wedge',ink,0,-.038,.386,.308,.241,.242);
  eyes(face,.12,.592,.113,0xff8ea8,'spider');
  for(const s of sides){
    carve(body,'gem',0xffbb60,s*.211,.102,.511,.034,.07,.029,s*.49,0,-s*.59);
    cord(body,ivory,.05,[[s*.081,-.14,.55],[s*.086,-.19,.607],[s*.029,-.343,.655]],.007);
    for(let i=0;i<4;i++){
      const m=limbs['leg'+(s<0?i:i+4)]=new MB(),a=(i-1.6)*.6,z=sin(a)*1.17+.141,x=s*cos(a)*1.16;
      cord(m,0x392044,.052,[[s*.213,0,.1+sin(a)*.23],[x*.65,.469,z*.69],[x*.914,-.127,z],[x*1.048,-.368,z*1.18]],.023);
      carve(m,'crest',0xd73655,x*.652,.47,z*.69,.046,.104,.058,a,-.279,-s*.56);
      cord(m,sun,.041,[[x*.835,.049,z*.898],[x*.875,-.042,z*.941]],.036);
    }
  }
  return {body,face,...limbs};
}
function miner(){
  const body=new MB(),face=new MB(),frill=new MB();
  carve(body,'jaw',0x572c39,0,.329,.575,.299,.246,.253);
  eyes(face,.151,.748,.102,0xffd686,'burrower');
  elytra(body,0x814537,0xfca439,.36,-.066,.501,.335,.54);
  // Casco de tierra con un cristal de savia.
  carve(frill,'boot',0xbd612e,0,.015,.519,.348,.048,.301);
  carve(frill,'bell',0xfba038,0,.092,.544,.266,.124,.235);
  cord(frill,ivory,.034,[[.114,.124,.52],[.183,.27,.54]],.025);
  carve(frill,'gem',0x5ffadb,.18,.281,.54,.11,.086,.093,0,0,-.34);
  carve(body,'wedge',ink,0,.275,.844,.129,.082,.094);
  for(const side of sides)carve(body,'crest',ivory,.114*side,.218,.911,.037,.123,.039,0,2.358,.106*side);
  const splinter=carve(new MB(),'barb',0x8c572b,0,0,0,.077,.37,.11);
  return {body,face,frill,splinter};
}
function cent(){
  const body=new MB(),face=new MB(),seg=new MB(),tail=new MB(),frill=new MB();
  carve(body,'keel',0x673141,0,.242,.055,.488,.239,.412);
  eyes(face,.225,.396,.099,0xff7844,'centipede');
  for(const s of sides)for(let k=0;k<3;k++)carve(body,'barb',0xca5228,s*(.314-.069*k),.37+k*.027,-.058*k,.056,.18+.037*k,.057,0,-.8,-s*.44);
  for(const s of sides){
    cord(frill,ink,.028,[[s*.21,.02,.22],[s*.308,.188,.31],[s*.512,.255,.515],[s*.597,.14,.69]],.014);
    carve(frill,'leaf',sun,s*.597,.14,.69,.042,.11,.022,0,2.176);
    frond(body,[s*.08,.37,.09],[s*.36,.628,-.151],.119,0xd94728,sun);
    cord(body,ivory,.068,[[s*.218,.16,.363],[s*.269,.106,.57],[s*.107,.099,.722]],.01);
  }
  for(const m of [seg,tail]){
    const f=m===tail?.72:1;
    shellPlate(m,m===tail?0xff9842:0xb83931,sun,0,.242,0,.446*f,.265,.368,-.19);
    if(m===tail){
      for(let j=-1;j<2;j++)frond(m,[.023*j,.367,-.11],[.266*j,.563-.086*j*j,-.665+.109*j*j],.104,j===0?0xf9b52e:0xe7561f,ivory);
    }
    for(const s of sides)frond(m,[s*.145,.355,.107],[s*.464*f,.524,-.21],.081,sun);
  }
  return {body,face,seg,tail,frill};
}
function stag(){
  const body=new MB(),head=new MB(),face=new MB(),frill=new MB();
  elytra(body,0x225067,0x76d9bc,.973,-.365,1.241,.773,1.533);
  oval(body,ink,0,.729,-.256,1.16,.437,1.51);
  shellPlate(body,0x173149,0x47bbac,0,.875,.897,1.119,.72,.949,-.18);
  carve(head,'wedge',0x294262,0,.041,0,.809,.567,.747);
  eyes(face,.44,.564,.224,0x9ffff4,'stag');
  for(const s of sides){
    for(let i=0;i<4;i++){
      const p=[s*(1.274-i*.26),1.445+i*.126,1.12-.33*i];
      frond(body,[s*.301,1.13,.822],p,.248,i%2?0x288e8a:0x5ecaa2,ivory);
    }
    cord(head,sun,.038,[[0,.277,.689],[s*.38,.465,.445],[s*.749,.325,.189]],.056);
    cord(frill,t=>t>.65?sun:0x2a2335,.125,[[s*.296,.033,.263],[s*.53,.465,.09],[s*.801,.76,-.17],[s*.842,1.108,-.391]],.015,8);
    cord(frill,sun,.068,[[s*.621,.594,-.025],[s*.38,.895,.08]],.007);
  }
  carve(head,'gem',sun,0,.393,.601,.14,.201,.118,0,-.4);
  carve(head,'gem',0x83ffde,0,.394,.682,.096,.136,.096,0,-.4);
  return {body,head,face,frill};
}

const build={weevil:()=>weevil(false),boss:()=>weevil(true),wasp,gall:()=>bloom(false),sapgall:()=>bloom(true),
  pillbug:()=>pill(false),bigbug:()=>pill(true),spider,burrower:miner,centipede:cent,stag};
export function fauna(g,id){
  const pool=g.G.fauna||(g.G.fauna={});
  if(!pool[id]){
    const parts=build[id](), baked={};
    parts.gaze=parts.face.gaze;
    for(const [k,v] of Object.entries(parts))baked[k]=v.build(g.r);
    pool[id]=baked;
  }
  return pool[id];
}
const pivots={weevil:[.461,.55],boss:[.461,.55],gall:[.79,.891],sapgall:[.79,.891],
  wasp:[.098,.193],pillbug:[.281,.402],bigbug:[.281,.402],spider:[-.004],burrower:[.391,.566],centipede:[.301,.382],stag:[.103,.32]};
const signals=new Set(['wind','aim','warn','coil','chargeWind','sweepWind','jumpWind','curl']);
export function expression(g,id,M,ov,e){
  const A=fauna(g,id),[h,j]=pivots[id],st=e?.st;
  const t=g.time+(e?.home?.x??M[12])*.17, tell=signals.has(st)||e?.swell>.4;
  const shut=st==='sleep'||st==='dying'||e?.flash>.7||e?.doze>.64;
  const skittish=id==='weevil'||id==='bigbug'||id==='centipede';
  const proud=id==='wasp'||id==='stag';
  // La vibración llega con retraso. El aviso de ataque siempre tiene prioridad.
  const dist=e?.pd??Infinity;
  const u=g.echo&&!tell&&!shut&&!e?.stun&&dist<10 ? g.echo.t-dist*.034 : -1;
  const beat=k=>smooth(0,.084,k)*(1-smooth(.093,.31,k));
  const answer=beat(u)*.72+beat(u-.227)+.66*beat(u-.56);
  const attention=1-smooth(5.2,11,dist);
  const glance=attention?sin(e.pa-e.yaw)*attention:0;
  const concern=id==='boss'&&!tell&&!shut&&e?.savedYoung?.28:0;
  const lid=shut?.08:tell?(skittish?1.19:.64):
    (proud?.88:1)-concern-.79*smooth(.967,.9997,cos(.81+t*(skittish?3.7:1.7)+.56*sin(t*.71)));
  const tilt=tell?-.33:concern?.49:shut?.47:e?.stun>0?.25+sin(t*19)*.18:sin(t*2.8)*.047;
  const nod=sin(t*2)*.003+answer*(proud?-.009:.018);
  const scaleY=lid*(1+answer*(proud?-.46:skittish?.4:.23));
  const xlook=glance*(id==='stag'?.06:.031)+(1-attention)*.014*Math.tanh(6*sin(t*(skittish?3.7:1.55)));
  const tiltY=attention?Math.tanh(g.player.y+.61-M[13]-h)*.019:0;
  const draw=(m,T)=>g.r.draw(m,g.mats.plainLit,M4.mul(M,T),ov);
  draw(A.face,M4.trs(0,h+nod,0,0,0,0,1,scaleY,1));
  draw(A.gaze,M4.trs(xlook,h+nod+(tiltY+.007*answer)*scaleY,0,0,0,0,1,scaleY,1));
  if(A.frill){
    const weight=id==='burrower'?.11:id==='wasp'||id==='bigbug'||id==='pillbug'?.32:1;
    const wave=answer*(skittish?-.53:proud?.33:-.26);
    draw(A.frill,M4.trs(0,j+(id==='burrower'?.09*answer:0),0,0,(tilt+wave)*weight,
      sin(t*3.1)*.059-(.11+.18*answer)*glance+answer*.127*sin(u*24)));
  }
  return answer;
}
export function drawFlower(g,id,M,ov,sw=0,puff=0,e){
  const A=fauna(g,id),ms=.78+.58*sw+puff*.72;
  g.r.draw(A.body,g.mats.plainLit,M,ov);
  const answer=expression(g,id,M,ov,e);
  const snort=(.5+.5*sin(g.time*3.1+M[12]))**12;
  for(const side of sides)g.r.draw(A.cheek,g.mats.plainLit,M4.mul(M,
    M4.trs(.267*side,.537,.312,.57*side,0,0,.83+.48*sw+.21*snort+.25*puff+.32*answer)),ov);
  g.r.draw(A.lips,g.mats.plainLit,M4.mul(M,M4.trs(0,.554,.408,0,PI/2+.1,0,ms,1+sw*.85,ms)),ov);
}
export function specimen(g,id,put,time=g.time){
  if(!build[id])return false;
  const a=fauna(g,id), [h,j]=pivots[id], s=({stag:21,spider:55,centipede:56,wasp:62})[id]||65;
  const y=({gall:-.56,sapgall:-.56,wasp:0,spider:-.07,stag:-1.12})[id]??-.371;
  const show=(m,t,mat=g.mats.plainLit)=>put(m,mat,s,y,{m:t,lry:-.66+.36*sin(time*1.47),lrx:.14});
  show(a.body);
  const z=id==='stag'?1.45:0,dy=z?.82:0;
  if(a.head)show(a.head,M4.trs(0,dy,z));
  const blink=1-.91*smooth(.976,.999,cos(time*2.08));
  show(a.face,M4.trs(0,h+dy,z,0,0,0,1,blink,1));
  show(a.gaze,M4.trs(.018*sin(time*2.44),h+dy,z,0,0,0,1,blink,1));
  if(a.frill)show(a.frill,M4.trs(0,j+dy,z,0,.073*sin(time*4),.072*cos(time*3)));
  if(a.nose){
    show(a.nose,M4.trs(0,.384,.589));
    for(let i=-1;i<=1;i++)for(const d of sides)show(a.leg,M4.trs(.17*d,.26,i*.21,-d*i*.5,0,0,d,1,1));
  }
  if(a.tail&&!a.seg){show(a.tail,M4.trs(0,-.02,-.1,0,-.4));show(a.feet);
    for(const d of sides)show(a.wing,M4.trs(d*.07,.134,.02,0,0,d*(.41+.29*sin(time*28)),d,1,1),g.mats.wing);}
  if(a.seg){show(a.seg,M4.trs(0,0,-.43));show(a.tail,M4.trs(0,0,-.87));}
  if(a.cheek)for(const d of sides)show(a.cheek,M4.trs(.267*d,.537,.312,.57*d));
  if(a.lips)show(a.lips,M4.trs(0,.554,.408,0,PI/2));
  if(id==='spider')for(let i=0;i<8;i++)show(a['leg'+i]);
  const x=g.G.x2||{};
  if(id==='boss')show(x.bossCrown);
  if(id==='stag')for(const d of sides)show(d>0?x.stagJawR:x.stagJawL,M4.trs(d*.36,.88,1.81));
  if(id==='pillbug'||id==='bigbug'){for(let i=0;i<7;i++)show(a['rib'+i]);show(x.bugLegsA);show(x.bugLegsB);}
  return true;
}

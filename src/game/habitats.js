import { drawPrints } from './footfalls.js';
// Oficios del bosque. Se colocan contra superficies ya sólidas, sin ocupar el camino.
import { M4, TAU, smooth } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { hex, rng } from '../engine/tex.js';
import { sph, tube } from './models.js';
const {sin,cos}=Math;
const dye=(c,k)=>[...hex(c).map(x=>x*k),1];
const paint=c=>(x,y,z,t,a,nx,ny)=>dye(c,.78+.28*ny+.09*nx);
function oval(m,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
  m.add(new MB().lathe(sph(1,1,5),10,{color:paint(c)}),M4.trs(x,y,z,ry,rx,rz,w,h,d));
}
function stem(m,c,pts,r,end){
  tube(m,pts,t=>r*(1-t)+end*t,6,{color:(t,nx,ny)=>dye(c,.76+.24*ny+.09*nx)});
}
export function mushroom(m,lit,x,y,z,s,cave,rand){
  const k=rand()-.5;
  stem(m,cave?0x5589a0:0xffe4ae,[[x,y-.1,z],[x+k*s*.13,y+s*.42,z],[x+k*s*.36,y+s*.84,z]],s*.17,s*.113);
  const a=M4.trs(x+k*s*.36,y+s*.84,z,0,0,k*.46,s);
  const hat=new MB(),rim=new MB();
  hat.lathe([[.01,-.05],[.27,-.036],[.535,-.063],[.574,0],[.48,.139],[.348,.247],[.18,.297],[.001,.311]],14,{
    color:(xx,yy,zz,t,ang,nx,ny)=>dye(yy<0?cave?0xa9fff4:0xffdb9c:cave?0x167ca3:0xdc3721,.83+.27*ny+.082*sin(ang*3))
  });
  for(let i=0;i<10;i++){
    const t=i*.628, r=i%2?.404:.28,h=i%2?.202:.278;
    oval(rim,cave?0x7affff:0xffe4a6,r*sin(t),h,r*cos(t),.039+i%3*.016,.021,.058,t,-.47);
  }
  for(let i=0;i<14;i++){
    const t=i*TAU/14;
    stem(rim,cave?0x78eee5:0xb76f44,[[.109*sin(t),-.054,.109*cos(t)],[.51*sin(t),-.06,.51*cos(t)]],.017,.009);
  }
  m.add(hat,a);(cave?lit:m).add(rim,a);
}
function porch(m,lit,x,y,z,angle,size){
  const block=new MB(),lamp=new MB(),A=M4.trs(x,y,z,angle,0,0,size);
  // Entrada de corteza, dintel de seta y dos ventanas cruzadas.
  oval(block,0x52273a,0,.427,0,.408,.565,.165);
  for(let i=-2;i<=2;i++){
    const a= i*.125,h=.845-i*i*.041;
    block.box(a-.058,0,.093,a+.058,h,.178,{cb:dye(0x244348,1),ct:dye(i%2?0x498c82:0x64ab87,1)});
  }
  oval(lamp,0xffd686,.17,.312,.192,.037,.039,.037);
  for(const s of [-1,1]){
    oval(block,0x562935,s*.549,.744,-.064,.207,.207,.14);
    oval(lamp,0xffc15b,s*.549,.744,.021,.171,.171,.066);
    for(const a of [0,Math.PI/2])oval(block,0x592c35,s*.549,.744,.081,.017,.19,.014,0,0,a);
  }
  oval(block,0xd9512c,0,1.017,-.071,.91,.144,.556,0,.1,.041);
  oval(block,0xf3973c,-.09,1.12,-.128,.705,.12,.424,0,.1,.062);
  for(let i=0;i<3;i++)oval(block,0x9c7658,0,-.013,.32+i*.217,.477-i*.056,.086,.215);
  m.add(block,A);lit.add(lamp,A);
}
function shelves(m,lit,x,y,z,a,r,cave){
  const A=M4.trs(x,y,z,a,0,0,r);
  const bark=new MB(),shrooms=new MB();
  stem(bark,cave?0x483149:0x683824,[[.13,-.39,-.76],[0,-.08,-.18],[.08,.67,-.15],[.12,1.08,-.13],[.19,1.34,-.6]],.21,.097);
  for(let i=0;i<4;i++){
    const w=.43*(1-i*.11),X=.24*sin(i*2.7),Y=i*.354;
    oval(bark,cave?0x165876:0xb44524,X,Y,0,w,.131,w*.84,0,0,.079);
    oval(shrooms,cave?0x7af6e7:0xffb956,X,Y-.026,.027,w*1.02,.049,w*.84,0,0,.079);
  }
  m.add(bark,A); (cave?lit:m).add(shrooms,A);
}
export function habitat(w,set,ramp,cell){
  const {W,H,wall,water,vd,fch,def}=w, id=def.id, cave=def.sky==='skyDark';
  const rand=rng(W*71+H), m=set('painted'),lit=set('lantern');
  const spores=w.spores=[];
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const k=j*W+i,x=(i+.5)*cell,z=(j+.5)*cell;
    if(vd[k]||ramp[k]||water[k]||wall[k])continue;
    const y=w.hAt(x,z);
    if(fch[k]==='T'){
      const a=Math.atan2(W-x,H-z);
      for(let q=0;q<4;q++){
        const d=q*1.56+a,r=1.46;
        shelves(m,lit,x+sin(d)*r,y+.87+rand()*2.13,z+cos(d)*r,d,1.5,cave);
        stem(m,0x564633,[[x+sin(d)*.93,y+2,z+cos(d)],[x+sin(d+.25)*1.61,y+.39,z+cos(d+.25)*1.61],[x+sin(d+.19)*2.34,y-.063,z+cos(d+.19)*2.34]],.33,.038);
      }
      if(!cave&&id!=='epilogo')porch(m,lit,x+sin(a)*1.52,y,z+cos(a)*1.52,a,1.02);
    }
    if(fch[k]==='m'&&id!=='epilogo')mushroom(m,lit,x-.18,y,z+.23,.91+rand()*.65,cave,rand);
    // Dibujar sólo en las caras interiores de pared, dejando libres las salidas.
    if(!'. fpg'.includes(fch[k]))continue;
    const edge=[1,-1,W,-W].find(q=>wall[k+q]&&!vd[k+q]);
    if(!edge||rand()>(cave?.4:.168))continue;
    const a=edge===1?-Math.PI/2:edge===-1?Math.PI/2:edge===W?Math.PI:0;
    const X=x-.879*sin(a),Z=z-.879*cos(a),r=rand();
    if(r<.44){
      const size=.68+rand()*(cave?.83:1.04);
      mushroom(m,lit,X,y,Z,size,cave,rand);
      if(cave)spores.push([X,y+.89*size,Z]);
    }else if(r<.74){
      shelves(m,lit,X,y+.762,Z,a,.96+rand()*.79,cave);
      if(cave)spores.push([X,y+1.452,Z]);
    }else{
      const b=2.7+rand()*1.66;
      stem(m,0x644337,[[X,y-.14,Z],[X+sin(a+.8)*.16,y+.56,Z+cos(a+.8)*.16],[X-.19*cos(a),y+b*.64,Z+.19*sin(a)],[X-sin(a)*.42,y+b,Z-cos(a)*.42]],.219,.087);
      for(let n=0;n<3;n++)oval(m,cave?0x288888:0x8db946,X,y+.89+n*.39,Z,.363,.096,.159,a,.16,(n%2?1:-1)*.52);
    }
  }
  if(id==='claro'){
    // La escuela de la Encina. Las dos ventanas son los dos golpes.
    porch(m,lit,23,1.49,22.58,0,.8);
    for(const s of [-1,1]){
      const x=23+s*1.23;
      mushroom(m,lit,x,w.hAt(x,21.94),21.94,.83,false,rand);
    }
    for(const [x,z,r] of [[17.1,36.1,1.48],[30,35,1.72],[16.4,36,1.11],[10.5,26.8,1.16],[35.8,22.3,1.86]]){
      mushroom(m,lit,x,w.hAt(x,z),z,r,false,rand);
    }
  }
}
// La iluminación de una zona se aplica a la escenografía. Los actores y las
// recompensas conservan sus propios pigmentos para poder leerlos en sombra.
const weather={
  arroyo:[[.35,.725,.675],[10,68,.93],[.98,1.015,.993],[.91,1,1.068]],
  claro:[[.693,.736,.563],[9.4,56,.93],[1.042,1,.953],[1,1,1]],
  hondonada:[[.84,.484,.336],[9,57,.95],[1.024,.986,.989],[1.06,.941,.866]],
  helechal:[[.294,.631,.539],[8,58,.915],[.978,1.003,1],[.818,1.04,1.05]],
  charca:[[.42,.699,.769],[12,64,.941],[.993,1.003,1.047],[.897,1.012,1.121]],
  musgal:[[.161,.273,.469],[5,43,.965],[.946,.991,1.096],[.756,.876,1.09]],
  madriguera:[[.078,.177,.234],[4.9,39,.964],[.949,1.017,1.064],[.79,.893,1.04]],
  raices:[[.187,.09,.294],[4,32,.977],[.988,.97,1.1],[.883,.704,1.03]],
  tocon:[[.325,.101,.091],[6,44,.968],[1.064,.98,.939],[.991,.788,.663]],
  ramas:[[.885,.653,.573],[13,86,.864],[1.036,.984,.975],[1.121,.973,.83]]
};
export function lightZone(g,id){
  const env=g.r.env, v=weather[id];
  if(v){[env.fogC,env.fogP,env.grade]=v.slice(0,3).map(a=>a.slice());g.envTint=[...v[3],1];}
  g.world.day=id==='musgal'?.32:id==='ramas'?.82:g.skyMat===g.mats.skyDark?0:1;
  g.world.beam=id==='musgal'?[.54,.742,1]:id==='madriguera'?[.44,.967,1]:id==='raices'?[.75,.565,1]:[1,.828,.515];
  g.world.colors={};
  if(id==='hondonada'){
    for(const k of ['leaves','leafMass','farTops'])g.world.colors[k]={tint:[1.75,.809,.48,1]};
    for(const k of ['fern','herb','tuft','grass','rock'])g.world.colors[k]={tint:[.83,.928,.898,1]};
    g.world.colors.path={tint:[1.032,.953,.897,1]};
  }
}
export function traces(g){
  const w=g.world,cam=g.cam;
  drawPrints(g);
  for(const [x,y,z] of w.spores){
    const e=cam.eye,dist=Math.hypot(e[0]-x,e[2]-z);
    if(dist>15)continue;
    const yaw=Math.atan2(e[0]-x,e[2]-z),b=.82+.17*sin(g.time*2+x);
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,y,z,yaw,Math.PI/2,0,1.9*b),{tint:[.12,.748,1,.327*b]});
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,w.hAt(x,z)+.065,z,0,0,0,2.42),{tint:[.11,.86,1,.228*b]});
  }
}

// Piña de las losas. Las escamas son pequeñas cuñas de madera con el borde
// levantado. Guardamos los cantos de apoyo en la misma pasada que la talla.
import { M4, TAU, smooth, clamp } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { tube } from './models.js';
import { carve, tint } from './carving.js';

const uv=[[0,0],[1,0],[1,1],[0,1]];
const paint=c=>()=>tint(c,1);
const white=paint(0xffffff);
const radial=(a,r,y,x=0)=>[Math.sin(a)*r+Math.cos(a)*x,y,Math.cos(a)*r-Math.sin(a)*x];

function cone(g){
  const wood=new MB(), sap=new MB(), hull=[[0,-.728,0],[.075,.906,.027]];
  wood.lathe([[.001,-.721],[.31,-.71],[.52,-.54],[.592,-.28],[.584,.04],
    [.48,.335],[.32,.564],[.159,.733],[.001,.79]],14,{color:paint(0x53242a)});
  // Y del pico, radio, ancho, número de escamas.
  const tiers=[[-.48,.67,.242,8],[-.273,.816,.281,9],[-.052,.851,.29,9],
    [.168,.798,.279,9],[.374,.675,.25,8],[.552,.506,.214,7],[.704,.314,.161,6],[.782,.168,.104,5]];
  tiers.forEach(([y,r,w,n],row)=>{
    const l=w/.28;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+row*.36+.059*Math.sin(row*7+i);
      const h=y+.024*Math.sin(i*37+row*2),v=.88+.111*Math.cos(i*11+row*43);
      // Sección de la raíz al pico y vuelta por el interior de la escama.
      const band=(W,Y,R,lift,c,light)=>[-1,-.38,0,.38,1].map(u=>{
        const f=1-Math.abs(u);
        const point=radial(a,r+l*(R-.139*(1-f)**1.65),h+l*(Y+lift*f),w*W*u);
        return {point,col:tint(c,v*(.8+.16*f+.04*u)*light)};
      });
      const bands=[
        band(.38,-.297,-.28,.018,0x552331,1),
        band(.815,-.203,-.105,-.061,0x984029,1),
        band(.978,-.106,-.029,-.047,0xe37535,1),
        band(.86,-.094,0,.066,0xffb84f,1),
        band(.645,-.059,-.023,.106,0xffdc83,1),
        band(.581,-.046,-.085,.064,0x9a4827,1),
        band(.33,-.09,-.29,.013,0x42192a,1)
      ];
      for(let j=1;j<bands.length;j++){
        const b=bands[j],p=bands[j-1];
        for(let q=0;q<4;q++){
          const face=[p[q],p[q+1],b[q+1],b[q]];
          wood.quad(face.map(o=>o.point),uv,face.map(o=>o.col));
        }
        for(const q of [0,4]){
          const F=[p[q].point,b[q].point,radial(a,r-.27*l,h-.084*l,(q?1:-1)*.49*w),bands[0][q].point];
          wood.quad(q?F:F.reverse(),uv,F.map(()=>tint(0x672931,v)));
        }
      }
      for(const q of [0,2,4])hull.push(bands[3][q].point);
      hull.push(bands[4][2].point);
      // Un ombligo oscuro en la punta y una lágrima de resina en algunas.
      if(row<7)carve(wood,'gem',0x78322a,...radial(a,r-.009*l,h-.116*l),w*.161,.052*l,.024*l,a,.31);
      if(row>=1&&row<=5&&(i+row*2)%4===0){
        carve(sap,'gem',0x6fffe0,...radial(a,r+.003*l,h-.107*l),w*.134,.057*l,.029*l,a,.32);
      }
    }
  });
  // Cicatriz en la base y brote corto que delata cada cambio de orientación.
  wood.lathe([[.001,-.726],[.16,-.727],[.23,-.711],[.27,-.726],[.41,-.656]],10,
    {color:(x,y,z,t)=>tint(t<.35?0xffb957:0xae542d,1)});
  tube(wood,[[0,.646,0],[0,.792,0],[.085,.9,.026]],t=>.081-.036*t,7,{color:paint(0x874125)});
  for(const s of [-1,1]){
    carve(wood,'leaf',s<0?0x7fbb45:0xbedd48,.049+s*.128,.854,.033,.058,.176,.038,.29,0,-s*1.12);
  }
  return {wood:wood.build(g.r),sap:sap.build(g.r),hull};
}

// La losa lleva los mismos ojos de resina. Los pétalos quedan visibles
// alrededor de la piña incluso con el pistón hundido.
function socket(g){
  const base=new MB(), cap=new MB(), lights=new MB();
  base.lathe([[1.208,-.12],[1.208,.055],[1.136,.135],[1.039,.137],[.976,.084],[.966,.018],[.001,.018]],16,
    {color:(x,y,z,t)=>tint(y>.13?0xeb9947:y>.05?0x8e452c:0x492736,.94+.06*Math.sin(t*35))});
  cap.lathe([[.934,-.066],[.94,.127],[.86,.19],[.754,.19],[.683,.169],[.001,.169]],16,
    {color:(x,y,z,t)=>tint(y<.15?0x794133:t<.41?0xf9aa53:0x214555,1)});
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    carve(base,'gem',0x502832,...radial(a,1.103,.136),.112,.045,.147,a);
    carve(lights,'gem',white,...radial(a,1.103,.16),.066,.037,.103,a);
    carve(cap,'leaf',0xda7c3e,...radial(a,.46,.184),.165,.246,.05,a,Math.PI/2);
    carve(cap,'leaf',0x6fffe0,...radial(a,.455,.209),.078,.158,.028,a,Math.PI/2);
  }
  carve(cap,'cuff',0xfebb55,0,.177,0,.234,.054,.234);
  carve(cap,'gem',0xa9ffcd,0,.211,0,.157,.085,.157);
  return {base:base.build(g.r),cap:cap.build(g.r),lights:lights.build(g.r)};
}

export function drawPlate(g,e){
  const {base,cap,lights}=g.G.pineSeat??=socket(g);
  const {x,y,z,down}=e,still=g.opts.still;
  const pulse=still?0:Math.sin(g.time*3);
  const color=e.on?[1,.68,.19]:[.22,.95,.81];
  const flash=still?0:Math.sin(Math.PI*e.flash);
  g.r.draw(base,g.mats.painted,M4.trs(x,y,z));
  g.r.draw(cap,g.mats.painted,M4.trs(x,y-.15*down,z));
  g.r.draw(lights,g.mats.lantern,M4.trs(x,y+flash*.092,z),{tint:[...color,1]});
  g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,y+.246-down*.105,z,0,0,0,1.85+flash*.6),
    {tint:[...color,.29+pulse*.062+flash*.32]});
  g.shadow(x,z,1.33);
}

// Una sola indicación, en la casilla de destino. Las dos hojas se juntan
// cuando la bellota empieza a hacer fuerza.
function print(g){
  const m=new MB();
  for(const s of [-1,1]){
    const p=[[0,0,.239],[s*.294,0,-.198],[s*.097,0,-.109],[0,0,.026]];
    m.quad(p,uv,p.map(()=>white()),[0,1,0]);
  }
  return m.build(g.r);
}
export function drawCone(g,e){
  const {wood,sap,hull}=g.G.pineWood??=cone(g);
  const {x,y,z,spin,wob}=e;
  const rock=g.opts.still?0:Math.sin((1-wob)*9)*wob;
  const rot=M4.mul(M4.trs(0,0,0,0,rock*.125*e.dz,-rock*.125*e.dx),spin);
  let support=.7;
  for(const [a,b,c] of hull)support=Math.max(support,-rot[1]*a-rot[5]*b-rot[9]*c);
  rot[12]=x;rot[13]=y+support;rot[14]=z;
  g.r.draw(wood,g.mats.plainLit,rot);
  g.r.draw(sap,g.mats.lantern,rot,{tint:e.onPlate?[1,.68,.16,1]:[.72,1,1,1]});
  g.shadow(x,z,1.12);
  if(e.onPlate||e.mv||e.stuck)return;
  const p=g.player,X=x-p.x,Z=z-p.z,d=Math.hypot(X,Z);
  if(d>4||Math.abs(y-p.y)>.65||p.busy||!p.onGround)return;
  const dx=Math.abs(X)>Math.abs(Z)?Math.sign(X):0,dz=dx?0:Math.sign(Z);
  const open=e.free(g,dx,dz),mark=g.G.pinePrint??=print(g);
  const f=(1-smooth(2.2,4,d)),phase=g.opts.still?0:Math.sin(g.time*4);
  const color=open?[1,.83,.31]:[1,.26,.12];
  const load=clamp(e.pushT/.26,0,1);
  const X1=x+dx*2,Z1=z+dz*2;
  const [ex,,ez]=g.cam.eye;
  const behind=smooth(.3,1,((x-ex)*dx+(z-ez)*dz)/Math.max(.01,Math.hypot(x-ex,z-ez)));
  const floor=open?g.world.hAt(X1,Z1):y;
  const plate=g.ents.some(o=>o.held!==undefined&&Math.hypot(o.x-X1,o.z-Z1)<.8);
  for(let i=0;i<(open?2:1);i++){
    const reach=(open?1.56+.51*behind:1.04)+phase*.062+i*(.452-.142*load)+load*.188;
    const s=(i?.83:1.06)+behind*.25;
    g.r.draw(mark,g.mats.streak,M4.trs(x+dx*reach,floor+(plate?.3:.06)+behind*.19,z+dz*reach,Math.atan2(dx,dz),0,0,s),
      {tint:[...color,f*(.82+.17*load-.095*i)]});
  }
}

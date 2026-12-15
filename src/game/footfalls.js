import { M4, smooth } from '../engine/math.js';
import { hex } from '../engine/tex.js';

// El contacto se calcula contra el suelo dibujado, incluidas las esquinas
// desplazadas de la rampa. La física sigue consultando World.hAt.
function groundPlane(tile,x,z){
  const [a,b,c,d]=tile.points;
  const tris=tile.path?
    [[a,b,tile.center],[b,c,tile.center],[c,d,tile.center],[d,a,tile.center]]:
    [[a,b,c],[a,c,d]];
  for(const [o,u,v] of tris){
    const dx=u[0]-o[0],dz=u[2]-o[2],ex=v[0]-o[0],ez=v[2]-o[2];
    const det=dx*ez-ex*dz;
    if(Math.abs(det)<.00001)continue;
    const t=((x-o[0])*ez-(z-o[2])*ex)/det,f=((z-o[2])*dx-(x-o[0])*dz)/det;
    if(t<0||f<0||t+f>1)continue;
    const dy=u[1]-o[1],ey=v[1]-o[1];
    return {y:o[1]+dy*t+ey*f,sx:(dy*ez-ey*dz)/det,sz:(ey*dx-dy*ex)/det};
  }
}
function sole(g,x,z,side,tile,wet,meadow){
  const p=g.player,w=g.world;
  let plane=groundPlane(tile,x,z);
  if(!plane){
    const k=tile.index;
    for(const n of [k-1,k+1,k-w.W,k+w.W]){
      if(!w.tiles[n])continue;
      plane=groundPlane(w.tiles[n],x,z);
      if(plane)break;
    }
  }
  if(!plane||Math.abs(plane.y-p.y)>.23||w.waterAt(x,z)>plane.y)return;
  const {y,sx,sz}=plane;
  const matrix=M4.trs(x,y+.017,z,p.yaw+side*1.12,0,0,.142,1,.211);
  matrix[1]=sx*matrix[0]+sz*matrix[2];
  matrix[9]=sx*matrix[8]+sz*matrix[10];
  const marks=w.tracks||(w.tracks=[]);
  if(marks.length>=16)marks.shift();
  marks.push({matrix,time:g.time,life:wet?3.4:meadow?1.27:2.56,
    color:hex(wet?0x18263a:meadow?0x18350e:0x401e17),opacity:wet?.79:meadow?.39:.55});
}
export function footfall(g,x,z,side){
  const w=g.world,p=g.player;
  const k=Math.floor(x/w.cell)+Math.floor(z/w.cell)*w.W,tile=w.tiles[k];
  if(!tile||p.swim)return;
  const wet=p.wet>.4,wood=w.def.theme==='stump'||w.def.theme==='canopy';
  const cave=w.def.theme==='burrow',moss=w.def.theme==='moss';
  const meadow=!wood&&!cave&&!tile.road;
  if(!wood||wet)sole(g,x,z,side,tile,wet,meadow);
  g.sfx(wet?'squelch':wood?'stepWood':tile.ramp?'stepStone':cave?'stepCave':tile.road?'stepTrail':moss?'stepMoss':'stepGrass');
  const drift=w.trailRand;
  const color=wet?0xb8edff:wood?0xedb460:cave?0xb7b5ca:meadow?moss?0x8ec86e:0xc2cd56:0xe1b580;
  const [r,green,b]=hex(color);
  const count=g.opts.still?1:wet||tile.ramp?3:2;
  for(let n=0;n<count;n++){
    const a=drift()*6.283,l=.29+drift()*.65;
    const dust=!meadow&&!wet&&!wood&&n===0;
    const type=wet?'drop':dust?'dust':meadow?'tuft':'chip';
    g.fx.add(type,{x,y:p.y+.049,z,vx:-p.vx*.171+l*Math.sin(a),vz:-p.vz*.171+l*Math.cos(a),
      vy:dust?.39:.68+drift()*1.08,grav:dust?0:8.51,size:dust?.126:.033+drift()*.032,
      grow:dust?1.37:0,rot:a,spin:drift()*9-4,floor:p.y+.013,life:dust?.347:.446,
      r,g:green,b,a:dust?.275:.87});
  }
}
export function drawPrints(g){
  const marks=g.world.tracks;
  if(!marks)return;
  for(const {matrix,time,life,color,opacity} of marks){
    const t=(g.time-time)/life;
    if(t>=1||g.world.waterAt(matrix[12],matrix[14])>matrix[13])continue;
    g.r.draw(g.G.quadXZ,g.mats.sole,matrix,{tint:[...color,opacity*smooth(1,.23,t)]});
  }
}

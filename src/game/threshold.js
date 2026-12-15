// Telones cóncavos tras los arcos. Cada bosque se insinúa a través del
// anterior, sin cargar otro mapa ni crear geometría de colisión.
import {M4, smooth} from '../engine/math.js';
import {MB} from '../engine/mesh.js';
import {material} from '../engine/gl.js';
import {rng} from '../engine/tex.js';
import {Carving,cache,T,mul,brass,sun,ivory} from './goldsmith.js';
import {carve} from './carving.js';
import {places} from './canopy.js';
import {CELL} from './world.js';

const {sin,cos,PI}=Math;
function backdrop(g,id){
  const [,sound,dark,mid,lit,edge]=places[id],water=id==='arroyo'||id==='charca';
  const cave=sound==='hollowAir',r=rng(317+id.charCodeAt(2));
  const cv=document.createElement('canvas');cv.width=cv.height=384;
  const c=cv.getContext('2d');
  function ink(d,col){c.fillStyle=col;c.fill(new Path2D(d));}
  function oval(x,y,a,b,col,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,PI*2);c.fillStyle=col;c.fill();
  }
  function wash(x,y,rad,colors){
    const l=c.createRadialGradient(x,y,0,x,y,rad);
    colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));
    c.fillStyle=l;c.fillRect(0,0,384,384);
  }
  wash(192,214,177,[edge,lit,mid,dark]);
  for(let i=0;i<34;i++){
    const x=r()*384,w=1+r()*16,y=201+r()*34;
    c.fillStyle=mid+'62';c.fillRect(x,0,w,y);
    oval(x,y,37,8,mid+'91');
    oval(x,y-130,27,42,mid+'74');
  }
  wash(188,202,114,[edge+'d9',edge+'00']);
  // Hitos a contraluz.
  if(id==='hondonada'){
    ink('M194 218 L204 161 L221 161 L232 218 Z M193 164 L211 143 L231 164Z',mid);
    c.save();c.translate(212,171);c.rotate(.56);
    for(let i=0;i<4;i++){ink('M-2 0 L-2 -56 L9 -56 L8 -18 L1 -16 L1 0Z',mid);c.rotate(PI/2);}
    c.restore();oval(213,190,3,5,edge);
  }else if(id==='claro'||id==='charca'){
    for(const [x,y] of [[125,223],[236,207],[268,222]]){
      c.save();c.translate(x,y);
      ink('M-19 0 L-15 -28 L19 -28 L23 0Z M-28 -27 Q-13 -53 6 -51 Q27 -46 30 -28 Z',mid);
      oval(5,-9,4,8,edge);oval(-9,-17,3,3,edge);c.restore();
    }
  }else if(cave||id==='musgal'){
    for(let i=0;i<16;i++){
      const x=56+r()*272,y=52+r()*127;
      c.fillStyle=dark+'86';c.fillRect(x,0,1.6,y);
      oval(x,y,3,7,edge);wash(x,y,22,[edge+'9e',edge+'00']);
    }
  }
  const floor=c.createLinearGradient(0,206,0,323);
  floor.addColorStop(0,lit);floor.addColorStop(.38,mid);floor.addColorStop(1,dark);
  ink('M0 204 Q92 200 146 216 Q242 210 384 193 V384 H0Z',floor);
  ink(water?'M0 242 Q180 191 384 240 V384 H0Z':'M203 213 C116 241 300 227 91 339 L295 350 C299 236 138 250 214 213Z',edge+'65');
  for(let i=0;i<380;i++){
    const x=r()*384,y=212+r()*117;
    oval(x,y,(water?16:6)*r()+1,r()*1.7,r()>.6?edge+'54':dark+'57',water?0:r()-.5);
  }
  if(id==='musgal'||id==='madriguera'){
    for(const [x,y,t] of [[106,244,1.26],[162,226,.63],[246,234,.9],[277,248,1.44]]){
      c.save();c.translate(x,y);c.scale(t,t);
      ink('M-3 0 Q3 -10 -4 -29 L5 -29 Q10 -10 3 0Z',mid);
      ink('M-19 -25 Q-18 -44 0 -45 Q17 -46 20 -25 Q4 -18 -19 -25',lit);
      oval(0,-25,19,4,edge);oval(-6,-39,3,2,edge);
      wash(1,-26,24,[edge+'b3',edge+'00']);c.restore();
    }
  }else if(id==='raices'||id==='tocon'){
    ink('M131 76 C265 97 70 284 275 193 Q105 251 197 136 Q228 76 131 76 M211 45 C310 139 172 149 264 244 Q212 201 237 155 Q290 59 211 45',mid);
  }else if(id==='ramas'){
    ink('M16 166 Q141 236 365 102 Q211 244 123 206 Q54 202 16 214Z',mid);
    for(let i=0;i<24;i++)oval(66+r()*250,128+r()*88,10,3,edge+'ba',r()*PI);
  }else if(id==='helechal'){
    for(const x of [105,268])for(let i=0;i<12;i++){
      const side=x>192?-1:1;
      for(const d of [-1,1])oval(x+side*64*sin(i/9)+d*7,241-i*8,26-i*1.6,4,mid,d*.51);
    }
  }
  for(const sign of [-1,1]){
    c.save();c.translate(192,0);c.scale(sign,1);
    ink('M71 -3 Q85 89 101 129 Q86 226 51 254 L140 245 L149 -5Z',mid);
    ink('M205 345 Q174 277 42 261 Q110 251 108 161 Q64 57 -11 31 L0 -1 H215Z',dark);
    for(let i=0;i<54;i++){
      const t=r()*PI/2,x=145*sin(t),y=227-147*cos(t);
      oval(x,y,21+r()*31,8+r()*8,r()>.66?mid:dark,t+r()-.5);
    }
    for(let i=0;i<65;i++){
      const x=26+r()*157,y=246+r()*85;
      oval(x,y,7+r()*28,2+r()*4,r()>.45?mid:dark,r()*2.2-1.6);
      if(i%4===0)oval(x,y,2,2,edge);
    }
    c.restore();
  }
  wash(186,187,190,[edge+'1f',lit+'0b',dark+'e6']);
  // El borde superior se pierde entre las ramas, sin delatar el rectángulo.
  c.globalCompositeOperation='destination-in';
  wash(192,273,263,['#fff','#fff','#fff','#fff0']);
  if(id==='tocon'){
    c.fillStyle='#fff';c.beginPath();c.ellipse(192,298,183,221,0,0,PI*2);c.fill();
  }
  const pixels=c.getImageData(0,0,384,384).data;
  for(let i=0;i<pixels.length;i+=4){
    const d=(r()-.5)*14;
    pixels[i]+=d;pixels[i+1]+=d;pixels[i+2]+=d;
  }
  return material({lights:[1,3,5].map(i=>parseInt(edge.slice(i,i+2),16)/255),mode:4,t0:g.r.texture(pixels,384,384,{repeat:false}),blend:'blend',cut:.01,order:1,fogK:.79});
}
function recess(g){
  const m=new MB(),white=[1,1,1,1];
  const pt=(u,v)=>[u*2-1,1-v,-2.62*sin(u*PI)*sin(v*PI)];
  for(let i=0;i<16;i++)for(let j=0;j<12;j++){
    const u=i/16,v=j/12,a=(i+1)/16,b=(j+1)/12;
    const uv=[[u,v],[a,v],[a,b],[u,b]];
    m.quad(uv.map(([x,y])=>pt(x,y)),uv,[white,white,white,white]);
  }
  return m.build(g.r);
}

// Los arcos transitables llevan dos semillas colgadas del propio tronco.
// El color de su interior procede del paisaje del otro lado.
function branch(c){
  const b=new Carving().wire(0x482623,.109,[[.43,-.26,-.21],[.33,.16,0],[.09,.24,.085],[0,.126,.118]],.046)
    .wire(brass,.027,[[.43,-.19,-.091],[.29,.17,.091],[.089,.247,.177],[0,.126,.187]],.015)
    .loop(sun,.024,0,.085,.131,.086,.102);
  for(const [a,h] of [[-.7,.58],[.25,.84],[1.24,.49]]){
    b.leaf(c,[.209,.181,.045],[0,.17,a],h,.137,ivory);
  }
  return b;
}
function pod(c){
  const b=new Carving().wire(brass,.018,[[0,.054,0],[0,-.469,0]]);
  b.bead(sun,0,-.169,0,.052).bead(sun,0,-.339,0,.043);
  carve(b,'keel',c,0,-.704,0,.145,.286,.138);
  for(const s of [-1,1]){
    b.wire(0x663121,.041,[[0,-.428,0],[s*.114,-.534,0],[s*.207,-.767,0],[s*.136,-.906,0],[0,-1.02,0]],.02);
    b.wire(sun,.021,[[0,-.418,.043],[s*.114,-.534,.043],[s*.207,-.767,.043],[s*.136,-.906,.043],[0,-1.02,.043]],.011);
  }
  carve(b,'cuff',brass,0,-.488,0,.118,.043,.115);
  carve(b,'gem',sun,0,-1.077,0,.059,.093,.052);
  return b;
}
function lamplight(g,arch,yaw,id,rgb,dist){
  const time=g.opts.still?0:g.time;
  const near=smooth(9,3,dist), lit=.32+.46*near;
  const bark=cache(g,'sprig_'+id,()=>branch(parseInt(places[id][4].slice(1),16)));
  const seed=cache(g,'pod_'+id,()=>pod(parseInt(places[id][5].slice(1),16)));
  for(const [j,[x,y,z]] of arch.entries()){
    const s=(j?1:-1)*(cos(yaw)+sin(yaw));
    const base=T(x+sin(yaw)*.24,y,z+cos(yaw)*.24,yaw,0,0,s,1,1);
    const swing=g.opts.still?0:.097*sin(time*1.9+x)+.061*sin(time*2.7+z)+.21*near;
    const pendulum=mul(base,T(0,.026,.148,0,0,swing));
    g.r.draw(bark,g.mats.painted,base);
    g.r.draw(seed,g.mats.lantern,pendulum,{tint:[lit,lit,lit,1]});
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,mul(pendulum,T(0,-.704,.146,0,PI/2,0,.45+.25*near)),{tint:[...rgb,lit*.5]});
    if(near>.02)g.r.draw(g.G.quadXZ,g.mats.partAdd,mul(pendulum,T(0,-.704,.18,0,PI/2,0,.193)),{tint:[...rgb,.36*near]});
  }
}

export function thresholds(g){
  if(g.state!=='play'||g.epilogue)return;
  const w=g.world,p=g.player,cam=g.cam;
  for(const e of w.def.exits){
    if((e.need&&!g.save.flags[e.need])||!places[e.to])continue;
    const sx=e.x0<0?1:e.x1>=w.W*CELL?-1:0;
    const sz=sx?0:e.z1>=w.H*CELL?-1:1;
    const x=sx===1?.05:sx===-1?w.W*CELL-.05:(e.x0+e.x1)/2;
    const stump=e.to==='tocon';
    const z=stump?15.28:sz===1?.05:sz===-1?w.H*CELL-.05:(e.z0+e.z1)/2;
    const d=Math.hypot(p.x-x,p.z-z);
    if(d>33||(cam.eyeS[0]-x)*sx+(cam.eyeS[2]-z)*sz<.08)continue;
    const a=smooth(33,22,d);
    const y=Math.max(w.hAt(x+.65*sx,z+.65*sz),w.waterAt(x+.65*sx,z+.65*sz));
    const yaw=Math.atan2(sx,sz),width=Math.max(3.55,(sx?e.z1-e.z0:e.x1-e.x0)*.79);
    const cache=g.glimpses??={mesh:recess(g)};
    const mat=cache[e.to]??=backdrop(g,e.to);
    g.r.draw(cache.mesh,mat,M4.trs(x,y-(stump?.91:1.41),z,yaw,0,0,stump?1.67:width,stump?4.8:7.3,stump?.13:1),{tint:[1,1,1,a]});
    const rgb=mat.lights;
    if(!stump&&e.to!=='madriguera'){
      const arch=w.archways.find(([a,b])=>Math.hypot((a[0]+b[0])*.5-x,(a[2]+b[2])*.5-z)<6);
      if(arch)lamplight(g,arch,yaw,e.to,rgb,d);
    }
    const pulse=g.opts.still?1:1+.08*sin(g.time*2.7);
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x+sx,y+.049,z+sz,yaw,0,0,2.1,1,3.8),{tint:[...rgb,a*.35*pulse]});
    if(g.opts.still||d>19)continue;
    for(let i=0;i<21;i++){
      const t=(g.time*.344+i*.431)%1,b=i*6.79+3.1*t;
      const side=sin(b)*(1.55+t*.33),k=(.05+i%4*.03)*sin(t*PI);
      const px=x+sz*side+sx*3.23*t,pz=z-sx*side+sz*3.23*t;
      g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(px,y+1.24+.85*cos(b*2.2)+t*.91,pz,yaw,PI/2,0,k),{tint:[...rgb,a]});
    }
  }
}

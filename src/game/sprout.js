// Semillas de los maestros. Los recortes se pintan una vez y se guardan en
// el mismo renderer que el bosque, de modo que una rama pueda taparlos.
import { material } from '../engine/gl.js';
import { M4, clamp, smooth } from '../engine/math.js';
import { lessonShapes } from './lessons.js';

const palettes = {
  ball:  ['#8c3d37','#401d32'],
  glide: ['#206698','#17294e'],
  gust:  ['#197661','#0a3440'],
  pine:  ['#724479','#2a1e47']
};
const brown='#37192a';
function pigment(c, colors, top=-34, bottom=35) {
  const gradient=c.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>gradient.addColorStop(i/(colors.length-1),v));
  return gradient;
}
function paint(c, d, fill, color, width) {
  const path=new Path2D(d);
  if(color){ c.strokeStyle=color; c.lineWidth=width; c.stroke(path); }
  c.fillStyle=fill; c.fill(path);
}
function seed(c, kind) {
  const shell='M0 43 C-7 32 -33 25 -33 -1 C-33 -21 -16 -32 0 -33 C20 -33 33 -19 33 -2 C34 23 10 31 0 43Z';
  paint(c,shell,pigment(c,['#fff9b4','#ffc04d','#a54922','#ffda66']),brown,5);
  paint(c,'M-27 -17 Q-17 -32 6 -31 Q-14 -27 -27 -17','#fffbd6');
  paint(c,'M0 36 C-6 28 -28 21 -28 -2 C-28 -18 -14 -28 0 -28 C16 -28 28 -18 28 -2 C29 18 7 28 0 36Z',
    pigment(c,palettes[kind]),'#85361c',2.4);
  paint(c,'M-6 30 L0 24 L6 30 L0 37Z','#ffd15e');
  paint(c,'M-3 30 L0 26 L1 30 L0 34Z','#fffcbd');
  if(kind==='pine'){
    paint(c,'M8 -21 Q7 -14 14 -3 C22 13 3 24 -10 15 C-23 5 -10 -10 8 -21Z',
      pigment(c,['#fff5ab','#ffbd27','#d75317'],-12,16),'#fff2a1',2);
    paint(c,'M4 -13 Q-10 -3 -9 6 L-5 10 Q-6 1 4 -13','#fffee1');
    paint(c,'M-19 -16 L-17 -11 L-12 -9 L-17 -7 L-19 -2 L-21 -7 L-25 -9 L-21 -11Z','#fff7cc');
  }else{
    c.translate(0,-1);
    const gold=pigment(c,['#fffcea','#fff4a8','#ffc24b'],-17,18);
    paint(c,lessonShapes[kind],gold,'#fff2a0',kind==='ball'?.6:1.04);
  }
}
function leaf(c){
  paint(c,'M-22 8 Q-15 -11 4 -12 L23 -14 Q14 11 -9 10Z',
    pigment(c,['#fff5a1','#9ccc48','#37804a'],-13,10),brown,4);
  paint(c,'M-20 8 Q-9 13 8 3 L19 -10 Q6 0 -20 8','#326d44');
  paint(c,'M-21 8 Q0 -3 13 -7 Q-2 1 -21 8','#ffe17b');
}
function cutout(g, key){
  const cache=g.G.sprouts??={};
  if(cache[key])return cache[key];
  const canvas=document.createElement('canvas'), bud=key==='leaf';
  const size=canvas.width=canvas.height=bud?128:192;
  const c=canvas.getContext('2d');
  c.translate(size/2,size/2);c.scale(2,2);c.lineJoin='round';
  if(bud)leaf(c);else seed(c,key);
  const bytes=new Uint8Array(c.getImageData(0,0,size,size).data.buffer);
  const t0=g.r.texture(bytes,size,size,{repeat:false});
  return cache[key]=material({t0,cast:false,mode:4,blend:'blend',cut:.01,fogK:.08,order:bud?9:10});
}

// La medida de la insignia se calcula a la profundidad del vecino. Al
// aproximarnos se abren las hojas, sin invadir el rostro ni la copa de Vilano.
export function teachMark(g, n, kind, height) {
  const {cam,player:p,ui}=g;
  if(g.state!=='play'||g.conv||ui.dialog||cam.cine||g.passage||g.study||g.epilogue||g.oath)return;
  const d=Math.hypot(n.x-p.x,n.y-p.y,n.z-p.z);
  if(d>=26)return;
  const v=cam.view, pr=cam.proj;
  const pos=M4.point(v,n.x,n.y+height,n.z), depth=-pos[2];
  if(depth<.6)return;
  const half=depth/pr[5], right=depth/pr[0];
  if(pos[1]<-half)return;
  const open=1-smooth(5.3,12.5,d);
  const t=g.time, still=g.opts.still;
  const wave=still?0:Math.sin(2.42*t+n.x);
  const face=M4.point(v,n.x,n.y+n.hy,n.z);
  const faceDepth=Math.max(.01,-face[2]);
  const visible=(1-smooth(.92,1.03,face[1]*pr[5]/faceDepth))*
    (1-smooth(1.02,1.16,Math.abs(face[0])*pr[0]/faceDepth));
  const alpha=(1-smooth(18,26,d))*smooth(.55,1.53,depth)*visible;
  if(alpha<.005)return;
  const unit=Math.min(half,right*1.52)*(.00157+.00056*open);
  const rise=(58+3*wave)*unit;
  // Si el maestro queda en el borde alto del encuadre, el brote se
  // inclina hacia un lado. No se sujeta al borde si ya no se ve al vecino.
  const x=pos[0]/right;
  const corner=smooth(.52,.87,Math.abs(x));
  const top=half-76*unit-corner*half*(150*ui.s/ui.H);
  const shift=smooth(top-18*unit,top+38*unit,pos[1]+rise);
  // Lado fijo para que la señal no salte al cruzar el centro de la cámara.
  const side=kind==='glide'?1:-1;
  const limit=Math.max(0,right-unit*58);
  const desired=side*shift*(Math.max(.68,unit*53)+unit*46);
  const dx=clamp(pos[0]+desired,-limit,limit)-pos[0];
  const dy=Math.min(rise,top-pos[1]);
  const matrix=new Float32Array([
    v[0]*unit,v[4]*unit,v[8]*unit,0,
    v[1]*unit,v[5]*unit,v[9]*unit,0,
    v[2]*unit,v[6]*unit,v[10]*unit,0,
    n.x+v[0]*dx+v[1]*dy,n.y+height+v[4]*dx+v[5]*dy,n.z+v[8]*dx+v[9]*dy,1
  ]);
  const tilt=wave*.042-clamp(dx/(103*unit),-1,1)*.45;
  const base=M4.mul(matrix,M4.trs(0,0,0,0,0,tilt));
  const draw=(mat,x,y,r,angle,tint,flip=1)=>{
    const plane=M4.mul(M4.trs(x,y,0,0,0,angle),M4.trs(0,0,0,0,Math.PI/2,0,r*flip,1,r));
    g.r.draw(g.G.quadXZ,mat,M4.mul(base,plane),{tint});
  };
  const white=[1,1,1,alpha];
  draw(g.mats.glowAdd,0,0,67,0,[1,.57,.11,.21*alpha]);
  for(const s of [-1,1]){
    const unfold=.48-.55*open+(still?0:.076*Math.sin(t*2.42+n.x+s*.67));
    draw(cutout(g,'leaf'),s*(13+5*open),35,29,s*unfold,white,s);
  }
  draw(cutout(g,kind),0,0,48,0,white);
  if(!still){
    const k=(t+n.x*.183)%4.27;
    const a=clamp(k/.84,0,1), spark=Math.sin(Math.PI*a);
    if(k<.84)draw(g.mats.partAdd,-27+25*a,15+17*a,16*spark,.37*a,[1,.94,.62,alpha*spark]);
  }
}

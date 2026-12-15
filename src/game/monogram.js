// Cada inicial, remate y contraforma está dibujado en la misma cuadrícula
// que el broche. Las dos eles se encajan como los dientes de una llave.
import { path, paint, grad, line, star, ellipse } from './lettering.js';
import { smooth, lerp } from '../engine/math.js';
import { rng } from '../engine/tex.js';

const type={
 C:[168,198,'M165 -212Q144 -187 158 -136L118 -109C130 -163 96 -172 70 -141C42 -108 39 -42 78 -25C106 -12 134 -33 149 -55L163 -44C153 -15 123 12 79 10C-14 6 -19 -101 26 -157C56 -194 104 -199 137 -185Q148 -188 165 -212Z'],
 a:[102,126,'M9 -107C33 -134 99 -133 95 -80L92 -28Q92 -12 109 -10Q99 5 80 4Q64 4 58 -12C31 19 -8 3 2 -35Q8 -62 60 -73C67 -115 30 -110 29 -77Q18 -93 9 -107Z M60 -55Q35 -49 35 -32C35 -16 53 -18 58 -30Z'],
 s:[90,126,'M85 -135L75 -79Q55 -115 37 -103C16 -88 100 -76 86 -30C78 -5 43 14 12 0L-2 10L6 -46Q23 -14 48 -21C74 -34 9 -52 6 -79C1 -111 39 -133 72 -121Z'],
 c:[91,124,'M91 -130L78 -75Q53 -118 39 -89C24 -53 39 -2 82 -40L91 -31C71 12 8 20 1 -42C-5 -96 33 -138 77 -119Z'],
 b:[105,191,'M-5 -169Q27 -177 55 -198Q44 -159 43 -111C81 -144 116 -109 103 -56C96 -20 56 19 20 -1L0 7Q10 -38 11 -136Q12 -160 -5 -169Z M42 -89L37 -21C72 -20 79 -120 42 -89Z'],
 i:[47,123,'M-5 -104Q24 -110 49 -125L41 -33Q40 -11 54 -4L-1 5Q8 -10 8 -80Q8 -99 -5 -104Z'],
 l:[54,179,'M-7 -153Q20 -158 53 -180L43 -46Q41 -16 62 -8Q53 3 30 4Q2 5 5 -34L11 -127Q12 -144 -7 -153Z'],
 o:[123,130,'M123 -68Q116 -2 59 10Q-3 5 1 -58C5 -152 131 -143 123 -68Z M47 -86C32 -63 42 -15 59 -16C73 -17 90 -78 71 -93Q56 -102 47 -86Z']
};
let width=0;
export const word=[...'Cascabillo'].map((key,i)=>{
  const [w,h,d]=type[key];
  width+=[0,-2,7,9,5,6,9,7,7,4][i];
  const glyph={key,w,h,d,x:width+w*.5};
  width+=w;
  return glyph;
});
for(const g of word)g.x-=width*.5;

const ink='#0b1c21',rim='#56221b';
const layers=new Map();
function cut(g,back){
  const key=g.key+back;
  if(layers.has(key))return layers.get(key);
  const cv=document.createElement('canvas'),W=g.w+104;
  cv.width=W*2;cv.height=614;
  const c=cv.getContext('2d'),d=path(g.d);
  c.scale(2,2);c.translate(52,244);
  c.lineCap=c.lineJoin='round';
  if(back){
    const stamp=(x,y,color,w)=>{
      c.save();c.translate(x,y);paint(c,d,color,color,w);c.restore();
    };
    stamp(2,14,'#071c1f',29);
    stamp(2,11,'#cc8433',25);
    stamp(2,9,'#421e20',26);
    stamp(1,8,'#932e16',18);
    stamp(0,0,'#1d171a',18);
  }else{
    // Bisel de cobre, veta rojiza, cara pulida y perfil de pan de oro.
    paint(c,d,'#e28835',rim,10);
    line(c,d,grad(c,-g.h,0,'#fced85','#f59326','#96321d'),5.6);
    c.save();c.clip(d,'evenodd');
    const glow=grad(c,-g.h,10,'#fff4bf','#fff0a1','#ffcf54','#ef8826','#c44719');
    c.fillStyle=glow;c.fillRect(-18,-220,W,250);
    paint(c,'M-25 -227H243V-148Q146 -50 -25 -60Z','#fffccd44');
    paint(c,'M-8 -50Q76 -9 192 -65L220 35H-8Z','#ae240b2a');
    const rand=rng(476+g.h);
    for(let i=0;i<38;i++){
      const x=rand()*g.w,y=-rand()*g.h;
      ellipse(c,x,y,.3+rand()*.64,2+rand()*11,i%2?'#a44f1329':'#fffcdc51',.37+rand()*.31);
    }
    function edge(x,y,col,w){
      c.save();c.translate(x,y);line(c,d,col,w);c.restore();
    }
    edge(-3,-5,'#86371c',6);edge(-2,-3,'#c45b1a',5.5);
    edge(3,5,'#fffad3',5.7);edge(1,2,'#fffef3',3.3);
    line(c,d,grad(c,-g.h,0,'#fffeda','#ffe992','#ffbd44'),3);
    if(g.key==='C'){
      line(c,'M32 -65C14 -107 60 -181 114 -171M33 -43Q47 -16 76 -14','#ffe58f',2.4);
      paint(c,'M28 -62L35 -51L32 -44L25 -52Z','#ffedac');
      paint(c,'M137 -168Q146 -157 137 -133Q138 -152 128 -160Z','#b15a1e');
    }else if(g.key==='l'||g.key==='b'){
      paint(c,'M28 -148L34 -136L28 -121L23 -132Z','#bd6525');
      line(c,'M28 -119L22 -37','#ffffbc',1.8);
    }
    c.restore();
    line(c,d,'#ffec9e',1.45);
  }
  layers.set(key,cv);
  return cv;
}
export function pose(i,t,start,motion=1){
  const g=word[i];
  const phase=smooth(.19+i*.064,.91+i*.064,start);
  const ease=1-phase;
  const bend=motion*Math.sin(phase*Math.PI)*ease;
  const strike=motion*smooth(1.43,1.56,start)*Math.sin(17*(start-1.54))*Math.exp(-5*Math.max(0,start-1.54));
  const sway=motion*Math.sin(t*1.14+i*.52)*.85;
  return {x:g.x+ease*motion*21, y:.000154*g.x*g.x-13+sway+93*bend+(i===6?8:1.75)*strike,
    angle:.00031*g.x+(i%2?1:-1)*bend*.33,
    scale:lerp(1,1-ease*.269+Math.sin(phase*Math.PI)*.106,motion),
    alpha:smooth(0,.39,phase)};
}

function cup(c,t){
  c.save();
  c.translate(5,-88);c.rotate(.085+.028*Math.sin(t*1.6));
  paint(c,'M-4 -46Q-12 -76 14 -93L23 -79Q4 -76 7 -46Z','#cd7931',ink,6);
  line(c,'M0 -55Q-1 -73 13 -81','#ffde69',3.5);
  const hat='M-73 1C-70 -82 65 -83 73 0L69 10Q-2 -10 -72 10Z';
  paint(c,hat,grad(c,-59,6,'#ffd265','#b4531d','#652222'),ink,9);
  c.save();c.clip(path(hat));
  for(let i=0;i<4;i++)for(let j=-3;j<=3;j++){
    c.save();c.translate(j*24+(i%2)*12,-57+i*14);
    paint(c,'M-12 0L0 -9L12 0L0 11Z',i===3?'#893515':'#ad4d19');
    line(c,'M-12 0Q-5 3 0 10Q5 3 12 0',i<2?'#ffdf72':'#f99931',3);
    c.restore();
  }
  line(c,hat,'#feb544',6);
  c.restore();
  line(c,'M-70 4Q0 -15 70 4','#451b19',9);
  line(c,'M-69 2Q0 -17 69 2','#ffc44c',3.6);
  c.restore();
}
export function gild(c,t,start,motion){
  const coords=word.map((g,i)=>pose(i,t,start,motion));
  const sweep=(t+6.84)%8.4;
  for(const back of [true,false]){
    word.forEach((g,i)=>{
      const p=coords[i];
      if(p.alpha<.001)return;
      c.save();c.globalAlpha*=p.alpha;
      c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale);
      const sprite=cut(g,back);
      c.drawImage(sprite,-g.w/2-52,-244,sprite.width/2,307);
      if(!back){
        if(i===9)cup(c,t*motion);
        const spark=1-Math.abs(sweep-i*.123-.15)/.186;
        if(start>1.4&&spark>0&&motion)star(c,-g.w*.18,12-g.h*.9,spark*18,'#ffffe9',sweep*.64);
      }
      c.restore();
    });
  }
}

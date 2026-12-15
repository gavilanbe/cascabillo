// Ex libris de la Encina. El disco, los montes y el árbol se graban una vez.
// Las aves, las ventanas y los brotes del borde llevan su propio compás.
import { TAU, smooth } from '../engine/math.js';
import { rng } from '../engine/tex.js';
import { line, paint, grad, star, ellipse, path } from './lettering.js';
const {sin,cos,PI}=Math;
const ink='#0b2228',gold='#ecac40',honey='#ffe78b',green='#174535';
const oak='M0 0C-3 -22 -23 -6 -21 -24Q-17 -33 -7 -28Q-43 -45 -27 -59Q-21 -65 -12 -54C-14 -69 -32 -65 -24 -81C-17 -93 -8 -71 -8 -83Q-19 -100 0 -120Q18 -99 9 -84C7 -73 20 -91 26 -79C32 -64 16 -65 13 -53Q37 -69 31 -48Q27 -39 10 -29Q29 -38 23 -21Q18 -13 9 -14Q2 -11 0 0Z';
const spear='M0 0Q-39 -34 0 -91Q36 -52 0 0Z';
export function leaflet(c,x,y,angle,size,kind=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  const blade=kind===1?spear:oak;
  const [hi,mid,lo,vein]=[
    ['#e7d75e','#7c9a30','#155039','#edf282'],['#9ad478','#26845d','#0e3542','#cfec8f'],
    ['#fff19b','#ffae28','#c83317','#fff2ab'],['#ffb434','#cc4324','#802639','#ffcf59']
  ][kind];
  paint(c,blade,grad(c,-110,-3,hi,mid,lo),kind===2?'#773513':ink,5.6);
  c.save();c.clip(path(blade));
  paint(c,'M0 -120Q4 -19 -3 4H43V-120Z',kind===2?'#cf35183f':'#06293c59');
  line(c,blade,hi,3.8);
  line(c,kind===1?'M0 0L0 -79M0 -26L-11 -44M0 -38L11 -52':
    'M0 -3Q3 -57 0 -110M0 -13L-13 -21M0 -16L15 -23M1 -32L-21 -50M2 -37L23 -49M1 -56L-17 -75M2 -59L18 -73',vein,2.4);
  c.restore();c.restore();
}
export function gleam(c,x,y,r,color='#ffb319'){
  const d=c.createRadialGradient(x,y,0,x,y,r);
  d.addColorStop(0,color+'c4');d.addColorStop(.33,color+'3e');d.addColorStop(1,color+'00');
  c.fillStyle=d;c.fillRect(x-r,y-r,2*r,2*r);
}
function ring(c,x,y,r,color,w){
  c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}

let crest;
const lights=[[-34,-211,6],[-10,-238,4],[12,-206,9],[51,-193,3],[-76,-188,4]];
function etch(){
  const cv=document.createElement('canvas');cv.width=1392;cv.height=938;
  const c=cv.getContext('2d'),rand=rng(731);
  c.scale(2,2);c.translate(348,466);c.lineJoin=c.lineCap='round';
  const ax=-21,ay=-241,r=172;
  ellipse(c,ax,ay,r+6,r+6,ink);
  ring(c,ax,ay,r,gold,3);
  ring(c,ax,ay,r-7,honey,1);
  // Rosetón del sol entre las ramas.
  for(let i=-12;i<=12;i++){
    c.save();c.translate(ax,ay);c.rotate(i*.119);c.translate(0,-182);
    const length=i===0?36:i%3===0?18:8;
    c.scale(1,length*.05);
    paint(c,'M-4 0L0 -20L4 0L0 4Z',i%3?gold:honey,ink,1.4);
    c.restore();
  }
  c.save();c.beginPath();c.arc(ax,ay,r-12,0,TAU);c.clip();
  c.fillStyle=grad(c,-406,-129,'#eb7022','#ffca53','#fff3a7','#ffa942','#d45323');
  c.fillRect(-240,-435,460,370);
  for(let i=-12;i<=12;i++){
    c.save();c.translate(-33,-215);c.rotate(i*.199);
    paint(c,'M0 0L-10 -226L15 -224Z','#fff3a248');c.restore();
  }
  ellipse(c,-45,-239,79,79,'#fff5b4');
  for(let i=0;i<16;i++){
    const y=-390+12*i,x=(i%2?70:-235)+rand()*52;
    c.fillStyle='#ffefb69e';c.fillRect(x,y,78+rand()*53,1+rand()*3);
  }
  for(let j=0;j<3;j++){
    const col=['#dc6832','#893930','#252e31'][j];
    const hill=x=>-241+34*j+23*cos(x*.021+j*.7)+13*sin(x*.047+j);
    c.beginPath();c.moveTo(-225,-62);
    for(let x=-225;x<200;x+=7)c.lineTo(x,hill(x));
    c.lineTo(220,-62);c.fillStyle=col;c.fill();
    for(let x=-201;x<183;x+=6+rand()*8){
      if(Math.abs(x)<53&&j!==0)continue;
      c.save();c.translate(x,hill(x)+6);
      c.scale(.45+rand()*.41,.18+rand()*(j?.59:.31));
      paint(c,'M-13 0L-6 -19L-10 -17L-4 -36L-7 -35L0 -63L6 -34L4 -35L11 -15L6 -19L14 0Z',col);
      c.restore();
    }
  }
  for(let i=0;i<440;i++){
    const x=rand()*364-217,y=-415+rand()*232;
    ellipse(c,x,y,rand()*1.75,rand()*.77,'#fffacc80');
  }
  c.restore();
  // Tronco retorcido, hueco entre las raíces y ramas de contrapeso.
  const trunk='M-208 -126Q-133 -137 -113 -164Q-75 -169 -63 -192Q-51 -217 -81 -251L-162 -273L-199 -310L-153 -288L-93 -280L-127 -328L-110 -329Q-69 -278 -46 -269L-68 -331L-24 -365L-42 -324L-13 -283L14 -319L-9 -350L9 -352L35 -327L79 -355L39 -295L16 -254L78 -276L126 -324L142 -307L111 -261L158 -282L201 -315L188 -272Q170 -247 120 -237Q66 -231 31 -203Q27 -180 74 -177L158 -117Z';
  paint(c,trunk,grad(c,-339,-147,'#123c31','#472725','#10262c'),ink,7);
  for(const d of [
    'M-122 -149Q-21 -178 -72 -244Q-80 -255 -145 -277',
    'M-76 -165Q-22 -195 -57 -235L-45 -247',
    'M57 -155Q-20 -165 16 -226Q26 -241 83 -254L123 -298',
    'M-103 -307L-64 -267L-33 -255L-57 -316',
    'M-7 -251L35 -311L-1 -240L64 -264',
    'M78 -252Q161 -246 186 -285',
  ])line(c,d,'#b96829',3.3);
  line(c,'M-53 -171Q-20 -186 -27 -209M38 -177Q16 -182 24 -208M-8 -251L9 -279','#fcd469',2.4);
  // Copas recortadas en tres tintas. La silueta deja pasar el cielo.
  const lobes=[[-208,-303,49,26],[-179,-329,54,32],[-118,-344,58,27],[-90,-365,49,28],
    [-41,-347,47,25],[8,-362,52,29],[51,-352,59,25],[96,-329,53,29],[167,-310,55,26],[135,-326,34,22],
    [-166,-279,38,19],[-100,-289,36,13],[71,-292,34,16],[184,-275,45,19]];
  for(let layer=0;layer<3;layer++){
    for(const [x,y,w,h] of lobes){
      for(let j=0;j<15;j++){
        const a=j*2.39,b=rand()**.59,u=x+cos(a)*w*b,v=y+sin(a)*h*b-layer*6;
        const col=layer===0?ink:layer===1?green:rand()<.52?'#42733a':'#719238';
        const s=(1-.23*layer)*(.4+.9*rand());
        ellipse(c,u,v,w*.49*s,13*s,col,a*.17%1-.56);
        if(layer===2&&j%2)ellipse(c,u,v-6,9,3.5,'#c8b93d',a*.17%1-.55);
      }
    }
  }
  for(let i=0;i<115;i++){
    const x=rand()*500-265,y=-326-51*cos(x*.008)+rand()*46;
    ellipse(c,x,y,2+rand()*5,2.2,i%3?'#ddb746':'#9bae38',rand()*PI);
  }
  for(const [x,y,r] of lights){
    ellipse(c,x,y,r+3,r+3,ink);
    ring(c,x,y,r+1,'#e69638',1.8);
    ellipse(c,x,y,r,r,'#fff6b8');
    line(c,new Path2D('M'+(x-r)+' '+y+'h'+r*2+'M'+x+' '+(y-r)+'v'+r*2),'#9e441d',1.7);
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(side<0?38:0,0);
    // Filigrana de madera, como las llaves de las cancelas.
    const vine='M71 -127Q138 -132 178 -198C199 -231 264 -254 283 -217C295 -196 269 -174 256 -190C245 -202 264 -215 266 -201';
    line(c,vine,ink,19);line(c,vine,'#c17b2d',10);line(c,vine,honey,2.3);
    c.restore();
  }
  return cv;
}
export function encina(c,t,start,motion){
  const show=smooth(.03,.94,start);
  if(!show)return;
  c.save();c.globalAlpha*=smooth(0,.37,show);
  c.translate(0,89*(1-show)*motion);
  const k=1-motion*.18*(1-show);c.scale(k,k);
  if(!crest)crest=etch();
  c.drawImage(crest,-348,-466,696,469);
  for(const [x,y,r] of lights)gleam(c,x,y,r*(3.46+.47*sin(t*3+x)));
  for(let j=0;j<3;j++){
    const u=((t*.105+.062*j)%1),x=175-375*u,y=-396+.12*Math.abs(x)+j*7;
    c.save();c.translate(x,y);c.globalAlpha*=smooth(.05,.3,u)*smooth(1,.75,u);
    c.scale(.54+j*.114,.88+.56*cos(t*5+j));
    paint(c,'M-12 -5Q-4 -7 0 -2Q5 -8 12 -5Q5 -5 0 3Q-6 -4 -12 -5Z',ink);
    c.restore();
  }
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);
    c.translate(189+(sd<0?43:0),-187);
    line(c,'M79 -12Q130 8 162 -15',ink,9);
    line(c,'M79 -12Q130 8 162 -15',gold,3);
    for(const [x,y,a,s,i] of [[11,-7,.14,.67,1],[34,-13,.63,.88,0],[56,-23,1.32,.81,1],[99,-26,.52,.46,2],[97,-12,1.61,.62,0],[148,-8,1.08,.56,1]]){
      leaflet(c,x,y,a+.065*sin(t*2+x+sd),s,i);
    }
    c.restore();
  }
  star(c,-21,-441,9+1.6*sin(t*2),honey);
  c.restore();
}

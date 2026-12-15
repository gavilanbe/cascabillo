// Portada y colofón. Una sola hoja llega de la rama del estudio y termina
// haciendo de punto de la i. Cada vez que se suelta la recoge el viento.
import { lerp, smooth, TAU } from '../engine/math.js';
import { paint, line, ellipse, grad, star, path } from './lettering.js';
import { coverLayout } from './cover-layout.js';
import { BOOT, studio } from './studio.js';
import { encina, leaflet, gleam } from './encina.js';
import { gild, pose } from './monogram.js';
const {sin,cos,PI}=Math;
const ink='#0b1c22',butter='#ffe8a0',gold='#ecaa43';

function twigs(c,t,start,motion){
  const k=smooth(.22,1.14,start);
  if(!k)return;
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);
    c.globalAlpha*=smooth(0,.52,k);
    const sc=1-motion*(1-k)*.32;
    c.translate(0,39*(1-k)*motion);c.scale(sc,sc);
    const root='M2 32Q180 -66 374 -36C486 -47 551 -84 580 -153C573 -30 507 95 346 73L25 126Z';
    paint(c,root,grad(c,-31,80,'#3c2621','#49201a','#0d2326'),ink,9);
    line(c,'M260 62Q514 130 563 -51Q548 -2 489 14M575 -119Q566 -71 545 -58','#cd7830',5);
    line(c,'M364 40Q448 81 504 24M412 58Q486 57 516 2','#f8c763',2);
    for(const [x,y,a,s,col] of [
      [447,-52,.52,.92,1],[481,-55,.64,1.02,0],[488,-35,1.08,1.14,1],
      [503,-34,1.59,.78,3],[487,3,1.74,1.08,0],[474,18,2.1,1.02,1],[447,44,2.11,.68,2],
      [496,-68,.28,.96,1],[510,-93,.56,.47,2],[482,31,1.52,.62,1]
    ])leaflet(c,x,y,a+.053*sin(t*1.72+y+sd),s,col);
    for(const [x,y,r] of [[532,-35,10],[554,-42,8],[548,-25,7]]){
      ellipse(c,x,y,r+3,r+3,ink);
      ellipse(c,x,y,r,r,'#b52f1c');
      ellipse(c,x-1,y-2,r*.81,r*.73,'#f66022');
      ellipse(c,x-3,y-4,r*.26,r*.23,butter);
    }
    c.restore();
  }
}

function silk(c,t,start,motion){
  const f=smooth(.84,1.58,start);
  if(!f)return;
  c.save();
  c.globalAlpha*=smooth(0,.33,f);
  c.translate(0,69+motion*(1-f)*33);
  c.scale(1-motion*(1-f)*.59,1-motion*(1-f)*.26);
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);c.translate(256,25);
    c.rotate(motion*.36*(1-f)+.045*sin(t*2.35+sd));
    const fork='M4 -16C51 -5 102 55 215 -7L182 47L207 83Q134 111 19 43Z';
    paint(c,fork,grad(c,-10,88,'#237e90','#11526d','#112b46'),ink,12);
    line(c,'M69 13Q126 48 199 8L171 45L194 78Q131 90 45 52','#e59334',4);
    paint(c,'M-23 27L81 49L52 7L24 -3Z','#0a1c32',ink,6);
    c.restore();
  }
  const front='M-343 -17Q0 -101 343 -17L332 72Q0 -5 -332 72Z';
  paint(c,front,grad(c,-53,73,'#247790','#165071','#102b4c','#0a2234'),ink,13);
  c.save();c.clip(path(front));
  paint(c,'M-331 -98H350L344 16Q116 -44 -335 33Z','#6acee428');
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);
    paint(c,'M270 -48L254 57L284 67L342 -19L312 68L366 76L383 -42Z','#0214294f');
    star(c,304,16,10,butter,.19);c.restore();
  }
  line(c,front,gold,9);c.restore();
  line(c,'M-331 -9Q0 -88 331 -9','#ffeea7',2);
  c.setLineDash([6,6]);line(c,'M-321 59Q0 -12 321 59','#f6bc5e',2);c.setLineDash([]);
  const text='y la hoja que no cae';
  c.font='italic 700 54px Georgia, serif';
  c.textAlign='center';c.textBaseline='alphabetic';
  const widths=Array.from(text,ch=>c.measureText(ch).width+1.55);
  const factor=537/widths.reduce((sum,w)=>sum+w,0);
  let pen=-268.5;
  for(let i=0;i<text.length;i++){
    const advance=widths[i]*factor,x=pen+advance/2;
    pen+=advance;
    c.save();c.translate(x,.000342*x*x+4+motion*9*(1-f)*cos(x*.016));c.rotate(x*.000684);c.scale(factor,1);
    c.strokeStyle='#0a1f33';c.lineWidth=4;c.strokeText(text[i],0,2);
    c.fillStyle='#fff3c9';c.fillText(text[i],0,0);c.restore();
  }
  // Hebilla con una sola lágrima de ámbar.
  c.translate(0,43);
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);
    paint(c,'M0 -1Q27 31 92 16Q65 27 47 25Q49 35 70 33Q26 44 0 11Z',gold,ink,3);
    c.restore();
  }
  c.rotate(.047*sin(t*2.5)+motion*(1-f)*.39);
  paint(c,'M0 -17Q10 -7 26 0Q5 40 0 46Q-5 40 -26 0Q-10 -7 0 -17Z',gold,ink,5);
  paint(c,'M0 -10L17 2L0 32L-17 2Z','#ad371c','#782b18',3);
  paint(c,'M0 -9L16 2L0 14L-15 2Z','#ffba26');
  paint(c,'M0 -6L-1 12L-14 2Z','#fffbbb');
  star(c,-7,0,6+3*sin(t*2.75),'#fff4bf');c.restore();
}

function emblem(c,t,start,move){
  if(start<0)return;
  c.save();c.lineJoin=c.lineCap='round';
  encina(c,t,start,move);
  twigs(c,t,start,move);
  gild(c,t,start,move);
  silk(c,t,start,move);
  c.restore();
}

// La curva se muestrea también unos instantes hacia atrás para dibujar el rastro.
// El recorrido depende del tiempo, incluso si el juego se salta un fotograma.
function wind(t){
  const cycle=(t+2.55)%9.8;
  const arc=sin(PI*smooth(.44,1.56,t));
  const leave=smooth(.05,.81,cycle)*(1-smooth(.81,1.72,cycle));
  const turn=sin(PI*smooth(0,1.72,cycle)*2)*leave;
  const arc2=sin(PI*leave);
  return [199*arc+393*leave+88*turn, -144*arc+158*leave-186*turn-124*arc2, -arc+leave*3.35];
}
function trace(c,tx,ty,s,t){
  const cycle=(t+2.55)%9.8;
  if((t<.53||t>1.82)&&(cycle<.09||cycle>2))return;
  c.save();
  c.translate(tx,ty);c.scale(s,s);
  const opacity=t<2?smooth(.53,.69,t)*(1-smooth(1.47,1.82,t)):
    smooth(.09,.43,cycle)*(1-smooth(1.57,2,cycle));
  c.globalAlpha*=opacity;
  c.strokeStyle='#ffdc78';c.lineCap='round';
  let [x,y]=wind(t);
  for(let i=1;i<=16;i++){
    const [u,v]=wind(t-.016*i),k=1-i/17;
    c.lineWidth=k*2.7;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    if(i%3===0)star(c,u+9*sin(i),v+15*sin(i*3.7+t*4),k*8,butter,i);
    x=u;y=v;
  }
  c.restore();
}
function drift(c,W,H,X,Y,s,t,start,move){
  if((!move&&start<.52)||start<.68-BOOT)return;
  const point=pose(6,t,start,move);
  const tx=X+s*(point.x+4),ty=Y+s*(point.y-160);
  const u=Math.max(0,start-1.54);
  const swing=sin(u*14)*Math.exp(-u*4);
  const zoom=start<0?smooth(-.59,0,start):1-smooth(0,.636,start);
  const z=lerp(start<0 ? .4*Math.min(H/720,W/745) : .447*s,Math.hypot(W,H)/31,move*zoom**4);
  const [dx,dy,roll]=wind(t);
  let x=tx+s*move*dx,y=ty+s*move*dy;
  let angle=.41+sin(t*2.24)*.108+move*(swing*.75+roll);
  if(move)trace(c,tx,ty,s,t);
  if(start<0){
    const sc=Math.min(H/720,W/745),k=smooth(-1.16,-.16,start);
    x=W*.5+sc*(196+113*sin(PI*k)-196*k);
    y=H*.5+sc*(11+71*sin(k*TAU)-11*k);
    angle=3.28+3.46*k+1.24*zoom+.056*sin(start*6)*(1-k);
  }else{
    x=lerp(x,W*.5,zoom);y=lerp(y,H*.5,zoom);
    angle+=zoom*1.29;
  }
  if(start<-1.16){
    c.save();c.globalAlpha*=smooth(.68,1.01,start+BOOT);
    const sc=Math.min(H/720,W/745);
    c.translate(x,y);c.rotate(angle);leaflet(c,0,24*sc,0,.4*sc,2);
    c.restore();return;
  }
  c.save();
  if(!move)c.globalAlpha*=smooth(.52,1.12,start);
  c.translate(x,y);c.rotate(angle);
  if(start>1.3)gleam(c,0,0,46*s,'#ffb400');
  leaflet(c,0,60*z,0,z,2);c.restore();
  if(start>1.53&&start<2.22&&move)for(let i=0;i<11;i++){
    const a=TAU*i/11,k=(start-1.53)/.69,d=(12+98*Math.sqrt(k))*s;
    star(c,tx+cos(a)*d,ty+sin(a)*d+83*k*k*s,9*s*(1-k),'#fff6b8',k);
  }
}

export function titlePrint(c,t=3.8){
  emblem(c,t,6,1);
  drift(c,0,0,0,0,1,t,6,1);
}

export function endMark(c,x,y,s,t,a){
  c.save();c.globalAlpha*=a;
  c.translate(x,y-10*s);
  const k=s*.728;c.scale(k,k);
  emblem(c,t,6,0);drift(c,0,0,0,0,1,0,6,0);
  c.restore();
}

function call(c,x,y,s,t,pad,a){
  c.save();c.globalAlpha*=a;c.translate(x,y+(1-a)*12*s);c.scale(s,s);
  const beat=.5+.5*sin(t*2.34);
  c.font='bold 30px Georgia, serif';c.letterSpacing='1.25px';
  c.textAlign='center';c.textBaseline='middle';
  const text=pad?'Pulsa un botón':'Pulsa una tecla',w=c.measureText(text).width*.5;
  c.fillStyle=grad(c,-14,16,'#fffad9','#ffde89');
  c.shadowBlur=6;c.shadowColor=ink;c.fillText(text,0,0);c.shadowBlur=0;
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);c.translate(w+32+beat*6,0);
    gleam(c,0,0,16+beat*9);star(c,0,0,7+beat*1.4,butter);
    paint(c,'M11 0Q35 -17 78 -10Q41 -9 11 0M18 5Q42 -3 55 11Q28 9 18 5Z',gold);
    c.restore();
  }
  c.restore();
}

// Unos brotes a contraluz al borde del encuadre. El espacio central queda
// libre para las partidas y se conserva la misma silueta al cambiar de formato.
function verge(c,W,H,s,t){
  for(const sd of [-1,1])for(const v of [-1,1]){
    c.save();c.translate(sd===1?0:W,v===1?0:H);c.scale(s*sd,s*v);
    c.rotate(.024*sin(t*1.67+v+sd*2));
    const b=(v===1?1:.76)*(sd===v ? .91 : 1.13);
    c.scale(b,b);
    paint(c,'M-27 -4Q34 61 203 -13L201 -75H-27Z','#07171c');
    for(let i=0;i<6;i++){
      c.save();c.translate(i*27-15,16-i*4);
      c.rotate(1.01-.158*i+.24*sin(i*31+sd)+.042*sin(t*1.25+i));
      const size=1-.069*i;
      c.scale(size,size);
      paint(c,'M0 -21Q35 18 11 54L8 45Q7 82 -8 101Q-31 70 -25 39L-31 50Q-28 7 0 -21Z',
        i%2?'#07191ce6':'#0b2825df');
      paint(c,'M-6 78Q4 44 0 2Q9 20 -6 78M-21 49L-3 31L-8 40Z','#416c42a8');
      c.restore();
    }
    c.restore();
  }
  for(let i=1;i<=33;i++){
    const phase=t*(.48+i%4*.125)+i*13.72;
    const x=W*(.5+.476*sin(i*7.26))+27*s*sin(phase);
    const y=H*(.43+.362*sin(i*1.972))+18*s*cos(phase*1.53);
    const glow=Math.max(0,sin(phase*1.96))**2;
    if(glow<.04)continue;
    const r=s*(.87+(i%4)*.43);
    c.save();c.globalAlpha*=.79*glow;
    gleam(c,x,y,10*r);ellipse(c,x,y,r,1.27*r,'#fff6b8',phase);
    c.restore();
  }
}
export function title(ui,g,alpha){
  const c=ui.x,W=ui.W,H=ui.H,s=ui.s,start=ui.titleT-BOOT;
  const move=g.opts.still?0:1,t=move*Math.max(0,start);
  const {x,y,wide,scale:size,type}=coverLayout(W,H,ui.logoUp||0);
  c.save();c.globalAlpha*=alpha;c.lineJoin=c.lineCap='round';
  if(start<0){
    c.save();
    if(!move)c.globalAlpha*=1-smooth(-.32,0,start);
    studio(c,W,H,move?ui.titleT:1.88);
    if(!g.audio.ctx&&!g.input.usedPad&&ui.titleT<2.66){
      c.globalAlpha*=smooth(0,.24,ui.titleT)*(1-smooth(2.24,2.66,ui.titleT));
      c.translate(W/2,H*.932);const scale=Math.min(H/720,W/565);
      c.scale(scale,scale);c.fillStyle='#775035';c.textAlign='center';
      c.font='italic 17px Georgia, serif';
      c.fillText('Clic para activar el sonido',13,5);
      paint(c,'M-119 -4H-114L-107 -10V10L-114 4H-119Z','#775035');
      line(c,'M-104 -5Q-99 0 -104 5M-100 -8Q-92 0 -100 8','#775035',1.8);
    }
    c.restore();
  }
  else{
    c.fillStyle=grad(c,0,H,'#03192abf','#05181b22','#0a1c180c','#061e26e6');
    c.fillRect(0,0,W,H);
    verge(c,W,H,s,t);
    c.save();c.translate(x,y);c.scale(size,size);
    emblem(c,t,start,move);
    c.restore();
    if(g.state==='title'&&!ui.menu&&start>1.59){
      const on=smooth(1.59,2.16,start);
      call(c,x,H*lerp(.864,.803,wide),type*(wide?1:1.26),t,g.input.usedPad,on);
      c.save();c.globalAlpha*=smooth(1.94,2.38,start)*.84;
      c.font='600 '+Math.round(15*type)+'px Georgia, serif';
      c.letterSpacing=(1.34*s)+'px';c.textAlign='center';
      c.fillStyle='#ffedbe';c.fillText('© 2026 GavilanBe',W/2,H*.957);
      c.restore();
    }
  }
  drift(c,W,H,x,y,size,t,start,move);
  c.restore();
}

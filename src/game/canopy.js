// Cuatro bastidores de ramas a contraluz. Se pintan una vez al cruzar el
// umbral y se reutiliza el mismo par de lienzos por plano en todo el viaje.
import {clamp,smooth,lerp} from '../engine/math.js';

const {PI,sin,cos}=Math;
export const places={
  // follaje, ambiente, sombra, medio tono, luz, reflejo
  claro:      ['oak',  'autumnAir','#181d20','#374930','#939344','#ffcf69'],
  arroyo:     ['willow','streamAir','#071b29','#114152','#36a7a5','#bdf9d8'],
  hondonada:  ['thorn','autumnAir','#220f1c','#602533','#bb5936','#ffce68'],
  helechal:   ['fern',  'highAir', '#081e1e','#174835','#66a450','#e9ed8d'],
  charca:     ['willow','streamAir','#101d24','#1c4641','#69a86c','#fae8a4'],
  tocon:      ['root', 'hollowAir','#210f19','#57222a','#bf4c24','#ffa23c'],
  madriguera: ['root', 'hollowAir','#1b1024','#392546','#99547a','#ffca78'],
  ramas:      ['thorn', 'highAir', '#291525','#69312c','#c17a31','#ffe89d'],
  musgal:     ['fern', 'streamAir','#09192c','#103953','#368e96','#9df6d4'],
  raices:     ['root', 'hollowAir','#100f23','#242551','#5352a4','#b0d7ff'],
};

const leaf='M155 243 Q197 197 160 153 L188 157 Q178 113 208 101 L224 116 Q238 71 295 62 Q313 115 284 140 L312 143 Q308 179 258 181 L278 198 Q236 226 183 211Z';
const veins='M157 242 L278 85 M201 186 L189 170 M233 143 L218 121 M220 160 L260 161';
const sprays={
  oak:'M0 0 Q27 -19 32 -41 L40 -27 Q61 -52 92 -43 L89 -26 Q119 -33 154 1 Q127 20 100 19 L105 31 Q66 39 48 19 L44 31 Q17 22 0 0',
  willow:'M0 0 Q74 -72 199 25 Q76 -10 0 0',
  thorn:'M0 0 L34 -29 L36 -18 L73 -37 L69 -27 Q108 -32 168 -15 Q119 -7 87 15 L89 7 L52 21 L55 13 Q24 18 0 0',
  fern:'M0 0 C19 -24 53 -5 92 -12 Q35 23 0 0',
  root:'M0 0 Q47 -36 119 -13 Q76 -10 54 7 Q22 17 0 0'
};
function path(c,d,fill,stroke,width=1){
  const q=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(q);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(q);}
}
function gradient(c,y,h,colors){
  const g=c.createLinearGradient(0,y,0,h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function light(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'b8');g.addColorStop(.24,col+'50');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function bead(c,x,y,r,col){
  light(c,x,y,r*3.8,col);
  c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill();
  c.beginPath();c.arc(x-1,y-1,r*.48,0,PI*2);c.fillStyle='#fffee3';c.fill();
}
const layers=[];
function paint(cv,i,art){
  const c=cv.getContext('2d'),far=i<2;
  const {kind,dark,mid,lit,edge}=art;
  let seed=140+i*747+kind.charCodeAt(0);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.clearRect(0,0,cv.width,cv.height);c.lineJoin='round';c.lineCap='round';
  const base=far?mid:dark, tip=far?lit:mid;
  const floor=x=>(far?458:279)+47*sin(x*.008+i*3.1)+23*cos(x*.015+i*.27);
  // El plano de fondo es opaco hasta más allá del centro incluso entre dos ramas.
  c.beginPath();c.moveTo(0,0);c.lineTo(1600,0);
  for(let x=1600;x>=0;x-=10)c.lineTo(x,floor(x));
  c.closePath();c.fillStyle=gradient(c,0,484,[dark,base,tip]);c.fill();
  const fern=kind==='fern',roots=kind==='root',thin=kind==='willow';
  const blade=sprays[kind];
  const vein=thin?'M0 0 Q71 -38 181 16':'M1 0 Q38 -1 '+(fern?'82 -4':roots?'97 -10':kind==='oak'?'142 0 M39 -1 L61 -21 M75 0 L106 13':'146 -15');
  function sprout(x,y,angle,size,flip){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,flip*size);
    path(c,blade,gradient(c,-34,19,[tip,base,dark]),base,1.8);
    path(c,vein,null,edge+(far?'52':'3a'),1.6);
    c.restore();
  }
  for(let j=0;j<16;j++){
    const x=j*108-25+rand()*53,y=floor(x)-36;
    c.save();c.translate(x,y);c.rotate((rand()-.5)*1.58+.18*sin(j+i));
    const scale=(far?.52:.9)+rand()*.45;
    c.scale((rand()<.5?-1:1)*scale,scale);
    if(roots){
      path(c,'M-45 -68 Q51 22 -6 109 Q-31 165 17 212 Q-13 148 24 113 Q69 43 40 -75Z',gradient(c,-20,212,[base,tip,base]),base,3);
      path(c,'M32 -8 Q43 54 3 114 M-6 166 Q-15 119 23 84 M23 114 Q34 82 109 88 Q64 91 45 131',null,lit+'89',3);
      path(c,'M9 29 C4 89 -78 32 -69 147 Q-64 91 2 80Z',base,base,2);
      if(j%2)bead(c,3,111,5,edge);
    }else{
      path(c,'M-27 -55 Q-36 104 69 189 Q-20 92 -9 -56Z',base,base,2);
      path(c,'M-14 3 Q-8 108 69 189',null,lit+'ae',2.2);
    }
    const n=fern?15:roots?4:6;
    for(let k=0;k<n;k++){
      const d=k/n,dir=k%2?-1:1;
      const xx=roots?16:65*d*d-17,yy=roots?29+d*55:178*d;
      const angle=dir===1?.79-d*.21:2.33-d*.48;
      const size=(1-d*.63)*(fern?1.06:thin?.87:.98)*(.75+rand()*.52);
      sprout(xx,yy,angle+rand()*.42,size,dir);
    }
    if(!roots)sprout(45,163,.86,fern?.65:.48,1);
    if(j%3===0){
      path(c,'M-11 38 C-29 91 -100 74 -81 153 C-58 215 -16 142 -58 138 Q-78 141 -65 154',null,base,4);
      path(c,'M-81 144 C-66 207 -21 142 -58 138',null,lit+'a6',1.8);
      bead(c,-65,154,3.8,edge);
    }
    if(!far&&j%2){
      for(const [a,b,r] of [[-21,102,5],[-36,112,3],[16,130,6]])bead(c,a,b,r,edge);
    }
    c.restore();
  }
}
export function prepareCanopy(id){
  const [kind,sound,dark,mid,lit,edge]=places[id]||places.claro;
  const art={kind,sound,dark,mid,lit,edge};
  for(let i=0;i<4;i++){
    if(!layers[i]){
      const cv=document.createElement('canvas');cv.width=1600;cv.height=780;layers.push(cv);
    }
    paint(layers[i],i,art);
  }
  return art;
}

function marcescente(c,x,y,a,scale,flip){
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale*flip);
  light(c,0,0,179,'#f99229');
  c.translate(-230,-151);
  path(c,leaf,gradient(c,61,239,['#ffe688','#e78a26','#9c351a']),'#fff4af',4);
  path(c,'M155 243 Q197 197 160 153 L188 157 Q178 113 208 101 L224 116 Q238 71 295 62Z','#ffde794d');
  path(c,veins,null,'#fff6b8',4.6);
  c.restore();
}
function leafFlight(c,k,art){
  // La hoja que pasa junto a la cámara termina prendida al rótulo.
  const at=t=>{
    const v=smooth(.42,1,t);
    return [lerp(-145,640,1-(1-t)**3)+sin(PI*t)*84,lerp(278,203+(1-t)*9,v)+sin(PI*t*1.72)*135*(1-v)];
  };
  c.save();c.globalAlpha*=smooth(0,.1,k)*smooth(1,.83,k);
  for(let n=0;n<58;n++){
    const u=k-(n%29)*.008;
    if(u<0)continue;
    const [x,y]=at(u);
    c.fillStyle=n%3?art.edge:'#fff2a1';c.globalAlpha=smooth(1,.82,k)*(.9-n%29*.03);
    c.beginPath();c.arc(x+sin(n*5.1)*n*2.7,y+cos(n*1.61)*n*1.8,1.4+n%4*.59,0,PI*2);c.fill();
  }
  c.restore();
  const [x,y]=at(k);
  marcescente(c,x,y,1.1*sin(k*PI*2)-.14,.186+.46*sin(PI*k)**2,.66+.34*cos(k*4*PI));
}
function ornament(c,w,u,col){
  c.save();c.scale(u,1);
  const g=c.createLinearGradient(18,0,w,0);
  g.addColorStop(0,'#ffd991');g.addColorStop(.6,col);g.addColorStop(1,col+'00');
  path(c,'M24 2 Q56 -4 '+w+' 0 Q73 3 24 2',g);
  path(c,'M25 2 Q60 11 102 5 M26 1 Q50 1 62 -8',null,g,1.6);
  path(c,'M53 -5 Q64 -17 77 -11 Q66 -5 53 -5 M69 8 Q81 19 96 13 Q88 7 69 8 M113 -1 l8 -4 9 5 -10 4Z',g);
  c.restore();
}
export function placeName(ui,t){
  const info=ui.arrival;
  if(!info||!ui.zoneName)return;
  const {first,quiet,art,delay}=info,large=first&&!quiet;
  const k=t-delay,alpha=smooth(-.09,.24,k)*smooth(large?2.54:1.28,large?1.89:.92,k);
  if(alpha<=0)return;
  const c=ui.x,W=ui.W,H=ui.H,s=Math.min(W/1000,H/720);
  const open=quiet?1:smooth(-.06,.53,k);
  c.save();c.globalAlpha*=alpha;c.translate(W/2,0);c.scale(s,s);
  const w=W/s,y=large?147:111;
  const shade=gradient(c,0,y+149,['#120c18a6','#0e101c87','#14132100']);
  c.fillStyle=shade;c.fillRect(-w/2,0,w,y+149);
  c.translate(0,y+(1-open)*9);
  c.font='italic bold '+(large?65:41)+'px Georgia, "Times New Roman", serif';
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.letterSpacing=(large?1+4*(1-open):.7)+'px';
  const width=Math.min(435,c.measureText(ui.zoneName).width*.52);
  c.shadowColor='#0c0811';c.shadowBlur=10*s;c.shadowOffsetY=3*s;
  c.lineWidth=large?5:3.2;c.strokeStyle='#251624dc';c.strokeText(ui.zoneName,0,0,863);
  c.fillStyle=gradient(c,-31,30,['#fffef3','#fff4c9','#fac578']);
  c.fillText(ui.zoneName,0,0,863);
  c.shadowBlur=3*s;c.shadowOffsetY=s;
  c.translate(0,large?56:36);
  if(!large)c.scale(.65,.65);
  if(open>0)for(const d of [1,-1])ornament(c,width+56,d*open,art?.edge||'#ffe08a');
  if(!art||!first||t>=delay)marcescente(c,0,0,-.14,.186,1);
  c.restore();
}
export function drawCrossing(ui,trip){
  const {t,close,reveal,art,quiet,first}=trip;
  const c=ui.x,W=ui.W,H=ui.H;
  if(t>0)placeName(ui,t);
  const v=t<0?1+t/close:1-t/reveal;
  if(v<=0)return;
  c.save();c.scale(W/1280,H/720);
  if(quiet){
    c.globalAlpha=smooth(0,1,v);c.fillStyle='#172326';c.fillRect(0,0,1280,720);
  }else{
    c.fillStyle=art.dark;c.globalAlpha=.42*smooth(0,.7,v);c.fillRect(0,0,1280,720);
    c.globalAlpha=1;
    for(let i=0;i<4;i++){
      const far=i<2,top=i%2===0;
      const reach=smooth(far?0:.1,far?.93:1,v);
      const drift=(t<0?-1:1)*(top?1:-1)*(far?72:120);
      c.save();c.translate(640,top?0:720);c.scale(1,top?1:-1);
      c.drawImage(layers[i],-800+drift*(1-reach),-780*(1-reach));c.restore();
    }
    if(first){
      const k=clamp((t+close)/(close+reveal),0,1);
      // El sello termina en el eje del rótulo incluso en una ventana estrecha.
      const fit=Math.min(W/1000,H/720);
      c.scale(1280/W,720/H);c.translate(W/2,0);c.scale(fit,fit);c.translate(-640,0);
      leafFlight(c,k,art);
    }
  }
  c.restore();
}

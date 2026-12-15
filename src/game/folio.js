// Costura, guardas y dibujos a plumilla del cuaderno de la Marcescente.
import { smooth, clamp } from '../engine/math.js';
const {sin,cos,PI}=Math;
const ink='#633628',gold='#ffd585',leaf='#205254',ivory='#fff4c9';
function line(c,path,color=ink,width=1.6,fill){
  const q=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(q);}
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(q);
}
function oval(c,x,y,w,h,ang,color,fill,k=1.45){
  c.beginPath();c.ellipse(x,y,w,h,ang,0,PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(color){c.strokeStyle=color;c.lineWidth=k;c.stroke();}
}
function sprig(c,x,y,flip,scale){
  c.save();c.translate(x,y);c.scale(flip*scale,scale);
  line(c,'M0 0 Q28 -2 47 -36 M24 -9 L36 -7 M15 -5 Q22 -11 22 -21','#794827',1.8);
  for(const [a,b,r] of [[11,-4,-1.24],[22,-14,-1.48],[30,-15,-.14],[38,-24,-1.28],[45,-31,-.42],[19,-5,.34]]){
    oval(c,a,b,7.23,2.7,r,null,a%2?'#9e712d':'#526236');
  }
  oval(c,32,-27,3,3,0,ink,'#cc4829');oval(c,39,-10,3.8,3.8,0,ink,'#bc3d29');
  c.restore();
}
export function bindings(ui,x,y,s,split){
  const c=ui.x;
  c.save();c.translate(x,y);c.scale(s,s);
  const mid=split*880;
  const shade=c.createLinearGradient(mid-24,0,mid+23,0);
  for(const [i,color] of [[0,'#80542200'],[.47,'#69372060'],[.51,'#46222287'],[.61,'#ffe9b360'],[1,'#88622200']])shade.addColorStop(i,color);
  c.fillStyle=shade;c.fillRect(mid-24,19,47,430);
  for(let n=0;n<11;n++){
    const ty=51+n*36;
    for(const dir of [-1,1])oval(c,mid+dir*6,ty,2.6,3,0,null,'#5e3626');
    c.save();c.translate(mid,ty);
    line(c,'M-6 0 Q1 -6 6 0',ink,3.8);line(c,'M-6 -1 Q1 -7 6 -1','#e6ac69',1.6);
    c.restore();
  }
  for(const dir of [1,-1]){
    c.save();c.translate(dir===1?0:880,0);c.scale(dir,1);
    line(c,'M17 25 Q11 198 16 441 L23 447 Q153 453 294 449 M12 35 L11 439 Q10 452 28 451 L270 454','#ebd198',2);
    line(c,'M22 43 L22 427 Q22 438 40 438 L76 438','#8d562d77',1.1);
    sprig(c,32,434,1,.69);
    c.restore();
  }
  // Manchas de la savia que se secó entre los pliegues.
  for(const [xx,yy] of [[825,68],[49,351],[602,414]]){
    for(let i=0;i<12;i++){
      const t=xx+i*7.1;oval(c,xx+sin(t)*19,yy+cos(t*3)*12,2+i%4,1+i%3,t,null,'#a0651914');
    }
  }
  c.restore();
}
export function bookmark(ui,x,y,active,i,title){
  const c=ui.x,s=ui.s;
  c.save();c.translate(x,y);c.scale(s,s);
  const col=[leaf,'#853d2c','#6d3951','#456244','#344b65'][i];
  c.shadowBlur=6*s;c.shadowColor='#210d0e7f';c.shadowOffsetY=3*s;
  line(c,'M-68 20 L-68 -12 Q-69 -24 -54 -24 Q4 -27 55 -24 Q68 -24 68 -11 L66 20 L-68 20Z','#472326',2.2,active?col:'#4a352b');
  c.shadowColor='transparent';
  c.setLineDash([3,3]);line(c,'M-62 16 L-62 -11 Q-62 -19 -53 -19 L53 -19 Q62 -19 62 -11 L62 16',active?gold:'#c59a72',1.15);
  c.setLineDash([]);c.font='italic 700 '+(active?22:19)+'px Georgia, serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=active?ivory:'#e4c59a';c.fillText(title,0,0);
  if(active)line(c,'M-10 19 L0 30 L10 19',col,1.3,col);
  c.restore();
}
// La tapa de cuero queda en la GPU. El dorado se mueve con ella al abrirla.
function makeCover(){
  const cv=document.createElement('canvas');
  cv.width=842;cv.height=860;
  const c=cv.getContext('2d');c.scale(2,2);
  const dye=c.createRadialGradient(263,157,12,212,190,309);
  dye.addColorStop(0,'#2d6555');dye.addColorStop(.54,'#164543');dye.addColorStop(1,'#0c272e');
  c.fillStyle=dye;c.fillRect(0,0,421,430);
  let seed=127;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<13700;i++){
    c.fillStyle=i%2?'#e1ba7e15':'#08121d24';
    c.fillRect(rnd()*421,rnd()*430,rnd()*1.8+.4,rnd()*2.2+.5);
  }
  for(const [x,w,col] of [[0,18,'#0a1e23'],[18,2,'#ac7939'],[23,3,'#0b292a'],[416,5,'#40252a']]){
    c.fillStyle=col;c.fillRect(x,0,w,430);
  }
  c.strokeStyle=gold;c.lineWidth=1.6;c.strokeRect(32,14,372,402);
  c.strokeStyle='#e3b46b';c.setLineDash([3,5]);c.strokeRect(38,20,360,390);c.setLineDash([]);
  for(const side of [-1,1])for(const end of [-1,1]){
    c.save();c.translate(side<0?404:32,end<0?416:14);c.scale(side,end);
    line(c,'M0 43 Q4 6 44 0 L0 0Z','#e7b770',1.8,'#89512a');
    line(c,'M9 33 Q19 12 38 11 M17 22 Q20 31 30 31 Q29 18 17 22',gold,1.3);
    c.restore();
  }
  c.save();c.translate(217,150);
  for(let j=0;j<52;j++){
    c.rotate(PI/26);line(c,'M0 -92 V-'+(j%4?96:103),'#dca95e',j%4?1:2.4);
  }
  oval(c,0,0,87,87,0,'#b58846','#102f2f',1.6);
  c.scale(.81,.81);c.translate(-225,-150);
  line(c,'M155 243 Q197 197 160 153 L188 157 Q178 113 208 101 L224 116 Q238 71 295 62 Q313 115 284 140 L312 143 Q308 179 258 181 L278 198 Q236 226 183 211Z',gold,3,'#b55d29');
  line(c,'M157 242 L278 85 M201 186 L189 170 M233 143 L218 121 M220 160 L260 161',gold,4);
  c.restore();
  c.textBaseline='middle';c.textAlign='center';c.font='italic bold 35px Georgia, serif';
  c.fillStyle=ivory;c.fillText('La Marcescente',217,298);
  c.font='18px Georgia, serif';c.fillStyle=gold;c.fillText('Cuaderno de otoño',217,343);
  line(c,'M127 378 H203 M231 378 H307 M210 378 L217 373 L224 378 L217 383Z',gold,1.4,gold);
  return cv;
}

// La entrada elige el destino de inmediato. El marcador representa la hoja
// que está en las manos, incluso si se pulsan varias teclas en un mismo giro.
const spread=ui=>ui.pauseTab?ui.pauseTab+':'+ui.pauseSel:(ui.localMap?'zona':'bosque');
function motion(ui,mode,dir,from,to,duration,t=0){
  ui.pageSerial=(ui.pageSerial||0)+1;
  return ui.motion={id:ui.pageSerial,mode,dir,from,to,duration,t,freeze:false};
}
export function openBook(g){
  const u=g.ui;
  if(u.pause){
    u.reviewTime=0;u.pauseSel=0;
    u.settled=spread(u);
    motion(u,g.opts.still?4:1,1,null,u.settled,g.opts.still?.15:.61,u.pauseA);
    g.sfx('openBook');
  }else{
    // El control del personaje vuelve inmediatamente al soltar el cuaderno.
    const soft=g.opts.still||u.motion&&u.motion.mode!==1;
    motion(u,soft?4:1,1,null,spread(u),soft?.13:.245,u.pauseA);
    g.sfx('shutBook');
  }
}
export function bookStep(g,dt){
  const u=g.ui,target=spread(u);
  if(!u.pause&&!u.motion)return;
  let m=u.motion;
  if(m){
    const cover=m.mode===1||m.mode===4;
    const back=cover?!u.pause:target===m.from;
    const rush=!back&&m.to!==target;
    m.freeze=!!m.shown&&(rush||back&&!cover);
    const previous=m.t;
    m.t=clamp(m.t+(back?-1:1)*dt/(rush?.085:back&&!cover?.25:m.duration),0,1);
    if(cover)u.pauseA=m.t;
    if(m.mode===0&&previous<.77&&m.t>=.77&&!rush){
      g.sfx('paperLand');
      g.input.rumble(.045,35);
    }
    if(m.t>0&&m.t<1)return;
    u.settled=back?m.from:m.to;
    u.motion=null;
  }
  if(!u.pause||u.settled===target)return;
  if(!u.settled){u.settled=target;return;}
  const same=u.pauseTab&&u.settled.split(':')[0]===String(u.pauseTab);
  const mode=g.opts.still?2:same?3:0;
  motion(u,mode,u.turnDirection||1,u.settled,target,mode?.137:.445);
  if(!same)g.sfx(mode?'page':u.turnDirection===-1?'paperBack':'paperNext');
}
export function paperFrame(ui){
  const m=ui.motion;
  if(!m)return null;
  if(!ui.cover)ui.cover=makeCover();
  const s=ui.s;
  const cover=m.mode===1;
  m.shown=true;
  return {id:m.id,mode:m.mode,dir:m.dir,freeze:m.freeze,cover:ui.cover,
    t:cover?clamp((m.t-.145)/.855,0,1):m.t,
    alpha:cover?smooth(0,.18,m.t):1,
    rect:[ui.W/2,ui.H/2-22*s,421*s,430*s]};
}

// Apuntes anatómicos. Los trazos se vuelven a dibujar a cualquier resolución.
export function etching(ui,entry,x,y,s){
  if(entry.group==='Vecino')return;
  const c=ui.x,id=entry.id;
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.16);
  const paint='#e6ae60',cream='#faebbe',brown='#562d2a';
  const leg=(x,y,j)=>line(c,'M'+x+' '+y+' q'+(j*5)+' 7 '+(j*14)+' 8 l'+(j*8)+' 16',brown,2.3);
  const eye=(x,y,r)=>{oval(c,x,y,r,r*1.1,0,brown,brown);oval(c,x-1,y-2,r*.31,r*.29,0,null,cream);};
  if(id==='gall'||id==='sapgall'){
    line(c,'M0 15 Q-8 26 3 35 M0 25 Q-25 32 -29 17 Q-13 13 0 25 M1 26 Q21 15 28 21 Q20 35 1 26',ink,2,'#9b9551');
    for(let j=0;j<5;j++)oval(c,14*sin(j*1.3),-17+7*cos(j*1.3),5,14,j*.5,ink,paint);
    oval(c,0,3,25,22,0,brown,id==='gall'?'#d97140':'#739c99');
    for(let j=-1;j<2;j++)line(c,'M'+j*8+' -15 q-9 13 0 34','#833e2e',1);
    eye(-9,-2,4);eye(8,-3,4);oval(c,-2,9,10,9,0,brown,paint);oval(c,-3,9,6,5,0,null,brown);
  }else if(id==='spider'){
    line(c,'M0 -21 Q-2 -31 5 -46',ink,1.3);
    oval(c,0,-6,20,21,0,ink,'#994559');
    for(const j of [-1,1])for(let i=0;i<4;i++){
      line(c,'M'+j*10+' 4 l'+j*(10+i*5)+' '+(i*9-19)+' l'+j*11+' '+(i*7-13),ink,2);
    }
    oval(c,0,12,16,12,0,brown,paint);eye(-7,13,5);eye(7,13,5);
  }else if(id==='centipede'){
    for(let i=6;i>=0;i--){
      const x=i*10-32,y=10*sin(i*.88);
      leg(x,y,i%2?1:-1);oval(c,x,y,10,12,0,brown,i%2?paint:'#d87938');
    }
    eye(-34,-3,5);line(c,'M-30 2 q-18 17 -24 4 M-30 -9 q-10 -18 -18 -8',ink,2);
  }else{
    for(let j=-1;j<2;j++)leg(5+j*13,3,j);
    const stripe=id==='wasp'||id==='pillbug'||id==='bigbug';
    if(id==='wasp')for(const q of [-1,1])oval(c,12+q*10,-24,8,19,q*.62,ink,cream);
    oval(c,8,-4,30,19,.14,brown,stripe?paint:'#c96237');
    if(stripe)for(let i=0;i<4;i++)line(c,'M'+(i*9-5)+' -20 q10 12 0 32',ink,3.5);
    else for(let j=0;j<5;j++)oval(c,j*8-7,-9+sin(j*3.4)*7,2.9,3.2,0,ink,cream,1);
    oval(c,-19,2,14,13,0,ink,paint);eye(-25,1,6);
    if(id==='boss'||id==='weevil')line(c,'M-26 7 Q-39 9 -46 32 M-47 32 l4 1',brown,5);
    if(id==='stag')line(c,'M-26 -4 Q-51 -8 -44 -36 Q-37 -13 -24 -13 M-18 -9 Q-32 -19 -28 -40 Q-14 -18 -8 -18',ink,3,paint);
    if(id==='burrower')line(c,'M-35 -7 Q-16 -43 1 -11Z',ink,2,'#c55924');
    if(id==='boss'||id==='bigbug')line(c,'M-14 -19 l-5 -14 11 5 5 -12 7 15 8 -5 -4 10 Z',ink,1.6,paint);
    line(c,'M-20 -7 Q-22 -23 -40 -22 M-16 -8 Q-9 -28 -26 -30',ink,1.7);
  }
  for(let k=0;k<8;k++)line(c,'M'+(k*5-17)+' 3 l-5 7','#50261e9c',.97);
  c.restore();
}

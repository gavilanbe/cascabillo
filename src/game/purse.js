// Ilustraciones a escala de interfaz. El contorno de tinta mantiene legibles
// la media vida y las dos monedas en fondos tan distintos como el agua y el musgo.
import { TAU, clamp, smooth, lerp } from '../engine/math.js';
const {sin,cos,PI}=Math;
const ink='#381922', gold='#ffc14f', white='#fff6cd';
function paint(c,path,color,stroke,w=1.8){
  const p=new Path2D(path);
  if(color){c.fillStyle=color;c.fill(p);}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}
  return p;
}
function grad(c,y,r,...stops){
  const fill=c.createLinearGradient(0,y,0,r);
  stops.forEach((v,i)=>fill.addColorStop(i/(stops.length-1),v));
  return fill;
}
function disc(c,x,y,r,col){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
}
function star(c,x,y,r,col=white){
  c.save();c.translate(x,y);c.scale(r,r);
  paint(c,'M0 -1Q.1 -.13 .81 0Q.12 .11 0 1Q-.13 .1 -.8 0Q-.12 -.1 0 -1',col);
  c.restore();
}
function leaf(c,x,y,a,k=1){
  c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
  paint(c,'M0 0Q0 -11 18 -5Q15 6 0 0',grad(c,-8,3,'#daef6a','#7fbc36','#2b7331'),ink,1.9);
  paint(c,'M2 -.5Q8 -4 13 -4',null,'#f4f295',1.31);
  c.restore();
}
const heart='M0 15C-3 11 -16 6 -16 -4C-16 -14 -5 -17 0 -9C6 -17 16 -14 16 -4C16 6 4 11 0 15Z';
function berry(c,fill,t){
  const p=paint(c,heart,grad(c,-12,14,'#291825','#60343a'),ink,5.3);
  c.save();c.clip(p);
  if(fill){
    if(fill===1){
      c.beginPath();c.moveTo(-17,0);c.bezierCurveTo(-3,4*sin(t*4),4,-3*sin(t*4),17,-1);c.lineTo(17,17);c.lineTo(-17,17);c.closePath();c.clip();
    }
    c.fillStyle=grad(c,-14,14,'#ffb35a','#ff5343','#e81935','#9e1028');c.fillRect(-18,-16,36,32);
    paint(c,'M-13 0 Q-10 6 0 12Q10 5 13 -2 Q7 4 0 5Q-7 6 -13 0','#9c0c36a6');
    if(fill===1)paint(c,'M-16 0 Q-4 3 16 0',null,'#ffdf80',3.3);
    else paint(c,'M-12 -6C-11 -10 -6 -11 -6 -9Q-11 -3 -12 -6',white);
    disc(c,7,3,1.24,'#ffb67c');
  }
  c.restore();
  paint(c,heart,null,fill?'#ffcd68':'#c3824e',1.62);
  if(fill===2)star(c,8,-6,2+.94*sin(t*3));
  leaf(c,-2,-11,-.34,.649);leaf(c,0,-10,-2.36,.568);
}
function drop(c){
  paint(c,'M2 -21C1 -12 -15 -5 -15 5A15 14 0 0 0 15 5C15 -6 6 -9 2 -21Z',grad(c,-18,19,'#ebffff','#49ebfb','#1191ea','#2546bc','#3fe8fd'),ink,3.8);
  paint(c,'M2 -19C2 -11 -13 -4 -13 5Q-13 16 0 17Q13 16 13 5Q13 -3 2 -19Z',null,'#adfff7',1.64);
  paint(c,'M-9 4Q-9 -1 -4 -4',null,'#fff',3.59);
  paint(c,'M-7 11Q-2 15 5 11',null,'#70ffff',1.97);
  star(c,6,3,4.52,'white');
}
function nut(c){
  paint(c,'M-1 19Q-20 1 -10 -10Q0 -19 10 -10Q15 -4 11 6Q7 14 -1 19',grad(c,-12,17,'#fe9221','#ffed68','#ffa318','#ae460f'),ink,3.7);
  paint(c,'M0 17Q-5 7 -5 -6M3 16Q8 5 8 -6',null,'#a34610',1.71);
  paint(c,'M0 16Q-2 8 -3 -4',null,'#ffe974',1.41);
  paint(c,'M-12 -7Q-9 -16 0 -14Q11 -15 12 -7L6 -3L1 -6L-5 -3Z','#88401b',ink,2.1);
  paint(c,'M-10 -7L-5 -4L1 -7L6 -4L10 -7',null,gold,1.5);
  leaf(c,0,-12,-2.32,.594);
  paint(c,'M-1 -12Q-1 -22 14 -21Q11 -11 -1 -12',gold,ink,2.1);
  star(c,1,3,6.51);
}
function branch(c,g,ui,cols,size){
  const n=g.save.maxHp/2,t=g.time,health=g.save.hp;
  const start=40,space=39*size;
  for(let j=0;j<n;j+=cols){
    const count=Math.min(cols,n-j),end=start+space*(count-1)+27*size,top=28+j/cols*56*size;
    c.save();c.translate(0,top);
    const stem='M-12 -6 Q'+end*.412+' 11 '+end+' 0';
    paint(c,stem,null,ink,10*size);paint(c,stem,null,'#9b4a1f',6*size);
    paint(c,'M-12 -7 Q'+end*.412+' 8 '+end+' -1',null,'#ffb646',2*size);
    leaf(c,end-7,-3,-.48+.064*sin(t*2),1.421*size);
    leaf(c,end-5,0,.689+.071*cos(t*2),1.19*size);
    disc(c,end-3,0,4,ink);disc(c,end-3,0,2.3,gold);
    for(let i=0;i<count;i++){
      const index=i+j,h=clamp(health-2*index,0,2),x=start+i*space;
      const beat=health<=2&&h?.157*Math.max(0,cos(t*6))**4:0;
      const pulse=ui.heartPulse*.151*sin(ui.heartPulse*8+index*.8);
      const u=x/end,y=-(1-u)*(1-u)*6+22*u*(1-u);
      c.save();c.translate(x,y);c.rotate(.066*sin(t*1.94+i*.73)+ui.heartShake*.37*sin(t*32+i));
      c.scale(size,size);
      paint(c,'M0 0Q-3 6 0 17',null,ink,4.13);paint(c,'M0 0Q-3 6 0 17',null,'#f7b347',1.8);
      c.translate(0,25);c.scale(1+beat+pulse,1+beat+pulse);berry(c,h,t+i);
      c.restore();
    }
    c.restore();
  }
}
function counter(c,x,y,w,isNut,n,t,k){
  c.save();c.translate(x,y);c.rotate(.013*sin(t*1.63)+.04*k*sin(t*20));
  const frame='M-15 -15Q3 -20 '+(w-11)+' -16L'+w+' -7L'+(w-3)+' 9L'+(w-12)+' 16Q18 19 -14 15Z';
  paint(c,frame,grad(c,-17,18,'#99532b','#4a2421','#632c1d'),ink,6.8);
  paint(c,frame,null,isNut?'#ffd373':'#ffc775',2);
  paint(c,'M7 -12Q45 -10 '+(w-6)+' -10L'+(w-9)+' 9Q41 13 8 11Z',isNut?'#422527':'#18313c');
  disc(c,w-7,0,2,'#d5943b');
  disc(c,0,0,23,ink);disc(c,0,0,20.52,gold);disc(c,0,0,18.43,isNut?'#7b371f':'#0e5557');
  if(!isNut){leaf(c,-12,-14,-2.547,1.154);leaf(c,-16,-9,-3.12,.8);}
  c.save();c.rotate(isNut?.224+.128*k:.157*sin(2*t));c.scale(1+.15*k,1+.15*k);
  if(isNut)nut(c);else drop(c);
  c.restore();c.textBaseline='middle';c.textAlign='center';
  c.font='900 '+(isNut?20:23)+'px Trebuchet MS,Arial,sans-serif';
  c.lineWidth=3.1;c.strokeStyle=ink;c.fillStyle=isNut?'#ffda70':'#f1ffff';
  const tx=(w+11)/2;
  c.strokeText(n,tx,1,w-39);c.fillText(n,tx,0,w-39);
  c.restore();
}
function prize(c,x,y,found,count,next){
  const u=found.t,k=smooth(0,.29,u)*(1-smooth(found.d-.33,found.d,u));
  c.save();c.globalAlpha*=k;c.translate(x+42*(1-k),y);
  const title=found.prize?'¡Te espera Doña Brillos!':'Piñón dorado';
  const w=found.prize?244:186;
  const path='M0 -21 Q'+(-w*.5)+' -26 '+(-w)+' -19L'+(-w+11)+' -3L'+(-w)+' 17Q'+(-w*.52)+' 24 0 17L-6 2Z';
  paint(c,path,'#331a24ed',gold,2);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=white;c.font='italic bold 19px Georgia,serif';
  c.fillText(title,-w*.49,-1,w-33);
  star(c,-w+13,0,8);
  if(!found.prize&&next){
    const missing=next-count;
    c.font='bold 15px Trebuchet MS,Arial,sans-serif';c.lineWidth=4;c.strokeStyle=ink;
    const label=missing===1?'Falta 1 para el regalo':'Faltan '+missing+' para el regalo';
    c.strokeText(label,-w*.49,34);c.fillText(label,-w*.49,34);
  }
  c.restore();
}
function arc(c,a,to,w,h){
  if(a.t<0)return;
  const f=clamp(a.t/a.d,0,1),fromX=a.x*w,fromY=a.y*h;
  const pine=a.kind==='pine',red=a.kind==='heart',basket=a.kind==='dew20';
  const point=u=>{
    const ease=smooth(basket?.273:.114,1,u);
    return [lerp(fromX,to[0],ease)+sin(PI*u)*(basket?(a.i-1.6)*114:pine?-42:red?27:-47),
      lerp(fromY,to[1],ease)-sin(PI*u)*(basket?132+(a.i%2)*89:69)];
  };
  c.save();c.globalAlpha*=1-smooth(.91,1,f);
  for(let i=1;i<=5;i++){
    const u=f-i*.033;if(u<=0)continue;
    const [x,y]=point(u);
    star(c,x,y,(6-i)*1.44,red?'#ff8b67':pine?'#ffe684':'#c3ffff');
  }
  c.translate(...point(f));
  const k=(.38+.479*sin(PI*f)+.316*f)*(pine?1.33:1);
  c.scale(k,k);c.rotate(.15*sin(PI*2*f)+(pine?TAU*f:0));
  if(pine)nut(c);else if(red)berry(c,2,0);else drop(c);
  c.restore();
}
export function purse(ui,g,hud,total,next){
  const c=ui.x,w=ui.W/ui.s,h=ui.H/ui.s,t=g.time,f=g.save.flags;
  const n=g.save.maxHp/2;
  const cols=Math.min(8,Math.floor((w*.354-61)/39)),size=Math.min(1,(w*.354-62)/(39*Math.min(n,cols)));
  const hand=g.save.hp>0?Math.ceil(g.save.hp/2)-1:0;
  const dew=String(Math.floor(ui.dewShown)),width=Math.max(82,49+dew.length*14);
  const dx=w-24-width,px=w-118,showPines=f.pines||f.metUrraca;
  const anim=ui.found?Math.exp(-Math.abs(ui.found.t-.49)*5):0;
  c.save();c.scale(ui.s,ui.s);c.lineJoin='round';c.lineCap='round';
  c.translate(0,-(1-hud)*201);
  c.globalAlpha*=hud;
  branch(c,g,ui,cols,size);
  counter(c,dx,42,width,false,dew,t,ui.dewPulse);
  if(showPines)counter(c,px,91,94,true,(f.pines||0)+'/'+total,t+1,anim);
  if(ui.found)prize(c,w-27,147,ui.found,f.pines,next);
  if(f.bottle){
    const x=40+(Math.min(n,cols)-1)*39*size+67,y=34;
    c.save();c.translate(x,y);c.rotate(.11*sin(t*2));
    paint(c,'M-5 -14H5V-5C25 12 3 26 -11 15Q-22 4 -5 -5Z',grad(c,-14,19,'#fff9b8','#d8fff3','#25ebac','#126d7c'),ink,3.8);
    paint(c,'M-7 -16L-8 -22L8 -22L7 -16Z','#c26d33',ink,2.4);
    paint(c,'M-8 -13H8',null,gold,4);
    star(c,0,6,9,white);c.restore();
  }
  if(f.tkey){
    c.save();c.translate(dx-51,42);c.rotate(-.43+.146*cos(t*2.7));
    paint(c,'M0 -4V19H7M0 10H6',null,ink,9);paint(c,'M0 -4V19H7M0 10H6',null,gold,4.52);
    disc(c,0,-10,12,ink);disc(c,0,-10,9,gold);disc(c,0,-10,6,'#216573');star(c,0,-10,6);
    c.restore();
  }
  for(const a of ui.flights)arc(c,a,a.kind==='pine'?[px,91]:a.kind==='heart'?[40+(hand%cols)*39*size,53+56*Math.floor(hand/cols)]:[dx,42],w,h);
  c.restore();
}

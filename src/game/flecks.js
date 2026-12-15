// Cada motivo tiene margen para los niveles reducidos de la textura.
// El color, la dirección del trazo y el pliegue se animan en el lote de partículas.
import {rng} from '../engine/tex.js';
export const tile={soft:0,dust:1,drop:2,tuft:3,spark:4,mote:5,streak:6,diamond:7,leaf:8,willow:9,oak:10,chip:11};
export function flecks(renderer){
  const cv=document.createElement('canvas'),s=128;
  cv.width=4*s;cv.height=3*s;
  const c=cv.getContext('2d'),rand=rng(39101);
  const white='#ffffff';
  const start=(id)=>{
    c.setTransform(1,0,0,1,(tile[id]%4+.5)*s,(Math.floor(tile[id]/4)+.5)*s);
    c.lineJoin=c.lineCap='round';
  };
  function path(d,fill,col,w=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(col){c.strokeStyle=col;c.lineWidth=w;c.stroke(p);}
  }
  function bloom(x,y,r,alpha=1){
    const q=c.createRadialGradient(x,y,0,x,y,r);
    for(const [t,a] of [[0,1],[.21,.7],[.55,.26],[1,0]])q.addColorStop(t,'rgba(255,255,255,'+a*alpha+')');
    c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);
  }
  start('soft');bloom(0,0,60,.74);
  for(let i=0;i<17;i++)bloom(rand()*51-26,rand()*47-23,13+rand()*19,.19);
  start('dust');
  for(let i=0;i<34;i++){
    const a=rand()*6.28,d=33*rand();
    bloom(Math.cos(a)*d,Math.sin(a)*d,rand()*19+7,.27);
  }
  for(let i=0;i<13;i++){
    c.fillStyle='#fffcdecd';
    c.fillRect(rand()*97-49,rand()*77-38,2+rand()*7,2+rand()*4);
  }
  start('drop');
  path('M-54 0 Q28 -41 42 -12 Q53 13 32 19 Q17 25 -54 0Z','#7dc6cea8','#bcf4ff',3);
  path('M6 -11 Q35 -23 38 1 Q31 -8 6 -6Z M28 11 l-14 3 12 1Z',white);
  start('tuft');
  // Vilano, con un aquenio dorado suspendido de la corona.
  path('M-4 -9 Q7 9 2 37',null,'#fffada',3);
  path('M2 25 Q10 39 -1 55 Q-6 39 2 25','#ffbf53','#ffe2a1');
  for(let j=0;j<13;j++){
    const x=(j-6)*8,y=-48+x*x*.012+rand()*8;
    path('M-2 -6 Q'+x*.32+' '+(y+6)+' '+x+' '+y,null,'#fffdecdd',2.2);
    bloom(x,y,6,.86);
  }
  bloom(-2,-9,24,.82);
  start('spark');bloom(0,0,61,.64);
  path('M-58 0 Q-9 -4 -7 -8 L0 -47 L7 -8 Q11 -3 58 0 Q10 4 7 9 L0 47 L-6 9 Q-11 3 -58 0Z',white);
  start('mote');bloom(0,0,61,.68);bloom(0,0,31);
  path('M-14 0 L0 -19 L15 0 L0 19Z',white);
  start('streak');bloom(22,0,35,.54);
  path('M-60 0 Q21 -14 42 -6 L54 0 L41 7 Q19 12 -60 0Z',white);
  start('diamond');bloom(1,0,53,.81);
  path('M0 -47 L10 -10 L30 1 L9 10 L0 47 L-9 10 L-30 0 L-10 -11Z',white);
  const leaves=[
    ['leaf','M0 49 C-14 28 -47 1 -7 -55 Q54 -8 0 49Z'],
    ['willow','M-12 51 Q-25 -14 17 -54 Q29 6 -12 51Z'],
    ['oak','M0 49 Q-35 33 -30 16 L-20 13 Q-46 -15 -19 -20 Q-18 -44 0 -54 Q26 -34 21 -20 Q44 -14 21 9 L32 14 Q32 33 0 49Z']
  ];
  for(const [id,d] of leaves){
    start(id);
    const q=c.createLinearGradient(-18,10,26,-13);
    for(const [k,col] of [[0,'#a9664a'],[.46,'#f1cb94'],[.51,white],[1,'#ffecbb']])q.addColorStop(k,col);
    path(d,q,'#855937',2.3);
    path(id==='willow'?'M-14 57 Q-9 2 15 -44':'M0 56 L0 -41 M0 18 L-19 -1 M0 2 L16 -16 M0 -14 L-9 -24',null,'#fff5b9',3.3);
  }
  start('chip');
  path('M-53 11 L-24 -14 L48 -9 L22 13Z','#f1dcbe');
  path('M-53 11 L-24 -14 L48 -9 L-13 -2Z',white);
  const pixels=c.getImageData(0,0,cv.width,cv.height).data;
  return renderer.texture(pixels,cv.width,cv.height,{repeat:false});
}

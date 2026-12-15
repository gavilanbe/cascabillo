// La imprenta del gavilán. Grabado de tres tintas animado por piezas.
import { smooth } from '../engine/math.js';
import { paint, line, ellipse, grad, star, pop } from './lettering.js';

export const BOOT = 3.28;
const navy = '#193545', blue = '#39667b', cream = '#fff3cd', rust = '#c94c27', gold = '#eda535';


let sheet;
function paper(c, W, H, s) {
  if (!sheet || sheet.width !== W || sheet.height !== H) {
    sheet = document.createElement('canvas');
    sheet.width = W; sheet.height = H;
    const q = sheet.getContext('2d');
    q.fillStyle = '#ffefc9';
    q.fillRect(0,0,W,H);
    q.translate(W/2,H/2);
    q.scale(s,s);
    let seed = 68;
    const dice = () => (seed = seed * 16807 % 2147483647)/2147483647;
    // Las vetas salen de los extremos del papel, como un corte de tronco.
    for (const sd of [-1,1]) {
      q.save();
      q.scale(sd,sd);
      q.translate(-W/(2*s)-5, -H/(2*s)-25);
      for (let k=0; k<15; k++) {
        q.beginPath();
        for (let i=0; i<=160; i++) {
          const a = i * 0.01;
          const r = (55+19*k)*(1+0.07*Math.sin(a*7+k*0.14)+0.016*Math.cos(a*31)) + 4*Math.sin(k*2);
          q.lineTo(1.34*r*Math.cos(a),r*Math.sin(a));
        }
        q.strokeStyle = 'rgba(170,99,29,' + (0.17-k*0.01) + ')';
        q.lineWidth = k%3 ? 1.5 : 4;
        q.stroke();
      }
      q.restore();
    }
    for (let i=0; i<8800; i++) {
      const x = (dice()-0.5)*W/s, y = (dice()-0.5)*H/s;
      q.fillStyle = dice()<0.5 ? '#a1502314' : '#f8ecbe66';
      q.fillRect(x,y,0.6+dice()**5*3,0.45+dice());
    }
  }
  c.drawImage(sheet,0,0);
}

function sunrise(c, t) {
  const grow = pop((t-0.04)/0.67);
  if (grow <= 0) return;
  c.save();
  c.translate(0,-94);
  c.scale(grow,grow);
  const disk = new Path2D();
  disk.arc(0,0,140,0,Math.PI*2);
  paint(c,disk,grad(c,-140,112,'#ffe690','#ffa440','#e66430'));
  c.save();
  c.clip(disk);
  for (let i=0; i<4; i++) {
    c.save();
    c.translate(i%2 ? 132-10*t : -152+12*t, -96 + i*37);
    c.scale(i%2 ? -1 : 1,1);
    paint(c,'M-24 0H43Q49 -13 62 -8Q72 -26 86 -6Q94 -5 99 0H138Q128 7 -24 6Z','#fff0ad');
    c.restore();
  }
  for (const sd of [1,-1]) {
    c.save(); c.scale(sd,1);
    paint(c,'M0 132Q45 50 84 54Q138 -7 166 -4L166 160H0Z','#c8532d');
    for (let j=0; j<7; j++) {
      c.save();
      c.translate(69+12*j, 99-j*8);
      const h=0.57+0.31*Math.sin(j*5);
      c.scale(h,h);
      paint(c,'M0 -96L13 -55L7 -55L21 -25L14 -25L27 0H-27L-14 -25H-21L-7 -55H-13Z',navy);
      c.restore();
    }
    c.restore();
  }
  paint(c,'M-148 45Q-28 91 146 42V168H-148Z',navy);
  c.restore();
  c.beginPath();c.arc(0,0,145,0,Math.PI*2);c.strokeStyle='#c0873d';c.lineWidth=1.6;c.stroke();
  for (let i=0;i<17;i++) {
    const a= -Math.PI + Math.PI*i/16;
    c.save();
    c.rotate(a);
    c.translate(151+1.6*Math.sin(t*4+i),0);
    paint(c,i%2 ? 'M0 0L10 -2L13 0L10 2Z' : 'M0 0L9 -4L26 0L9 4Z',i%2 ? gold : rust);
    c.restore();
  }
  c.restore();
}

// Desde el hombro se despliega cada rémige en un ángulo distinto.
function wing(c,flight,beat){
  c.save();
  c.translate(-14,-126);
  c.rotate(flight*(1.93+.49*beat));
  c.scale(1+.22*flight,1+.47*flight);
  for(let i=5;i>=0;i--){
    c.save();c.rotate((i-2)*(.09+flight*.116));
    const size=1-.065*i;
    c.scale(size,size);
    paint(c,'M7 6Q-15 80 -113 119Q-110 104 -94 89Q-48 54 -30 -4Z',i%2?blue:'#315769',navy,5);
    paint(c,'M-79 84L-65 96L-74 103L-86 91Z',navy);
    line(c,'M-92 103Q-38 62 -23 28','#86b2ac',1.7);
    c.restore();
  }
  paint(c,'M23 15Q15 52 -33 75L-30 61Q-52 78 -80 81L-65 57L-84 61C-44 34 -61 -33 -11 -31Q28 -30 23 15Z',navy);
  paint(c,'M12 -3C11 19 1 36 -20 48L-11 20Q-22 46 -53 61L-36 32L-60 46Q-42 30 -39 7Q-26 -34 12 -3Z',blue);
  paint(c,'M-39 19Q-16 -16 9 -3Q-24 -28 -39 19M-28 32L-20 13L-13 9ZM-3 25L2 7L8 4Z','#87aca2');
  paint(c,'M-32 12L-17 1L-14 3ZM-15 35L-5 12L-11 17Z',cream);
  c.restore();
}
function hawk(c,t){
  const flight=1-smooth(.06,.89,t),beat=Math.sin(t*16.4);
  const land=Math.sin((t-.815)*17)*Math.exp(-Math.max(0,t-.815)*7)*smooth(.78,.89,t);
  const watch=smooth(1.37,1.71,t)*(1-smooth(2.42,2.77,t));
  const blink=1-smooth(1.12,1.19,t)+smooth(1.19,1.29,t);
  c.save();
  c.translate(-flight*265,-flight*406+land*9);
  c.rotate(flight*.33);c.scale(1+.035*land,1-.115*land);
  paint(c,'M-14 -74L-111 32L-160 10L-38 -99Z',blue,navy,6);
  paint(c,'M-138 -6L-96 14L-107 25L-152 9ZM-122 -19L-86 -1L-92 7L-131 -11Z',navy);
  line(c,'M-124 15L-76 -32','#87aca2',2);
  if(flight>.01){c.save();c.scale(-.78,1);wing(c,flight,beat);c.restore()}
  paint(c,'M-62 -85Q-64 -149 18 -187C78 -144 77 -74 31 -48L25 -25L10 -31L1 -40L-19 -31Z',cream,navy,7);
  paint(c,'M-20 -85L53 -69Q27 -43 21 -34L-20 -61Z','#e7b76e');
  for(let r=0;r<4;r++){
    c.save();c.translate(-3-r*r*2.05,-116+r*18);c.rotate(.26);
    for(let i=0;i<3;i++){
      c.translate(18,0);paint(c,'M-10 -5L-1 0L8 -4L-1 7Z',rust);
    }
    c.restore();
  }
  for(const x of [-10,26]){
    c.save();c.translate(x,-16);
    paint(c,'M-6 -20L4 -18L5 -8Q19 -7 18 7L10 2L8 8L0 3L-2 7L-10 2L-15 6Q-18 -4 -7 -8Z',gold,navy,4);
    line(c,'M-5 -3L-2 5M6 -3L9 4',navy,2.3);c.restore();
  }
  c.save();c.translate(23+watch*6,-158+land*5);
  c.rotate(-.083+watch*.43+.027*Math.sin(3*t));
  // Capucha, ceja clara, antifaz y pico curvo.
  paint(c,'M-14 38L-54 57L-43 35L-69 42Q-45 19 -44 -10L-60 -14L-38 -24L-51 -31Q-26 -35 -11 -46Q32 -65 60 -14L51 13L31 34L14 17L-8 26Z',navy);
  paint(c,'M-42 -15Q5 -55 42 -26Q4 -29 -12 -13L-12 -20L-37 0L-29 -14Z',blue);
  paint(c,'M-28 3C-9 -21 10 -21 36 -14L52 -16Q45 -7 30 -7Q9 -19 -28 3M6 4Q30 19 53 -2L45 31L24 45L21 23L13 34Z',cream);
  paint(c,'M-32 18L-6 2L-16 21L-11 17L-20 30L-30 37L-21 17Z',rust);
  paint(c,'M-24 -22L-7 -35L5 -34L-15 -28Z','#9bb9a6');
  c.save();c.translate(23,1);c.scale(1,.06+.94*blink);
  ellipse(c,0,0,14,13,navy);ellipse(c,0,1,10,9.5,gold);
  ellipse(c,2,1,6.6,7,navy);ellipse(c,4,-2,2.7,2.7,cream);c.restore();
  paint(c,'M2 -9L41 -4L48 -9L23 -13Z',navy);
  paint(c,'M41 6Q52 -11 60 -12C80 -11 89 2 77 21Q73 8 65 9L55 15Z',gold,navy,5);
  paint(c,'M42 6Q62 -2 73 9L56 14Z',navy);ellipse(c,59,-4,3.8,1.6,navy);
  c.restore();
  wing(c,1-smooth(.65,1.08,t),beat);
  c.restore();
}

// Letras grabadas a dos tintas, con la misma hoja en los remates de la G y la B.
const type={
  G:[91,'M79 -94L80 -60C74 -76 66 -84 53 -84C19 -84 15 -7 51 -7Q62 -7 62 -15V-38L49 -45H92L83 -38V-9Q68 2 47 2C-15 2 -9 -94 53 -94Q70 -93 73 -87Z'],
  a:[59,'M6 -48Q28 -74 49 -58Q55 -53 55 -41V-13Q55 -6 63 -11Q52 10 38 -4L36 -9C17 16 -14 -5 9 -29Q16 -36 36 -39V-46C36 -63 19 -56 17 -38ZM36 -32Q17 -26 22 -13Q26 -6 36 -16Z'],
  v:[62,'M-4 -61H32L24 -55L37 -21L48 -54L41 -61H65L58 -54L33 2H25L4 -54Z'],
  i:[32,'M5 0L10 -7V-49L3 -54L29 -64V-7L36 0Z'],
  l:[34,'M3 0L10 -7V-79L3 -84L30 -95V-7L37 0Z'],
  n:[72,'M3 0L9 -7V-49L2 -54L27 -64V-53Q50 -73 62 -54Q66 -50 66 -36V-7L72 0H43L46 -7V-40Q45 -58 28 -46V-7L34 0Z'],
  B:[82,'M3 -91C45 -95 76 -95 76 -70Q76 -53 54 -47C93 -44 90 -7 58 -2Q50 0 2 0L12 -7V-82ZM34 -84V-51C59 -48 60 -88 34 -84ZM34 -43V-8C65 -3 65 -48 34 -43Z'],
  e:[57,'M58 -18Q53 3 28 2C-8 2 -6 -61 31 -63Q56 -64 58 -32L22 -27Q27 -4 58 -18ZM21 -34L39 -38C37 -65 21 -59 21 -34Z']
};
function wordmark(c,t){
  const mark=[...'GavilanBe'];
  let x=-mark.reduce((w,ch)=>w+type[ch][0]+2,0)/2;
  for(let i=0;i<mark.length;i++){
    const ch=mark[i],[w,d]=type[ch],k=smooth(.74+i*.05,1.18+i*.05,t);
    c.save();c.globalAlpha*=k;
    c.translate(x,162+(1-k)*22);c.transform(1,0,-.077,1,0,0);
    paint(c,d,i<7?navy:rust);
    if(ch==='G')paint(c,'M76 -12Q86 16 117 8Q96 29 54 -6Z',navy);
    if(ch==='i')star(c,19,-80,12,rust,(1-k)*.9);
    c.restore();x+=w+2;
  }
}
export function studio(c,W,H,t){
  const s=Math.min(H/720,W/745);
  c.save();paper(c,W,H,s);c.translate(W/2,H/2);c.scale(s,s);
  studioPrint(c,t);
  c.restore();
}
export function studioPrint(c,t=1.89,caption=true){
  c.save();
  c.lineCap=c.lineJoin='round';
  sunrise(c,t);
  const settle=Math.max(0,t-.87);
  c.save();
  c.translate(0,Math.sin(settle*16)*Math.exp(-settle*7)*13);
  c.scale(Math.max(.001,pop((t-.27)/.57)),1);
  paint(c,'M-222 -19Q-75 -10 46 -20L211 -29Q190 -17 155 -15Q66 -6 8 1Q-172 -6 -222 -19Z',navy);
  line(c,'M154 -19Q173 -28 199 -13',navy,3.8);
  for(const sd of [-1,1]){
    c.save();c.scale(sd,1);c.translate(145,-21);
    c.rotate(sd*Math.sin(t*4)*.06);
    paint(c,'M0 0Q15 -31 45 -33Q30 -5 0 0M25 -3Q53 -28 74 -14Q58 0 25 -3M-4 5Q26 2 43 23Q13 23 -4 5Z',navy);
    ellipse(c,62,-34,6,6,rust);ellipse(c,80,-24,3,3,gold);
    c.restore();
  }
  c.restore();
  hawk(c,t);wordmark(c,t);
  if(!caption){c.restore();return;}
  const reveal=smooth(1.29,1.76,t);
  c.globalAlpha*=reveal;c.fillStyle=navy;
  c.font='700 18px Georgia, serif';c.textAlign='center';
  [...'PRESENTA'].forEach((ch,i)=>c.fillText(ch,(i-3.5)*(26+9*(1-reveal)),222));
  for (const sd of [-1,1]){
    c.save();c.scale(sd,1);c.translate(130,216);
    star(c,0,0,7,rust);paint(c,'M14 0L28 -2L78 0L28 2Z',navy);
    c.restore();
  }
  c.restore();
}

// Un golpe de madera y tres cuerdas graves, con armónicos cortos.
export function signature(audio,at=0){
  audio.noise({at,f:840,f2:320,d:.115,vol:.15,q:1.75});
  for(const [f,offset,d] of [[146.83,0,1.32],[220,.17,.89],[329.63,.43,1.14]]){
    audio.tone({f,f2:f*.997,d,at:at+offset,vol:.19,attack:.016});
    audio.tone({f:f*2.002,d:d*.61,type:'triangle',at:at+offset,vol:.059,attack:.026});
    audio.tone({f:f*3,d:.188,at:at+offset,vol:.034});
  }
}
export function settleLeaf(audio,at=0){
  audio.tone({f:587.33,d:.94,vol:.082,at});
  audio.tone({f:880,d:.79,vol:.046,attack:.039,at:at+.107});
  audio.noise({f:3400,f2:960,d:.25,q:.92,vol:.03,at});
}
export function rustle(audio,at=0) {
  audio.noise({at,f:960,f2:4200,q:.75,d:.48,vol:.12,attack:.29});
  audio.noise({at:at+.18,f:740,f2:180,q:.92,d:.49,vol:.22,attack:.18});
}

// La voz y la cara leen el mismo reloj de caracteres. Cada vocal tiene
// ataque y caída, con cierre de labios para la eme, la be y la pe.
import { clamp, smooth } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { faceDepth } from './carving.js';

const quiet={open:0,round:0,wide:0};
export function diction(d,actor){
  if(!d||d.who!==actor||!d.laid||d.done||d.closed)return quiet;
  const t=d.t,chars=d.chars;
  // La ventana es corta incluso en las frases largas del final.
  let lo=0,hi=chars.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(chars[mid].at<t-.135)lo=mid+1;else hi=mid;
  }
  let open=0,round=0,wide=0,seal=0;
  for(let i=lo;i<chars.length&&chars[i].at<t+.067;i++){
    const q=chars[i],ch=q.ch,u=t-q.at;
    if(q.sp||!/[a-záéíóúüñ]/i.test(ch))continue;
    if(/[mbpv]/i.test(ch)){
      seal=Math.max(seal,smooth(-.044,-.006,u)*(1-smooth(.002,.047,u)));
      continue;
    }
    const a=/[aá]/i.test(ch),e=/[eéií]/i.test(ch),o=/[oóuúü]/i.test(ch);
    const k=smooth(-.062,.019,u)*(1-smooth(.028,.128,u));
    const intensity=q.st==='shout'?1.09:q.st==='em'?1:.86;
    open=Math.max(open,k*(a?1:o?.78:e?.57:.19)*intensity);
    if(o)round=Math.max(round,k);
    if(e)wide=Math.max(wide,k);
  }
  const vowel=(1-.95*seal)*(1-smooth(d.end-.063,d.end,t));
  return {open:clamp(open*vowel,0,1),round:round*vowel,wide:wide*vowel};
}

// Los vértices se conservan entre fotogramas. El cuaderno usa una copia
// en reposo, porque puede aparecer sobre el mismo vecino del mundo.
export function deform(g,id,study,make,signature,pose){
  const bag=g.G.faces??={};
  const key=study?id+'/paper':id;
  let entry=bag[key];
  if(!entry){
    const data=make().data();
    const mesh=g.r.mesh(data,true);
    entry=bag[key]={mesh,data,rest:data.p.slice()};
  }
  if(entry.signature!==signature){
    pose(entry.data,entry.rest);
    const {mesh,data}=entry;
    g.r.updateDynamic(mesh,data,data.p.length/3,data.i.length);
    entry.signature=signature;
  }
  return entry.mesh;
}

// La línea de la boca se abre por el centro. La lengua queda dentro del
// contorno. Cada fila de pigmento sigue las facetas de la talla de la cara.
const lips={
  // forma, centro Y/Z, semiejes de la cara, altura, anchura, apertura y arco
  snail: ['jaw',-.006,0,.347,.317,.377,-.049,.099,.085,.029],
  shroom:['jaw',.011,0,.391,.326,.355,-.081,.095,.082,.026],
  ovillo:['wedge',.024,.133,.454,.453,.397,-.195,.132,.107,.027],
  vilano:['wedge',.168,.026,.337,.329,.328,.085,.076,.068,.019]
};
const cols=20;
const layers=[0,.14,.53,.73,.89,1];
function ribbon(){
  const m=new MB();
  for(let j=0;j<=cols;j++)for(let r=0;r<layers.length;r++){
    const i=m.v(0,0,0,0,0,0,0,1);
    if(r&&j)m.quadI(i-layers.length-1,i-layers.length,i,i-1);
  }
  return m;
}
export function expression(g,id,study,a){
  const [form,y0,z0,w,h,d,y,span,gap,smile]=lips[id];
  const open=a.mouth,round=a.round,wide=a.wide;
  const feeling=smooth(.08,.81,a.shy);
  const width=span*(1-.38*round+.095*wide-.066*open);
  const arch=smile*(1-1.79*feeling)*(1-.68*open)*(1-round);
  const signature=[open,round,wide,feeling].join('/');
  return deform(g,id,study,ribbon,signature,({p,c})=>{
    for(let j=0;j<=cols;j++){
      const u=Math.sin(Math.PI*(j/cols-.5)),x=u*width;
      const edge=Math.sqrt(Math.max(0,1-u*u));
      const line=y+arch*(u*u-.46);
      const lift=edge*(.008+gap*.27*open);
      const drop=edge*(.011+gap*.73*open);
      const tongue=smooth(.19,.62,open)*(1-smooth(.31,.86,Math.abs(u)));
      for(let r=0;r<layers.length;r++){
        const i=j*layers.length+r;
        const Y=line+lift-(lift+drop)*layers[r];
        p[3*i]=x;p[3*i+1]=Y;
        p[3*i+2]=z0+d*faceDepth(form,x/w,(Y-y0)/h)+.0058;
        const red=tongue*(r===3?1:r===4?.66:0);
        c[4*i]=41+red*193;c[4*i+1]=16+red*82;c[4*i+2]=36+red*56;
      }
    }
  });
}

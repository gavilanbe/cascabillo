// Tinta y recortes de papel. La forma del sello describe el movimiento.
import { Player } from './player.js';
import { lessons, instruction, rehearse, lessonOrder, lessonShapes } from './lessons.js';
import { smooth } from '../engine/math.js';

const dark='#173741',paper='#fff1c8',gold='#ffd276',red='#993d25';
const serif='Cochin, Baskerville, Georgia, serif', sans='"Avenir Next","Trebuchet MS",sans-serif';
const marks=Object.fromEntries(Object.entries(lessonShapes).map(([k,v])=>[k,new Path2D(v)]));
export function seal(c,x,y,scale,kind,tilt=0,base=dark){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);
  c.fillStyle=base;c.strokeStyle=gold;c.lineWidth=1.6;
  c.beginPath();c.arc(0,0,29,0,7);c.fill();c.stroke();
  c.fillStyle=gold;c.fill(marks[kind]||marks.leaf);
  if(kind==='leaf'){c.strokeStyle=base;c.beginPath();c.moveTo(-8,11);c.lineTo(12,-12);c.stroke();}
  c.restore();
}
export function lineOfTravel(f,id){
  if(f.bossDead)return 'Sube a la cima y llama al arrendajo.';
  if(!f.leaf)return 'Busca la hoja en la raíz alta, al oeste del Claro.';
  if((f.sealOpen||f.ambers>=3)&&!f.samara)return 'Busca la sámara en la Madriguera. La necesitarás en el Tocón.';
  if(f.sealOpen)return id==='tocon'?'Cruza el nido de Balanina y alcanza la cima.':'Entra en el Tocón, al norte del Arroyo.';
  if(f.ambers>=3)return 'Lleva tres gotas al norte del Arroyo.';
  if(!f.ball)return 'Al oeste del Claro te espera Tío Ovillo.';
  if(!f.chest_hondonada_c)return 'Baja la Hondonada y rompe el tronco podrido.';
  if(!f.glide)return 'Cruza al Helechal por el este del Claro. Busca a Vilano.';
  if(!f.chest_helechal_c)return 'Planea sobre los soplillos hasta lo alto del Helechal.';
  if(!f.gust)return 'Busca a Don Sapo en la Charca, al este del Arroyo.';
  if(!f.samara)return 'Gira el molinillo al norte de la Charca y busca la sámara.';
  return f.bigDead?'Abre el relicario que guardaba Antón.':'Sigue las campanillas hasta el fondo de la Madriguera.';
}
export function margin(ui,g){
  const c=ui.x,W=ui.W,H=ui.H,s=ui.s, study=g.study, r=ui.aside?.direct?null:ui.reminder;
  if(g.oath||g.state!=='play'||g.epilogue||ui.pause||ui.dialog||ui.dlgA>.12||ui.black>.15||ui.banner||ui.boss)return;
  if(!study && (g.player.busy||ui.toast||(ui.prompt&&!r&&!ui.aside?.direct)||ui.hud<.7||g.race||g.trial))return;
  const kind=study?.kind||r?.kind, guide=lessons[kind], a=ui.aside;
  if(!guide && (!a||!a.direct&&ui.zoneT<2.8||a.zone!==g.world.def.id))return;
  const done=!!r?.done&&!study;
  const phase=guide?(study?study.u*2:r.t):a.direct?a.t:(a.t+=g.rawDt);
  const dur=study?2:guide?(done?2.45:7):a.direct?6.37:4.95;
  if(phase>dur){if(!guide)ui.aside=null;return;}
  const alpha=smooth(0,.23,phase)*(1-smooth(dur-.29,dur,phase));
  const subtitle=guide?(done?guide.reply:instruction(ui,kind)):a.text;
  const name=study?guide.teacher+'   ·   '+guide.name:guide?guide.name:a.again?'La Marcescente     ·     '+ui.lbl(a.again)+'  Oír a una hermana':'La Marcescente';
  c.save();c.translate(W*.5,H-(study?108:(r||a?.direct)&&ui.prompt?181:81)*s+22*s*(1-alpha));c.scale(s,s);c.globalAlpha=alpha;
  c.font='600 20px '+sans;
  const w=Math.min(W/s-64,Math.max(a?.again?534:371,c.measureText(subtitle).width+139));
  c.translate(-w/2,0);
  c.shadowBlur=10*s;c.shadowColor='rgba(15,9,16,.48)';c.shadowOffsetY=5*s;
  c.fillStyle=guide?paper:dark;c.strokeStyle=guide?'#894a28':gold;c.lineWidth=2.3;
  c.beginPath();c.moveTo(9,-36);c.quadraticCurveTo(w*.44,-41,w-8,-34);c.lineTo(w+4,-13);c.lineTo(w-5,-4);c.lineTo(w+1,19);c.lineTo(w-12,35);c.quadraticCurveTo(.48*w,39,9,35);c.lineTo(0,19);c.closePath();c.fill();c.stroke();
  c.shadowColor='transparent';
  seal(c,38,0,1.12,kind,kind==='ball'&&study?study.u*12:Math.sin(phase*3)*.125,done?'#35744c':guide?dark:'#874320');
  c.textAlign='left';c.textBaseline='middle';c.fillStyle=guide?red:gold;c.font='italic bold 21px '+serif;c.fillText(name,85,-13,w-114);
  c.fillStyle=guide?dark:paper;c.font='600 20px '+sans;c.fillText(subtitle,85,13,w-112);
  c.restore();
}
export function label(c,n,x,y,w,s,a,T,color){
  c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=a;const h=w/s/2+17;
  c.beginPath();c.moveTo(-h-11,-15);c.quadraticCurveTo(-h*.6,-25,h,-20);c.lineTo(h-6,1);c.lineTo(h+4,18);c.quadraticCurveTo(0,23,-h,19);c.lineTo(-h+5,3);c.closePath();
  c.fillStyle=dark;c.fill();c.lineWidth=2;c.strokeStyle=gold;c.stroke();
  c.fillStyle=paper;c.font='bold italic 24px '+serif;c.textBaseline='middle';c.textAlign='center';c.fillText(n,6,0,w/s-20);
  const kind=({'Tío Ovillo':'ball','Vilano':'glide','Don Sapo':'gust','El Arrendajo':'samara','Doña Calma':'ball'})[n];
  seal(c,-h+6,0,.81,kind,.13*Math.sin(T*3),color);
  c.restore();
}

// Flor prensada. Comparte con la del bosque el color y el número de pétalos.
export function pressed(c,x,y,r,n){
  c.save(); c.translate(x,y); c.scale(r,r); c.rotate(n*.7);
  c.strokeStyle='#753c23'; c.lineWidth=.093;
  c.fillStyle=['#ff7960','#91c9ff','#fff1a0','#f9afe1'][n%4];
  for(let i=0;i<5+n%3;i++){
    c.rotate(Math.PI*2/(5+n%3));
    c.beginPath();c.ellipse(0,-.55,.29,.49,.18,0,Math.PI*2);c.fill();c.stroke();
  }
  c.fillStyle='#ffaf21';c.beginPath();c.arc(0,0,.33,0,Math.PI*2);c.fill();c.stroke();
  c.restore();
}
export function cartography(c,x,y,w,s){
  c.save();c.translate(x,y);c.scale(w/428,s);
  c.lineCap='round'; c.lineJoin='round';
  const river=new Path2D('M103 8 Q133 3 140 27 T189 48 Q230 39 252 58 T318 58 Q343 38 374 41 T430 24');
  c.strokeStyle='#38819040';c.lineWidth=7;c.stroke(river);
  c.strokeStyle='#fff9d96e';c.lineWidth=1.5;c.stroke(river);
  const pine=new Path2D('M0 0 L0 -5 H-8 L-3 -13 H-6 L0 -23 L6 -13 H3 L8 -5 H0');
  for(const [xx,yy] of [[56,16],[96,67],[275,13],[285,78],[384,90]]){
    for(let i=0;i<3;i++){
      const k=i===1?.92:.61;
      c.save();c.translate(xx+13*i,yy+(i===1?-2:i));c.scale(k,k);
      c.fillStyle='#5e87474a';c.strokeStyle='#47592f99';c.lineWidth=1.75;c.fill(pine);c.stroke(pine);c.restore();
    }
  }
  c.restore();
}

// El muñeco de papel tiene su propio esqueleto. En pausa el bosque y el jugador
// siguen congelados, incluso si se abre el cuaderno en pleno salto.
export function notebook(ui,g,bx,by,bw,Z,ink,divider){
  const c=ui.x,s=ui.s, f=g.save.flags, sel=ui.pauseSel||0, id=lessonOrder[sel], ready=!!f[id];
  const lx=bx+83*s,mid=bx+bw/2,x=bx+644*s;
  const hints=['En la raíz alta del Claro','En la Hondonada','Entre los helechos','En la isla de la Charca','En la Madriguera'];
  divider(mid);
  ink('Lo que aprendí',lx,by+62*s,24,{align:'left',it:true,w:700});
  for(const [i,key] of lessonOrder.entries()){
    const on=i===sel,y=by+(125+i*60)*s,known=!!f[key];
    if(on){c.fillStyle='#be6d1b32';c.strokeStyle='#974c24';c.lineWidth=1.6*s;ui.rr(lx-13*s,y-27*s,295*s,54*s,9*s);c.fill();c.stroke();}
    seal(c,lx+19*s,y,.72*s,key,-.08,known?dark:'#8c7758');
    ink(known?lessons[key].name:'Por descubrir',lx+54*s,y-9*s,19,{align:'left',w:700,a:known?1:.6});
    ink(known?lessons[key].teacher:hints[i],lx+54*s,y+11*s,16,{align:'left',it:true,col:'#76351d'});
  }
  ink('↑   ↓    Elegir lección',lx+129*s,by+419*s,16,{it:true});
  const l=lessons[id];
  if(ready){
    const y=by+277*s;
    const sc=(id==='glide'?79:108)*s;
    ui.slice(x,by+188*s,112*s,Z+27);
    const toy=ui.toy||(ui.toy=new Player());
    const time=ui.reviewTime||0, u=Math.min(1,time/2);
    if(ui.toyId!==id||time<(ui.toyTime||0))toy.rig.resetPose(-.48);
    ui.toyId=id;ui.toyTime=time;
    const draw=(mesh,mat,m,o)=>{
      if(mat!==g.mats.bladeGlow)ui.put(mesh,mat,x,y,Z+34+2.25*sc,{m,sc,lrx:.13,tint:o?.tint});
    };
    const scene={
      player:toy, time,dt:g.rawDt, state:'book', G:g.G, mats:g.mats,save:g.save,
      ui,world:{hAt:()=>0},shadow(){},sfx(){},fx:{add(){}},
      r:{draw,mesh:(...args)=>g.r.mesh(...args),updateMesh:(...args)=>g.r.updateMesh(...args)}
    };
    rehearse(scene,id,u,u,-.48);
    toy.draw(scene);
    if(id==='samara'&&u<.87){
      draw(g.G.samara.seed,g.mats.twig,scene.study.seed);
      draw(g.G.samara.wing,g.mats.plain,scene.study.seed);
    }
    const text=instruction(ui,id);
    const lines=id==='leaf'?[text.split('  ·  ').slice(0,2).join('  ·  '),text.split('  ·  ')[2]]:
      id==='glide'?[text.split(' para ')[0],'para abrir la hoja al caer']:ui.wrap(text,371*s,'600 '+Math.round(19*s)+'px '+sans);
    lines.forEach((v,i)=>ink(v,x,by+(340+(i-(lines.length-1)/2)*27)*s,19,{font:sans,col:dark}));
    ink('«'+l.reply+'»',x,by+411*s,16,{it:true,col:'#843719'});
  }else{
    seal(c,x,by+180*s,2.4*s,id,-.08,'#826444');
    ink('Aún me queda por aprender.',x,by+293*s,23,{it:true});
    ink(hints[sel],x,by+333*s,18,{col:'#843719'});
  }
}

// Las dos marcas se iluminan al tocar la visera. Sin cuenta atrás.
export function branchPrompt(ui,g){
  const v=g.oath,q=v?.prompt;
  if(!q||ui.dialog||ui.dlgA>.15)return;
  const s=ui.s,c=ui.x,W=ui.W,H=ui.H;
  const a=smooth(0,.154,q.t),knock=q.key==='K';
  const w=Math.min(W/s-64,knock?493:378);
  c.save();c.translate(W/2,H-103*s+14*s*(1-a));c.scale(s,s);c.globalAlpha=a;
  c.shadowBlur=7*s;c.shadowColor='#220e19c2';c.shadowOffsetY=5*s;
  c.beginPath();c.moveTo(-w*.5-8,0);c.bezierCurveTo(-w*.5+3,-43,-w*.44,-33,0,-34);
  c.quadraticCurveTo(w*.47,-39,w*.5,-25);c.lineTo(w*.5-4,-9);c.lineTo(w*.5+7,2);
  c.quadraticCurveTo(w*.5,37,w*.31,33);c.quadraticCurveTo(-w*.45,39,-w*.5+2,24);c.closePath();
  c.fillStyle=dark;c.fill();c.shadowColor='transparent';c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  const x=-w*.5+33;
  c.beginPath();c.arc(x,0,21+1.25*sinPhase(q.t),0,Math.PI*2);c.fillStyle=gold;c.fill();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=dark;c.font='900 25px '+sans;c.fillText(ui.lbl(q.key),x,.5);
  c.textAlign='left';c.fillStyle=paper;c.font='italic bold 25px '+serif;c.fillText(q.words,x+33,0,w-(knock?174:149));
  if(knock){
    for(let i=0;i<2;i++){
      const lit=v.taps>i;
      c.beginPath();c.arc(w*.5-69+i*32,0,lit?10:9+sinPhase(q.t),0,Math.PI*2);
      c.fillStyle=lit?gold:'#77412a';c.fill();c.strokeStyle=lit?'#fff5b0':'#b38d58';c.stroke();
    }
  }else seal(c,w*.5-37,0,.81,'leaf',-.17+.09*sinPhase(q.t),'#ae4123');
  c.restore();
}
function sinPhase(t){return Math.sin(t*5);}

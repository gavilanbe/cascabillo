import {MAP} from '../engine/input.js';
const STORE='cascabillo.preferences.v1';
const defaults={music:9,fx:10,large:false,still:false,aid:false,quick:false,vibrate:true,keys:{}};
const rows=[
  ['music','Música','También regula las cortinillas musicales.'],
  ['fx','Sonidos','Pasos, voces, golpes y sonidos del bosque.'],
  ['large','Diálogos grandes','Aumenta el tamaño de letra de conversaciones y recuerdos.'],
  ['still','Cámara tranquila','Menos giros, sin sacudidas ni zoom. Fundidos al viajar y pasar página.'],
  ['aid','Ayuda al jugar','Más margen al saltar y desviar. Más protección tras recibir daño.'],
  ['quick','Despertar rápido','Acorta también la primera caída de la partida.'],
  ['vibrate','Vibración','Para mandos compatibles.'],
  ['keys','Teclado','Personaliza las teclas principales. Las flechas siguen disponibles.'],
  ['return','Volver','']
];
const buttons={up:'Avanzar',down:'Retroceder',left:'Izquierda',right:'Derecha',jump:'Saltar y planear',attack:'Cortar y soplar',action:'Hablar y rodar',roll:'Solo rodar',guard:'Cubrirse',item:'Sámara',listen:'Escuchar',lock:'Fijar',camL:'Cámara izquierda',camR:'Cámara derecha'};
const base=Object.fromEntries(Object.keys(buttons).map(a=>[a,Object.keys(MAP).find(k=>MAP[k]===a)]));
const keys=[...Object.entries(buttons),['reset','Restaurar teclas'],['return','Volver']];
const label=k=>({Space:'Espacio',ShiftLeft:'Mayús',ShiftRight:'Mayús D'}[k]||k.replace(/^(Key|Digit)/,''));
function apply(g){
  const o=g.opts,i=g.input;
  g.audio.mix(o.music/10,o.fx/10);
  i.vibrate=o.vibrate;i.bindings={...MAP};
  const legend={};
  for(const [act,key] of Object.entries(base)){
    if(o.keys[act])delete i.bindings[key];
    legend[label(key)]=label(o.keys[act]||key);
  }
  for(const [act,key] of Object.entries(o.keys))i.bindings[key]=act;
  i.translate=str=>str.replace(/\b(?:Espacio|Mayús|[WASDJKLRQEIU])\b/g,k=>legend[k]||k);
  if(g.ui.dialog)g.ui.dialog.laid=false;
}
export function preferences(g){
  let raw;
  try{raw=JSON.parse(localStorage.getItem(STORE));}catch{}
  g.opts={...defaults,...raw};apply(g);
}
function store(g){
  apply(g);
  try{localStorage.setItem(STORE,JSON.stringify(g.opts));}catch{}
}
function listen(g,a){
  const i=g.input,q=g.settings;
  q.error='';i.capture=k=>{
    if(k==='Escape'){i.capture=null;return;}
    if(!/^((Key[A-Z])|(Digit[0-9])|Space|ShiftLeft|ShiftRight)$/.test(k)||['KeyM','KeyT','KeyP'].includes(k)){
      q.error='Usa una letra, número, espacio o mayúsculas. M, T y P se reservan.';return;
    }
    const before={...base,...g.opts.keys},other=Object.keys(before).find(b=>before[b]===k);
    if(other)before[other]=before[a];
    before[a]=k;g.opts.keys=before;
    i.capture=null;i.kb={};i.pressed={};store(g);g.sfx('hat');
  };
}
export function optionsStep(g){
  const i=g.input,open=i.hit('options');
  if(!g.settings){
    if(!g.cam.view||!(open||g.state==='play'&&g.player.frozen&&!g.ui.skipHint&&(i.hit('start')||i.hit('cancel'))))return false;
    g.settings={sel:0};g.audio.setPaused(true);g.sfx('openBook');return true;
  }
  const q=g.settings,list=q.keys?keys:rows;
  if(i.capture){if(i.hit('cancel'))i.capture=null;return true;}
  const dy=i.menuY(),dx=i.menuX(),ok=i.hit('jump')||i.hit('action')||i.hit('start');
  q.sel=(q.sel-dy+list.length)%list.length;
  const [a]=list[q.sel];
  if(open||i.hit('cancel')||ok&&a==='return'){
    if(q.keys&&!open)g.settings={sel:7};
    else{g.settings=null;g.audio.setPaused(!!g.ui.pause);g.keyUp=false;}
    g.sfx('hat');
  }else if(q.keys){
    if(ok&&a==='reset'){g.opts.keys={};store(g);g.sfx('page');}
    else if(ok)listen(g,a);
  }else if(a==='keys'){if(ok||dx>0)g.settings={sel:0,keys:true};}
  else if(a==='music'||a==='fx'){
    if(dx){g.opts[a]=Math.max(0,Math.min(10,g.opts[a]+dx));store(g);g.sfx('tapLow');}
  }else if(a!=='return'&&(ok||dx)){g.opts[a]=!g.opts[a];store(g);g.sfx('page');}
  if(dy)g.sfx('menu');
  return true;
}
export function optionsDraw(g){
  const q=g.settings;
  if(!q){if(g.sheet)g.sheet.style.display="none";return;}
  if(!g.sheet){g.sheet=document.createElement('canvas');document.body.appendChild(g.sheet);}
  const el=g.sheet,w=g.r.canvas.width,h=g.r.canvas.height;
  el.style.display="block";if(el.width!==w||el.height!==h){el.width=w;el.height=h;}
  const c=el.getContext('2d'),s=Math.min(w/810,h/710),i=g.input;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.fillStyle='#061316c9';c.fillRect(0,0,w,h);
  c.translate(w*.5,h*.5);c.scale(s,s);
  const gold='#efbb68',cream='#ffefc9';
  c.fillStyle='#13292a';c.fillRect(-373,-327,746,654);c.strokeStyle='#bd8747';c.lineWidth=2;c.strokeRect(-364,-318,728,636);
  function text(str,x,y,size,align='center',color=cream){
    c.fillStyle=color;c.font='600 '+size+'px Georgia, serif';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,679);
  }
  text(q.keys?'Teclado':'Ajustes',0,-268,39,'center',gold);
  const list=q.keys?keys:rows,top=Math.max(0,Math.min(list.length-9,q.sel-4));
  for(let n=top;n<top+9;n++){
    const [a,name]=list[n],y=-204+(n-top)*48,active=n===q.sel;
    if(active){c.fillStyle='#395049';c.fillRect(-333,y-21,666,42);text('◆',-313,y,16,'center',gold);}
    text(name,-290,y,23,'left',active?cream:'#ced2b9');
    if(a==='music'||a==='fx')for(let k=0;k<10;k++){c.fillStyle=g.opts[a]>k?gold:'#61726a';c.fillRect(83+k*22,y-6,17,12);}
    else if(!['return','reset'].includes(a))text(q.keys?active&&i.capture?'…':label(g.opts.keys[a]||base[a]):a==='keys'?'›':g.opts[a]?'Sí':'No',293,y,23,'right',gold);
  }
  text(q.keys?(i.capture?q.error||'Pulsa la nueva tecla. Esc cancela.':'Si eliges una tecla en uso, ambas se intercambian.'):list[q.sel][2],0,227,18);
  text(i.usedPad?'Cruceta   ·   A elegir   ·   L3 cerrar':'↑ ↓  Elegir     ← →  Cambiar     Intro  Aceptar     Esc  Volver',0,277,17,'center',gold);
}

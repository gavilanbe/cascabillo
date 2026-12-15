// La misma pregunta del Claro. Una llamada pide rumbo y otra busca
// la voz más cercana. El jugador puede seguir andando mientras escucha.
import { lamp } from './twig.js';
import { M4, smooth, clamp } from '../engine/math.js';
const {sin,cos,hypot}=Math;
const places={
  claro:'el Claro', arroyo:'el Arroyo', charca:'la Charca', madriguera:'la Madriguera',
  hondonada:'la Hondonada',helechal:'el Helechal',tocon:'el Tocón',musgal:'el Musgal'
};
const parent={hondonada:'claro',helechal:'claro',ramas:'helechal',arroyo:'claro',charca:'arroyo',
  madriguera:'charca',tocon:'arroyo',musgal:'arroyo',raices:'musgal'};
function destination(f){
  if(f.bossDead)return ['tocon','summit','Ya nos oye. Sube por la grieta de luz.'];
  if(f.ambers>=3&&f.samara)return f.sealOpen?['tocon','boss','Sigue la savia. Arriba nos espera el arrendajo.']:
    ['arroyo','seal','Al norte. Tu abuela sigue esperando los dos golpes.'];
  if(!f.ball)return ['hondonada','ovillo','Vamos a ver a Ovillo. Dile que te enseñe a frenar.'];
  if(!f.chest_hondonada_c)return ['hondonada','amber','Cuesta abajo. El ámbar está al final de la cuesta.'];
  if(!f.glide)return ['helechal','vilano','Busca a Vilano. Es el más despeinado de todos.'];
  if(!f.chest_helechal_c)return ['helechal','amber','El ámbar está en lo alto. Usa los soplillos.'];
  if(!f.gust)return ['charca','toad','Don Sapo te enseña a soplar. Eso te lo enseña gratis.'];
  if(!f.samara)return ['madriguera','samara','Busca la vaina alada del arce. Escucha las campanillas.'];
  return ['madriguera',f.bigDead?'amber':'bigbug',f.bigDead?'Abre el relicario que guardaba Antón.':'Sigue las campanillas. Antón duerme al fondo.'];
}
function findPath(g){
  const id=g.world.def.id,p=g.player;
  const [goal,who,note]=destination(g.save.flags);
  if(id==='tocon'&&!g.save.flags.bossDead){
    const f=g.save.flags;
    const steps=[
      [!f.tocon_g1,44,174,'El vestíbulo. Despeja la entrada a la sala de la savia.'],
      [!f.valve_tocon&&!f.tkey&&!f.tocon_g4,7,139,'Al oeste, por la Leñera. Hay una rueda para subir la savia.'],
      [!f.tocon_g3&&!f.tocon_g4,79,135,'Al este, el Carillón. Alinea las campanas y lanza la sámara.'],
      [!f.tkey&&!f.tocon_g4,79,113,'La llave de resina está detrás del Carillón.'],
      [!f.tocon_g4,44,121,'Vuelve al centro. La llave abre la puerta del norte.'],
      [!f.tocon_g5,54,109,'La piña en la placa despierta el fuelle. Al otro lado hay un molino.'],
      [!f.tocon_g6,44,60,'Al norte de la Galería está el Nido.'],
      [true,44,29,'Oigo algo respirar tras esa puerta.']
    ];
    const [,x,z,text]=steps.find(a=>a[0]);return {text,target:{x,z}};
  }
  if(id===goal){
    const target=who?g.ents.find(o=>!o.dead&&(o.type===who||o.lid===who||o.bestiaryId===who||o.content===who)):null;
    return {target,text:note};
  }
  let next=goal;
  while(parent[next]&&parent[next]!==id)next=parent[next];
  if(parent[next]!==id)next=parent[id];
  const gates=g.world.def.exits.filter(e=>e.to===next).map(e=>({x:(e.x0+e.x1)/2,z:(e.z0+e.z1)/2}));
  const dist=e=>hypot(e.x-p.x,e.z-p.z);
  const target=gates.sort((a,b)=>dist(a)-dist(b))[0];
  const text=next===goal?note:next?'Primero cruza '+places[next]+'. Luego, hacia '+places[goal]+'.':note;
  return {target,text};
}
const hints={
  claro1:'Brezo buscaba un caracol al que darle sombra.',claro2:'Lila estaría contando hormigas. Mira entre las flores.',
  arroyo1:'A Tomillo le gustaba mirar el Tocón desde lo alto.',arroyo2:'Mirra quería mojarse los pies. Prueba en la orilla norte.',
  arroyo3:'Roncha cayó en la hierba, cerca de Níscalo.',hondonada1:'Jara se tiró desde lo más alto de la cuesta.',
  hondonada2:'Retama se escondía detrás del tronco podrido.',helechal1:'Malva buscaba el mar desde la mesa del sur.',
  charca1:'Junco remaba con el sombrero. Sube el agua para llegar.',
  madriguera1:'Trufa escuchaba crecer las raíces. Sigue las campanillas.',
  tocon1:'Nuez se quedó en el vestíbulo. Le daba miedo la savia.',tocon2:'Cardo llegó hasta el nido. ¡Qué valiente era!'
};
function nearest(g){
  const p=g.player;
  const dist=h=>hypot(h.x-p.x,h.z-p.z);
  return g.ents.filter(e=>!e.dead&&hints[e.hid]&&!g.save.flags['h_'+e.hid]).sort((a,b)=>dist(a)-dist(b))[0];
}
const neighbors={
  snail:'Dale tiempo. Doña Calma aún va por el «buenos días».',
  toad:'A ver si aciertas cuántas moscas lleva en la papada.',
  ovillo:'Hace años le enseñé a rodar. Lo de frenar lo aprendió solo.',
  shroom:'No mires la gota que te enseña. Mira la mano que cobra.',
  vilano:'Le até un nudo a la bufanda. Por si hoy sí se marcha.',
  urraca:'Tápame con la mano. Ya me ha echado el ojo.'
};
function answer(g,reply){
  const p=g.player,f=g.save.flags,ui=g.ui,zone=g.world.def.id;
  const sister=nearest(g);
  let {target,text}=findPath(g);
  const second=!!reply;
  let listener=null;
  if(second){
    target=sister;
    text=sister?hints[sister.hid]:f.husks>=12?'Las doce. Hasta dormida puedo decir sus nombres.':'Aquí ya sólo te oigo a ti. Probemos en otro rincón.';
  }else if(g.save.hp<=2){
    text='Poca savia, pequeña. Cúbrete con el sombrero y busca un brote.';
    target=null;
  }else if(p.swim){
    text='Tú patalea. Yo vigilo que no te entre agua por la nariz.';
  }else if(neighbors[g.near?.type]){
    listener=g.near;
    text=neighbors[listener.type];target=null;
    if(listener.type==='ovillo'&&f.bigDead)text='Ese otro cuenco de sopa es para Antón. Al fin ha vuelto.';
    if(listener.type==='snail'&&f.h_claro1)text='Lo consiguió. Mira, Calma. Ahí tienes la sombra de Brezo.';
    if(listener.type==='vilano'&&f.glide)text='Enséñale a Vilano cómo planeamos. Le hace ilusión.';
    if(listener.type==='urraca'&&f.ambers)text='¡Guárdame el ámbar! Ya se lo está probando de pendiente.';
  }else if(zone==='claro'&&hypot(p.x-9,p.z-29)<4){
    text=f.lfHat===undefined?'Hasta la rama se acuerda. Escucha. ¿Lo repetimos?':f.lfHat?'Todavía tengo la marca de tu sombrero. ¿Me dejas volver a subir?':'¿Te acuerdas de tu mano? Temblaba más que la rama.';
  }else if(g.world.def.id==='musgal'&&p.acting?.rain>.25){
    text='Ven aquí debajo. Para algo soy ancha.';
  }
  ui.aside={zone,t:0,text,direct:true,again:second?null:sister?'R':'',echo:second};
  g.echo={t:0,second,target,listener};
  g.sfx('call');g.input.rumble(.08,64);
}
export function company(g,dt){
  const p=g.player,ui=g.ui,f=g.save.flags;
  if(g.state!=='play'||!f.leaf||g.epilogue||g.oath||p.noBlade||p.dropBlade||g.study||p.busy||ui.dialog||g.cam.cine||g.race||g.trial||ui.boss){
    if(ui.aside?.direct)ui.aside=null;
    g.echo=null;return;
  }
  const pressed=g.input.hit('listen'), prior=g.echo;
  if(pressed&&prior&&prior.t<=.54)prior.queued=true;
  if((pressed||prior?.queued)&&(!prior||prior.t>.54))answer(g,prior&&!prior.second&&prior.t<6.45);
  const b=g.echo;
  if(b){
    b.t+=dt;
    if(b.t>=.53&&b.t-dt<.53){g.sfx('reply');g.input.rumble(.072,75);}
    if(ui.aside?.direct)ui.aside.t=b.t;
    if(b.t>=6.5){g.echo=null;if(ui.aside?.direct)ui.aside=null;}
  }
  // Pequeñas respuestas sin detener la marcha. Los recuerdos no se encadenan.
  if(b||ui.reminder||ui.aside||ui.toast||ui.banner||g.near||g.time<(g.nextComment||0))return;
  const a=p.acting;
  if(!a)return;
  let key,text;
  if(a.dry>.21&&a.dry<.29){key='lfDrip';text='¡Sacúdete hacia el otro lado! Yo ya me había secado.';}
  else if(a.cover>.78){key='lfShelter';text='Arrímate. Por este lado no tengo agujeros.';}
  else if(a.edge>.83){key='lfCliff';text=f.glide?'Si saltas, ábreme bien. Yo te sostengo.':'Despacio, que yo sólo sé caer.';}
  else if(a.rest>22.89&&a.rest<23.25){key='lfDoze';text=f.lfHat?'Te toca. Ahora duermo yo en tu sombrero.':'No se lo digas a nadie. También sé hacer de manta.';}
  else if(p.state==='guard'&&p.capHit>.01){key='lfGuard';text='¡Buen sombrero! Me quedo de este lado.';}
  if(key&&!f[key]){
    f[key]=1;g.nextComment=g.time+22;
    ui.aside={zone:g.world.def.id,t:0,text};g.sfx('brush');
  }
}
export function trace(g){
  const b=g.echo,p=g.player;
  if(!b||!b.target||b.t<.51||g.ui.dialog||p.busy)return;
  const dx=b.target.x-p.x,dz=b.target.z-p.z,d=hypot(dx,dz);
  if(d<.89)return;
  const u=b.t-.51, pulse=smooth(0,.27,u)*(1-smooth(5.11,5.87,u)),a=Math.atan2(dx,dz);
  const ahead=.33+smooth(.02,1.23,u)*Math.min(d-.43,3.98);
  const x=p.x+ahead*sin(a)+.21*cos(a)*sin(3*u),z=p.z+ahead*cos(a)-.21*sin(a)*sin(3*u);
  const h=clamp(Math.max(g.world.hAt(x,z),g.world.waterAt(x,z)),p.y-.45,p.y+.51);
  const scale=pulse*(.941+.11*sin(4*u));
  if(scale>.02)lamp(g,x,h+1.02+.179*sin(u*4.2),z,a+Math.PI+.34*cos(u*3),scale);
  for(let i=0;i<8;i++){
    const f=(i+.78*u)%8/8,r=.49+f*Math.min(ahead,3.8);
    const sway=.109*sin(4*r-u*5),x=p.x+r*sin(a)+sway*cos(a),z=p.z+r*cos(a)-sway*sin(a);
    const h=Math.max(g.world.hAt(x,z),g.world.waterAt(x,z));
    const y=clamp(h,p.y-.36,p.y+.35)+.276+.25*f+.072*cos(i+u*5);
    const s=pulse*sin(Math.PI*f)*.259;
    if(s<.004)continue;
    g.r.draw(g.G.hero.blade,g.mats.blade,M4.trs(x,y,z,a,1.36,.1*sin(6*u+i),s*1.25,s,s),{tint:b.second?[.69,1.15,2.1,1]:[1.16,.85,.39,1]});
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,y,z,g.cam.yaw,1.42,0,s*1.82),{tint:b.second?[.57,.82,1,.48]:[1,.68,.22,.52]});
  }
}

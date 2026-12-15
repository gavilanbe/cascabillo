// Las demostraciones usan la animación real sin invocar la física, los disparos
// ni las colisiones. La segunda parte se completa al ejecutar el gesto en el mundo.
import { M4, TAU, smooth, clamp } from '../engine/math.js';

export const lessons={
  leaf:{name:'La Marcescente', teacher:'El primer corte', hint:'J para cortar  ·  J en el aire para caer  ·  L para cubrirte', sounds:[[.23,'brush'],[.93,'swish']], reply:'Con cuidado. ¡Que tengo cosquillas!'},
  ball:{name:'Hacerse un ovillo',teacher:'Tío Ovillo',hint:'Aléjate y para  ·  Mantén K, pulsa J y suelta K',sounds:[[.25,'roll'],[.65,'shell'],[1.09,'brush']],reply:'¡Eso es, hija! Ahora a ver cómo frenas.'},
  glide:{name:'Planear',teacher:'Vilano',hint:'Salta y mantén Espacio para abrir la hoja al caer',sounds:[[.25,'hop'],[.56,'lift']],reply:'¡Desde aquí pareces un pájaro!'},
  gust:{name:'Vendaval',teacher:'Don Sapo',hint:'Mantén J hasta que brille la hoja y suelta',sounds:[[.18,'inhale'],[1.03,'release']],reply:'Buena papada para una bellota.'},
  samara:{name:'Sámara',teacher:'El arce',hint:'Fija con Mayús y lanza con I  ·  Vuelve sola',sounds:[[.31,'swish'],[1.43,'brush']],reply:'Una semilla que sabe volver a casa.'}
};
export function instruction(ui,kind){
  return lessons[kind].hint.replace(/\b(?:K|J|L|I|Mayús|Espacio)\b/g,k=>ui.lbl(k));
}
export function rehearse(g,kind,u,prev,yaw){
  const p=g.player, t=u*2, m={pose:null,yaw,state:'idle',glide:false,t:0,combo:0};
  g.study={kind,u,m};
  for(const [at,key] of lessons[kind].sounds)if(prev*2<at&&t>=at)g.sfx(key);
  if(t<.23)m.pose='prep';
  if(kind==='ball'){
    if(t>=.23&&t<1.53){
      const k=(t-.23)/1.3,roll=smooth(.99,1.51,t);
      m.state='ball'; m.ballA=TAU*(k*k*3+roll); m.y=.146*Math.sin(roll*Math.PI)+p.y;
      const d=-.21*smooth(.23,.94,t)+.53*roll;
      m.x=p.x+Math.sin(yaw)*d;m.z=p.z+Math.cos(yaw)*d;
    }
  }else if(kind==='glide'){
    const a=clamp((t-.23)/.35,0,1),b=smooth(.54,1.62,t);
    m.y=p.y+.85*(a*(2-a)-b);
    m.onGround=t<=.23||t>=1.62;m.glide=t>.55&&t<1.6;
    m.vy=t<.23?0:t<.58?4.8*(1-a):-Math.sin(b*Math.PI);
  }else if(kind==='samara'){
    m.pose='look';const a=clamp((t-.24)/1.39,0,1)*TAU;
    const dx=.54+Math.sin(a)*1.01, dz=.08+.46*(1-Math.cos(a));
    g.study.seed=M4.trs(p.x+dx*Math.cos(yaw)+dz*Math.sin(yaw),p.y+.71+.388*(1-Math.cos(a)),p.z-dx*Math.sin(yaw)+dz*Math.cos(yaw),t*24,.28,0,.93);
  }else if(kind==='gust'){
    if(t<.97)Object.assign(m,{state:'charge',t,charged:t>.8});
    else if(t<1.5)Object.assign(m,{state:'attack',t:t-.97,combo:2,gust:true});
  }else{
    if(t>.18&&t<.53)Object.assign(m,{state:'attack',t:t-.18});
    if(t>.82&&t<1.35)Object.assign(m,{state:'attack',t:t-.82,combo:2});
    if(t>=1.35)m.guardT=smooth(1.35,1.65,t)*(1-smooth(1.8,2,t));
  }
  if(t>1.63&&kind!=='leaf')Object.assign(m,{pose:'nod',poseAt:g.time-(t-1.63)});
  if((kind==='gust'||kind==='ball')&&prev*2<1.06&&t>=1.06){
    const breeze=kind==='gust';
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      g.fx.add('leaf',{x:p.x+.57*Math.sin(a),z:p.z+.57*Math.cos(a),y:p.y+.11,
        vx:breeze?Math.sin(a+1)*2.5:-Math.sin(yaw)+Math.sin(a),vz:breeze?Math.cos(a+1)*2.5:-Math.cos(yaw)+Math.cos(a),
        vy:.58+i%3*.42,grav:2.7,spin:4,size:.083,life:.84,r:1,g:.46+.14*(i%4),b:.23});
    }
  }
}
export function practice(g,dt){
  const ui=g.ui,p=g.player,f=g.save.flags;
  if(g.state!=='play'||g.epilogue||p.busy||ui.dialog||g.cam.cine||ui.pause)return;
  const kind=p.glide?'glide':p.state==='ball'&&!p.revOn&&p.ballV>7?'ball':
    p.state==='attack'&&p.t>.08?(p.gust?'gust':g.time-p.lastContact<.34?'leaf':null):g.samaraOut?'samara':null;
  if(kind && f['try_'+kind]===1){
    f['try_'+kind]=2;ui.reminder={kind,t:0,done:true};
    g.sfx('reply');
  }
  if(ui.reminder && (ui.reminder.t+=dt)>(ui.reminder.done?2.45:7))ui.reminder=null;
}
export const lessonOrder=Object.keys(lessons);

// Un mismo dibujo en la señal, la lección y la página del cuaderno.
export const lessonShapes={
  leaf:'M-16 15 Q-5 3 -7 -7 Q-4 -5 0 -7 Q-1 -15 5 -19 L8 -14 L18 -19 L16 -7 L21 -6 Q16 0 10 1 L14 5 Q6 11 -3 9 Z',
  glide:'M-24 0 Q0 -29 24 0 L12 -2 L0 1 L-12 -2 Z M-1 0 H2 V13 Q1 21 -7 18 Q-12 16 -9 11 Q-6 10 -6 14 Q-1 17 -1 13 Z',
  ball:'M18 5 Q16 18 2 19 Q-11 20 -16 8 Q-22 -8 -9 -16 Q4 -24 15 -14 Q25 -4 13 7 Q4 16 -6 7 Q-13 -2 -5 -8 Q2 -13 7 -6 Q9 -4 6 0 Q6 -5 1 -5 Q-7 -4 -3 3 Q3 10 10 2 Q16 -5 8 -11 Q-3 -18 -11 -7 Q-18 6 -3 13 Q9 18 18 5 Z',
  gust:'M-23 -4 Q-14 -7 1 -8 C14 -10 3 -23 -1 -14 C-1 -27 20 -18 10 -7 Q5 -2 -23 -4 M-18 3 L14 -3 C29 -4 21 17 11 8 C21 10 19 0 15 1 Z M-22 8 Q11 3 6 17 Q3 23 -4 17 C7 17 0 10 -22 8 Z',
  samara:'M-12 15 Q-13 -2 0 -12 Q17 -27 21 -13 Q23 -4 7 0 Q-6 3 -12 15 M-12 7 A7 7 0 1 1 -13 7'
};

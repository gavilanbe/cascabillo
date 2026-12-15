import { opening } from './prologue.js';
import { callHome } from './roots.js';
import { keepsake } from './entities.js';
import { rehearse } from './lessons.js';
// La historia: diálogos, escenas y lo que pasa en cada zona.
import { clamp, lerp, smooth, M4, TAU } from '../engine/math.js';
import { MB, shade } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { Weevil, Wasp, Pillbug } from './enemies.js';
import { SapGall, Burrower, Centipede } from './enemies2.js';
import { HeartContainer, Jay, Sprout, Lore, Chest, Gate, CimaPortal, RingGate, TalismanPickup } from './entities.js';
import { JINGLES, SONGS } from './music.js';
import { ZONES } from './zones.js';
import { ICONS, PINES, gifts, kit, Vilano } from './things.js';
import { TALISMANS, unlockTal } from './talismans.js';

import { sap as drawSap, amber as drawAmber } from './items.js';
const PI = Math.PI;
const talBaseMesh = () => {
  const mb = new MB().lathe([[0.001, -0.34], [0.16, -0.3], [0.28, -0.14], [0.3, 0.04], [0.24, 0.24], [0.12, 0.34], [0.001, 0.36]], 8, {
    squashZ: 0.35, color: (x, y, z, t, a, nx, ny) => shade(0.42 + 0.28 * ny + 0.1 * nx),
  });
  const loop = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; loop.push([Math.cos(a) * 0.1, 0.34 + Math.sin(a) * 0.12, 0]); }
  tube(mb, loop, 0.026, 4, { color: () => shade(0.55) });
  return mb;
};
const talGemMesh = () => new MB().lathe(sph(0.14, 0.18, 5), 8, { squashZ: 0.62, color: () => [0.64, 0.64, 0.64, 1] });
// Figurantes de las escenas: una malla con su pequeña vida, sin choques ni trato.
class Actor { constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0, sc: 1, tint: null }, o); } update(g, dt) { if (this.tick) this.tick(g, dt, this); } draw(g) { if (!(this.wait > 0)) this.fn(g, this); } }
// Las hermanas: cada cáscara hueca tuvo nombre y un plan.
export const SIS = {
  claro1: ['Brezo', 'Quería ser sombra para los caracoles.'],
  claro2: ['Lila', 'Contaba las hormigas desde la rama.| Nunca le salía la misma cuenta.'],
  arroyo1: ['Tomillo', 'Se ensayaba delante de un charco el susto que le iba a dar al arrendajo.'],
  arroyo2: ['Mirra', 'Se soltó antes de tiempo para ver el arroyo ~de cerca~.'],
  arroyo3: ['Roncha', 'Era la más gorda.| Decía que iba a ser *viga*.'],
  tocon1: ['Nuez', 'Se reían de su nombre.| Ella también.'],
  tocon2: ['Cardo', 'Rodó hasta aquí ella sola.| Siempre fue *la valiente*.'],
  hondonada1: ['Jara', 'Se tiró cuesta abajo *por gusto*.| Llegó la primera a todas partes.'],
  hondonada2: ['Retama', 'Se escondió detrás de un tronco.| Era buenísima escondiéndose.'],
  helechal1: ['Malva', 'De noche se subía encima de las demás para ver si el valle acababa en el mar.'],
  charca1: ['Junco', 'En los días de lluvia remaba con el sombrero.| ¡Había que verla girar!'],
  madriguera1: ['Trufa', 'Decía que debajo de la tierra se oye ~crecer~.'],
};
export const SISTERS = 12;
export const SIS_HINTS = {
  claro1: 'Cerca de las raíces de la Encina, al sur del Claro.',
  claro2: 'Bajo la sombra de la Encina, hacia el lado de Doña Brillos.',
  arroyo1: 'En lo alto del Arroyo, mirando hacia el Tocón.',
  arroyo2: 'En la orilla norte del Arroyo, casi tocando el agua.',
  arroyo3: 'En la orilla sur del Arroyo, entre la hierba cerca de Níscalo.',
  tocon1: 'En el vestíbulo del Tocón Hueco, nada más cruzar la boca.',
  tocon2: 'En lo hondo del Tocón, donde anidan los bichos antes de la sala final.',
  hondonada1: 'En una esquina alta de La Hondonada, antes de la primera cuesta.',
  hondonada2: 'Detrás de un tronco podrido, a media bajada de La Hondonada.',
  helechal1: 'Sobre una de las mesas altas del Helechal, al sur.',
  charca1: 'En la orilla alta de La Charca, al oeste, donde sólo llega el agua crecida.',
  madriguera1: 'Dentro de La Madriguera, en la sala donde suenan las campanillas.',
};
const RINGS2 = {
  hondonada1: ['Un surco viejo, liso de tanto usarlo.| Por aquí bajaban rodando las bellotas *antes de que hubiese gorgojos*.'],
  helechal1: ['Un hilo de araña, tenso como una cuerda.| Sube hasta donde no llega una hoja.', 'En la seda hay una miga de *ámbar*. Al tocarla se oye viento.'],
  charca1: ['Marcas de agua en la piedra, una encima de otra.| La charca ha estado ~más alta~.'],
  madriguera1: ['El agua está quieta y muy abajo.| Tiene que haber una llave.'],
  madriguera2: ['Antón ha hecho rayas para contar las raciones.| Una para él. Ocho para el nido. Una para él. Ocho…'],
  ramas1: ['Corteza gastada de tanto apoyar las alas.| Aquí descansaba el arrendajo cuando todavía bajaba a contar bellotas.'],
  musgal1: ['El musgo guarda la luz del mediodía aunque arriba se cierre la copa.| Quien escucha quieto oye gotear la savia vieja.'],
  raices1: ['Raíces que se abrazan bajo la tierra como dedos viejos.| Por aquí respira el bosque cuando arriba hiela.'],
  raices2: ['Dos surcos a la altura de unas astas.| El Ciervo lleva años sosteniendo el techo. ¿Qué pasará cuando se aparte?'],
};
const TOAD_OPINIONS = [
  '¿Doña Calma? Buena vecina, pero tarda una semana en cambiar de tema.| Eso sí: nunca se deja las llaves dentro.',
  'Tío Ovillo presume mucho de rodar, pero yo lo vi frenar con una seta.| No se lo digas, que se le tuerce la boina.',
  '¿Vilano? Tres otoños diciendo que se va mañana.| Me cae bien: tiene el mismo horario que yo.',
  'Níscalo cobra caro para alguien que brotó ayer.| Pero qué le vas a hacer: tiene mejor vista que un sapo.',
  'Doña Brillos me quiso cambiar tres piñones por un nenúfar.| Le dije que el mío no brilla, pero *flota*.',
  'La Encina lleva ahí desde antes que esta charca.| Cuando cruje de noche no es el viento: es que está contando bellotas.',
  'La madre del Tocón tiene mala fama, y con razón.| Aunque entre tú y yo: el hambre pone fea a cualquiera.',
];
const RINGS = {
  tocon3: ['Un anillo ancho. Las lluvias duraron tanto que la vieja encina dio hojas dos veces.', 'De una de sus bellotas salió la Encina.'],
  tocon2: ['Un anillo negro.| *El año del rayo.*', 'Los árboles no caen de golpe.| Se van quedando huecos.'],
  tocon1: ['Aquí ya no hay anillos.| Sólo galerías, redondas y finas, ~hacia dentro~.', 'Alguien encontró casa donde otro dejó de crecer.'],
};
const LEAF = { voice: 'talk', cps: 40, accent: '#b0481a' };
export function* wait(t) { yield t; }
export function* tween(g, dur, fn) { let t = 0; while (t < dur) { t += g.rawDt; fn(smooth(0, 1, clamp(t / dur, 0, 1)), clamp(t / dur, 0, 1)); yield; } fn(1, 1); }
// Cada frase puede traer su plano (shot), el gesto de quien habla (emote) y la reacción de la bellota (react).
export function* say(g, who, name, text, opts = {}) {
  const p = g.player, C = g.conv;
  if (C && who === C.n) { shot(g, opts.shot || 'npc', opts.look); who.emote = opts.emote || null; who.emoteT = 0; if (opts.react !== undefined) { p.pose = opts.react; p.poseAt = g.time; } }
  g.ui.say(who, name, text, opts); const d = g.ui.dialog; yield () => d.closed; return d.result;
}
// Planos de conversación: conjunto de perfil, por encima del hombro, primer plano, contraplano y plano de lo que se nombra.
// Se conserva el eje de conversación. El centro de cada primer plano se
// calcula sobre los ojos, con sitio para la visera, las antenas y el texto.
const framing={
  snail:[.69,.99,2.77],shroom:[.06,.857,2.77],toad:[.29,1.087,3.32],
  ovillo:[.83,.953,2.89],vilano:[0,1.59,4.27],urraca:[.51,1.68,3.87]
};
function shot(g,kind,look){
  const C=g.conv,p=g.player,n=C.n,{ax,az}=C;
  if(kind===C.last&&!look)return;
  C.last=kind;
  if(kind==='look'&&look){cine(g,look.e,look.t);return;}
  const [offset,height,dist]=framing[n.type]||[0,1,3.14];
  const px=az*C.side,pz=-ax*C.side;
  const hx=n.x-ax*offset,hz=n.z-az*offset,hy=n.y+height;
  const ratio=Math.max(1,1.29*g.r.ih/g.r.iw);
  let e,t;
  if(kind==='close'){
    const d=dist*.871*ratio;
    t=[hx,hy-dist*.095,hz];
    e=[hx+d*(px*.566-ax*.816),hy+.286,hz+d*(pz*.566-az*.816)];
  }else if(kind==='hero'){
    t=[p.x,p.y+.457,p.z];
    e=[p.x+(ax*2.02+px*1.52)*ratio,p.y+1.23,p.z+(az*2.02+pz*1.52)*ratio];
  }else{
    const two=kind==='two',alpha=two?.47:.19;
    const d=(dist+(two?.83:.566))*ratio;
    const x=lerp(hx,p.x,alpha),z=lerp(hz,p.z,alpha);
    const y=hy-(two?.28:.24)*height-.108;
    const a=two?.244:.659;
    e=[x+d*(px*Math.cos(a)-ax*Math.sin(a)),hy+(two?.32:.48),z+d*(pz*Math.cos(a)-az*Math.sin(a))];
    t=[x,y,z];
  }
  // Cambiar el ángulo, sin acercar la cámara a la cara del vecino, si el
  // barranco queda dentro del plano. Primero se prueba el mismo lado del eje.
  const dx=e[0]-t[0],dz=e[2]-t[2];
  const distance=Math.hypot(dx,dz);
  const orient=Math.atan2(dx,dz);
  const alternatives=[0,.21,-.21,.43,-.43,.68,-.68,.94,-.94,1.28,-1.28,1.65,-1.65,2.1,-2.1,PI];
  let best=Infinity;
  for(const delta of alternatives){
    const ang=orient+delta;
    const ex=Math.sin(ang),ez=Math.cos(ang);
    let loss=Math.abs(delta);
    for(let i=2;i<=10;i++){
      const f=i/10,x=t[0]+ex*distance*f,z=t[2]+ez*distance*f;
      const r=.39+.56*(1-f);
      if(g.world.isWall(x,z)||g.world.hAt(x,z)>lerp(t[1],e[1],f)-.15)loss+=2;
      if(g.world.isWall(x-ez*r,z+ex*r)||g.world.isWall(x+ez*r,z-ex*r))loss+=.46;
    }
    if(loss<best){best=loss;e=[t[0]+ex*distance,e[1],t[2]+ez*distance];}
    if(loss===0)break;
  }
  g.cam.cine={e,t,portrait:kind};
}
function* convStart(g, n) {
  const p = g.player, cam = g.cam, dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || 1, ax = dx / d, az = dz / d, mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2;
  p.frozen = true; p.lock = null; g.ui.barsT = 0.55; g.ui.hudT = 0;
  const y0 = p.yaw, y1 = Math.atan2(dx, dz); let dd = (y1 - y0) % TAU; if (dd > PI) dd -= TAU; if (dd < -PI) dd += TAU;
  const hx = n.x - ax * (n.headF || 0), hz = n.z - az * (n.headF || 0), cx = (p.x + hx) / 2, cz = (p.z + hz) / 2, tall = (n.hy || 1) >= 2 ? (n.hy - 1.4) : 0;
  let side = ((cam.eye[0] - mx) * az + (cam.eye[2] - mz) * -ax) >= 0 ? 1 : -1;
  const twoT = [cx, p.y + 0.38 + tall * 1.15, cz], twoE = (s) => [cx + az * s * (4.0 + tall * 2.0) - ax * 0.5, p.y + 1.15 + tall * 0.9, cz - ax * s * (4.0 + tall * 2.0) - az * 0.5];
  if (clearK(g, twoT, twoE(side)) < 0.75 && clearK(g, twoT, twoE(-side)) > clearK(g, twoT, twoE(side))) side = -side;
  g.conv = { n, ax, az, side, back: { e: cam.eye.slice(), t: cam.target.slice() }, last: null };
  const need = (n.headF || 0) + 1.75, bx = p.x, bz = p.z, wantBack = Math.max(0, need - d);
  let back = 0;
  if (wantBack > 0.05) {
    for (let s = 1; s <= 8; s++) {
      const bb = wantBack * s / 8, nx = bx - ax * bb, nz = bz - az * bb;
      if (g.world.blocked(nx, nz, p.y, p.r, { noDrop: true, noWater: true }) || g.world.solids.some((q) => !q.off && q.ent !== n && Math.hypot(q.x - nx, q.z - nz) < q.r + p.r)) break;
      back = bb;
    }
  }
  if (back > 0.05) g.sfx('hop');
  g.run(tween(g, 0.3, (k, l) => { p.yaw = y0 + dd * k; if (back > 0.05) { p.x = bx - ax * back * k; p.z = bz - az * back * k; p.y = g.world.hAt(p.x, p.z) + Math.sin(l * PI) * 0.22; } }));
  shot(g,'two');
  const end=cam.cine;
  const start=g.conv.back;
  yield* tween(g,.55,k=>{
    cam.cine={e:start.e.map((v,i)=>lerp(v,end.e[i],k)),t:start.t.map((v,i)=>lerp(v,end.t[i],k))};
  });
  cam.cine=end;
}
function* convEnd(g) {
  const C = g.conv, p = g.player; if (!C) return; C.n.emote = null; p.pose = null; g.conv = null;
  yield* cineTo(g, C.back.e, C.back.t, 0.45); g.cam.cine = null; g.ui.barsT = 0; g.ui.hudT = 1; p.frozen = false;
}
function* fade(g, to, dur, col = [0, 0, 0]) { const from = g.r.fade; g.r.fadeC = col; yield* tween(g, dur, (k) => { g.r.fade = lerp(from, to, k); }); }
const oback = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const ITEM = {
  ball: (gg, m) => ICONS.ball(gg, m), gust: (gg, m) => ICONS.gust(gg, m), glide: (gg, m) => ICONS.glide(gg, m), key: (gg, m) => ICONS.key(gg, m),
  amber: (gg, m) => drawAmber(gg, m),
  heart: (gg, m) => drawSap(gg, m),
  samara: (gg, m) => { gg.r.draw(gg.G.samara.seed, gg.mats.twig, m); gg.r.draw(gg.G.samara.wing, gg.mats.plain, m); },
  scarf: (gg, m) => {
    const H = gg.G.hero, ov = [null, { tint: [4.5, 0.3, 0.18, 1] }, { tint: [4.6, 1.9, 1.05, 1] }][gg.save.flags.scarf | 0];
    const S = M4.mul(m, M4.trs(0, -0.3, 0, 0, 0.25, 0, 1.15));
    gg.r.draw(H.scarf, gg.mats.plainLit, S, ov);
    gg.r.draw(H.ribbon, gg.mats.plainLit, M4.mul(S, M4.trs(-0.13, 0.31, -0.27, 0, -2.6, 0, 0.065, 0.26, 0.065)), ov);
    gg.r.draw(H.ribbonTip, gg.mats.plainLit, M4.mul(S, M4.trs(-0.13, 0.09, -0.4, 0, -2.5, 0, 0.072, 0.22, 0.072)), ov);
  },
  cap: (gg, m) => gg.r.draw(gg.G.hero.cap, gg.mats.cap, M4.mul(m, M4.trs(0, -0.18, 0, 0, 0.18, 0, 0.95)), { tint: [1.7, 1.35, 0.5, 1] }),
  tal: (gg, m) => {
    const c = gg._talCol || [1, 0.82, 0.35], M = M4.mul(m, M4.trs(0, 0.06, 0, 0, 0, 0, 1.25));
    gg.r.draw(kit(gg, 'talBase', talBaseMesh), gg.mats.bark, M);
    gg.r.draw(kit(gg, 'talGem', talGemMesh), gg.mats.gold, M, { tint: [c[0] * 1.35, c[1] * 1.35, c[2] * 1.35, 1] });
  },
};
// Ninguna cámara de escena se mete en una pared: se mira cuánto tramo hay despejado entre lo que
// se enseña y el ojo (con margen lateral para no rozar esquinas), y el ojo se acerca hasta quedar libre.
function clearK(g, t, e) {
  const w = g.world, dx = e[0] - t[0], dy = e[1] - t[1], dz = e[2] - t[2], L = Math.hypot(dx, dy, dz) || 1, n = Math.ceil(L / 0.2);
  const hl = Math.hypot(dx, dz) || 1, rx = -dz / hl * 0.28, rz = dx / hl * 0.28;
  const hit = (x, y, z) => w.isWall(x, z) || w.hAt(x, z) > y - 0.35 || w.solids.some((q) => !q.off && !q.ent && Math.hypot(q.x - x, q.z - z) < q.r + 0.35 && y < 9);
  for (let k = 3; k <= n; k++) {
    const u = k / n, x = t[0] + dx * u, y = t[1] + dy * u, z = t[2] + dz * u;
    if (hit(x, y, z) || hit(x + rx, y, z + rz) || hit(x - rx, y, z - rz)) return Math.max(0, (k - 3) / n);
  }
  return 1;
}
export function fit(g, e, t) { const k = clearK(g, t, e); return k >= 1 ? e : [t[0] + (e[0] - t[0]) * k, t[1] + (e[1] - t[1]) * k + (1 - k) * 0.5, t[2] + (e[2] - t[2]) * k]; }
// De varios ojos posibles, el primero que esté despejado; si ninguno, el que más aire tenga.
function bestEye(g, t, list) { let b = list[0], bk = -1; for (const e of list) { const k = clearK(g, t, e) * Math.hypot(e[0] - t[0], e[2] - t[2]); if (clearK(g, t, e) >= 1) return e; if (k > bk) { bk = k; b = e; } } return fit(g, b, t); }
const cine = (g, e, t) => { g.cam.cine = { e: fit(g, e, t), t: t.slice() }; };
function* cineTo(g, e, t, dur, framed=false) { if(!framed)e = fit(g, e, t); const c = g.cam.cine || { e: g.cam.eye.slice(), t: g.cam.target.slice() }, e0 = c.e.slice(), t0 = c.t.slice(); delete c.portrait; g.cam.cine = c; yield* tween(g, dur, (k) => { for (let i = 0; i < 3; i++) { c.e[i] = lerp(e0[i], e[i], k); c.t[i] = lerp(t0[i], t[i], k); } }); }

const arrivals={
  arroyo:['lfArroyo','Ahí arriba oía el arroyo. Aquí abajo me entra por el rabillo.'],
  hondonada:['lfHon','Jara decía que bajaba más deprisa que las aspas. Era verdad.'],
  helechal:['lfHel','Si ves una pelusa hablando sola, ése es Vilano.'],
  charca:['lfCha','Casas que flotan. ¡Qué envidia! Tú patalea, que yo hago de barca.'],
  madriguera:['lfMad','Esas lucecitas son crías. Habla bajito. Antón duerme al fondo.'],
  ramas:['lfRamas','Una pluma azul. El arrendajo estuvo aquí hace poco.'],
  musgal:['lfMusgal','Cuidado con la savia. Un vendaval la barre de un soplo.'],
  raices:['lfRaices','Los zapadores oyen tus pasos. Prueba a caerles encima.'],
  tocon:['lfTocon','Tu abuela crujía así cuando se reía.']
};

export class Story {
  // ------------------------------------------------------------ arranque
  *intro(g) { yield* opening(g); }
  // ------------------------------------------------------------ vecinos
  talk(g, npc) { const t = npc.type; g.run(t === 'snail' ? this.snail(g, npc) : t === 'toad' ? this.toad(g, npc) : (t === 'ovillo' || t === 'vilano' || t === 'urraca') ? this[t](g, npc) : this.shroom(g, npc)); }
  // Un ensayo de dos segundos, con el maestro presente si hay conversación.
  *learn(g, kind) {
    const p=g.player, f=g.save.flags, c=g.cam, ui=g.ui;
    const dy=kind==='glide' ? 1.03 : .6;
    const target=[p.x,p.y+dy,p.z], orig=p.yaw;
    const a=kind==='leaf'?1.29:Math.atan2(c.eye[0]-p.x,c.eye[2]-p.z);
    const dist=(kind==='glide'?4.7:3.88)*Math.max(1,1.23*g.r.ih/g.r.iw);
    const eye=bestEye(g,target,[0,-.7,.7,-1.49,1.49,Math.PI].map(t=>[p.x+dist*Math.sin(a+t),p.y+dy+(kind==='leaf'?1.15:.63),p.z+dist*Math.cos(a+t)]));
    const yaw=Math.atan2(eye[0]-p.x,eye[2]-p.z)-.49;
    p.pose='think'; p.poseAt=g.time; ui.barsT=.55;
    yield* cineTo(g,eye,target,.37);
    f[kind]=1;
    g.sfx(kind==='ball'?'roll':kind==='samara'?'fold':'brush');
    let prev=-1;
    yield* tween(g,2,(_,u)=>{rehearse(g,kind,u,prev,yaw);prev=u;});
    g.study=null; p.pose='brave';p.poseAt=g.time;p.yaw=orig;
    if(g.conv)g.conv.last=null;
    f['try_'+kind]=1;ui.reminder={kind,t:0};
    g.saveGame();
  }
  *ovillo(g, n) {
    const f = g.save.flags, N = 'Tío Ovillo', o = { voice: 'talkLow', cps: 34, accent: '#6a5a9a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.ball) {
      yield* L('^¡Frena, Antón!^| …Anda. Una bellota.| Perdona, hija. Mi sobrino también lleva el gorro torcido.', { shot: 'two', emote: 'hop', react: 'surprise' });
      yield* L('Soy *Tío Ovillo*.| Por aquí bajaban tus hermanas. Jara siempre la primera, sin mirar.', { shot: 'close', emote: 'laugh', react: 'nod' });
      yield* L('Antón cierra la Madriguera para que Balanina le dé las sobras.| Le enseñé a rodar. A decir que no, se me olvidó.', { shot: 'npc', emote: 'sad', react: 'sad' });
      yield* L('A ver esa barriga.| Mete los pies. ¡Los dos!| Y deja que te lleve la cuesta.', { shot: 'two', emote: 'curl', react: 'look' });
      yield* this.learn(g, 'ball');
      yield* L('Con carrerilla no hay *tronco podrido* que aguante.| Ni sobrino mío que no acabe ~panza arriba~.', { shot: 'close', emote: 'laugh', react: 'brave' });
      yield* L('Última cuesta. Pasa en *bola* por los tres arcos de Jara.| La verja del ámbar se abre sola.', { shot: 'npc', emote: 'lean', react: 'nod' });
    } else {
      if (f.bigDead && !f.ovilloBig) {
        f.ovilloBig = 1;
        yield* L('Antón volvió a casa.| Se comió tres platos de sopa. Luego me preguntó si podía quedarse.', { shot: 'two', emote: 'laugh', react: 'surprise' });
        yield* L('Le he puesto la cama al fondo de la cuesta.| Por si se despierta rodando.', { shot: 'close', emote: 'lean', react: 'brave' });
      }
      if (g.race) {
        const ch = yield* L('¡Que todavía corre el reloj, hija!| ¿Empezamos otra vez desde arriba?', { shot: 'two', emote: 'hop', react: 'surprise', choice: ['Reiniciar carrera', 'Seguir'] });
        yield* convEnd(g); g.saveGame();
        if (ch === 0) this.startRace(g);
        return;
      }
      if (!f.t_resina) {
        const ch = yield* L('¿Te atreves a bajar la Hondonada por los *aros dorados*?| Si pasas los cinco a tiempo, te doy mi talismán de resina.', { shot: 'two', emote: 'curl', react: 'brave', choice: ['¡Vamos!', 'Luego'] });
        if (ch === 0) { yield* convEnd(g); g.saveGame(); this.startRace(g); return; }
      } else {
        const best = f.raceBest ? `| Tu marca es *${f.raceBest.toFixed(1)} s*.` : '';
        const ch = yield* L(`¿Echamos otra carrera cuesta abajo?${best}`, { shot: 'two', emote: 'laugh', react: 'nod', choice: ['Correr cuesta abajo', 'Charlar'] });
        if (ch === 0) { yield* convEnd(g); g.saveGame(); this.startRace(g); return; }
      }
      if (!f.chest_hondonada_c) yield* L('El tronco del último repecho no se aparta solo.| *Carrerilla*, hija.| Carrerilla.', { shot: 'npc', emote: 'curl', react: 'nod' });
      else if (!f.glide) yield* L('En el Claro, hacia el *este*, hay un tronco que lleva podrido desde antes que yo.| Ya sabes qué hacer con los troncos.', { shot: 'two', emote: 'lean', react: 'think' });
      else yield* L('Ruedas mejor que yo a tu edad.| Y eso que yo a tu edad ya era ~viejo~.', { shot: 'close', emote: 'laugh', react: 'brave' });
    }
    yield* convEnd(g); g.saveGame();
  }
  startRace(g) {
    const st = this;
    for (const e of g.ents) if (e instanceof RingGate) e.dead = true;
    g.race = null;
    const rings = (g.world.def && g.world.def.raceRings) || [[13, 28, 0], [44, 42, PI / 2], [65, 58, 0], [36, 72, -PI / 2], [13, 88, 0]];
    rings.forEach(([rx, rz, ryaw], idx) => { g.spawn(new RingGate(rx, g.world.hAt(rx, rz), rz, ryaw, idx)); });
    const p = g.player;
    p.place(56, 12, -PI / 2, g); g.cam.yaw = -PI / 2; g.cam.snap(p, g.world.def.cam);
    g.audio.play(SONGS.reto, 0.25); g.audio.jingle(JINGLES.race);
    g.ui.banner = { title: 'Carrera cuesta abajo', sub: `Cruza los ${rings.length} aros antes de que acabe el tiempo`, t: 0, d: 2.6 };
    const raceObj = {
      idx: 0, total: rings.length, time: 38, maxTime: 38, lastSec: 99,
      pass(g2) {
        this.idx++; g2.sfx('tick');
        if (this.idx >= this.total) {
          const elapsed = Math.max(0.1, this.maxTime - this.time), f = g2.save.flags;
          const isBest = !f.raceBest || elapsed < f.raceBest;
          if (isBest) f.raceBest = +elapsed.toFixed(1);
          g2.race = null;
          g2.audio.play(SONGS[g2.world.def.song] || SONGS.hondonada, 0.8);
          g2.audio.jingle(JINGLES.raceWin);
          g2.ui.banner = { title: '¡Carrera superada!', sub: `Tiempo: ${elapsed.toFixed(1)} s${isBest ? ' · ¡Nueva marca!' : ''}`, t: 0, d: 3.2 };
          if (!f.t_resina) {
            g2.run((function* () { yield 1.6; while (g2.player.frozen) yield; g2.player.frozen = true; g2.player.lock = null; yield* st.giveTalisman(g2, 'resina'); g2.player.frozen = false; })());
          } else {
            g2.save.dew += 15; g2.ui.dewPulse = 1; g2.sfx('dew');
            g2.loot(g2.player.x, g2.player.y + 0.6, g2.player.z, { heart: 1 });
            g2.saveGame();
          }
        }
      },
      update(g2, dt) {
        if (g2.player.state === 'dead') {
          for (const e of g2.ents) if (e instanceof RingGate) e.dead = true;
          g2.race = null; g2.audio.play(SONGS[g2.world.def.song] || SONGS.hondonada, 0.6); return;
        }
        this.time -= dt;
        if (this.time <= 8 && this.time > 0) {
          const sec = Math.ceil(this.time);
          if (sec < this.lastSec) { this.lastSec = sec; g2.sfx('tick'); }
        }
        if (this.time <= 0) {
          for (const e of g2.ents) if (e instanceof RingGate) e.dead = true;
          g2.race = null; g2.sfx('hollow');
          g2.ui.banner = { title: 'Se acabó el tiempo', sub: 'Vuelve a hablar con Tío Ovillo', t: 0, d: 3.0 };
          g2.audio.play(SONGS[g2.world.def.song] || SONGS.hondonada, 0.6);
        }
      },
    };
    p.frozen = true; g.race = raceObj;
    g.run((function* () { yield 1.45; p.frozen = false; })());
  }
  *vilano(g, n) {
    const f = g.save.flags, N = 'Vilano', o = { voice: 'talkHigh', cps: 26, accent: '#7a8a5a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.glide) {
      yield* L('Soy *Vilano*. Voy al sur.', { shot: 'two', emote: 'rise', react: 'surprise' });
      yield* L('Llevo tres otoños esperando el viento.', { shot: 'close', emote: 'sad', react: 'sad' });
      yield* L('Malva quería ver el otro lado del valle.| Le prometí que la llevaría en cuanto soplara del sur.', { shot: 'npc', emote: 'lean', react: 'look' });
      yield* L('¿Probamos?| Salta y abre la hoja como un paraguas.| Deja un hueco debajo para el aire.', { shot: 'two', emote: 'twirl', react: 'look' });
      yield* this.learn(g, 'glide');
      yield* L('Donde veas el aire subir en espiral hay un ~soplillo~.| Planea encima y te lleva arriba.', { shot: 'close', emote: 'rise', react: 'nod' });
      yield* L('Arriba hay ámbar. Malva cruzaba *tres arcos* en un vuelo.| Así dejaba dormir a las arañas.', { shot: 'npc', emote: 'sad', react: 'brave' });
    } else if (!f.chest_helechal_c) yield* L('De mesa en mesa, y en cada soplillo, *arriba*.| Si llegas, mira lejos por mí.', { shot: 'npc', emote: 'twirl', react: 'nod' });
    else if (!f.gust) yield* L('En la Charca hay una isla que el agua no alcanza.| Una hoja abierta y un soplillo, sí.', { shot: 'two', emote: 'lean', react: 'think' });
    else yield* L('Hoy sopla del sur.| A lo mejor es hoy.| …No.| Mañana.', { shot: 'close', emote: 'rise', react: 'nod' });
    yield* convEnd(g); g.saveGame();
  }
  vilanoFly(g, v) {
    const f = g.save.flags;
    if (f.vilanoFlew || v.flying) return;
    f.vilanoFlew = 1; v.canInteract = false;
    const sol = g.world.solids.find((q) => q.ent === v); if (sol) sol.off = true;
    const vx0 = v.x, vy0 = v.y, vz0 = v.z;
    g.run((function* () {
      const p = g.player, cam = g.cam, o = { voice: 'talkHigh', cps: 32, accent: '#7a8a5a' };
      p.frozen = true; p.lock = null; g.ui.barsT = 0.55; g.ui.hudT = 0;
      const back = { e: cam.eye.slice(), t: cam.target.slice() };
      p.yaw = Math.atan2(v.x - p.x, v.z - p.z); p.pose = 'surprise'; p.poseAt = g.time;
      v.emote = 'twirl'; v.emoteT = 0; g.sfx('gust'); g.sfx('shine');
      g.ring(vx0, vy0 + 0.15, vz0, 4.5, [1, 0.98, 0.8]);
      yield* cineTo(g, [v.x + 3.4, v.y + 2.0, v.z + 4.4], [v.x, v.y + 1.8, v.z], 0.55);
      yield* tween(g, 0.5, (k) => { v.y = vy0 + k * 1.1; });
      v.emote = 'rise'; v.emoteT = 0;
      yield* say(g, v, 'Vilano', '^¡Eh!^| ¡Espérate… que subo!', o);
      yield* tween(g, 0.45, (k) => { v.y = vy0 + 1.1 + k * 1.1; cam.cine.t = [v.x, v.y + 1.4, v.z]; });
      p.pose = 'look'; p.poseAt = g.time;
      yield* say(g, v, 'Vilano', '¡Sí que era hoy!| ¡Mira cómo se ve el bosque desde aquí!', o);
      v.flying = true;
      g.audio.jingle(JINGLES.secret);
      g.loot(vx0, vy0 + 0.6, vz0, { dew: 10, heart: 1 });
      g.fx.burst('spark', vx0, vy0 + 1.6, vz0, 24, { speed: 4.5, up: 4, col: [[1, 0.98, 0.85], [0.85, 0.96, 0.72]], size: 0.22, life: 0.9, grav: 1 });
      g.ui.banner = { title: 'Buen viento, Vilano', sub: 'Por fin se acordó el viento', t: 0, d: 3.0 };
      let t = 0;
      while (t < 2.1) { t += g.rawDt; cam.cine.t = [lerp(cam.cine.t[0], v.x, 0.08), lerp(cam.cine.t[1], v.y + 1.4, 0.08), lerp(cam.cine.t[2], v.z, 0.08)]; yield; }
      p.pose = 'brave'; p.poseAt = g.time;
      yield* cineTo(g, back.e, back.t, 0.45);
      cam.cine = null; g.ui.barsT = 0; g.ui.hudT = 1; p.pose = null; p.frozen = false; g.saveGame();
    })());
  }
  *urraca(g, n) {
    const f = g.save.flags, N = 'Doña Brillos', o = { voice: 'talkHigh', cps: 48, accent: '#2a4a8a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x)), have = f.pines || 0;
    yield* convStart(g, n);
    if (!f.metUrraca) {
      f.metUrraca = 1; yield* L('^¡Quieta!^| …No.| No brillas.| Lástima.', { shot: 'two', emote: 'tilt', react: 'surprise' });
      yield* L('Espera… ¿eso azul del cuello es una pluma de mi primo el arrendajo?| La llevas hecha bufanda.| Tiene estilo, no te lo niego.', { shot: 'hero', emote: 'tilt', react: 'look' });
      yield* L('Soy *Doña Brillos*.| Colecciono cosas que brillan.| Es una afición, no un ~problema~.', { shot: 'close', emote: 'flap', react: 'nod' });
      yield* L('Mi primo el azul entierra bellotas y luego no se acuerda.| Yo no entierro nada: yo *ordeno*.', { shot: 'npc', emote: 'peck', react: 'think' });
      yield* L(`Hay *piñones dorados* caídos por todo el bosque.| ${PINES}, los tengo contados.| Tráemelos y te doy cosas que tengo repetidas.`, { shot: 'two', emote: 'lean', react: 'brave' });
    }
    const R = gifts; let got = false;
    for (const [need, k] of R) {
      if (have < need || f['br_' + k]) continue; f['br_' + k] = 1; got = true;
      if (k === 'scarf1') { yield* L('*Cuatro.*| Brillan como deben.| Toma: es de amapola y la tenía repetida.', { shot: 'close', emote: 'peck', react: 'surprise' }); f.scarf = 1; yield* this.give(g, 'scarf', 'Bufanda de amapola', 'Roja como el verano'); }
      else if (k === 'scarf2') { yield* L('*Doce.*| Empiezas a caerme bien, y eso no me pasa.| Ésta es de escarcha.', { shot: 'close', emote: 'flap', react: 'surprise' }); f.scarf = 2; yield* this.give(g, 'scarf', 'Bufanda de escarcha', 'Blanca como la primera helada'); }
      else if (k === 'cap') { yield* L(`^¡Los ${PINES}!^| No me lo creo.| Sí me lo creo: los he contado dos veces.`, { shot: 'two', emote: 'flap', react: 'brave' }); yield* L('Esto no lo tenía repetido.| Era de mi abuela.| Póntelo y no lo pierdas.', { shot: 'close', emote: 'lean', react: 'surprise' }); f.goldCap = 1; yield* this.give(g, 'cap', 'Sombrero de oro viejo', 'El bosque entero sabe que los encontraste todos'); }
      else { yield* L(`*${need}.*| Savia de la buena.| No brilla, así que no la quiero.`, { shot: 'close', emote: 'peck', react: 'surprise' }); yield* this.give(g, 'heart', 'Gota de Savia', null); }
    }
    if (!got) {
      const nx = R.find(([need, k]) => !f['br_' + k]);
      if (nx) yield* L(have ? `Llevas *${have}*.| Con ${nx[0]} hablamos.` : 'Dorados.| Con forma de piñón.| No tiene pérdida.', { shot: 'npc', emote: 'tilt', react: 'nod' });
      else yield* L('Ya no me queda nada repetido.| Sólo cariño, y de eso doy poco.', { shot: 'close', emote: 'tilt', react: 'nod' });
      if (f.br_scarf1) { const n2 = f.br_scarf2 ? 3 : 2; f.scarf = ((f.scarf | 0) + 1) % n2; yield* L(['La azul de siempre.| Clásica.', 'La de amapola.| Atrevida.', 'La de escarcha.| ~Elegante~.'][f.scarf], { shot: 'two', emote: 'peck', react: 'look' }); }
    }
    yield* convEnd(g); g.saveGame();
  }
  // Lo que cierra el paso y aún no sabe abrir: la hoja opina.
  hint(g, kind) {
    const f = g.save.flags, T = kind === 'log' ? (f.ball ? [['Ya sabes rodar.| Carrerilla… y ~a por él~.', 'brave']] : [['Podrido, pero pesa.| A tajos no acabamos hoy.', 'think'], ['Haría falta algo *redondo* y con carrerilla.', 'look']])
      : (f.gust ? [['Hincha el pecho.| Aguántame atrás… y *suelta*.', 'brave']] : [['Seda vieja.| Corto un hilo y quedan cien.', 'think'], ['Esto se quita *de un soplo*.| Uno gordo.', 'look']]);
    if (f.leaf) g.run(this.leafSays(g, T)); else g.run((function* () { const p = g.player; p.frozen = true; yield* say(g, null, '', kind === 'log' ? 'Un tronco podrido cierra el paso.' : 'Una telaraña espesa cierra el paso.'); p.frozen = false; })());
  }
  *trapScene(g) { const p = g.player; p.frozen = true; g.ui.barsT = 1; cine(g, [p.x + 3, p.y + 2.4, p.z - 5], [p.x, p.y + 0.6, p.z + 4]); p.yaw = 0; p.pose = 'surprise'; p.poseAt = g.time; yield 1.1; p.yaw = PI; p.pose = 'brave'; p.poseAt = g.time; g.ui.banner = { title: 'El Nido', sub: 'Aquí duermen las pequeñas', t: 0, d: 2.2 }; yield 0.9; p.pose = null; g.cam.cine = null; g.ui.barsT = 0; p.frozen = false; }
  trap(g) { g.run(this.trapScene(g)); }
  lock(g, e) {
    g.run((function* (st) {
      const p = g.player, f = g.save.flags;
      if (f.tkey) {
        f.tkey = 0; e.dead = true;
        st.openGate(g, e.n);
        return;
      }
      p.frozen = true;
      yield* say(g, null, '', 'Un candado de resina, duro como el invierno.| Hace falta *una llave*.');
      p.frozen = false;
    })(this));
  }
  *snail(g, n) {
    const f = g.save.flags, N = 'Doña Calma', o = { voice: 'talkLow', cps: 30, accent: '#4c7a12' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metSnail) {
      f.metSnail = 1;
      yield* L('¿Has sido tú la del *toc*?| Llevo toda la mañana contestándole a una piedra.', { shot: 'two', emote: 'lean', react: 'surprise' });
      if (f.sawPrologue) {
        yield* L('Las pequeñas de Balanina tienen hambre.| Y su madre tiene un oído finísimo.', { shot: 'close', emote: 'sad', react: 'sad' });
        yield* L('El arrendajo sólo baja si oye una bellota llena.| Desde aquí apenas te oye.', { shot: 'hero', emote: 'up', react: 'look' });
        yield* L('Sube a la *cima del Tocón*.| Allí hasta un suspiro se oye en todo el valle.', { shot: 'two', emote: 'nod', react: 'think' });
      } else {
        yield* L('Cuando tu madre daba *dos golpes*, erais trece las que contestabais.| Ahora sólo te oigo a ti.', { shot: 'close', emote: 'sad', react: 'sad' });
        yield* L('*Gorgojos.*| Les hacen un agujerito, redondo y fino, y se las beben por dentro.', { shot: 'npc', emote: 'lean', react: 'surprise' });
        yield* L('Y el arrendajo no entierra *sonajeros*.| Por eso ya no baja.', { shot: 'hero', emote: 'up', react: 'look' });
        yield* L('Desde lo alto del *Tocón Hueco* sí que te oiría.| Pero en el tronco manda Balanina, la madre de esos bichos.', { shot: 'two', emote: 'nod', react: 'think' });
      }
      const lp = g.ents.find((e) => e.prompt === 'Coger');
      yield* L('La raíz alta del *oeste* tiene una hoja de guardia.| Pregúntale por qué sigue allí.', lp ? { shot: 'look', look: { e: [lp.x + 4.2, lp.y + 1.1, lp.z + 4.6], t: [lp.x, lp.y + 1.7, lp.z] }, emote: 'point', react: 'nod' } : { shot: 'npc', emote: 'point', react: 'nod' });
      yield* L('Dale dos golpecitos.| Y déjame a mí lo de la piedra.', { shot: 'close', emote: 'laugh', react: 'brave' });
    } else if (!f.leaf) yield* L('La raíz alta, al *oeste*.| Hay una rampa. A mí me llevaría una semana. A ti, un salto.', { shot: 'npc', emote: 'point', react: 'nod' });
    else if (!f.snailLeaf) { f.snailLeaf = 1; yield* L('*La Marcescente.*| Así llaman a la hoja que se seca y no se suelta.', { shot: 'close', emote: 'lean', react: 'brave' }); yield* L('Las zarzas del norte ya no deberían darte guerra.| Y si un gorgojo embiste, métete *bajo el sombrero*.', { shot: 'two', emote: 'nod', react: 'nod' }); }
    else if (f.samara && !f.snailJay) { f.snailJay = 1; yield* L('El arrendajo no es malo.| Es *olvidadizo*.', { shot: 'close', emote: 'up', react: 'look' }); yield* L('Entierra mil bellotas y se acuerda de cien.| De las que olvida sale el bosque.', { shot: 'two', emote: 'nod', react: 'think' }); yield* L('Así que ya sabes.| Que te entierre, y que ~se le olvide~.', { shot: 'close', emote: 'laugh', react: 'brave' }); }
    else if (!f.ball) yield* L('Antes que al norte, ve al *oeste*.| En la Hondonada vive el Tío Ovillo.| Dile que vas de mi parte. Tardará en acordarse.', { shot: 'npc', emote: 'point', react: 'nod' });
    else if (!f.sealOpen) yield* L('La raíz de la abuela tiene tres huecos. Busca las *lágrimas de ámbar*.| Si te pierdes, pregúntale a la Encina. Ella se entera de todo.', { shot: 'two', emote: 'nod', react: 'think' });
    else if (!f.bossDead) yield* L('Norte.| Arroyo.| Tocón.| No tiene pérdida, y eso que yo me pierdo ~despacio~.', { shot: 'npc', emote: 'laugh', react: 'nod' });
    else { yield* L('¿De verdad subiste al Tocón y volviste *entera*?| Y esa hoja terca todavía contigo.', { shot: 'two', emote: 'lean', react: 'brave' }); yield* L('El bosque va a acordarse de ti cuando crezcas.| Yo también, aunque me cueste ~un poco más~.', { shot: 'close', emote: 'laugh', react: 'nod' }); }
    yield* convEnd(g);
  }
  *shroom(g, n) {
    const f = g.save.flags, N = 'Níscalo', s = g.save, o = { voice: 'talkHigh', cps: 58, accent: '#c2500e' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metShroom) { f.metShroom = 1; yield* L('^¡Rocío!^| ¡Compro rocío fresco, del de *esta mañana*!', { shot: 'two', emote: 'hop', react: 'surprise' }); }
    else if (f.shopHeart && !f.shroomTale) { f.shroomTale = 1; yield* L('Crecí encima de una de tus hermanas, ¿sabes?', { shot: 'close', emote: 'lean', react: 'surprise' }); yield* L('No se lo tengas en cuenta al hambre.| De algo hay que ~brotar~.', { shot: 'two', emote: 'no', react: 'sad' }); }
    yield* this.shop(g, L, [
      { k: 'shopHeart', name: 'Gota de Savia', price: 30, heart: true, after: 'Un placer.| El rocío no se fía, pero ~se disfruta~.' },
      { k: 'feather', name: 'Pluma de arrendajo', price: 40, sub: 'Planeas más lejos', after: 'Se le cayó al azul junto al arroyo.| Átatela a la hoja antes de ir al Helechal.' },
      { k: 'sharp', name: 'Piedra de afilar', price: 60, sub: 'La hoja corta más', after: 'Pásala despacio.| A ella le gusta que la mimen.' },
    ], 'Por un poco de rocío te doy algo que te hace más… ~tú~.', 'De algo hay que brotar.| Tú también, cuando te toque.');
    yield* convEnd(g); g.saveGame();
  }
  // La tienda: lo que quede por vender, con su precio en rocío.
  *shop(g, L, wares, pitch, empty) {
    const s = g.save, f = s.flags, n = g.conv.n, list = wares.filter((w) => (w.opinion ? true : !f[w.k]));
    if (!list.length) { yield* L(empty, { shot: 'npc', emote: 'laugh', react: 'nod' }); return; }
    const r = yield* L(pitch, { shot: 'close', emote: 'lean', react: 'think', choice: [...list.map((w) => `${w.name} · ${w.price}`), 'Luego'] }), w = list[r];
    if (!w) { yield* L('Aquí estaré.| ¡No me muevo mucho!', { shot: 'npc', emote: 'laugh', react: 'nod' }); return; }
    if (s.dew < w.price) { yield* L(`Te faltan *${w.price - s.dew}* gotas.| Siega la hierba alta: siempre guarda alguna.`, { shot: 'npc', emote: 'no', react: 'sad' }); return; }
    if (w.opinion) {
      s.dew -= w.price; n.emote = 'puff'; n.emoteT = 0; g.sfx('dew');
      const idx = (f.toadOp || 0) % TOAD_OPINIONS.length;
      f.toadOp = idx + 1;
      yield* L(TOAD_OPINIONS[idx], { shot: 'close', emote: 'laugh', react: 'think' });
      return;
    }
    s.dew -= w.price; f[w.k] = 1; n.emote = 'hop'; n.emoteT = 0; g.sfx('dew');
    if (w.heart) { yield* this.give(g, 'heart', 'Gota de Savia', null); g.conv.last = null; }
    else if (w.tal) { yield* this.giveTalisman(g, w.tal); g.conv.last = null; }
    else { g.audio.jingle(JINGLES.small); g.sfx('shine'); g.ui.banner = { kind: 'item', title: w.name, sub: w.sub, t: 0, d: 3.2 }; g.player.pose = 'brave'; g.player.poseAt = g.time; yield 1.2; }
    yield* L(w.after, { shot: 'two', emote: 'laugh', react: 'brave' });
  }
  *toad(g, n) {
    const f = g.save.flags, N = 'Don Sapo', o = { voice: 'talkLow', cps: 36, accent: '#2f7a4a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metToad) {
      f.metToad = 1; yield* L('~Croa~.| Una bellota que nada.| Lo he visto *todo*.', { shot: 'two', emote: 'puff', react: 'surprise' });
      yield* L('Esta charca tiene una llave.| La gira quien quiere *subir*.', { shot: 'look', look: { e: [44, 7.2, 42], t: [47, 5.2, 37] }, emote: 'lean', react: 'think' });
      yield* L('En la Madriguera del *norte* hace guardia Antón.| Le compro juncos. Me los trae todos planos.', { shot: 'npc', emote: 'no', react: 'sad' });
    }
    if (!f.gust) {
      yield* L('Para mover el molinillo de allí arriba hace falta una buena papada.| Un momento. ¿Dónde está la tuya?', { shot: 'two', emote: 'puff', react: 'look' });
      yield* L('En fin. Servirá esa hoja.| Toma aire hasta que *brille*.| Y ahora, ¡suelta!', { shot: 'close', emote: 'lean', react: 'think' });
      yield* this.learn(g, 'gust');
      yield* L('¡Mis nenúfares!| Prueba con las *telarañas* la próxima vez.', { shot: 'npc', emote: 'laugh', react: 'brave' });
    } else if (f.bigDead && !f.toadThanks) { f.toadThanks = 1; yield* L('Ya no se oye rodar ahí arriba.| ^¡Croa!^| Invita la casa… es broma.', { shot: 'two', emote: 'laugh', react: 'brave' }); }
    const allPerm = !!(f.t_hilo && f.wax && f.shopHeart2);
    const wares = [
      { k: 't_hilo', name: 'Hilo tenso', price: 45, tal: 'hilo', sub: 'La sámara llega más lejos y recoge cosas', after: 'Hilo de araña buena.| Úsalo en el equipo de la pausa.' },
      { k: 'wax', name: 'Cera de abeja', price: 50, sub: 'El sombrero perdona más', after: 'Encera bien el sombrero.| Lo que te tiren, ~resbala~.' },
      { k: 'shopHeart2', name: 'Gota de Savia', price: 45, heart: true, after: 'Savia de sauce.| Sabe a charca, pero alimenta.' },
      { k: 'bottle', name: 'Gota de reserva', price: 20, bottle: true, sub: 'Te salva una vez si te quedas sin savia', after: 'Guárdala bien.| Si te tumban, te devuelve el aliento. Y si la gastas, aquí tengo más.' },
    ];
    if (allPerm) wares.push({ k: '_opinion', name: 'Opinión', price: 1, opinion: true });
    const pitch = allPerm ? (f.bottle ? 'Lo he vendido todo.| Ahora sólo vendo ~opiniones~.' : 'Me queda reserva… y ~opiniones~.') : 'Tengo género.| Rocío por delante.';
    yield* this.shop(g, L, wares, pitch, 'Lo he vendido todo.| Ahora sólo vendo ~opiniones~.');
    yield* convEnd(g); g.saveGame();
  }
  // Las raíces que cierran el Tocón: piden las tres lágrimas de ámbar.
  seal(g, e) {
    g.run((function* (st) {
      const p = g.player, f = g.save.flags, n = f.ambers || 0; p.frozen = true;
      if (n < 3) {
        yield* say(g, null, '', 'Raíces trenzadas, cerradas como un puño.| Tienen *tres huecos*, del tamaño de una lágrima.');
        if (n) yield* say(g, null, '', `Llevas *${n} de 3*.`);
        p.frozen = false;
        if (!f.sealHint) { f.sealHint = 1; yield* st.leafSays(g, [['El rayo encerró la voz de tu abuela en el *ámbar*.| Sus raíces siguen esperando que las llame.', 'sad'], ['Una lágrima rodó *cuesta abajo*, al oeste del Claro.| Otra se la subieron las arañas al helechal del este.', 'think'], ['Antón guarda una en la *Madriguera*. Y hay otra bajo el *Musgal*.| Con tres nos basta.', 'brave']]); }
        g.saveGame(); return;
      }
      g.ui.barsT = 1; yield* callHome(g);
      f.sealOpen = 1; e.dead = true; p.pose = null; p.frozen = false;
      yield* st.revealGate(g, st.sealGate, 0);
      yield* st.leafSays(g, [['Ahí lo tienes.| La casa de tu abuela.', 'look'], ['Entra tú primero.| Yo voy… ~contigo~, qué remedio.', 'brave']]);
    })(this));
  }
  openGate(g, n) {
    const id = g.world.def.id, f = g.save.flags; if (f[id + '_g' + n]) return; f[id + '_g' + n] = 1;
    const gate = g.ents.find((e) => e.id === n && e.set); if (gate) g.run(this.revealGate(g, gate, gate.type === 'key' ? 0 : .24));
  }
  // Antón, el Bicho Bola, portero de la Madriguera.
  *bigStart(g) {
    const p = g.player, b = this.big, ui = g.ui; p.frozen = true; p.lock = null; ui.barsT = 1; g.audio.play(null, 0.4);
    cine(g, [b.x + 3.5, b.y + 2.2, b.z + 8], [b.x, b.y + 1.2, b.z]); yield 0.5;
    yield* cineTo(g, [b.x + 2.2, b.y + 1.5, b.z + 5.2], [b.x, b.y + 1.0, b.z], 1.4);
    b.st = 'rest'; b.t = 0; b.jump = 1; g.sfx('bonk'); g.sfx('alert'); g.cam.shake = 0.3; yield 0.8;
    ui.banner = { title: 'Antón, el Bicho Bola', sub: 'El sobrino de Ovillo', t: 0, d: 3 }; g.audio.jingle(JINGLES.boss); yield 2.2;
    g.cam.cine = null; ui.barsT = 0; ui.boss = b; p.frozen = false; g.audio.play(SONGS.anton, 0.3);
  }
  *bigEnd(g, b) {
    const p = g.player, f = g.save.flags, w = g.world; f.bigDead = 1; g.ui.boss = null; g.audio.play(null, 0.5); yield 1.2; while (p.frozen) yield;
    p.frozen = true; g.ui.barsT = 1; const x = 30, z = 8, y = w.hAt(x, z);
    cine(g, [x + 2.5, y + 2.6, z + 7], [x, y + 0.8, z]); yield 0.5;
    const ch = g.spawn(new Chest({ x, y, z }, g, 'madriguera_a', 'amber')); g.sfx('poof'); g.audio.jingle(JINGLES.secret); g.fx.burst('soft', x, y + 0.5, z, 16, { speed: 3, up: 2.5, col: [0.9, 0.85, 0.7], size: 0.4, life: 0.7, grav: 0, drag: 3 }); g.ring(x, y + 0.1, z, 5, [1, 0.85, 0.4]);
    yield 1.6; g.cam.cine = null; g.ui.barsT = 0; p.frozen = false; p.wonDuel=true; g.audio.play(SONGS[w.def.song], 1); g.saveGame();
  }
  // Una cáscara: la primera vez se la cuenta y se la nombra.
  husk(g, h) {
    const st = this;
    g.run((function* () {
      const p = g.player, f = g.save.flags, S = SIS[h.hid], cam = g.cam; p.frozen=true; p.pose='knock';p.poseAt=g.time;g.sfx('call');
      let counted = false;
      if (S && !f['h_' + h.hid]) {
        counted = true;g.audio.hush(true);
        g.ui.barsT = 0.55; const back = { e: cam.eye.slice(), t: cam.target.slice() }; let dx = p.x - h.x, dz = p.z - h.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        const center=[(h.x+p.x)/2,h.y+.38,(h.z+p.z)/2];
        const eyes=[1,-1,.38,-.38].map(q=>[center[0]+dz*q*3.13+dx*(1-Math.abs(q))*3,h.y+1.79,center[2]-dx*q*3.13+dz*(1-Math.abs(q))*3]);
        yield* cineTo(g,bestEye(g,center,eyes),center,.6);
        p.pose='sad';p.poseAt=g.time;yield .36; g.sfx('brush');h.bloomAt=g.time;
        f['h_' + h.hid] = 1; f.husks = Object.keys(SIS).filter((q) => f['h_' + q]).length;  yield .77;
        yield* say(g, null, '', '*'+S[0]+'.*| '+S[1]);
        if (f.husks === SISTERS) yield* say(g, null, '', 'Doce flores.| Por primera vez, Cascabillo dice los doce nombres de corrido.');
        yield* cineTo(g, back.e, back.t, 0.4); cam.cine = null; g.ui.barsT = 0; g.saveGame();
      } else yield* say(g, null, '', S ? `*${S[0]}.*| ${S[1]}` : 'Suena a ~hueco~.');
      p.pose = null; p.frozen = false;
      if(counted)g.audio.hush(false);
      if (counted && f.leaf && !f.lfSis && (f.husks === 1 || f.husks === 4)) {
        f.lfSis = 1; g.saveGame();
        yield* st.leafSays(g, [['¿Una flor para que sepamos dónde está?| …Déjame hacerle un poco de sombra.', 'sad']]);
      }
      if(counted)p.mourning=g.time;
    })());
  }
  // La Marcescente: plano corto de la bellota mirándose la hoja.
  *leafSays(g, lines) {
    const p = g.player, cam = g.cam; if (window.__botSkip || !g.save.flags.leaf) return; while (p.frozen || p.busy || cam.cine || p.state !== 'idle' || !p.onGround) yield;   // nunca corta un tajo, un salto ni una bola
    g.sfx('brush');g.audio.sting(JINGLES.leafSays,.51);
    p.frozen = true; p.lock = null; g.ui.barsT = 0.55; const back = { e: cam.eye.slice(), t: cam.target.slice() }, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    p.pose = 'think'; p.poseAt = g.time; yield* cineTo(g, [p.x + fx * 2.7 + fz * 1.5, p.y + 1.2, p.z + fz * 2.7 - fx * 1.5], [p.x, p.y + 0.42, p.z], 0.5);
    for (const [t, react] of lines) { if (react) { p.pose = react; p.poseAt = g.time; } yield* say(g, { x: p.x, y: p.y, z: p.z, hy: 1.55 }, 'La Marcescente', t, LEAF); }
    p.pose = null; yield* cineTo(g, back.e, back.t, 0.4); cam.cine = null; g.ui.barsT = 0; p.frozen = false;
  }
  lore(g, e) {
    if (e.lid === 'seal') return this.seal(g, e);
    g.run((function* () {
      const p = g.player, f = g.save.flags, cam = g.cam; p.frozen = true;
      if (e.lid === 'encina') {
        const o = { voice: 'talkLow', cps: 20, accent: '#4c7a12' }, E = (t, r) => { if (r) { p.pose = r; p.poseAt = g.time; } return say(g, null, 'La Encina', t, o); }, back = { e: cam.eye.slice(), t: cam.target.slice() };
        g.ui.barsT = 0.55; p.yaw = 0; p.pose = 'look'; yield* cineTo(g, [p.x + 4.2, p.y + 2.2, p.z - 7.5], [24, 8.5, 44], 0.9);
        if (!f.leaf) { yield* E('Hija.| Qué bien que ~ruedes~.'); yield* E('Yo no puedo ir contigo.| Los árboles sólo sabemos *esperar*.', 'sad'); yield* E('Pero tengo una hoja que tampoco quiso irse.| Al oeste, en la raíz alta.| Pídesela.', 'nod'); }
        else if (!f.encina2) { f.encina2 = 1; yield* E('La llevas.| Bien.| Es terca, pero ~corta~.', 'brave'); yield* E('Si ves cáscaras por el camino, *cuéntalas*.| Tenían nombre.| Yo me los sé todos.', 'sad'); }
        else {
          if (!f.encina3) { f.encina3 = 1; yield* E('El tocón del norte fue mi madre.| No le tengas miedo a lo que quede de ella.'); yield* E('El rayo dejó su voz en gotas de *ámbar*.| Con tres basta para que sus raíces reconozcan la llamada.', 'think'); }
          const next = !f.sealOpen && f.ambers>=3 ? 'Lleva tres lágrimas de ámbar al *norte del Arroyo*. Toca la raíz como te enseñé.' : f.bossDead ? 'El tocón vuelve a estar en calma.| Qué bien has crecido, hija.' : !f.ball ? 'Empieza por la tierra.| Al *oeste*, en la Hondonada, vive quien enseña a rodar.' : !f.chest_hondonada_c ? 'La lágrima de la tierra está al fondo de la Hondonada.| Cuesta abajo.' : !f.glide ? 'Al *este* hay un tronco podrido que ya no aguanta una bola.| Detrás está el Helechal, y alguien que sabe caer despacio.' : !f.chest_helechal_c ? 'La lágrima del aire está en la mesa más alta del Helechal.' : !f.gust ? 'En la *Charca*, pasado el arroyo, hay una isla que el agua no alcanza.| Con la hoja abierta y un soplillo se llega.' : (f.ambers || 0) < 3 ? 'Lo oscuro es la Madriguera, al norte de la Charca.| Un molinillo le guarda la puerta.| Ya sabes soplar.' : !f.sealOpen ? 'Llevas las tres.| Las raíces del Tocón te esperan, al fondo del arroyo.' : 'Dentro del Tocón, la savia de mi madre aún sube y baja.| Úsala.';
          if (next) yield* E(next, 'nod'); if (f.husks) yield* E(f.husks >= SISTERS ? 'Las doce.| Ya puedo dejar de repetirlas por las noches.' : `Llevas contadas *${f.husks}*.| Gracias.`, 'nod'); }
        p.pose = null; yield* cineTo(g, back.e, back.t, 0.5); cam.cine = null; g.ui.barsT = 0;
      } else for (const t of RINGS[e.lid] || RINGS2[e.lid] || []) yield* say(g, null, '', t);
      p.frozen = false; g.saveGame();
    })());
  }
  // ------------------------------------------------------------ objetos
  // Primero el mecanismo, después el camino que se acaba de abrir.
  *revealGate(g, gate, delay = .24) {
    const { player:p, ui, cam, world } = g;
    if (delay) yield delay;
    while (g.world === world && p.busy) yield;
    if (g.world !== world || !g.ents.includes(gate) || gate.target) return;
    const { x, y, z, side, type } = gate;
    const close = type === 'key', home = type === 'home', still = g.opts.still;
    const target = [x, y + (home ? 1.8 : 1.56), z + side * .24];
    const start = fit(g, [x + side * (close ? 1.48 : .74), y + (close ? 2.43 : 1.83),
      z + side * (close ? 2.77 : home ? 4.93 : 4.55)], target);
    const end = bestEye(g, target, [.39, -.54, 0].map(offset => [x + offset, y + 2.36, z + side * 6.05]));
    const hidden = p.hidden;
    p.lock = null; p.frozen = true; ui.barsT = 1;
    if (Math.abs(p.x-x)<3.9 && (p.z-z)*side>0 && Math.abs(p.z-z)<6.8) p.hidden = true;
    const shot = cam.cine = { e:still ? end : start.slice(), t:target };
    gate.set(g, true);
    for (let elapsed=0; gate.open<1 && gate.target; elapsed+=g.rawDt) {
      if (elapsed>.18 && (g.input.hit('action') || g.input.hit('jump'))) {
        if (gate.motion < .83) g.sfx('gateRest');
        gate.set(g, true, true);
        yield; // soltar el botón antes de devolver el control
        break;
      }
      if (!still) {
        const u = smooth(home ? .29 : .09, .88, gate.open);
        for (let i=0;i<3;i++) shot.e[i]=lerp(start[i],end[i],u);
      }
      yield;
    }
    cam.cine = null; ui.barsT = 0; p.hidden = hidden; p.frozen = false;
    g.saveGame();
  }
  // La escena de conseguir algo: se agacha (anticipación), lo alza de un salto, destello,
  // sol de rayos girando, chispas que suben y la cámara acercándose durante la fanfarria.
  *give(g, kind, title, sub) {
    const p = g.player, s = g.save, ui = g.ui, cam = g.cam; let yaw = cam.cine ? Math.atan2(cam.eye[0] - p.x, cam.eye[2] - p.z) : cam.yaw + PI, fx = Math.sin(yaw), fz = Math.cos(yaw);
    if(g.opening && ['heart','amber','key'].includes(kind)){
      if(kind==='heart'){s.maxHp+=2;s.hp=s.maxHp;ui.heartPulse=1;g.sfx('grow');}
      if(kind==='amber'){s.flags.ambers=(s.flags.ambers||0)+1;g.sfx('tapLow');}
      if(kind==='key'){s.flags.tkey=1;g.sfx('ratchet');}
      ui.banner={kind:'item',title,sub,t:0,d:kind==='amber'?1.85:2.45};
      yield kind==='amber'?1.12:.45; return;
    }
    const back = cam.cine ? null : { e: cam.eye.slice(), t: cam.target.slice() };
    { const T0 = [p.x, p.y + 0.95, p.z]; let by = yaw, bk = -1; for (const d of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.36, -2.36, PI]) { const a = yaw + d, k = clearK(g, T0, [p.x + Math.sin(a) * 3.6, p.y + 1.05, p.z + Math.cos(a) * 3.6]); if (k > bk + 0.001) { bk = k; by = a; } if (k >= 1) break; } yaw = by; fx = Math.sin(yaw); fz = Math.cos(yaw); }
    p.yaw = yaw; ui.barsT = .73; p.pose = 'prep'; g.sfx('windup');
    yield* cineTo(g, [p.x + fx * 3.924, p.y + 1.415, p.z + fz * 3.924], [p.x, p.y + 1.124, p.z], .39,!!g.opening);
    if (kind === 'heart') { s.maxHp += 2; s.hp = s.maxHp; ui.heartPulse = 1; } else if (kind === 'amber') s.flags.ambers = (s.flags.ambers || 0) + 1; else if (kind === 'key') s.flags.tkey = 1;
    p.showFace=['heart','key','amber'].includes(kind);
    p.holdItem = ITEM[kind] || null; p.holdK = 0; p.pose = 'get'; p.rig.sq.v += 6; g.sfx('shine'); g.r.fadeC = [1, 0.97, 0.85]; g.r.fade = .209;
    const gy=p.y+1.85, ox=0; g.itemGlow = { x: p.x + ox * Math.cos(yaw) - fx * 0.25, y: gy, z: p.z - ox * Math.sin(yaw) - fz * 0.25, k: 0 };
    g.fx.burst('spark', p.x, gy, p.z, 24, { speed: 4.5, up: 1.5, col: [[1, 0.9, 0.5], [1, 1, 0.85]], size: 0.3, life: 0.6, grav: 1.5, drag: 3 }); g.ring(p.x, p.y + 0.06, p.z, 5, [1, 0.85, 0.4]);
    const len = g.audio.jingle(kind === 'tal' ? JINGLES.talisman : JINGLES[kind] || JINGLES.item) || 2.5; ui.banner = { kind: 'item', title, sub, t: 0, d: len + 0.5 };
    const dur = len + 0.2, c = cam.cine, e0 = c.e.slice(), end=[p.x+fx*3.48,p.y+1.17,p.z+fz*3.48], e1=g.opening?end:fit(g,end,c.t); let t = 0;
    while (t < dur) {
      t += g.rawDt; const k = smooth(0, 1, clamp(t / dur, 0, 1)); g.r.fade = .209 * Math.max(0, 1 - t / .22);
      g.itemGlow.k = .664*oback(clamp(t / 0.4, 0, 1)) * (1 - smooth(dur - 0.4, dur, t)); p.holdK = oback(clamp(t / 0.35, 0, 1));
      for (let i = 0; i < 3; i++) c.e[i] = lerp(e0[i], e1[i], k);
      if (Math.random() < g.rawDt * 16) { const a = Math.random() * TAU, d = 0.5 + Math.random() * 0.9; g.fx.add('spark', { x: p.x + Math.cos(a) * d, y: p.y + 0.2 + Math.random() * 0.6, z: p.z + Math.sin(a) * d, vy: 1.4 + Math.random(), size: 0.16 + Math.random() * 0.12, life: 1.1, r: 1, g: 0.86, b: 0.42, fadeIn: 0.2 }); }
      yield;
    }
    g.r.fade = 0; g.itemGlow = null; p.pose = null; p.holdItem = null; p.showFace=false;
    if (back) { yield* cineTo(g, back.e, back.t, 0.35); cam.cine = null; ui.barsT = 0; }
  }
  *giveTalisman(g, talId) {
    const f = g.save.flags, tal = TALISMANS.find((q) => q.id === talId);
    const eq = unlockTal(g.save, talId);
    g._talCol = (tal && tal.col) || [1, 0.82, 0.35];
    yield* this.give(g, 'tal', tal ? tal.name : 'Talismán de corteza', tal ? tal.desc : null);
    g._talCol = null;
    if (!f.talHint || !eq) { f.talHint = 1; g.ui.toast = { t: 0, items: [['Intro', 'Equipar en Pausa · Equipo']] }; }
    g.saveGame();
  }
  getTalisman(g, talId) {
    g.run((function* (st) {
      const p = g.player; while (p.frozen) yield;
      p.frozen = true; p.lock = null;
      yield* st.giveTalisman(g, talId);
      p.frozen = false;
    })(this));
  }
  // Reto de los Anillos en El Claro: tres oleadas seguidas para templar la hoja.
  trial(g, stump) {
    if (g.trial) return;
    g.run((function* () {
      const p = g.player, f = g.save.flags, w = g.world;
      p.frozen = true; p.lock = null;
      if (!f.leaf) {
        yield* say(g, null, '', 'El tocón vibra, pero sin una hoja no sirve de nada.');
        p.frozen = false; return;
      }
      const best = f.trialBest ? `| Tu mejor marca: *${f.trialBest.toFixed(1)} s*.` : '';
      const r = yield* say(g, null, 'Reto de los Anillos', `¿Aceptas el Reto de los Anillos?| Tres oleadas seguidas para templar la hoja.${best}`, { accent: '#c2851a', choice: ['Empezar reto', 'Ahora no'] });
      p.frozen = false;
      if (r !== 0) return;

      const spots = [[17, 15], [31, 15], [16, 25], [31, 25], [24, 13], [24, 29], [19, 20], [29, 20]];
      const pickSpot = (idx, used) => {
        for (let k = 0; k < spots.length; k++) {
          const [cx, cz] = spots[(idx + k) % spots.length], gy = w.hAt(cx, cz);
          if (w.isWall(cx, cz) || gy > 50 || w.waterAt(cx, cz) > gy) continue;
          if (Math.hypot(cx - p.x, cz - p.z) < 2.2) continue;
          if (w.solids.some((s) => !s.off && Math.hypot(s.x - cx, s.z - cz) < s.r + 1.0)) continue;
          if (used.some((u) => Math.hypot(u.x - cx, u.z - cz) < 2.2)) continue;
          const pt = { x: cx, y: gy, z: cz }; used.push(pt); return pt;
        }
        const cx = 24, cz = 20; return { x: cx, y: w.hAt(cx, cz), z: cz };
      };
      const spawnWave = (g2, wave) => {
        const list = [], used = [];
        const add = (cls, extraArg = false) => {
          const pt = pickSpot(list.length + wave * 2, used);
          const e = extraArg ? new cls(pt, g2) : new cls(pt);
          e._trial = true; g2.spawn(e); list.push(e);
          g2.fx.burst('soft', pt.x, pt.y + 0.4, pt.z, 10, { speed: 2.5, up: 2.2, col: [0.85, 0.78, 0.56], size: 0.3, life: 0.55, grav: 1 });
          g2.ring(pt.x, pt.y + 0.1, pt.z, 3.2, [1, 0.85, 0.35]);
        };
        if (wave === 1) { add(Weevil, true); add(Weevil, true); add(Wasp); }
        else if (wave === 2) { add(Pillbug, true); add(Burrower); add(SapGall); }
        else { add(Centipede); add(Pillbug, true); add(Wasp); if (g2.save.flags.hard) add(Burrower); }
        g2.sfx('alert');
        g2.ui.banner = { title: 'Reto de los Anillos', sub: `Oleada ${wave} de 3`, t: 0, d: 2.2 };
        return list;
      };

      g.audio.play(SONGS.reto, 0.3);
      g.sfx('bell');
      g.ring(stump.x, stump.y + 1.0, stump.z, 6, [1, 0.85, 0.35]);
      g.trial = {
        wave: 1, total: 3, time: 0, delay: 0, spawned: spawnWave(g, 1),
        update(g2, dt) {
          if (g2.player.state === 'dead') {
            for (const e of this.spawned) if (!e.dead) e.dead = true;
            g2.trial = null; g2.audio.play(SONGS[g2.world.def.song] || SONGS.claro, 0.6); return;
          }
          if (this.delay > 0) {
            this.delay -= dt;
            if (this.delay <= 0) { this.wave++; this.spawned = spawnWave(g2, this.wave); }
            return;
          }
          this.time += dt;
          if (this.spawned.every((e) => e.dead)) {
            if (this.wave < this.total) {
              this.delay = 1.0; g2.sfx('shine');
            } else {
              const elapsed = +this.time.toFixed(1), fl = g2.save.flags;
              const isBest = !fl.trialBest || elapsed < fl.trialBest;
              if (isBest) fl.trialBest = elapsed;
              g2.trial = null;
              g2.audio.play(SONGS[g2.world.def.song] || SONGS.claro, 0.8);
              g2.audio.jingle(JINGLES.raceWin);
              g2.save.dew += 25; g2.ui.dewPulse = 1; g2.sfx('dew');
              g2.loot(stump.x, stump.y + 1.2, stump.z, { heart: 1 });
              g2.fx.burst('spark', stump.x, stump.y + 1.2, stump.z, 24, { speed: 4.5, up: 4, col: [[1, 0.88, 0.35], [1, 1, 0.85]], size: 0.24, life: 0.8, grav: 3 });
              g2.ui.banner = { title: 'Reto superado', sub: `Tiempo: ${elapsed.toFixed(1)} s · +25 rocío${isBest ? ' · ¡Nueva marca!' : ''}`, t: 0, d: 3.6 };
              g2.saveGame();
            }
          }
        },
      };
    })());
  }
  getLeaf(g, lp) {
    g.run(this.meeting(g,lp));
  }
  *meeting(g,lp){
    const p=g.player,f=g.save.flags,cam=g.cam,ui=g.ui,world=g.world;
    const replay=!!f.leaf;
    const back={e:cam.eye.slice(),t:cam.target.slice(),x:p.x,z:p.z,yaw:p.yaw,blade:p.noBlade};
    const at=(x,y,z)=>[lp.x+x,lp.y+y,lp.z+z];
    const shot=(e,t,d)=>cineTo(g,at(...e),at(...t),d);
    const pose=name=>{p.pose=name;p.poseAt=g.time};
    const speak=(text,opts)=>say(g,null,'La Marcescente',text,{...LEAF,...opts});
    p.frozen=true;p.lock=null;
    if(replay){
      pose('think');
      const skip=yield* speak('Mira. Aún se ve dónde me agarraba.| ¿Te acuerdas de cómo nos conocimos?',{choice:['Volver a aquel día','Seguir el camino']});
      if(skip){p.frozen=false;pose(null);lp.canInteract=true;return;}
    }
    const v=g.oath={tap:9,taps:0,flight:0,free:0,hat:false,insect:false};
    const prevReminder=ui.reminder;
    ui.aside=ui.reminder=ui.toast=null;ui.barsT=.74;
    lp.taken=false;p.noBlade=true;pose('look');
    // La bellota se coloca a la altura de la rama desde cualquier lado.
    const facing=2.045;
    const angle=Math.atan2(Math.sin(facing-back.yaw),Math.cos(facing-back.yaw));
    const steps=Math.ceil(Math.hypot(lp.x+.12-p.x,lp.z+1.49-p.z)/1.44);
    const eye=at(3.66,1.32,-.02),target=at(.08,1.04,.47);
    cam.cine={e:back.e.slice(),t:back.t.slice()};
    if(steps>0)g.sfx('hop');
    yield* tween(g,.86,(k,u)=>{
      p.x=lerp(back.x,lp.x+.12,k);p.z=lerp(back.z,lp.z+1.49,k);p.yaw=back.yaw+k*angle;
      p.y=world.hAt(p.x,p.z)+.207*Math.abs(Math.sin(u*steps*PI));
      for(let j=0;j<3;j++){
        cam.cine.e[j]=lerp(back.e[j],eye[j],k);cam.cine.t[j]=lerp(back.t[j],target[j],k);
      }
    });
    p.yaw=facing;
    g.sfx('brush');lp.whip=0;
    yield .37;
    yield* speak('¿Pequeña?…| Haz de Encina un momento.| *Dos toques* en el sombrero.');
    // Cada golpe tiene su propia pulsación. Se puede esperar indefinidamente.
    function* ask(key,words){
      v.prompt={key,words,t:0};
      do{
        yield;
        v.prompt.t+=g.rawDt;
      }while(!g.input.hit(key==='J'?'attack':'action'));
      v.prompt=null;
    }
    for(let i=0;i<2;i++){
      yield* ask('K',i?'Otro, para que te reconozca':'Tocar el sombrero');
      pose('tap');v.taps++;v.tap=0;
      g.sfx(i?'tapHigh':'tapLow');g.input.rumble(.12,65);
      g.ring(p.x,p.y+.077,p.z,1.93+i*.49,[1,.81,.31]);
      yield .28;
    }
    yield .18;pose('surprise');g.sfx('answerLeaf');lp.whip=0;
    g.ring(lp.x,lp.y+.115,lp.z,2.7,[1,.78,.28]);
    yield* shot([3.59,1.459,.31],[0,1.01,.703],.54);
    yield* speak('¡Eres tú!| Siempre dejabas un huequito entre los dos. Por si me daba tiempo a contestar.');
    pose('think');
    v.hat=(yield* speak('Soy la *Marcescente*.| Nunca he tocado el suelo. ¿Me recoges?',{choice:['Tenderle la mano','Ofrecerle el sombrero']}))===1;
    pose(v.hat?'hat':'offer');
    yield* shot([4.18,1.55,.38],[0,1.25,.79],.43);
    yield* tween(g,.42,k=>{lp.tug=k;});
    lp.tug=0;lp.whip=0;g.sfx('brush');g.sfx('wind');g.input.rumble(.21,130);
    g.fx.burst('leaf',lp.x,lp.y+2.35,lp.z,11,{speed:1.55,up:.87,col:[[1,.65,.16],[1,.85,.39]],size:.15,life:1.19,grav:2,drag:1.23});
    let landed=false;
    yield* tween(g,2.46,(_,u)=>{
      v.flight=u*2.46;
      if(!landed&&v.flight>=1.28){
        landed=true;g.sfx(v.hat?'hat':'fold');p.rig.capP.v-=v.hat?2:.44;
      }
      if(v.flight>1.65&&p.pose!=='offer')pose('offer');
      const a=smooth(.04,1,u);
      cam.cine.e=at(4.18-1.19*a,1.55-.47*a,.38+.24*a);
      cam.cine.t=at(0,1.25-.441*a,.79+.379*a);
    });
    lp.taken=true;p.noBlade=false;v.held=true;
    g.sfx('reply');yield .31;
    yield* speak(v.hat?'¡Qué blando!| Y yo que pensaba que era todo cabeza.':'¡Qué mano tan pequeña!| A ver… sujeta por el hilo azul. Así.');
    pose('look');v.insect=true;v.wake=g.time;g.sfx('flutter');
    yield* shot([2.96,1.18,.67],[.14,.76,.79],.54);
    yield* speak('¡Esa luciérnaga está enredada!| Apunta al *hilo*, por debajo de las patitas.');
    p.yaw=2.89;pose('prep');
    yield* ask('J','Cortar el hilo');
    g.sfx('swish');
    // El mismo barrido que usa la primera estocada, sin golpear a los vecinos.
    yield* tween(g,.46,(_,u)=>{
      g.study={kind:'leaf',u,m:{pose:null,yaw:p.yaw,state:'attack',t:u*.3,combo:0}};
      if(u>.39&&!v.free){
        v.free=.001;g.sfx('snip');g.input.rumble(.24,87);cam.shake=.074;
        g.fx.burst('spark',lp.x+.4,lp.y+.48,lp.z+.27,9,{speed:1.19,up:1.36,col:[.84,.98,1],size:.07,life:.41,grav:1.9});
      }
    });
    g.study=null;p.yaw=facing;pose('look');g.sfx('flutter');
    yield* shot([3.53,1.13,-.14],[.54,1.083,.87],.56);
    yield .73;
    pose('brave');g.sfx('brush');
    yield* shot([2.99,1.06,.07],[0,.667,1.07],.77);
    yield* speak('¿Ves? Ya vuela.| Si te pierdes, llama así. *Toc, toc*.| Yo te contesto y ella te guía.');
    if(!replay){
      f.leaf=1;f.lfHat=v.hat?1:0;f.try_leaf=1;
      g.saveGame();
    }
    v.insect=false;
    pose(null);
    const out=cam.cine;
    const e0=out.e.slice(),t0=out.t.slice();
    yield* tween(g,.71,(k,u)=>{
      p.x=lerp(lp.x+.12,back.x,k);p.z=lerp(lp.z+1.49,back.z,k);
      p.y=world.hAt(p.x,p.z)+Math.abs(Math.sin(PI*steps*u))*.16;
      p.yaw=back.yaw+(1-k)*angle;
      out.e=e0.map((v,i)=>lerp(v,back.e[i],k));out.t=t0.map((v,i)=>lerp(v,back.t[i],k));
    });
    p.noBlade=back.blade;g.oath=null;cam.cine=null;ui.barsT=0;
    p.frozen=false;lp.prompt='Recordar';lp.waitForLeave=true;
    ui.reminder=replay?prevReminder:{kind:'leaf',t:0};
    ui.aside={zone:'claro',text:'Pulsa '+ui.lbl('R')+' para llamarme.'+(replay?' Aún me sé nuestra señal.':' Vamos al oeste, a ver a Tío Ovillo.'),t:0};
    if(replay)return;
    yield 1.5;
    if(g.world!==world)return;
    for(const [x,z] of [[21,13],[27,13]]){
      g.spawn(new Weevil({x,z,y:world.hAt(x,z)},g));
      g.fx.burst('soft',x,world.hAt(x,z)+.3,z,8,{speed:2,up:2,col:[.6,.5,.35],size:.3,life:.5,grav:2});
    }
    g.sfx('alert');
  }
  // El junco cede al pasar. Entrega y marca de guardado se escriben juntas.
  openChest(g,ch){
    const type=ch.content,style=ch.style;
    if(type==='dew20'){
      ch.opened=true;ch.age=0;g.save.dew+=20;
      g.sfx('reed');g.ui.collect(g,ch,'dew20');g.ui.dewPulse=1;
      g.input.rumble(.14,64);
      g.fx.burst('spark',ch.x,ch.y+.62,ch.z,13,{speed:2.1,up:3,col:[.45,1,1],size:.19,life:.53,grav:4});
      g.ring(ch.x,ch.y+.068,ch.z,2.38,style.color);
      g.saveGame();return;
    }
    g.run((function* (st){
      const p=g.player,ui=g.ui,cam=g.cam,oak=type==='amber',bud=type==='heart',wing=type==='samara';
      const back={e:cam.eye.slice(),t:cam.target.slice()};
      const ax=Math.atan2(ch.x-p.x,ch.z-p.z),dx=Math.sin(ax),dz=Math.cos(ax);
      const side=Math.sign((back.e[0]-ch.x)*dz-(back.e[2]-ch.z)*dx)||1;
      const focus=[ch.x-dx*.32,ch.y+(oak?.997:wing?.931:.814),ch.z-dz*.32];
      const shot=(s,q)=>[focus[0]+dz*s-dx*q,focus[1]+(bud?1.646:1.027),focus[2]-dx*s-dz*q];
      const d=oak?3.96:wing?3.7:3.26;
      const eyes=[shot(d*side,1.56),shot(-d*side,1.56),shot(.77*d*side,2.81),shot(-.77*d*side,2.81)];
      const eye=eyes.sort((a,b)=>clearK(g,focus,b)-clearK(g,focus,a))[0];
      const facing=Math.atan2(eye[0]-ch.x,eye[2]-ch.z);
      const yaw=ch.yaw,delta=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw));
      p.frozen=true;p.lock=null;p.yaw=ax;p.pose='prep';p.poseAt=g.time;
      ui.barsT=.68;g.opening=ch;
      yield* cineTo(g,eye,focus,.414,true);
      p.pose=oak?'knock':bud?'tend':wing?'listenPod':'windKey';p.poseAt=g.time;
      g.sfx(oak?'call':bud?'brush':wing?'fold':'ratchet');
      let answered=false;
      yield* tween(g,style.delay,(k,u)=>{
        ch.yaw=yaw+delta*k;
        ch.shake=k;ch.sq=.63*k;
        if(oak&&!answered&&u>.56){answered=true;g.sfx('answerLeaf');g.ring(ch.x,ch.y+.126,ch.z,2.72,style.color);}
      });
      ch.shake=0;ch.opened=true;ch.glowT=1;
      g.sfx(style.noise);g.input.rumble(oak?.32:.163,oak?140:73);
      p.pose=bud?'look':'surprise';p.poseAt=g.time;p.rig.sq.v+=oak?4:2;
      if(oak)cam.shake=.099;
      g.fx.burst(wing||bud?'leaf':'spark',ch.x,ch.y+.72,ch.z,oak?27:16,{speed:2.3,up:3.4,col:[style.color,[1,.92,.72]],size:bud?.126:.178,life:.8,grav:5,drag:.93});
      g.ring(ch.x,ch.y+.067,ch.z,oak?4.7:3.06,style.color);
      ch.item=ITEM[type];ch.itemY=.58;ch.itemS=0;
      const rise=oak?2.104:wing?1.943:bud?1.432:1.71;
      const c=cam.cine,offset=oak?.182:.102;
      yield* tween(g,style.span+.312,(_,u)=>{
        ch.open=clamp(u*(style.span+.312)/style.span,0,1);
        ch.sq=.64*(1-smooth(0,.142,u))-.251*Math.sin(PI*smooth(.107,.421,u));
        const k=smooth(oak?.382:.24,.904,u);
        ch.reveal=k;ch.itemY=lerp(.54,rise,k)+.126*Math.sin(PI*k);ch.itemS=k*(wing?.971:1.08)+.15*Math.sin(PI*k);
        c.t[1]=focus[1]+k*(rise*.5-.329);
        c.e[0]=eye[0]+offset*dx*k;c.e[2]=eye[2]+offset*dz*k;
        if(k>.3)p.pose='look';
      });
      yield oak?.403:.198;
      yield* tween(g,.172,k=>{ch.itemS=1-k;ch.glowT=1-k;});
      ch.item=null;
      if (ch.content === 'samara') {
        yield* st.learn(g,'samara');
        yield* say(g,null,'La Marcescente','¡Una prima del arce!| Prueba con la *campanilla* de enfrente. Ella se encarga de volver.',LEAF);
      }
      else if (ch.content === 'amber') {
        const nextAm = (g.save.flags.ambers || 0) + 1;
        yield* st.give(g, 'amber', 'Lágrima de Ámbar', nextAm <= 3 ? `${nextAm} de 3` : 'La voz que quedó bajo tierra');
        const memory={
          hondonada:'Dentro suena una carrera cuesta abajo.| Una voz grita «¡Jara, que te pasas!» y otra se ríe.',
          helechal:'Un viento de otro otoño.| Malva pregunta si desde tan alto se ve el mar.',
          madriguera:'Se oye a Antón de pequeño. Está ensayando su primer «alto».| Apenas le sale el aire.',
          raices:'El Ciervo hacía fuerza con las astas mientras crujía la madera.| Aguantó toda la noche.'
        };
        g.sfx('hollow');
        yield* say(g,null,'La Marcescente',memory[g.world.def.id]||'Todavía se oye el trueno dentro de la gota.',LEAF);
        if(nextAm===3)yield* say(g,null,'La Marcescente','Ya tenemos tres voces.| Al *norte del Arroyo*, llama a la puerta de tu abuela.',LEAF);
      }
      else if(type==='key')yield* st.give(g,'key','Llave de resina','Abre el candado de la Galería');
      else yield* st.give(g,'heart','Gota de Savia','Un corazón más en tu rama');
      ch.busy=false;ch.glowT=0;p.pose=null;
      yield* cineTo(g,back.e,back.t,.392);cam.cine=null;g.opening=null;ui.barsT=0;
      p.frozen = false; g.saveGame();
    })(this));
  }
  getHeart(g) {
    g.run((function* (st) {
      const p = g.player; p.frozen = true; p.state = 'idle'; p.vx = p.vz = 0;
      yield* st.give(g, 'heart', 'Gota de Savia', null);
      const px = 44, pz = 14, py = g.world.hAt(px, pz);
      if (!g.ents.some((e) => e instanceof CimaPortal)) {
        g.spawn(new CimaPortal(px, py, pz));
        g.sfx('shine');
        g.ring(px, py + 0.15, pz, 5, [1, 0.92, 0.55]);
      }
      yield* say(g, null, '', 'Al norte de la sala se ha abierto una grieta.| Entra luz, y aire que huele a ~tarde~.');
      p.frozen = false; g.saveGame();
      yield* st.leafSays(g, [['Ya está.', 'sad'], ['Estoy cansada, ¿sabes?| Llevo un invierno entero *sin soltarme*.', 'think'], ['Cuando estés lista, sube por la grieta de luz.| Quiero ver quién viene a por ti.', 'brave']]);
    })(this));
  }
  ascendCima(g) {
    if (g.player.frozen) return;
    g.player.frozen = true;
    g.run(this.ending(g));
  }
  // ------------------------------------------------------------ zonas
  onEnter(g, id) {
    const f = g.save.flags, w = g.world; this.jay = null; this.bossIntro = false; this.chimeSeq = []; this.stag = null; this.stagIntro = false; this.stagGate = null;
    if (id === 'claro' && !g.epilogue) g.spawn(new Lore({ x: 24, y: w.hAt(24, 37.4), z: 37.4 }, g, 'encina', { prompt: 'Escuchar', r: 1.7, quiet: true }));
    if (id === 'arroyo' && !g.epilogue) {
      this.sealGate = g.spawn(new Gate({ x: 25, y: w.hAt(26, 16.2), z: 16.2 }, g, 9, !!f.sealOpen));
      if (!f.sealOpen) g.spawn(new Lore({ x: 26, y: w.hAt(26, 18.2), z: 18.2 }, g, 'seal', { prompt: 'Mirar', r: 1.3 }));
      if (f.arroyo_chimes && !f.chest_arroyo_mc && !g.ents.some((e) => e.id === 'arroyo_mc')) {
        const rp = (w.def && w.def.chimeReward) || { x: 4, z: 36 };
        g.spawn(new Chest({ x: rp.x, y: w.hAt(rp.x, rp.z), z: rp.z }, g, 'arroyo_mc', 'dew20'));
      }
    }
    if (id === 'madriguera') { this.big = g.ents.find((e) => e.big); this.bigIntro = false; if (f.bigDead) g.spawn(new Chest({ x: 30, y: w.hAt(30, 8), z: 8 }, g, 'madriguera_a', 'amber')); }
    if (id === 'raices') {
      this.stag = g.ents.find((e) => e.bestiaryId === 'stag'); this.stagIntro = false;
      const gId = w.def.bossGateId ?? 3;
      this.stagGate = g.ents.find((e) => e.id === gId && e.set);
      if (f.stagDead) {
        const [rx, rz] = w.def.bossRewardPos || [24, 16];
        if (!f.chest_raices_a && !g.ents.some((e) => e.id === 'raices_a')) g.spawn(new Chest({ x: rx - 1.8, y: w.hAt(rx - 1.8, rz), z: rz }, g, 'raices_a', 'amber'));
        if (!f.t_lagrima && !g.ents.some((e) => e.talId === 'lagrima')) g.spawn(new TalismanPickup({ x: rx + 1.8, y: w.hAt(rx + 1.8, rz), z: rz }, g, 'lagrima'));
      }
    }
    if (id === 'tocon') {
      this.gate2 = g.ents.find((e) => e.id === 6 && e.set); this.boss = g.ents.find((e) => e.boss); g.world.def.shut = false;
      if (f.bossDead && !g.ents.some((e) => e instanceof CimaPortal)) g.spawn(new CimaPortal(44, w.hAt(44, 14), 14));
    }
  }
  update(g, dt) {
    const f = g.save.flags, p = g.player, id = g.world.def.id; if (p.busy || g.epilogue) return;
    if (id === 'claro' && !f.leaf && !f.brambleHint && p.z < 9.2) { f.brambleHint = 1; g.run((function* () { p.frozen = true; yield* say(g, null, '', 'Zarzas.| A manos desnudas, *ni lo intentes*.'); p.frozen = false; })()); }
    // Una observación al pasar. El jugador conserva el control y la cámara.
    if(f.leaf && !g.cam.cine && !g.ui.dialog && !g.ui.boss){
      const aside=arrivals[id];
      if(aside&&!f[aside[0]]){
        f[aside[0]]=1;
        g.ui.aside={zone:id,t:0,text:aside[1]};
      }
    }
    if (!g.echo && f.leaf && !f.lfTired && ((f.ambers || 0) >= 2 || f.bigDead) && !p.frozen && !g.cam.cine && !g.ui.dialog && p.state === 'idle' && p.onGround && !g.race && !g.trial && id !== 'cima' && id !== 'epilogo' && (g.audio.combat || 0) < 0.1) {
      f.lfTired = 1; g.saveGame();
      g.run(this.leafSays(g, [['¿Qué miras?| ¿Ese pico roto del borde? No es nada.', 'think'], ['El otoño se seca un poco más cada día.| Vamos, que aún me queda filo.', 'brave']]));
    }
    if (id === 'madriguera' && this.big && !this.big.dead && this.big.st === 'sleep' && !this.bigIntro && p.z < 27) { this.bigIntro = true; g.run(this.bigStart(g)); }
    if (id === 'raices' && this.stag && !this.stag.dead && this.stag.st === 'sleep' && !this.stagIntro && p.z < (g.world.def.bossTriggerZ ?? 34)) { this.stagIntro = true; g.run(this.stagStart(g)); }
    if (id === 'arroyo' && !f.jayShadow && p.z < 33) {
      f.jayShadow = 1; if (g.recordBestiary) g.recordBestiary('jay', false); const j = new Jay(70, 30, p.z - 2); j.yaw = -PI / 2; j.sc = 3.4; g.spawn(j); g.sfx('jay'); g.sfx('wind'); g.audio.sting(JINGLES.jayCall);
      g.run((function* (st) { yield* tween(g, 3.4, (k, l) => { j.x = lerp(70, -20, l); j.y = 30 + Math.sin(l * PI) * -6; }); j.dead = true; yield* st.leafSays(g, [['¿Lo has visto?| Sigue viniendo.| Mira, escucha… y se va.', 'look'], ['No entierra lo que suena a hueco.| Tú *no suenas*.| Todavía.', 'think']]); })(this));
    }
    if (id === 'tocon' && f.leaf && !p.frozen && !g.cam.cine && !p.busy) {
      if (!f.lfHub && f.tocon_g1 && p.z < 163 && p.z > 150) { f.lfHub = 1; g.run(this.leafSays(g, [['Savia.| Baja y espesa.| Se entra y se sale por donde hay rampa, y por ningún sitio más.', 'think'], ['Si ~subiera~…', 'look']])); }
      else if (!f.lfSavia && f.valve_tocon && g.world.waterOff > 1.4) { f.lfSavia = 1; g.run(this.leafSays(g, [['Sube.| Este tocón está muerto, pero *todavía bombea*.', 'look'], ['Lo que era foso ahora es camino.| Mira las orillas que antes no alcanzabas.', 'brave']])); }
      else if (!f.lfFoso && f.tocon_g4 && !f.fan_tocon && p.z < 114 && p.z > 106) { f.lfFoso = 1; g.run(this.leafSays(g, [['Demasiado ancho hasta para mí.', 'think'], ['Ahí abajo hay un fuelle dormido.| Y aquí, una losa que espera *peso*.', 'look']])); }
    }
    if (id === 'tocon' && this.boss && !this.boss.dead && this.boss.st === 'sleep' && !this.bossIntro && p.z < 38.2) { this.bossIntro = true; g.run(this.bossStart(g)); }
  }
  event(g, name, ent) {
    const f = g.save.flags, id = g.world.def.id;
    if (name === 'bigDead') g.run(this.bigEnd(g, ent));
    if (name === 'stagDead') g.run(this.stagEnd(g, ent));
    if (name === 'musicChime' && ent) {
      if (!this.chimeSeq) this.chimeSeq = [];
      this.chimeSeq.push(ent.noteIdx);
      if (this.chimeSeq.length > 3) this.chimeSeq.shift();
      if (!f.arroyo_chimes && this.chimeSeq.length === 3 && this.chimeSeq[0] === 1 && this.chimeSeq[1] === 3 && this.chimeSeq[2] === 5) {
        f.arroyo_chimes = 1;
        const rp = (g.world.def && g.world.def.chimeReward) || { x: 4, z: 36 }, ry = g.world.hAt(rp.x, rp.z);
        if (!g.ents.some((e) => e.id === 'arroyo_mc')) g.spawn(new Chest({ x: rp.x, y: ry, z: rp.z }, g, 'arroyo_mc', 'dew20'));
        g.audio.jingle(JINGLES.secret); g.sfx('shine');
        g.ring(rp.x, ry + 0.15, rp.z, 4.5, [1, 0.9, 0.45]);
        g.fx.burst('spark', rp.x, ry + 0.8, rp.z, 22, { speed: 3.5, up: 3.5, col: [[1, 0.9, 0.45], [0.7, 1, 0.9]], size: 0.22, life: 0.8, grav: 3 });
        g.ui.banner = { title: 'Melodía del arroyo', sub: 'Algo asoma entre el musgo', t: 0, d: 3.2 };
        g.saveGame();
      }
    }
    if (name === 'bossPhase2') {
      for (const e of g.ents) {
        if (e.puff !== undefined && e.off && e.z < 40) {
          e.off = false;
          g.ring(e.x, e.y + 0.2, e.z, 4, [1, 0.95, 0.7]);
          g.fx.burst('spark', e.x, e.y + 0.8, e.z, 10, { speed: 2.5, up: 3, col: [[1, 0.95, 0.7], [1, 1, 1]], size: 0.18, life: 0.6, grav: 1 });
        }
      }
      g.sfx('gust');
      g.ui.banner = { title: '¡Savia en la sala!', sub: 'Los soplillos se abren · Planea y cae con J', t: 0, d: 3.4 };
    }
    if (id === 'tocon') {
      if(name==='bossSpawn')g.ui.banner={title:'Las crías se han perdido',sub:g.ui.lbl('R')+'  ·  Llama para reunirlas con su madre',t:0,d:4.7};
      if(name==='bossSpawn')for(const s of [-1,1]){
        // Las crías siempre aparecen en el interior de la sala, incluso tras una embestida a una esquina.
        const x=clamp(ent.x,40,48)+s*4.5, z=clamp(ent.z+(ent.z<26?4:-4),17,35), y=g.world.hAt(x,z);
        const little=g.spawn(new Weevil({x,z,y},g,true));little.nursery=ent;
        g.fx.burst('soft',x,y+.3,z,8,{speed:2,up:2,col:[.6,.5,.35],size:.3,life:.5,grav:2});
      }
      if (name === 'bossDying') g.run(this.bossEnd(g, ent));
    }
  }
  *stagStart(g) {
    const p = g.player, b = this.stag, ui = g.ui; p.frozen = true; p.lock = null; ui.barsT = 1; g.audio.play(null, 0.4);
    if (this.stagGate) this.stagGate.set(g, false);
    cine(g, [b.x + 3.6, b.y + 2.5, b.z + 8.5], [b.x, b.y + 1.3, b.z]); yield 0.45;
    yield* cineTo(g, [b.x + 2.4, b.y + 1.8, b.z + 5.8], [b.x, b.y + 1.1, b.z], 1.5);
    b.wake(g); g.audio.jingle(JINGLES.boss); yield 0.6;
    ui.banner = { title: 'El Ciervo Volante', sub: ui.lbl('L')+'  ·  Sostén la guardia para saludarlo', t: 0, d: 3.0 }; yield 2.2;
    g.cam.cine = null; ui.barsT = 0; ui.boss = b; p.frozen = false; g.audio.play(SONGS.ciervo, 0.3);
  }
  *stagEnd(g, b) {
    const p = g.player, f = g.save.flags, w = g.world; f.stagDead = 1; g.ui.boss = null; g.audio.play(null, 0.5);
    yield 1.1; while (p.frozen) yield;
    p.frozen = true; p.lock = null; g.ui.barsT = 1;
    const [rx, rz] = w.def.bossRewardPos || [b.x, b.z], ry = w.hAt(rx, rz);
    cine(g, [rx + 3.2, ry + 2.8, rz + 7.5], [rx, ry + 1.0, rz]); yield 0.45;
    g.audio.jingle(JINGLES.win);
    if (this.stagGate) this.stagGate.set(g, true);
    if (!f.chest_raices_a && !g.ents.some((e) => e.id === 'raices_a')) {
      const cx = rx - 1.8, cy = w.hAt(cx, rz);
      g.spawn(new Chest({ x: cx, y: cy, z: rz }, g, 'raices_a', 'amber'));
      g.fx.burst('soft', cx, cy + 0.5, rz, 14, { speed: 3, up: 2.5, col: [0.9, 0.85, 0.7], size: 0.36, life: 0.7, grav: 0, drag: 3 });
      g.ring(cx, cy + 0.1, rz, 4.5, [1, 0.85, 0.4]);
    }
    if (!f.t_lagrima && !g.ents.some((e) => e.talId === 'lagrima')) {
      const tx = rx + 1.8, ty = w.hAt(tx, rz);
      g.spawn(new TalismanPickup({ x: tx, y: ty, z: rz }, g, 'lagrima'));
      g.fx.burst('spark', tx, ty + 0.9, rz, 18, { speed: 3.5, up: 3, col: [[1, 0.6, 0.18], [1, 0.92, 0.55]], size: 0.24, life: 0.8, grav: 3 });
      g.ring(tx, ty + 0.1, rz, 4.5, [1, 0.56, 0.16]);
    }
    g.sfx('poof'); g.sfx('shine');
    yield 2.0; g.cam.cine = null; g.ui.barsT = 0; p.frozen = false; p.wonDuel=true; g.audio.play(SONGS[w.def.song] || SONGS.raices, 1); g.saveGame();
  }
  *bossStart(g) {
    const p = g.player, b = this.boss, ui = g.ui; p.frozen = true; p.lock = null; ui.barsT = 1; g.audio.play(null, 0.4);
    this.gate2.set(g, false);
    cine(g, [p.x, p.y + 2.2, p.z + 4], [b.x, b.y + 2, b.z]);
    yield* cineTo(g, [b.x + 4.5, b.y + 1.6, b.z + 7.5], [b.x, b.y + 2.2, b.z], 2.4);
    yield 0.4; b.wake(g); g.audio.jingle(JINGLES.boss); yield 0.9;
    let talking = true; g.run((function* () { const x = b.x, z = b.z; yield 0.5; while (talking) { b.st = 'roar'; b.t = 1.2; b.x = x; b.z = z; yield; } b.t = 0.6; })());
    ui.banner = { title: 'La Gran Balanina', sub: 'Madre de gorgojos', t: 0, d: 2.6 }; yield 2.4;
    { const B = { voice: 'talkLow', cps: 30, accent: '#8a2a12' }, who = { x: b.x, y: b.y, z: b.z, hy: 3.4 }, S = (t) => say(g, who, 'La Gran Balanina', t, B); let ux = p.x - b.x, uz = p.z - b.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; const D = Math.min(6.5, ul * 0.75), shotB = (sd) => cine(g, [b.x + ux * D - uz * 2.6 * sd, b.y + 1.9, b.z + uz * D + ux * 2.6 * sd], [b.x, b.y + 0.7, b.z]);
      shotB(1);g.sfx('call'); yield .64;g.sfx('reply');
      yield* S('¿Oyes?| La más chica contesta incluso dormida.'); cine(g, [p.x + 2.4, p.y + 1.1, p.z - 2.6], [p.x, p.y + 0.5, p.z]); p.yaw = PI; p.pose = 'brave'; p.poseAt = g.time; yield 0.9;
      shotB(-1); yield* S('Con la helada perdimos las avellanas.| Ayer repartí una sola bellota entre ocho. Hoy me quedan *ocho bocas*.');
      yield* S('Tú quieres que te oiga el pájaro.| Yo quiero volver a oírlas mañana.');
      if (g.save.flags.leaf) {
        cine(g, [p.x + 2.3, p.y + 1.1, p.z - 2.5], [p.x, p.y + 0.45, p.z]);
        p.yaw = PI; p.pose = 'brave'; p.poseAt = g.time;
        yield* say(g, { x: p.x, y: p.y, z: p.z, hy: 1.55 }, 'La Marcescente', (g.save.flags.husks ? `Una de las que repartiste se llamaba *${Object.keys(SIS).filter(k=>g.save.flags['h_'+k]).map(k=>SIS[k][0])[0] || 'Jara'}*.| Ésta se llama Cascabillo.| Y va a pasar.` : 'Ayer faltaron doce voces en la Encina.| Esta noche va a quedar *una*.'), LEAF);
      }
      p.pose = null; talking = false; }
    g.cam.cine = null; ui.barsT = 0; ui.boss = b; p.frozen = false; g.audio.play(SONGS.jefa, 0.3);
  }
  *bossEnd(g, b) {
    const p = g.player; g.audio.play(null, 0.3); g.timeScale = 0.25; p.lock = null; for (const e of g.ents) if (e.enemy && !e.boss && !e.dead) {
      if(e.nursery){e.flee=true;e.hittable=false;e.t=0;}else e.die(g);
    }
    yield 0.9; g.timeScale = 1; yield 1.0;
    if(b.savedYoung){
      p.frozen=true;
      yield* say(g,b,'La Gran Balanina','Oí tus golpes. Las pequeñas también.| Aún me tiembla el suelo bajo las patas.',{voice:'talkLow',cps:24});
      p.frozen=false;
    }
    { const was = p.frozen; p.frozen = true; g.ui.barsT = 1; cine(g, [b.x + 3.6, b.y + 1.2, b.z + 6.2], [b.x, b.y + 1.6, b.z]); yield* say(g, { x: b.x, y: b.y, z: b.z, hy: 3 }, 'La Gran Balanina', 'Ha vuelto a sonar.| Una de las mías…', { voice: 'talkLow', cps: 14, accent: '#8a2a12' }); yield* say(g, { x: b.x, y: b.y, z: b.z, hy: 3 }, 'La Gran Balanina', 'Sube, pequeña.| Si un día das bellotas, deja alguna en el suelo.', { voice: 'talkLow', cps: 18, accent: '#8a2a12' }); g.cam.cine = null; g.ui.barsT = 0; p.frozen = was; }
    yield 0.6; g.sfx('burrow'); g.cam.shake = 0.23; g.r.fade = 0.32; g.r.fadeC = [1, 1, 1];
    g.fx.burst('spark', b.x, b.y + 1.2, b.z, 40, { speed: 8, up: 6, col: [[1, 0.8, 0.3], [1, 1, 0.9]], size: 0.4, life: 0.9, grav: 5 });
    g.fx.burst('soft', b.x, b.y + 1, b.z, 30, { speed: 5, up: 3, col: [[0.6, 0.5, 0.4], [0.4, 0.32, 0.26]], size: 0.6, life: 1, grav: 0, drag: 2, extra: { grow: 1.5 } });
    b.dead = true; g.save.flags.bossDead = 1; g.ui.boss = null;
    yield* fade(g, 0, 0.8, [1, 1, 1]);
    g.sfx('call');yield .71;g.sfx('reply');yield .49; this.gate2.set(g, true);
    g.spawn(new HeartContainer(b.x, g.world.hAt(b.x, b.z), b.z)); p.wonDuel=true; g.saveGame();
  }
  // ------------------------------------------------------------ final
  *ending(g) {
    const p = g.player, ui = g.ui, N = 'Arrendajo', o = { voice: 'talkLow' }; p.frozen = true; ui.hudT = 0;
    yield* fade(g, 1, 1.4, [1, 1, 1]);
    g.loadZone('cima', 'start'); g.audio.play(SONGS.final); p.frozen = true; ui.barsT = 1; p.yaw = PI; p.pose = 'look';
    cine(g, [15.5, 15.7, 19.5], [12, 17.2, 11]); g.sfx('wind');
    yield* fade(g, 0, 1.6, [1, 1, 1]);
    yield 1.2;
    const j = new Jay(12, 46, -60); j.yaw = 0; g.spawn(j); g.sfx('jay'); if (g.recordBestiary) g.recordBestiary('jay', false);
    g.run((function* () { for (let k = 0; k < 7; k++) { g.sfx('flap'); yield 0.42; } })());
    yield* tween(g, 3.2, (k, l) => { j.z = lerp(-60, 7.5, k); j.y = lerp(46, 15.1, k) + Math.sin(l * PI) * 3; j.pitch = lerp(0.35, -0.2, l); });
    j.pitch = 0; g.cam.shake = 0.45; g.sfx('land'); g.sfx('crash');
    g.fx.burst('leaf', 12, 15.6, 8.5, 26, { speed: 6, up: 5, col: [[0.8, 0.5, 0.2], [0.9, 0.7, 0.3], [0.6, 0.35, 0.15]], size: 0.14, life: 1.4, grav: 5, drag: 1.5 });
    yield* tween(g, 0.6, (k) => { j.perch = k; });
    yield* cineTo(g, [19, 16.4, 17.6], [11.4, 18.4, 10], 1.8);
    yield* say(g, j, N, 'A ver ese sombrero.', o);
    for (let k = 0; k < 2; k++) { yield* tween(g, 0.16, (q) => { j.pitch = q * 0.55; }); g.sfx('tock'); p.squash = 1; g.cam.shake = 0.1; yield* tween(g, 0.2, (q) => { j.pitch = 0.55 * (1 - q); }); yield 0.15; }
    yield 0.4;
    p.pose='knock';p.poseAt=g.time;g.sfx('reply');yield .57;
    yield* say(g, j, N, '¡Una que me contesta!| ¿Sabes cuánto llevo dando vueltas?', o);
    yield* say(g, j, N, 'Tengo un claro para ti. Tierra blanda, sol de tarde.| Lo tengo aquí…| ¿Dónde lo tenía yo?', o);
    yield* say(g, j, N, 'Sujétate el sombrero.', o);
    { const who = { x: p.x, y: p.y, z: p.z, hy: 1.55 }; cine(g, [p.x + 2.2, p.y + 1.0, p.z - 2.8], [p.x, p.y + 0.45, p.z]); p.pose = 'think'; p.poseAt = g.time;
      yield* say(g, who, 'La Marcescente', g.save.flags.lfHat?'¿Recuerdas mi primer aterrizaje?| Nunca te dije que elegí el sombrero más blando del bosque.':'Yo decía que me temblaba el rabillo de frío.| La verdad es que me daba miedo soltarme.', LEAF);
      p.pose='nod';p.poseAt=g.time;
      yield* say(g,who,'La Marcescente','Cuando brotes, da dos golpes con la raíz.| Y déjame ese huequito entre los dos.',LEAF); p.pose = 'sad'; p.poseAt = g.time; yield* say(g, who, 'La Marcescente', 'Ya puedo ~caer~.', Object.assign({}, LEAF, { cps: 14 }));
      p.pose='knock';p.poseAt=g.time;g.sfx('call');yield .67;g.sfx('reply');yield .47;p.noBlade = true; g.sfx('wind'); g.fx.burst('leaf', p.x + 0.4, p.y + 1.1, p.z, 9, { speed: 1.6, up: 1.4, col: [[0.95, 0.6, 0.2], [1, 0.8, 0.35]], size: 0.2, life: 2.2, grav: 1.2, drag: 1.5 }); yield 1.3; p.pose = 'look'; cine(g, [19, 16.4, 17.6], [11.4, 18.4, 10]); yield 0.4; }
    yield* tween(g, 0.3, (q) => { j.pitch = q * 0.6; }); g.sfx('hop'); p.pose = 'held';
    yield* tween(g, 0.5, (q) => { j.perch = 1 - q; j.pitch = 0.6 * (1 - q); p.y = 15.15 + q * 3.2; p.z = lerp(15, 12.8, q); });
    g.run((function* () { for (let k = 0; k < 9; k++) { g.sfx('flap'); yield 0.4; } })());
    const c = g.cam.cine;
    yield* tween(g, 4.2, (k, l) => { j.y = 15.1 + l * l * 34; j.z = 7.5 - l * l * 80; j.pitch = -0.3 * l; p.x = j.x; p.z = j.z + 5.2; p.y = j.y + 3.3; c.t[1] = lerp(18.6, j.y + 4, l); c.t[2] = lerp(9.5, j.z, l * 0.8); });
    yield* fade(g, 1, 1.6, [1, 1, 1]);
    // epílogo: otro claro, otra luz
    g.epilogue = true;
    if (ZONES.epilogo) g.loadZone('epilogo', 'start');
    else g.loadZone('arroyo', 'south', ZONES.cima.env, 'skyDusk');
    p.hidden = true; p.frozen = true; ui.barsT = 1;
    const [sx, sz] = (g.world.def && g.world.def.sproutPos) || (ZONES.epilogo ? [24, 24] : [30, 53]);
    const sy = g.world.hAt(sx, sz), sp = new Sprout(sx, sy, sz, true); sp.grow = 0; g.spawn(sp);
    if (g.save.flags.vilanoFlew) {
      const vf = g.spawn(new Vilano({ x: sx + 7.5, y: sy + 2.8, z: sz - 5 }, g));
      vf.canInteract = false;
      const sol = g.world.solids.find((q) => q.ent === vf); if (sol) sol.off = true;
      vf.ang = 0.2;
      vf.update = (g2, dt) => {
        vf.ang += dt * 0.24;
        vf.x = sx + Math.cos(vf.ang) * 8.5;
        vf.z = sz + Math.sin(vf.ang) * 8.5;
        vf.y = sy + 2.6 + Math.sin(g2.time * 0.9) * 0.65;
        vf.yaw = -vf.ang; vf.spin += dt * 2.2;
        if (Math.random() < dt * 6) g2.fx.add('spark', { x: vf.x, y: vf.y + 1.4, z: vf.z, vy: 0.3, size: 0.11, life: 1.0, r: 1, g: 0.95, b: 0.78, fadeIn: 0.2 });
      };
    }
    let ang = 0.6; const orbit = () => { ang += g.rawDt * 0.12; cine(g, [sx + Math.sin(ang) * 5.5, sy + 1.6, sz + Math.cos(ang) * 5.5], [sx, sy + 0.7, sz]); };
    orbit(); g.run((function* () { while (g.epilogue) { orbit(); yield; } })());
    yield* fade(g, 0, 2, [1, 1, 1]);
    ui.card = 'El arrendajo la enterró y se olvidó de ella.\nAsí es como planta.'; yield 4.6; ui.card = null; yield 1.2;
    g.sfx('grow'); yield* tween(g, 3.4, (k) => { sp.grow = k; if (Math.random() < 0.3) g.fx.add('spark', { x: sx + (Math.random() - 0.5), y: sy + Math.random() * 1.4, z: sz + (Math.random() - 0.5), vy: 0.5, size: 0.14, life: 1, r: 0.8, g: 1, b: 0.5, fadeIn: 0.3 }); });
    yield 1;
    ui.card = 'Al otro lado del valle, una hoja cayó por fin.'; yield 4.6; ui.card = null; yield 1.2;
    const names=Object.keys(SIS).filter(id=>g.save.flags['h_'+id]);
    if(names.length){
      for(let i=0;i<names.length;i++){
        const a=i*TAU/names.length+.45, x=sx+Math.sin(a)*1.23,z=sz+Math.cos(a)*1.23, born=g.time;
        const y=g.world.hAt(x,z), id=names[i];
        g.spawn(new Actor({fn:g2=>keepsake(g2,id,x,y,z,g2.time-born)}));
        yield .14;
      }
      ui.card=names.length===SISTERS?'Doce flores se abrieron junto al brote.\nCascabillo se sabía los doce nombres.':
        names.length===1 ? 'La primera flor se llamó '+SIS[names[0]][0]+'.':'A cada flor le puso el nombre de una hermana.';
      yield 4.4; ui.card=null;yield .8;
    }
    yield* callHome(g,true,SONGS.final);
    yield* tween(g, 2, (k) => { ui.fin = k; });
    g.save.flags.done = 1; g.saveGame(true); yield 2; yield () => g.input.any;
    yield* fade(g, 1, 1.2); ui.fin = 0; g.epilogue = false; p.hidden = false; p.noBlade = false; g.toTitle();
  }
}

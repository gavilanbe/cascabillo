// Pájaros. Un mismo esqueleto para el arrendajo y la urraca: cuerpo con pecho, cabeza que mira y parpadea,
// pico de dos piezas, alas de dos tramos (brazo con secundarias y mano con primarias) que se pliegan de verdad,
// cola de plumas sueltas que se abre al frenar y patas que se recogen en vuelo.
import { M4, TAU, clamp, lerp, smooth } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';

const PI = Math.PI, K = {}, kit = (g, key, fn) => K[key] || (K[key] = fn().build(g.r));
const ell = (rx, ry, rz, col, n = 5, sides = 9) => new MB().lathe(sph(1, 1, n), sides, { warp: (x, y, z) => [x * rx, y * ry, z * rz], color: col });
const sh = (c, k = 0.3) => (x, y, z, t) => { const s = 1 - k + k * 1.6 * t; return [c[0] * s, c[1] * s, c[2] * s, 1]; };   // más claro arriba
const flat = (c) => () => [c[0], c[1], c[2], 1];
// pluma: plana, con la base en el origen y la punta hacia -Z
const feather = (L, W, c, tip = null) => { const mb = new MB(); mb.add(ell(W, 0.022, L * 0.5, (x, y, z, t, a) => { const k = 0.82 + 0.3 * t; return [c[0] * k, c[1] * k, c[2] * k, 1]; }, 3, 6), M4.trs(0, 0, -L * 0.5)); if (tip) mb.add(ell(W * 0.8, 0.026, L * 0.2, flat(tip), 3, 6), M4.trs(0, 0, -L * 0.82)); return mb; };

const SKIN = {
  jay: {
    body: [0.84, 0.64, 0.56], belly: [0.95, 0.82, 0.74], head: [0.86, 0.66, 0.57], beak: [0.2, 0.2, 0.24], leg: [0.66, 0.48, 0.38], iris: [0.62, 0.8, 0.95],
    cov: [0.8, 0.6, 0.52], sec: [[0.1, 0.1, 0.13], [0.96, 0.96, 0.93], [0.96, 0.96, 0.93], [0.1, 0.1, 0.13], [0.42, 0.24, 0.16]], prim: [0.16, 0.16, 0.2], primTip: null, primEdge: [0.7, 0.72, 0.76],
    tail: [0.1, 0.1, 0.13], tailL: [0.88, 0.95, 1.0, 0.95, 0.88], tailW: 0.13,
  },
  magpie: {
    body: [0.09, 0.09, 0.13], belly: [0.97, 0.97, 0.94], head: [0.08, 0.08, 0.12], beak: [0.12, 0.12, 0.14], leg: [0.16, 0.14, 0.14], iris: [0.25, 0.2, 0.16],
    cov: [0.08, 0.1, 0.2], sec: [[0.08, 0.2, 0.5], [0.07, 0.26, 0.55], [0.06, 0.32, 0.5], [0.06, 0.36, 0.42], [0.08, 0.2, 0.5]], prim: [0.96, 0.96, 0.93], primTip: [0.08, 0.08, 0.12], primEdge: [0.08, 0.08, 0.12],
    tail: [0.06, 0.3, 0.34], tailL: [1.15, 1.5, 1.8, 1.5, 1.15], tailW: 0.11,
  },
};

function bodyMesh(kind) {
  const S = SKIN[kind], mb = new MB(), jay = kind === 'jay';
  const two = (top, low, cut = 0.42) => (x, y, z, t, a) => { const k = smooth(cut - 0.08, cut + 0.08, t), s = 0.78 + 0.34 * t + Math.sin(a * 9 + t * 22) * 0.025; return [lerp(low[0], top[0], k) * s, lerp(low[1], top[1], k) * s, lerp(low[2], top[2], k) * s, 1]; };
  mb.add(ell(0.5, 0.5, 0.9, two(S.body, S.belly, jay ? 0.3 : 0.44), 6, 10), M4.trs(0, 1.12, -0.02, 0, -0.6));       // tronco
  mb.add(ell(0.45, 0.44, 0.48, two(S.body, jay ? S.belly : S.body, 0.3), 5, 10), M4.trs(0, 1.36, 0.32, 0, -0.3));       // pecho
  mb.add(ell(0.3, 0.38, 0.3, sh(S.head, 0.2), 4, 8), M4.trs(0, 1.62, 0.48));                                              // cuello
  mb.add(ell(0.3, 0.22, 0.34, flat(jay ? [0.97, 0.96, 0.93] : S.body), 4, 8), M4.trs(0, 0.9, -0.6, 0, -0.5));           // obispillo
  for (const s of [-1, 1]) {
    mb.add(ell(0.2, 0.3, 0.23, sh(S.belly, 0.2), 4, 7), M4.trs(s * 0.2, 0.72, 0.06));                   // calzones
    if (!jay) mb.add(ell(0.13, 0.2, 0.34, flat([0.97, 0.97, 0.94]), 4, 7), M4.trs(s * 0.36, 1.42, -0.06, 0, -0.5, s * 0.3)); // hombros blancos
  }
  return mb;
}
function headMesh(kind) {
  const S = SKIN[kind], mb = new MB(), jay = kind === 'jay';
  mb.add(ell(0.34, 0.33, 0.37, (x, y, z, t, a) => { const s = 0.8 + 0.32 * t, st = jay && t > 0.72 && Math.sin(a * 11) > 0.25; return st ? [0.14, 0.13, 0.16, 1] : jay && t > 0.72 ? [0.96 * s, 0.95 * s, 0.92 * s, 1] : [S.head[0] * s, S.head[1] * s, S.head[2] * s, 1]; }, 6, 11));
  if (jay) mb.add(ell(0.2, 0.15, 0.17, flat([0.98, 0.97, 0.95]), 4, 7), M4.trs(0, -0.17, 0.2));                         // garganta blanca
  mb.add(new MB().lathe([[0.125, 0], [0.1, 0.16], [0.055, 0.36], [0.012, 0.52]], 7, { color: (x, y, z, t) => [S.beak[0] + 0.12 * t, S.beak[1] + 0.12 * t, S.beak[2] + 0.12 * t, 1], squashZ: 0.72 }), M4.trs(0, 0.02, 0.3, 0, PI / 2 + 0.06, 0));   // pico de arriba
  for (const s of [-1, 1]) {
    if (jay) mb.add(ell(0.05, 0.1, 0.15, flat([0.1, 0.1, 0.12]), 3, 6), M4.trs(s * 0.21, -0.12, 0.25, 0, 0.5));        // bigotera
    mb.add(ell(0.1, 0.115, 0.06, flat([1, 1, 1]), 4, 8), M4.trs(s * 0.2, 0.09, 0.25, s * 0.5));                           // ojo
    mb.add(ell(0.07, 0.085, 0.04, flat(S.iris), 4, 8), M4.trs(s * 0.222, 0.09, 0.29, s * 0.5));
    mb.add(ell(0.045, 0.058, 0.03, flat([0.03, 0.03, 0.05]), 3, 7), M4.trs(s * 0.236, 0.09, 0.315, s * 0.5));
    mb.add(ell(0.018, 0.02, 0.012, flat([1, 1, 1]), 3, 5), M4.trs(s * 0.225, 0.125, 0.34));
    mb.add(ell(0.045, 0.03, 0.03, flat([0.98, 0.62, 0.58]), 3, 6), M4.trs(s * 0.27, -0.06, 0.2));                         // colorete
  }
  return mb;
}
const jawMesh = (kind) => new MB().lathe([[0.1, 0], [0.075, 0.16], [0.035, 0.34], [0.01, 0.44]], 6, { color: (x, y, z, t) => { const c = SKIN[kind].beak; return [c[0] * 0.8 + 0.1 * t, c[1] * 0.8 + 0.1 * t, c[2] * 0.8 + 0.1 * t, 1]; }, squashZ: 0.5 });
const lidMesh = (kind) => ell(0.108, 0.12, 0.07, flat(SKIN[kind].head.map((v) => v * 0.85)), 4, 8);
const crestMesh = () => { const mb = new MB(); for (const [x, l] of [[-0.09, 0.3], [0, 0.38], [0.09, 0.3]]) mb.add(feather(l, 0.07, [0.9, 0.86, 0.82], [0.14, 0.13, 0.16]), M4.trs(x, 0, 0, x * -1.5)); return mb; };
// brazo: del hombro a la muñeca hacia +X, con cobertoras encima y secundarias colgando hacia atrás
function wingInMesh(kind) {
  const S = SKIN[kind], mb = new MB();
  mb.add(ell(0.46, 0.09, 0.26, sh(S.cov, 0.25), 4, 8), M4.trs(0.42, 0.01, -0.06));
  for (let k = 0; k < 5; k++) mb.add(feather(0.74 - k * 0.02, 0.15, S.sec[k]), M4.trs(0.1 + k * 0.165, -0.012 * k, -0.1, k * 0.07));
  if (kind === 'jay') mb.add(ell(0.17, 0.05, 0.13, (x, y, z, t, a) => (Math.sin(a * 9 + 1) > 0 ? [0.2, 0.55, 1.0, 1] : [0.06, 0.1, 0.2, 1]), 3, 10), M4.trs(0.68, 0.05, -0.16, 0.3, 0, 0, 1.25));   // el espejuelo azul listado
  else mb.add(ell(0.2, 0.05, 0.15, flat([0.08, 0.3, 0.6]), 3, 8), M4.trs(0.5, 0.05, -0.1));
  return mb;
}
// mano: primarias en abanico desde la muñeca
function wingOutMesh(kind) {
  const S = SKIN[kind], mb = new MB();
  mb.add(ell(0.14, 0.06, 0.13, sh(kind === 'jay' ? [0.14, 0.14, 0.18] : S.cov, 0.2), 3, 7), M4.trs(0.1, 0.01, -0.02));
  for (let k = 0; k < 6; k++) { const th = 0.2 + k * 0.25, L = k === 5 ? 0.8 : 0.86 + k * 0.05; mb.add(feather(L, 0.135, k % 2 && S.primEdge && kind === 'jay' ? [0.24, 0.24, 0.3] : S.prim, S.primTip), M4.trs(0.03 + k * 0.03, -0.01 * k, -0.03, -th)); }
  return mb;
}
function legsMesh(kind) {
  const c = SKIN[kind].leg, mb = new MB(), col = (t, nx, ny) => [c[0] + 0.08 * (ny || 0), c[1] + 0.06 * (ny || 0), c[2] + 0.05 * (ny || 0), 1];
  for (const s of [-1, 1]) { tube(mb, [[s * 0.18, 0, 0], [s * 0.185, -0.36, 0.06], [s * 0.18, -0.7, 0.12]], 0.055, 5, { color: col }); for (const [tx, tz] of [[-0.15, 0.3], [0, 0.36], [0.15, 0.3], [0, -0.2]]) tube(mb, [[s * 0.18, -0.69, 0.11], [s * 0.18 + tx * 0.6, -0.7, 0.11 + tz * 0.6], [s * 0.18 + tx, -0.72, 0.11 + tz]], 0.026, 4, { color: col }); }
  return mb;
}

// pose: { fly 0..1, flap (fase), amp, look, nod, tilt, blink 0..1, beak 0..1, crest 0..1, tail 0..1 (abanico), tailUp }
export function drawBird(g, kind, B, q = {}) {
  const m = g.mats, S = SKIN[kind], fly = q.fly ?? 0, fold = 1 - fly, amp = (q.amp ?? 1) * fly, ph = q.flap || 0, T = g.time;
  const st = Math.sin(ph), bob = -st * 0.07 * amp, lean = fly * 0.5, base = M4.mul(B, M4.mul(M4.trs(0, 0.96 + bob, 0, 0, lean, 0), M4.trs(0, -1.1, 0))),   // en vuelo se tiende; posado va más bajo sobre las patas
    k2 = (key, fn) => kit(g, kind + key, () => fn(kind));
  g.r.draw(k2('body', bodyMesh), m.plainLit, base);
  // cabeza: va sola, mira, asiente, parpadea, y abre el pico
  const H = M4.mul(base, M4.trs(0, 1.84 - bob * 0.7, 0.58, q.look || 0, (q.nod || 0) - lean * 0.8, q.tilt || 0));
  g.r.draw(k2('head', headMesh), m.plainLit, H);
  const open = q.beak || 0; g.r.draw(k2('jaw', jawMesh), m.plainLit, M4.mul(H, M4.trs(0, -0.035, 0.3, 0, PI / 2 + 0.1 + open * 0.55, 0)));
  const bl = q.blink || 0; if (bl > 0.04) for (const s of [-1, 1]) g.r.draw(k2('lid', lidMesh), m.plainLit, M4.mul(H, M4.trs(s * 0.2, 0.09 + 0.11 * (1 - bl), 0.25, s * 0.5, 0, 0, 1, bl, 1)));
  if (kind === 'jay') g.r.draw(kit(g, 'crest', crestMesh), m.plainLit, M4.mul(H, M4.trs(0, 0.27, -0.04, 0, 0.25 + (q.crest || 0) * 0.85, 0)));
  // alas
  const a1 = st * 0.95 * amp, a2 = Math.sin(ph - 1.0) * 0.6 * amp, sweep = Math.cos(ph) * 0.18 * amp;
  for (const s of [-1, 1]) {
    const Wi = M4.mul(base, M4.trs(s * (0.42 + fold * 0.04), 1.46 - fold * 0.1, 0.12 + fold * 0.14, s * (fold * 1.42 + sweep), fold * 0.62, s * (a1 - fold * 0.5), s, 1, 1));
    g.r.draw(k2('wingIn', wingInMesh), m.plainLit, Wi);
    g.r.draw(k2('wingOut', wingOutMesh), m.plainLit, M4.mul(Wi, M4.trs(0.86, 0, 0, fold * 0.3 - Math.max(0, -Math.cos(ph)) * 0.35 * amp, 0, a2, 1 - fold * 0.25)));
  }
  // cola: plumas sueltas en abanico
  const sp = q.tail ?? fly * 0.5, tu = q.tailUp ?? 0, TB = M4.mul(base, M4.trs(0, 0.9, -0.74, 0, 0.42 - fold * 0.2 - tu + st * 0.06 * amp, 0));
  for (let k = 0; k < 5; k++) { const d = k - 2; g.r.draw(kit(g, kind + 'tf' + Math.abs(d), () => feather(S.tailL[k], S.tailW, S.tail, kind === 'jay' ? null : [0.2, 0.1, 0.3])), m.plainLit, M4.mul(TB, M4.trs(d * 0.05, -Math.abs(d) * 0.012, 0, -d * (0.06 + sp * 0.2), 0, d * 0.08))); }
  // patas: a tierra, o recogidas contra la tripa
  g.r.draw(k2('legs', legsMesh), m.plainLit, M4.mul(base, M4.trs(0, 0.72, 0.06, 0, fly * 1.25, 0, 1, 0.8 - fly * 0.2, 1)));
}

// Vida propia: cada pájaro lleva su reloj de mirar, parpadear y sacudir la cola.
export class BirdLife {
  constructor() { this.look = 0; this.lookT = 0; this.tilt = 0; this.tiltT = 0; this.next = 1; this.blink = 0; this.blinkIn = 2; this.flick = 0; this.flickIn = 3; }
  step(dt, calm = 1) {
    this.next -= dt; if (this.next < 0) { this.next = 0.5 + Math.random() * 2.2; this.lookT = (Math.random() - 0.5) * 1.5 * calm; this.tiltT = Math.random() < 0.4 ? (Math.random() - 0.5) * 0.6 : 0; }
    this.look += (this.lookT - this.look) * Math.min(1, dt * 22); this.tilt += (this.tiltT - this.tilt) * Math.min(1, dt * 18);   // a golpes, como miran los pájaros
    this.blinkIn -= dt; if (this.blinkIn < 0) { this.blinkIn = 1.6 + Math.random() * 3; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 7);
    this.flickIn -= dt; if (this.flickIn < 0) { this.flickIn = 2 + Math.random() * 4; this.flick = 1; } this.flick = Math.max(0, this.flick - dt * 3.5);
  }
  get lid() { return Math.sin(clamp(this.blink, 0, 1) * PI); }
  get tailUp() { return Math.sin(this.flick * PI * 2) * 0.22 * this.flick; }
}

// La historia: diálogos, escenas y lo que pasa en cada zona.
import { clamp, lerp, smooth, damp, M4, TAU } from '../engine/math.js';
import { Weevil } from './enemies.js';
import { Pickup, HeartContainer, Jay, Sprout, Lore, Chest, Gate } from './entities.js';
import { JINGLES, SONGS } from './music.js';
import { ZONES } from './zones.js';
import { ICONS, PINES } from './things.js';

import { sap as drawSap, amber as drawAmber } from './items.js';
const PI = Math.PI;
// Figurantes de las escenas: una malla con su pequeña vida, sin choques ni trato.
class Actor { constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0, sc: 1, tint: null }, o); } update(g, dt) { if (this.tick) this.tick(g, dt, this); } draw(g) { if (!(this.wait > 0)) this.fn(g, this); } }
const GREY = [0.5, 0.5, 0.53, 1];
const acornDraw = (g, a) => { const H = g.G.hero, m = g.mats, M = M4.trs(a.x, a.y + Math.abs(a.rz) * 0.2, a.z, a.yaw, a.rx, a.rz, a.sc), o = a.tint ? { tint: a.tint } : null; g.r.draw(H.body, m.acorn, M, o); g.r.draw(H.cap, m.cap, M4.mul(M, M4.trs(0, 0.8, 0)), o); g.shadow(a.x, a.z, 0.62 * a.sc, a.gy); };
// Las hermanas: cada cáscara hueca tuvo nombre y un plan.
const SIS = {
  claro1: ['Brezo', 'Quería ser sombra para los caracoles.'],
  claro2: ['Lila', 'Contaba las hormigas desde la rama.| Nunca le salía la misma cuenta.'],
  arroyo1: ['Tomillo', 'Le daba miedo el arrendajo.| Al final no fue él.'],
  arroyo2: ['Mirra', 'Se soltó antes de tiempo para ver el arroyo ~de cerca~.'],
  arroyo3: ['Roncha', 'Era la más gorda.| Decía que iba a ser *viga*.'],
  tocon1: ['Nuez', 'Se reían de su nombre.| Ella también.'],
  tocon2: ['Cardo', 'Rodó hasta aquí ella sola.| Siempre fue *la valiente*.'],
  hondonada1: ['Jara', 'Se tiró cuesta abajo *por gusto*.| Llegó la primera a todas partes.'],
  hondonada2: ['Retama', 'Se escondió detrás de un tronco.| Era buenísima escondiéndose.'],
  helechal1: ['Malva', 'Quería ver el bosque desde arriba.| Lo vio.'],
  charca1: ['Junco', 'Aprendió a flotar antes que a rodar.| No le sirvió de mucho.'],
  madriguera1: ['Trufa', 'Decía que debajo de la tierra se oye ~crecer~.'],
}, SISTERS = 12;
const RINGS2 = {
  hondonada1: ['Un surco viejo, liso de tanto usarlo.| Por aquí bajaban rodando las bellotas *antes de que hubiese gorgojos*.'],
  helechal1: ['Un hilo de araña, tenso como una cuerda.| Sube hasta donde no llega una hoja.', 'Algo con alas *sí* llegaría.'],
  charca1: ['Marcas de agua en la piedra, una encima de otra.| La charca ha estado ~más alta~.'],
  madriguera1: ['Arañazos en la pared.| Alguien cavó esto *hacia dentro*, con prisa.'],
  madriguera2: ['El agua está quieta y muy abajo.| Tiene que haber una llave.'],
};
const RINGS = {
  tocon3: ['Un anillo ancho, de año de lluvias.| Este tocón fue roble, y daba sombra a *medio bosque*.', 'De una de sus bellotas salió la Encina.'],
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
function shot(g, kind, look) {
  const C = g.conv, p = g.player, n = C.n, ax = C.ax, az = C.az, px = az * C.side, pz = -ax * C.side, hf = n.headF || 0, hx = n.x + Math.sin(n.yaw) * hf, hz = n.z + Math.cos(n.yaw) * hf, hy = n.y + (n.hy || 1) - 0.3, mx = (p.x + hx) / 2, mz = (p.z + hz) / 2;
  if (kind === C.last && !look) return; C.last = kind; let e, t;   // el encuadre deja a los dos por encima de la caja de texto
  if (kind === 'look' && look) { e = look.e; t = look.t; }
  else if (kind === 'two') { e = [mx + px * 4.0 - ax * 0.5, p.y + 1.15, mz + pz * 4.0 - az * 0.5]; t = [mx, p.y + 0.38, mz]; }
  else if (kind === 'close') { e = [hx - ax * 1.35 + px * 1.75, hy + 0.2, hz - az * 1.35 + pz * 1.75]; t = [hx, hy - 0.42, hz]; }
  else if (kind === 'hero') { e = [hx + ax * 0.2 + px * 1.9, p.y + 1.1, hz + az * 0.2 + pz * 1.9]; t = [p.x, p.y + 0.22, p.z]; }
  else { e = [p.x - ax * 2.3 + px * 1.25, p.y + 1.55, p.z - az * 2.3 + pz * 1.25]; t = [hx, hy - 0.5, hz]; }
  g.cam.cine = { e: fit(g, e, t), t };
}
function* convStart(g, n) {
  const p = g.player, cam = g.cam, dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || 1, ax = dx / d, az = dz / d, mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2;
  p.frozen = true; p.lock = null; g.ui.barsT = 0.55; g.ui.hudT = 0;
  const side = ((cam.eye[0] - mx) * az + (cam.eye[2] - mz) * -ax) >= 0 ? 1 : -1; g.conv = { n, ax, az, side, back: { e: cam.eye.slice(), t: cam.target.slice() }, last: 'two' };
  const y0 = p.yaw, y1 = Math.atan2(dx, dz); let dd = (y1 - y0) % TAU; if (dd > PI) dd -= TAU; if (dd < -PI) dd += TAU;
  const hx = n.x - ax * (n.headF || 0), hz = n.z - az * (n.headF || 0), cx = (p.x + hx) / 2, cz = (p.z + hz) / 2, px = az * side, pz = -ax * side;
  const need = (n.headF || 0) + 1.75, bx = p.x, bz = p.z, back = Math.max(0, need - d); if (back > 0.05) g.sfx('hop');
  g.run(tween(g, 0.3, (k, l) => { p.yaw = y0 + dd * k; if (back > 0.05) { p.x = bx - ax * back * k; p.z = bz - az * back * k; p.y = g.world.hAt(p.x, p.z) + Math.sin(l * PI) * 0.22; } }));
  yield* cineTo(g, [cx + px * 4.0 - ax * 0.5, p.y + 1.15, cz + pz * 4.0 - az * 0.5], [cx, p.y + 0.38, cz], 0.55);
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
};
// Ninguna cámara de escena se mete en una pared: se mira cuánto tramo hay despejado entre lo que
// se enseña y el ojo, y el ojo se acerca hasta quedar en lo libre.
function clearK(g, t, e) {
  const w = g.world, dx = e[0] - t[0], dy = e[1] - t[1], dz = e[2] - t[2], L = Math.hypot(dx, dy, dz) || 1, n = Math.ceil(L / 0.2);
  for (let k = 3; k <= n; k++) {
    const u = k / n, x = t[0] + dx * u, y = t[1] + dy * u, z = t[2] + dz * u;
    if (w.isWall(x, z) || w.hAt(x, z) > y - 0.35 || w.solids.some((q) => !q.off && !q.ent && Math.hypot(q.x - x, q.z - z) < q.r + 0.35 && y < 9)) return Math.max(0, (k - 3) / n);
  }
  return 1;
}
export function fit(g, e, t) { const k = clearK(g, t, e); return k >= 1 ? e : [t[0] + (e[0] - t[0]) * k, t[1] + (e[1] - t[1]) * k + (1 - k) * 0.5, t[2] + (e[2] - t[2]) * k]; }
// De varios ojos posibles, el primero que esté despejado; si ninguno, el que más aire tenga.
function bestEye(g, t, list) { let b = list[0], bk = -1; for (const e of list) { const k = clearK(g, t, e) * Math.hypot(e[0] - t[0], e[2] - t[2]); if (clearK(g, t, e) >= 1) return e; if (k > bk) { bk = k; b = e; } } return fit(g, b, t); }
const cine = (g, e, t) => { g.cam.cine = { e: fit(g, e, t), t: t.slice() }; };
function* cineTo(g, e, t, dur) { e = fit(g, e, t); const c = g.cam.cine || { e: g.cam.eye.slice(), t: g.cam.target.slice() }, e0 = c.e.slice(), t0 = c.t.slice(); g.cam.cine = c; yield* tween(g, dur, (k) => { for (let i = 0; i < 3; i++) { c.e[i] = lerp(e0[i], e[i], k); c.t[i] = lerp(t0[i], t[i], k); } }); }

export class Story {
  // ------------------------------------------------------------ arranque
  // El prólogo, en seis láminas: la Encina, el arrendajo, el brote, los gorgojos, el cielo vacío, el Tocón y la última.
  *prologue(g) {
    const p = g.player, ui = g.ui, f = g.save.flags, env = g.r.env, W = () => g.world;
    const cap = (t) => { ui.plate = { text: t, t: 0 }; };
    const cut = function* (fn) { ui.plate = null; yield* tween(g, 0.45, (k) => { ui.black = k; }); fn(); yield 0.2; yield* tween(g, 0.6, (k) => { ui.black = 1 - k; }); };
    const st = this, side = function* (it) { for (;;) { if (!st.proOn) return; const r = it.next(); if (r.done) return; yield r.value; } };
    const spots = [[19.5, 30.5], [22.2, 28.4], [27.6, 29.2], [29.8, 32.4], [17.4, 33.2], [25.4, 31.4], [21, 33.4]], acs = [];
    const acorn = (k, o) => g.spawn(new Actor(Object.assign({ x: spots[k][0], z: spots[k][1], gy: W().hAt(spots[k][0], spots[k][1]), yaw: k * 1.7, sc: 0.86 + (k % 3) * 0.07, fn: acornDraw }, o)));
    let leaves = true; g.run((function* () { while (leaves && st.proOn) { if (Math.random() < 0.5) g.fx.add('leaf', { x: 10 + Math.random() * 28, y: 9 + Math.random() * 4, z: 22 + Math.random() * 18, vx: 0.6 + Math.random(), vy: -1.2, vz: (Math.random() - 0.5), grav: 0.5, drag: 0.4, size: 0.13 + Math.random() * 0.08, life: 6, r: 0.92, g: 0.5 + Math.random() * 0.2, b: 0.16, spin: 3 }); yield; } })());
    // I · cada otoño
    g.audio.play(SONGS.cuento, 0.8); cine(g, [24, 2.0, 21.5], [24, 11.5, 38.4]); yield 0.4;
    for (let k = 0; k < spots.length; k++) acs[k] = acorn(k, { y: 14 + k * 0.6, vy: 0, wait: 2.1 + k * 0.42, land: 0, tick(g2, dt, a) {
      if (a.held || a.done) return; if (a.wait > 0) { a.wait -= dt; return; }
      if (a.land < 3) { a.vy -= 26 * dt; a.y += a.vy * dt; a.rx += dt * 6; if (a.y < a.gy) { a.y = a.gy; a.vy = -a.vy * 0.36; a.land++; a.sq = 1; if (a.land === 1) { g2.sfx('hop'); g2.fx.burst('soft', a.x, a.gy + 0.1, a.z, 5, { speed: 1.6, up: 0.6, col: [0.8, 0.76, 0.6], size: 0.2, life: 0.4, grav: 0 }); } } }
      else { a.y = a.gy; a.rx = damp(a.rx, Math.round(a.rx / TAU) * TAU, 9, dt); }
    } });
    yield* tween(g, 1.3, (k) => { ui.black = 1 - k; }); cap('Cada otoño, la *Encina* suelta sus bellotas.');
    yield* cineTo(g, [24, 4.0, 20.5], [24, 2.0, 32], 6.2); yield 1.2;
    // II · el arrendajo
    const ground = W().hAt(27, 29); let jay = null;
    yield* cut(() => { cine(g, [33.5, 3.0, 20.5], [26.5, 4.8, 27.5]); jay = g.spawn(new Jay(6, 17, 14)); jay.shadowY = ground; });
    cap('Y cada otoño, el *arrendajo* las entierra lejos, una a una.'); g.sfx('jay');
    { const A = acs[2], lx = A.x - 1.8, lz = A.z - 2.4, x0 = jay.x, y0 = jay.y, z0 = jay.z; jay.yaw = Math.atan2(lx - x0, lz - z0);
      yield* tween(g, 2.3, (k, l) => { jay.x = lerp(x0, lx, k); jay.z = lerp(z0, lz, k); jay.y = lerp(y0, ground, k * k * (3 - 2 * k)) + Math.sin(l * PI) * 1.5; jay.pitch = -0.3 * (1 - l); jay.perch = smooth(0.82, 1, l); });
      jay.y = ground; g.sfx('land'); g.cam.shake = 0.12; jay.yaw = Math.atan2(A.x - jay.x, A.z - jay.z); yield 0.7;
      yield* tween(g, 0.3, (k) => { jay.pitch = 0.7 * k; }); A.held = true; g.sfx('hollow');
      const carry = () => { const pt = jay.pitch + 0.5 * (1 - jay.perch), d = 2.3 - pt * 0.5, h = 4.5 - pt * 3.4; A.x = jay.x + Math.sin(jay.yaw) * d; A.z = jay.z + Math.cos(jay.yaw) * d; A.y = jay.y + h; A.gy = ground; A.rx = 0; };
      yield* tween(g, 0.35, (k) => { jay.pitch = 0.7 * (1 - k); carry(); }); let t = 0; while (t < 0.6) { t += g.dt; carry(); yield; }
      const x1 = jay.x, z1 = jay.z; g.sfx('wind'); jay.yaw = -PI / 2 - 0.2;
      yield* tween(g, 2.4, (k, l) => { jay.perch = 1 - smooth(0, 0.18, l); jay.x = lerp(x1, -14, l * l); jay.z = lerp(z1, z1 - 6, l); jay.y = ground + 20 * l * l + Math.sin(l * PI) * 2; jay.pitch = -0.35 * smooth(0, 0.4, l); carry(); g.cam.cine.t = [lerp(26.5, 19, k), lerp(4.8, 10, k), 27.5]; });
      A.dead = true; jay.dead = true; }
    // el brote
    let sp = null;
    yield* cut(() => { const x = 15.5, z = 24, y = W().hAt(x, z); sp = g.spawn(new Sprout(x, y, z)); cine(g, [x + 2.6, y + 1.2, z - 3], [x, y + 0.9, z]); });
    cap('Así es como *camina* un bosque.'); g.sfx('grow');
    { const e0 = g.cam.cine.e.slice(); yield* tween(g, 3.6, (k, l) => { sp.grow = smooth(0, 1, l * 1.15); g.cam.cine.e = [e0[0] - k * 0.5, e0[1] + k * 0.7, e0[2] - k * 0.6]; }); } yield 1.0;
    // III · los gorgojos
    const g0 = env.grade.slice(), fog0 = env.fogC.slice(), ws = [];
    yield* cut(() => { sp.dead = true; cine(g, [24, 5.2, 21.2], [24, 2.0, 30.4]); env.grade = [0.84, 0.88, 0.98]; env.fogC = [0.3, 0.42, 0.42]; env.vig = 0.95;
      for (const k of [0, 1, 3, 5]) { const A = acs[k], wv = new Weevil({ x: A.x + (k % 2 ? 5 : -5), y: A.gy, z: 19 - k * 0.5 }, g, false); ws.push(g.spawn(new Actor({ w: wv, A, fn: (g2, a) => a.w.draw(g2), tick(g2, dt, a) { const w = a.w, tx = a.A.x + 0.2, tz = a.A.z - 1.25, dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); w.t = (w.t || 0) + dt; if (d > 0.12 && !a.there) { w.yaw = Math.atan2(dx, dz); w.x += dx / d * 2.6 * dt; w.z += dz / d * 2.6 * dt; w.walkT += dt * 10; w.y = g2.world.hAt(w.x, w.z); } else { a.there = true; w.yaw = Math.atan2(a.A.x - w.x, a.A.z - w.z); if (a.drill) w.walkT += dt * 22; } } }))); } });
    g.audio.play(SONGS.tocon, 0.8); cap('Pero este año llegaron antes los *gorgojos*.');
    g.run(side(cineTo(g, [24.8, 3.5, 24.2], [24, 2.0, 30.8], 9))); { let t = 0; while (t < 5 && !ws.every((a) => a.there)) { t += g.dt; yield; } } yield 0.5;
    cap('Les hacen un agujerito, *redondo y fino*, y se las beben por dentro.');
    for (const a of ws) { a.drill = true; const A = a.A; yield* tween(g, 0.75, (k, l) => { A.rz = Math.sin(l * 40) * 0.07; }); g.sfx('hollow'); A.tint = GREY; A.done = true; g.fx.burst('soft', A.x, A.gy + 0.5, A.z, 6, { speed: 1.4, up: 1, col: [0.7, 0.66, 0.6], size: 0.18, life: 0.5, grav: 0 }); a.drill = false; g.run(side(tween(g, 0.6, (k, l) => { A.rz = 1.38 * (1 - Math.pow(1 - l, 2)) * (A.x > 24 ? -1 : 1) + Math.sin(l * 9) * 0.1 * (1 - l); }))); yield 0.3; }
    yield 1.6;
    // IV · el cielo vacío
    yield* cut(() => { for (const a of ws) a.dead = true; for (const A of acs) if (!A.dead) { A.wait = 0; A.done = true; A.y = A.gy; A.rx = 0; A.tint = GREY; A.rz = A.x > 24 ? -1.38 : 1.38; } cine(g, [24, 11.5, 23.6], [24, 2.0, 31.4]); jay = g.spawn(new Jay(-12, 17, 32.5)); jay.yaw = PI / 2; jay.shadowY = ground; });
    cap('El arrendajo no entierra *sonajeros*. Este otoño no ha bajado.'); g.sfx('jay'); g.sfx('wind');
    yield* tween(g, 4.4, (k, l) => { jay.x = lerp(-12, 62, l); g.cam.cine.e = [24, 11.5 - k * 2.5, 23.6 - k * 1.2]; }); jay.dead = true; yield 1.2;
    // V · el Tocón
    yield* cut(() => { leaves = false; g.loadZone('tocon', 'south'); delete f.v_tocon; p.hidden = true; ui.barsT = 1; ui.bars = 1; cine(g, [49, 5.4, 37], [43, 4.6, 21]); });
    cap('En el *Tocón Hueco*, al norte, duerme la madre de todos ellos.'); g.sfx('roar');
    yield* cineTo(g, [46.4, 4.3, 30], [43, 4.4, 21], 5.2); yield 0.6;
    // VI · la última
    yield* cut(() => { g.loadZone('claro', 'start'); p.hidden = false; p.place(24, 35, PI * 0.8, g); p.frozen = true; p.pose = 'lie'; ui.barsT = 1; ui.bars = 1; env.vig = 0.8;
      for (const k of [0, 1, 3, 5, 6]) this.proAcs.push(acorn(k, { y: W().hAt(spots[k][0], spots[k][1]), tint: GREY, rz: spots[k][0] > 24 ? -1.38 : 1.38 })); cine(g, [24, 7.5, 26.5], [24, 1.9, 34.5]); });
    g.audio.play(null, 0.8); cap('Sólo queda *una* bellota llena.');
    yield* cineTo(g, [23.4, 4.6, 29.4], [24, 1.9, 35], 4.6); yield 1.0; ui.plate = null; yield 0.4;
  }
  *intro(g) {
    const p = g.player, ui = g.ui, f = g.save.flags; g.loadZone('claro', 'start'); p.place(24, 35, PI * 0.8, g); p.frozen = true; p.pose = 'lie'; ui.hudT = 0; ui.black = 1; ui.barsT = 1; ui.bars = 1; g.audio.play(null); this.proAcs = []; p.hidden = true;
    let skipped = !!window.__botSkip;
    if (!skipped) {
      ui.skipHint = 1; this.proOn = true; const it = this.prologue(g); let wait = 0;
      for (;;) { if (g.input.hit('start')) { skipped = true; break; } if (wait > 0) { wait -= g.dt; yield; continue; } const r = it.next(); if (r.done) break; if (typeof r.value === 'number') wait = r.value; else yield; }
      ui.skipHint = 0; this.proOn = false;
    }
    if (skipped) {
      g.sfx('next'); ui.plate = null; g.r.env.vig = 0.5; { const b0 = ui.black; yield* tween(g, 0.35, (k) => { ui.black = lerp(b0, 1, k); }); }
      g.loadZone('claro', 'start'); delete f.v_tocon; p.hidden = false; p.pose = null; p.frozen = true; p.place(24, 30.5, PI, g); g.cam.yaw = PI; g.cam.cine = null; g.cam.snap(p, g.world.def.cam); ui.barsT = 0;
      g.audio.play(SONGS.claro); yield* tween(g, 0.8, (k) => { ui.black = 1 - k; });
      ui.hudT = 1; p.frozen = false; f.intro = 1; ui.showZone(g.world.def.name); g.saveGame();
      yield 1.2; ui.toast = { t: 0, w: 700, items: [['W A S D', 'Mover'], ['Espacio', 'Saltar'], ['K', 'Rodar'], ['Q E', 'Cámara']] }; return;
    }
    g.audio.play(SONGS.claro);

    yield* cineTo(g, [22.5, 3.3, 30.4], [24, 1.9, 35], 2.4);
    yield 0.5; g.sfx('hollow');
    yield* tween(g, 0.5, (k, l) => { p.yaw = PI * 0.8 + Math.sin(l * 20) * 0.15 * (1 - l); });
    yield 0.4; p.pose = 'wake'; p.poseT = 0; g.sfx('hop');
    yield* tween(g, 0.9, (k) => { p.poseT = k; });
    p.pose = null; p.yaw = PI; g.sfx('land'); p.squash = 1;
    for (const a of this.proAcs) a.dead = true; g.r.env.vig = 0.5; yield 0.45; p.pose = 'surprise'; p.poseAt = g.time; yield 0.7; p.pose = null;
    // sale de entre las raíces a saltitos mientras la cámara lo rodea hasta quedarse a su espalda
    { const c = g.cam, zc = g.world.def.cam, z0 = p.z, z1 = 30.5, y0 = p.y, a0 = Math.atan2(c.cine.e[0] - p.x, c.cine.e[2] - p.z), r0 = Math.hypot(c.cine.e[0] - p.x, c.cine.e[2] - p.z), h0 = c.cine.e[1] - p.y, r1 = zc.dist * Math.cos(zc.pitch), h1 = 0.95 + zc.dist * Math.sin(zc.pitch); let hop = -1;
      yield* tween(g, 2.1, (k, l) => { const n = Math.floor(l * 4); if (n !== hop && n < 4) { hop = n; g.sfx('hop'); if (n) p.squash = 0.6; } p.z = lerp(z0, z1, l); p.y = g.world.hAt(p.x, p.z) + Math.abs(Math.sin(l * PI * 4)) * 0.42; const a = lerp(a0, 0, k), r = lerp(r0, r1, k), h = lerp(h0, h1, k); c.cine.e = [p.x + Math.sin(a) * r, p.y * 0 + y0 + h, p.z + Math.cos(a) * r]; c.cine.t = [p.x, y0 + lerp(0.6, 0.95, k), p.z]; });
      p.y = g.world.hAt(p.x, p.z); g.sfx('land'); p.squash = 1; c.yaw = PI; c.snap(p, zc); }
    yield 0.25;
    g.cam.yaw = PI; g.cam.cine = null; ui.barsT = 0; ui.hudT = 1; p.frozen = false; g.save.flags.intro = 1; ui.showZone(g.world.def.name); g.saveGame();
    yield 1.2; ui.toast = { t: 0, w: 700, items: [['W A S D', 'Mover'], ['Espacio', 'Saltar'], ['K', 'Rodar'], ['Q E', 'Cámara']] };
  }
  // ------------------------------------------------------------ vecinos
  talk(g, npc) { const t = npc.type; g.run(t === 'snail' ? this.snail(g, npc) : t === 'toad' ? this.toad(g, npc) : (t === 'ovillo' || t === 'vilano' || t === 'urraca') ? this[t](g, npc) : this.shroom(g, npc)); }
  // Aprender algo: la misma fanfarria que un objeto, con su emblema, y el aviso de teclas.
  *learn(g, kind, title, sub, keys) { yield* this.give(g, kind, title, sub); g.ui.toast = { t: 0, items: keys }; g.saveGame(); }
  *ovillo(g, n) {
    const f = g.save.flags, N = 'Tío Ovillo', o = { voice: 'talkLow', cps: 34, accent: '#6a5a9a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.ball) {
      yield* L('^¡Alto ahí, gorgojo!^| …Ah.| Una bellota.| Perdona, hija: ya no me fío ni de mi sombra.', { shot: 'two', emote: 'hop', react: 'surprise' });
      yield* L('Me llaman *Tío Ovillo*.| Yo enseñé a rodar a media Hondonada.', { shot: 'close', emote: 'laugh', react: 'nod' });
      yield* L('Mis sobrinos se han echado a perder.| Ruedan con los gorgojos, por las sobras.| Y a esos *no los corta ninguna hoja*.', { shot: 'npc', emote: 'sad', react: 'sad' });
      yield* L('Pero tú eres ~redonda~, y eso no se desperdicia.| Mira: te encoges, te sueltas… y que la cuesta haga el resto.', { shot: 'two', emote: 'curl', react: 'look' });
      yield 1.2; yield* this.learn(g, 'ball', 'Rodar en bola', 'Mantén K y suelta', [['K (mantener)', 'Girar'], ['J', 'Apretar más'], ['Soltar K', 'Salir rodando']]);
      yield* L('Y si no hay cuesta, te la inventas.| Te encoges y giras sobre ti misma, sin moverte del sitio.| Aprietas, aprietas… y cuando te sueltas, *sales disparada*.', { shot: 'two', emote: 'curl', react: 'surprise' });
      yield* L('Con carrerilla no hay *tronco podrido* que aguante.| Ni sobrino mío que no acabe ~panza arriba~.', { shot: 'close', emote: 'laugh', react: 'brave' });
      yield* L('Al fondo de la Hondonada la tierra guarda algo que llora ámbar.| Cuesta abajo y sin frenos, hija.', { shot: 'npc', emote: 'lean', react: 'nod' });
    } else if (!f.chest_hondonada_c) yield* L('El tronco del último repecho no se aparta solo.| *Carrerilla*, hija.| Carrerilla.', { shot: 'npc', emote: 'curl', react: 'nod' });
    else if (!f.glide) yield* L('En el Claro, hacia el *este*, hay un tronco que lleva podrido desde antes que yo.| Ya sabes qué hacer con los troncos.', { shot: 'two', emote: 'lean', react: 'think' });
    else yield* L('Ruedas mejor que yo a tu edad.| Y eso que yo a tu edad ya era ~viejo~.', { shot: 'close', emote: 'laugh', react: 'brave' });
    yield* convEnd(g); g.saveGame();
  }
  *vilano(g, n) {
    const f = g.save.flags, N = 'Vilano', o = { voice: 'talkHigh', cps: 26, accent: '#7a8a5a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.glide) {
      yield* L('…¿Me ves?| Casi nadie me ve.| Soy *Vilano*.| Estoy ~de paso~.', { shot: 'two', emote: 'rise', react: 'surprise' });
      yield* L('Llevo tres otoños de paso.| El viento me iba a llevar lejos y luego… se le olvidó.', { shot: 'close', emote: 'sad', react: 'sad' });
      yield* L('Tú llevas una hoja.| Las hojas saben *caer despacio*.| Es lo único que saben, pero lo saben muy bien.', { shot: 'npc', emote: 'lean', react: 'look' });
      yield* L('Salta.| Y en lo alto no la sueltes: ~ábrela~.| El aire hace el resto.| Siempre lo hace.', { shot: 'two', emote: 'twirl', react: 'look' });
      yield 0.4; yield* this.learn(g, 'glide', 'Planear', 'Mantén Espacio en el aire', [['Espacio (mantener)', 'Planear']]);
      yield* L('Donde veas el aire subir en espiral hay un ~soplillo~.| Planea encima y te lleva arriba.', { shot: 'close', emote: 'rise', react: 'nod' });
      yield* L('En la mesa más alta del Helechal hay algo que llora ámbar.| Yo nunca llego.| Siempre me quedo a media altura.', { shot: 'npc', emote: 'sad', react: 'brave' });
    } else if (!f.chest_helechal_c) yield* L('De mesa en mesa, y en cada soplillo, *arriba*.| Si llegas, mira lejos por mí.', { shot: 'npc', emote: 'twirl', react: 'nod' });
    else if (!f.gust) yield* L('En la Charca hay una isla que el agua no alcanza.| Una hoja abierta y un soplillo, sí.', { shot: 'two', emote: 'lean', react: 'think' });
    else yield* L('Hoy sopla del sur.| A lo mejor es hoy.| …No.| Mañana.', { shot: 'close', emote: 'rise', react: 'nod' });
    yield* convEnd(g); g.saveGame();
  }
  *urraca(g, n) {
    const f = g.save.flags, N = 'Doña Brillos', o = { voice: 'talkHigh', cps: 48, accent: '#2a4a8a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x)), have = f.pines || 0;
    yield* convStart(g, n);
    if (!f.metUrraca) {
      f.metUrraca = 1; yield* L('^¡Quieta!^| …No.| No brillas.| Lástima.', { shot: 'two', emote: 'tilt', react: 'surprise' });
      yield* L('Soy *Doña Brillos*.| Colecciono cosas que brillan.| Es una afición, no un ~problema~.', { shot: 'close', emote: 'flap', react: 'nod' });
      yield* L('Mi primo el azul entierra bellotas y luego no se acuerda.| Yo no entierro nada: yo *ordeno*.', { shot: 'npc', emote: 'peck', react: 'think' });
      yield* L(`Hay *piñones dorados* caídos por todo el bosque.| ${PINES}, los tengo contados.| Tráemelos y te doy cosas que tengo repetidas.`, { shot: 'two', emote: 'lean', react: 'brave' });
    }
    const R = [[4, 'scarf1'], [8, 'heart1'], [12, 'scarf2'], [16, 'heart2'], [PINES, 'cap']]; let got = false;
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
  *trapScene(g) { const p = g.player; p.frozen = true; g.ui.barsT = 1; cine(g, [p.x + 3, p.y + 2.4, p.z - 5], [p.x, p.y + 0.6, p.z + 4]); p.yaw = 0; p.pose = 'surprise'; p.poseAt = g.time; yield 1.1; p.yaw = PI; p.pose = 'brave'; p.poseAt = g.time; g.ui.banner = { title: 'El Nido', sub: 'No sale nadie', t: 0, d: 2.2 }; yield 0.9; p.pose = null; g.cam.cine = null; g.ui.barsT = 0; p.frozen = false; }
  trap(g) { g.run(this.trapScene(g)); }
  lock(g, e) {
    g.run((function* (st) {
      const p = g.player, f = g.save.flags; p.frozen = true;
      if (f.tkey) { f.tkey = 0; e.dead = true; g.sfx('click'); g.sfx('open'); g.fx.burst('spark', e.x, e.y + 1.5, e.z - 0.7, 16, { speed: 3.5, up: 3, col: [[1, 0.8, 0.3], [1, 1, 0.85]], size: 0.2, life: 0.6, grav: 5 }); yield 0.3; p.frozen = false; st.openGate(g, e.n); }
      else { yield* say(g, null, '', 'Un candado de resina, duro como el invierno.| Hace falta *una llave*.'); p.frozen = false; }
    })(this));
  }
  *snail(g, n) {
    const f = g.save.flags, N = 'Doña Calma', o = { voice: 'talkLow', cps: 30, accent: '#4c7a12' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metSnail) {
      f.metSnail = 1;
      yield* L('Vaya.| Una que se *mueve*.', { shot: 'two', emote: 'lean', react: 'surprise' });
      yield* L('Eres la última, ¿lo sabías?| Las demás suenan a ~hueco~.', { shot: 'close', emote: 'sad', react: 'sad' });
      yield* L('*Gorgojos.*| Les hacen un agujerito, redondo y fino, y se las beben por dentro.', { shot: 'npc', emote: 'lean', react: 'surprise' });
      yield* L('Y el arrendajo no entierra *sonajeros*.| Por eso ya no baja.', { shot: 'hero', emote: 'up', react: 'look' });
      yield* L('Si quieres que te planten, alguien tendrá que subir al *Tocón Hueco* a discutirlo con la madre de todos ellos.', { shot: 'two', emote: 'nod', react: 'think' });
      const lp = g.ents.find((e) => e.prompt === 'Coger');
      yield* L('Con algo afilado, a poder ser.| En la raíz alta del *oeste* queda una hoja que no ha querido caerse en todo el invierno.', lp ? { shot: 'look', look: { e: [lp.x + 4.2, lp.y + 1.1, lp.z + 4.6], t: [lp.x, lp.y + 1.7, lp.z] }, emote: 'point', react: 'nod' } : { shot: 'npc', emote: 'point', react: 'nod' });
      yield* L('Cabezota.| Os vais a ~entender~.', { shot: 'close', emote: 'laugh', react: 'brave' });
    } else if (!f.leaf) yield* L('La raíz alta, al *oeste*.| Hay una rampa. Yo tardaría una semana; tú, un momento.', { shot: 'npc', emote: 'point', react: 'nod' });
    else if (!f.snailLeaf) { f.snailLeaf = 1; yield* L('*La Marcescente.*| Así llaman a la hoja que se seca y no se suelta.', { shot: 'close', emote: 'lean', react: 'brave' }); yield* L('Las zarzas del norte ya no deberían darte guerra.| Y si un gorgojo embiste, métete *bajo el sombrero*.', { shot: 'two', emote: 'nod', react: 'nod' }); }
    else if (f.samara && !f.snailJay) { f.snailJay = 1; yield* L('El arrendajo no es malo.| Es *olvidadizo*.', { shot: 'close', emote: 'up', react: 'look' }); yield* L('Entierra mil bellotas y se acuerda de cien.| De las que olvida sale el bosque.', { shot: 'two', emote: 'nod', react: 'think' }); yield* L('Así que ya sabes.| Que te entierre, y que ~se le olvide~.', { shot: 'close', emote: 'laugh', react: 'brave' }); }
    else if (!f.ball) yield* L('Antes que al norte, ve al *oeste*.| En la Hondonada vive el Tío Ovillo.| Dile que vas de mi parte; tardará en acordarse.', { shot: 'npc', emote: 'point', react: 'nod' });
    else if (!f.sealOpen) yield* L('Tierra, aire y oscuro.| Tres lágrimas.| Si te pierdes, pregúntale a la *Encina*: ella no se mueve, pero se entera de todo.', { shot: 'two', emote: 'nod', react: 'think' });
    else if (!f.bossDead) yield* L('Norte.| Arroyo.| Tocón.| No tiene pérdida, y eso que yo me pierdo ~despacio~.', { shot: 'npc', emote: 'laugh', react: 'nod' });
    yield* convEnd(g);
  }
  *shroom(g, n) {
    const f = g.save.flags, N = 'Níscalo', s = g.save, o = { voice: 'talkHigh', cps: 58, accent: '#c2500e' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metShroom) { f.metShroom = 1; yield* L('^¡Rocío!^| ¡Compro rocío fresco, del de *esta mañana*!', { shot: 'two', emote: 'hop', react: 'surprise' }); }
    else if (f.shopHeart && !f.shroomTale) { f.shroomTale = 1; yield* L('Crecí encima de una de tus hermanas, ¿sabes?', { shot: 'close', emote: 'lean', react: 'surprise' }); yield* L('No se lo tengas en cuenta al hambre.| De algo hay que ~brotar~.', { shot: 'two', emote: 'no', react: 'sad' }); }
    yield* this.shop(g, L, [
      { k: 'shopHeart', name: 'Gota de Savia', price: 30, heart: true, after: 'Un placer.| El rocío no se fía, pero ~se disfruta~.' },
      { k: 'sharp', name: 'Piedra de afilar', price: 60, sub: 'La hoja corta más', after: 'Pásala despacio.| A ella le gusta que la mimen.' },
    ], 'Por un poco de rocío te doy algo que te hace más… ~tú~.', 'De algo hay que brotar.| Tú también, cuando te toque.');
    yield* convEnd(g); g.saveGame();
  }
  // La tienda: lo que quede por vender, con su precio en rocío.
  *shop(g, L, wares, pitch, empty) {
    const s = g.save, f = s.flags, n = g.conv.n, list = wares.filter((w) => !f[w.k]);
    if (!list.length) { yield* L(empty, { shot: 'npc', emote: 'laugh', react: 'nod' }); return; }
    const r = yield* L(pitch, { shot: 'close', emote: 'lean', react: 'think', choice: [...list.map((w) => `${w.name} · ${w.price}`), 'Luego'] }), w = list[r];
    if (!w) { yield* L('Aquí estaré.| ¡No me muevo mucho!', { shot: 'npc', emote: 'laugh', react: 'nod' }); return; }
    if (s.dew < w.price) { yield* L(`Te faltan *${w.price - s.dew}* gotas.| Siega la hierba alta: siempre guarda alguna.`, { shot: 'npc', emote: 'no', react: 'sad' }); return; }
    s.dew -= w.price; f[w.k] = 1; n.emote = 'hop'; n.emoteT = 0; g.sfx('dew');
    if (w.heart) { yield* this.give(g, 'heart', 'Gota de Savia', null); g.conv.last = null; }
    else { g.audio.jingle(JINGLES.small); g.sfx('shine'); g.ui.banner = { kind: 'item', title: w.name, sub: w.sub, t: 0, d: 3.2 }; g.player.pose = 'brave'; g.player.poseAt = g.time; yield 1.2; }
    yield* L(w.after, { shot: 'two', emote: 'laugh', react: 'brave' });
  }
  *toad(g, n) {
    const f = g.save.flags, N = 'Don Sapo', o = { voice: 'talkLow', cps: 36, accent: '#2f7a4a' }, L = (text, x) => say(g, n, N, text, Object.assign({}, o, x));
    yield* convStart(g, n);
    if (!f.metToad) {
      f.metToad = 1; yield* L('~Croa~.| Una bellota que nada.| Lo he visto *todo*.', { shot: 'two', emote: 'puff', react: 'surprise' });
      yield* L('Esta charca tiene una llave.| La gira quien quiere *subir*.', { shot: 'close', emote: 'lean', react: 'think', look: [47, 4, 37] });
      yield* L('Arriba, al norte, hay una madriguera.| Yo no entro.| Hay algo ahí dentro que ~rueda~.', { shot: 'npc', emote: 'no', react: 'sad' });
    }
    if (!f.gust) {
      yield* L('¿Has visto cómo se hincha uno?| Todo el aire dentro… y *fuera* de golpe.', { shot: 'two', emote: 'puff', react: 'look' });
      yield* L('Tú no tienes papada.| Tienes hoja.| Agárrala, aguanta… y ~suelta~.', { shot: 'close', emote: 'lean', react: 'think' });
      yield 0.4; yield* this.learn(g, 'gust', 'Vendaval', 'Mantén J y suelta', [['J (mantener)', 'Vendaval']]);
      yield* L('Eso arranca telarañas y hace girar molinillos.| Como el que cierra la madriguera del norte, mira tú qué casualidad.', { shot: 'npc', emote: 'laugh', react: 'brave' });
    } else if (f.bigDead && !f.toadThanks) { f.toadThanks = 1; yield* L('Ya no se oye rodar ahí arriba.| ^¡Croa!^| Invita la casa… es broma.', { shot: 'two', emote: 'laugh', react: 'brave' }); }
    yield* this.shop(g, L, [
      { k: 'feather', name: 'Pluma de arrendajo', price: 40, sub: 'Planeas más lejos', after: 'Se le cayó al azul ese.| Átatela a la hoja y verás.' },
      { k: 'wax', name: 'Cera de abeja', price: 50, sub: 'El sombrero perdona más', after: 'Encera bien el sombrero.| Lo que te tiren, ~resbala~.' },
      { k: 'shopHeart2', name: 'Gota de Savia', price: 45, heart: true, after: 'Savia de sauce.| Sabe a charca, pero alimenta.' },
    ], 'Tengo género.| Rocío por delante.', 'Lo he vendido todo.| Ahora sólo vendo ~opiniones~.');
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
        if (!f.sealHint) { f.sealHint = 1; yield* st.leafSays(g, [['Ámbar.| Lo lloró el tocón cuando lo partió el rayo.', 'sad'], ['Una lágrima rodó *cuesta abajo*, al oeste del Claro.| Otra se la subieron las arañas al helechal del este.', 'think'], ['Y la tercera se la tragó la charca, arroyo abajo.| Venga.| No me mires a mí, yo ~cuelgo~.', 'brave']]); }
        g.saveGame(); return;
      }
      g.ui.barsT = 1; p.pose = 'get';
      for (let k = 0; k < 3; k++) { g.sfx('shine'); g.sfx('click'); const x = st.sealGate.x + (k - 1) * 1.1; g.fx.burst('spark', x, st.sealGate.y + 1.7, st.sealGate.z + 0.5, 14, { speed: 2.4, up: 2, col: [[1, 0.8, 0.3], [1, 0.95, 0.6]], size: 0.24, life: 0.7, grav: 2 }); g.ring(x, st.sealGate.y + 0.1, st.sealGate.z + 0.6, 2, [1, 0.8, 0.3]); yield 0.45; }
      f.sealOpen = 1; e.dead = true; p.pose = null; g.ui.barsT = 0; p.frozen = false;
      yield* st.revealGate(g, st.sealGate, 0.1);
      yield* st.leafSays(g, [['Ahí lo tienes.| La casa de tu abuela.', 'look'], ['Entra tú primero.| Yo voy… ~contigo~, qué remedio.', 'brave']]);
    })(this));
  }
  openGate(g, n) {
    const id = g.world.def.id, f = g.save.flags; if (f[id + '_g' + n]) return; f[id + '_g' + n] = 1;
    const gate = g.ents.find((e) => e.id === n && e.set); if (gate) g.run(this.revealGate(g, gate, 0.7));
  }
  // El Gran Bicho Bola, portero de la Madriguera.
  *bigStart(g) {
    const p = g.player, b = this.big, ui = g.ui; p.frozen = true; p.lock = null; ui.barsT = 1; g.audio.play(null, 0.4);
    cine(g, [b.x + 3.5, b.y + 2.2, b.z + 8], [b.x, b.y + 1.2, b.z]); yield 0.5;
    yield* cineTo(g, [b.x + 2.2, b.y + 1.5, b.z + 5.2], [b.x, b.y + 1.0, b.z], 1.4);
    b.st = 'rest'; b.t = 0; b.jump = 1; g.sfx('bonk'); g.sfx('alert'); g.cam.shake = 0.3; yield 0.8;
    ui.banner = { title: 'El Gran Bicho Bola', sub: 'Portero de la Madriguera', t: 0, d: 3 }; g.audio.jingle(JINGLES.boss); yield 2.2;
    g.cam.cine = null; ui.barsT = 0; ui.boss = b; p.frozen = false; g.audio.play(SONGS.jefa, 0.3);
  }
  *bigEnd(g, b) {
    const p = g.player, f = g.save.flags, w = g.world; f.bigDead = 1; g.ui.boss = null; g.audio.play(null, 0.5); yield 1.2; while (p.frozen) yield;
    p.frozen = true; g.ui.barsT = 1; const x = 30, z = 8, y = w.hAt(x, z);
    cine(g, [x + 2.5, y + 2.6, z + 7], [x, y + 0.8, z]); yield 0.5;
    const ch = g.spawn(new Chest({ x, y, z }, g, 'madriguera_a', 'amber')); g.sfx('poof'); g.audio.jingle(JINGLES.secret); g.fx.burst('soft', x, y + 0.5, z, 16, { speed: 3, up: 2.5, col: [0.9, 0.85, 0.7], size: 0.4, life: 0.7, grav: 0, drag: 3 }); g.ring(x, y + 0.1, z, 5, [1, 0.85, 0.4]);
    yield 1.6; g.cam.cine = null; g.ui.barsT = 0; p.frozen = false; g.audio.play(SONGS[w.def.song], 1); g.saveGame();
  }
  // Una cáscara: la primera vez se la cuenta y se la nombra.
  husk(g, h) {
    g.run((function* () {
      const p = g.player, f = g.save.flags, S = SIS[h.hid], cam = g.cam; p.frozen = true; g.sfx('hollow'); p.pose = 'sad'; p.poseAt = g.time;
      if (S && !f['h_' + h.hid]) {
        g.ui.barsT = 0.55; const back = { e: cam.eye.slice(), t: cam.target.slice() }; let dx = p.x - h.x, dz = p.z - h.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        yield* cineTo(g, [h.x - dx * 1.3 - dz * 2.9, h.y + 1.05, h.z - dz * 1.3 + dx * 2.9], [(h.x + p.x) / 2, h.y + 0.25, (h.z + p.z) / 2], 0.6);
        yield* say(g, null, '', 'Suena a ~hueco~.');
        f['h_' + h.hid] = 1; f.husks = Object.keys(SIS).filter((q) => f['h_' + q]).length; g.ui.banner = { title: S[0], sub: `Hermana · ${f.husks} de ${SISTERS}`, t: 0, d: 3.4 }; g.audio.sting(JINGLES.sister); yield 0.7;
        yield* say(g, null, '', S[1]);
        if (f.husks === SISTERS) yield* say(g, null, '', 'Doce.| Ya están *todas contadas*.');
        yield* cineTo(g, back.e, back.t, 0.4); cam.cine = null; g.ui.barsT = 0; g.saveGame();
      } else yield* say(g, null, '', S ? `*${S[0]}.*| Suena a ~hueco~.` : 'Suena a ~hueco~.');
      p.pose = null; p.frozen = false;
    })());
  }
  // La Marcescente habla poco y a destiempo: plano corto de la bellota mirándose la hoja.
  *leafSays(g, lines) {
    const p = g.player, cam = g.cam; if (window.__botSkip || !g.save.flags.leaf) return; while (p.frozen || p.busy || cam.cine || p.state !== 'idle' || !p.onGround) yield;   // nunca corta un tajo, un salto ni una bola
    g.audio.sting(JINGLES.leafSays);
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
          if (!f.encina3) { f.encina3 = 1; yield* E('El tocón del norte fue mi madre.| No le tengas miedo a lo que quede de ella.'); yield* E('Lloró ámbar tres veces antes de callarse.| Una se la quedó *la tierra*, otra *el aire* y otra *lo oscuro*.| Sus raíces sólo se abren a sus lágrimas.', 'think'); }
          const next = !f.ball ? 'Empieza por la tierra.| Al *oeste*, en la Hondonada, vive quien enseña a rodar.' : !f.chest_hondonada_c ? 'La lágrima de la tierra está al fondo de la Hondonada.| Cuesta abajo.' : !f.glide ? 'Al *este* hay un tronco podrido que ya no aguanta una bola.| Detrás está el Helechal, y alguien que sabe caer despacio.' : !f.chest_helechal_c ? 'La lágrima del aire está en la mesa más alta del Helechal.' : !f.gust ? 'En la *Charca*, pasado el arroyo, hay una isla que el agua no alcanza.| Con la hoja abierta y un soplillo se llega.' : (f.ambers || 0) < 3 ? 'Lo oscuro es la Madriguera, al norte de la Charca.| Un molinillo le guarda la puerta.| Ya sabes soplar.' : !f.sealOpen ? 'Llevas las tres.| Las raíces del Tocón te esperan, al fondo del arroyo.' : !f.bossDead ? 'Dentro del Tocón, la savia de mi madre aún sube y baja.| Úsala.' : null;
          if (next) yield* E(next, 'nod'); if (f.husks) yield* E(f.husks >= SISTERS ? 'Las doce.| Ya puedo dejar de repetirlas por las noches.' : `Llevas contadas *${f.husks}*.| Gracias.`, 'nod'); }
        p.pose = null; yield* cineTo(g, back.e, back.t, 0.5); cam.cine = null; g.ui.barsT = 0;
      } else for (const t of RINGS[e.lid] || RINGS2[e.lid] || []) yield* say(g, null, '', t);
      p.frozen = false; g.saveGame();
    })());
  }
  // ------------------------------------------------------------ objetos
  // Se abre una puerta: corte a la puerta, un tiempo de espera, la raíz se recoge temblando
  // mientras la cámara se acerca, la musiquilla de «algo ha pasado» y corte de vuelta.
  *revealGate(g, gate, delay = 0.5) {
    const p = g.player, ui = g.ui, cam = g.cam; yield delay; while (p.frozen) yield;
    p.frozen = true; p.lock = null; ui.barsT = 1; yield 0.25;
    const sd = p.z >= gate.z ? 1 : -1, e0 = [gate.x + 0.9, gate.y + 2.3, gate.z + sd * 7.6], e1 = [gate.x + 0.45, gate.y + 1.35, gate.z + sd * 4.9];
    cine(g, e0, [gate.x, gate.y + 1.5, gate.z]); yield 0.55;
    gate.speed = 1.5; gate.set(g, true); const c = cam.cine;
    yield* tween(g, 1.7, (k) => { for (let i = 0; i < 3; i++) c.e[i] = lerp(e0[i], e1[i], k); cam.shake = Math.max(cam.shake, 0.1 * (1 - k)); });
    g.audio.jingle(JINGLES.secret); for (let k = 0; k < 16; k++) g.fx.add('spark', { x: gate.x + (Math.random() - 0.5) * 3.4, y: gate.y + 0.3 + Math.random() * 2.4, z: gate.z + (Math.random() - 0.5) * 0.6, vy: 0.8, size: 0.2 + Math.random() * 0.14, life: 1.1, r: 1, g: 0.88, b: 0.45, fadeIn: 0.25 });
    yield 1.5; cam.cine = null; ui.barsT = 0; p.frozen = false; gate.speed = 0; g.saveGame();
  }
  // La escena de conseguir algo: se agacha (anticipación), lo alza de un salto, destello,
  // sol de rayos girando, chispas que suben y la cámara acercándose durante la fanfarria.
  *give(g, kind, title, sub) {
    const p = g.player, s = g.save, ui = g.ui, cam = g.cam; let yaw = cam.cine ? Math.atan2(cam.eye[0] - p.x, cam.eye[2] - p.z) : cam.yaw + PI, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const back = cam.cine ? null : { e: cam.eye.slice(), t: cam.target.slice() };
    { const T0 = [p.x, p.y + 0.95, p.z]; let by = yaw, bk = -1; for (const d of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.36, -2.36, PI]) { const a = yaw + d, k = clearK(g, T0, [p.x + Math.sin(a) * 3.6, p.y + 1.05, p.z + Math.cos(a) * 3.6]); if (k > bk + 0.001) { bk = k; by = a; } if (k >= 1) break; } yaw = by; fx = Math.sin(yaw); fz = Math.cos(yaw); }
    p.yaw = yaw; ui.barsT = 1; p.pose = 'prep'; g.sfx('windup');
    yield* cineTo(g, [p.x + fx * 3.5, p.y + 1.05, p.z + fz * 3.5], [p.x, p.y + 0.95, p.z], 0.4);
    if (kind === 'heart') { s.maxHp += 2; s.hp = s.maxHp; ui.heartPulse = 1; } else if (kind === 'samara') s.flags.samara = 1; else if (kind === 'amber') s.flags.ambers = (s.flags.ambers || 0) + 1; else if (kind === 'ball' || kind === 'gust' || kind === 'glide') s.flags[kind] = 1; else if (kind === 'key') s.flags.tkey = 1;
    p.holdItem = ITEM[kind] || null; p.holdK = 0; p.pose = 'get'; p.rig.sq.v += 6; g.sfx('shine'); g.r.fadeC = [1, 0.97, 0.85]; g.r.fade = 0.55;
    const gy = p.y + (kind === 'leaf' ? 1.78 : 1.85), ox = kind === 'leaf' ? 0.44 : 0; g.itemGlow = { x: p.x + ox * Math.cos(yaw) - fx * 0.25, y: gy, z: p.z - ox * Math.sin(yaw) - fz * 0.25, k: 0 };
    g.fx.burst('spark', p.x, gy, p.z, 24, { speed: 4.5, up: 1.5, col: [[1, 0.9, 0.5], [1, 1, 0.85]], size: 0.3, life: 0.6, grav: 1.5, drag: 3 }); g.ring(p.x, p.y + 0.06, p.z, 5, [1, 0.85, 0.4]);
    const len = g.audio.jingle(kind === 'heart' ? JINGLES.heart : kind === 'leaf' ? JINGLES.leaf : JINGLES.item) || 2.5; ui.banner = { kind: 'item', title, sub, t: 0, d: len + 0.5 };
    const dur = len + 0.2, c = cam.cine, e0 = c.e.slice(), e1 = fit(g, [p.x + fx * 2.7, p.y + 0.8, p.z + fz * 2.7], [p.x, p.y + 0.95, p.z]); let t = 0;
    while (t < dur) {
      t += g.rawDt; const k = smooth(0, 1, clamp(t / dur, 0, 1)); g.r.fade = 0.55 * Math.max(0, 1 - t / 0.35);
      g.itemGlow.k = oback(clamp(t / 0.4, 0, 1)) * (1 - smooth(dur - 0.4, dur, t)); p.holdK = oback(clamp(t / 0.35, 0, 1));
      for (let i = 0; i < 3; i++) c.e[i] = lerp(e0[i], e1[i], k);
      if (Math.random() < g.rawDt * 16) { const a = Math.random() * TAU, d = 0.5 + Math.random() * 0.9; g.fx.add('spark', { x: p.x + Math.cos(a) * d, y: p.y + 0.2 + Math.random() * 0.6, z: p.z + Math.sin(a) * d, vy: 1.4 + Math.random(), size: 0.16 + Math.random() * 0.12, life: 1.1, r: 1, g: 0.86, b: 0.42, fadeIn: 0.2 }); }
      yield;
    }
    g.r.fade = 0; g.itemGlow = null; p.pose = null; p.holdItem = null;
    if (back) { yield* cineTo(g, back.e, back.t, 0.35); cam.cine = null; ui.barsT = 0; }
  }
  getLeaf(g, lp) {
    g.run((function* (st) {
      const p = g.player, ui = g.ui, cam = g.cam; p.frozen = true; ui.barsT = 1;
      const back = { e: cam.eye.slice(), t: cam.target.slice() }; let cx = cam.eye[0] - p.x, cz = cam.eye[2] - p.z; const cl = Math.hypot(cx, cz) || 1; cx /= cl; cz /= cl;
      if (Math.hypot(lp.x - p.x, lp.z - p.z) > 0.2) p.yaw = Math.atan2(lp.x - p.x, lp.z - p.z); p.pose = 'look';
      // contrapicado: la bellota mirando arriba y la hoja soltándose por fin
      yield* cineTo(g, [p.x + cx * 3.3 - cz * 1.5, p.y + 0.55, p.z + cz * 3.3 + cx * 1.5], [lp.x, lp.y + 1.35, lp.z], 0.7);
      g.sfx('wind'); yield 0.4; yield* tween(g, 0.9, (k, l) => { lp.tug = l * l; }); lp.tug = 0; lp.whip = 0; g.sfx('click'); g.sfx('hop'); g.cam.shake = 0.1;
      g.fx.burst('spark', lp.x, lp.y + 2.3, lp.z, 8, { speed: 1.6, up: 0.8, col: [1, 0.9, 0.5], size: 0.14, life: 0.5, grav: 1 });
      yield* tween(g, 1.7, (k, l) => { lp.fall = l; lp.h = lerp(2.25, 1.2, l * l * (3 - 2 * l)); });
      lp.taken = true; g.save.flags.leaf = 1;
      yield* st.give(g, 'leaf', 'La Marcescente', 'La hoja que no cae');
      p.state = 'attack'; p.combo = 2; p.t = 0; g.sfx('spin'); yield 0.56; p.state = 'idle'; p.t = 0;   // la estrena con una floritura
      yield* say(g, null, '', 'Se secó en la rama y no quiso soltarse.| Corta como si tuviera *algo que demostrar*.');
      yield* cineTo(g, back.e, back.t, 0.4); cam.cine = null; ui.barsT = 0;
      p.frozen = false; yield* st.leafSays(g, [['No me mires así.| No me caí porque *no me dio la gana*.', 'surprise'], ['La Encina me pidió que esperase a la última.| Has tardado.', 'think'], ['Venga.| Al norte.| Antes de que me arrepienta y me suelte.', 'brave']]); g.ui.toast = { t: 0, items: [['J', 'Tajo'], ['L', 'Sombrero'], ['Mayús', 'Fijar']] }; g.saveGame();
      yield 1.5; const w = g.world; for (const [x, z] of [[21, 13], [27, 13]]) { g.spawn(new Weevil({ x, z, y: w.hAt(x, z) }, g)); g.fx.burst('soft', x, w.hAt(x, z) + 0.3, z, 8, { speed: 2, up: 2, col: [0.6, 0.5, 0.35], size: 0.3, life: 0.5, grav: 2 }); } g.sfx('alert');
    })(this));
  }
  // El cofre: tiembla cada vez más, se encoge, y la tapa salta con luz saliendo de dentro.
  openChest(g, ch) {
    g.run((function* (st) {
      const p = g.player, ui = g.ui, cam = g.cam; p.frozen = true; ui.barsT = 1;
      const back = { e: cam.eye.slice(), t: cam.target.slice() }, ax = Math.atan2(ch.x - p.x, ch.z - p.z), mx = (ch.x + p.x) / 2, mz = (ch.z + p.z) / 2, sx = Math.cos(ax), sz = -Math.sin(ax);
      const sd = ((cam.eye[0] - mx) * sx + (cam.eye[2] - mz) * sz) >= 0 ? 1 : -1;
      p.yaw = ax; p.pose = 'prep';
      const side = (q) => [mx + sx * q * 3.3 - Math.sin(ax) * 2.2, ch.y + 1.9, mz + sz * q * 3.3 - Math.cos(ax) * 2.2];
      yield* cineTo(g, bestEye(g, [ch.x, ch.y + 0.8, ch.z], [side(sd), side(-sd), [p.x - Math.sin(ax) * 3.2 + sx * 0.9, ch.y + 2.7, p.z - Math.cos(ax) * 3.2 + sz * 0.9], [p.x - Math.sin(ax) * 2 + sx * 0.5, ch.y + 2.4, p.z - Math.cos(ax) * 2 + sz * 0.5]]), [ch.x, ch.y + 0.8, ch.z], 0.55);
      g.sfx('grow'); let rt = 0; yield* tween(g, 0.85, (k) => { ch.shake = k; rt -= g.rawDt; if (rt < 0) { rt = 0.2 - k * 0.12; g.sfx('rattle'); } });
      yield* tween(g, 0.12, (k) => { ch.sq = k; });
      ch.shake = 0; ch.opened = true; ch.glowT = 1; ch.lidS.v += 7; g.sfx('open'); g.sfx('shine'); cam.shake = 0.2; p.pose = 'look'; p.rig.sq.v += 4.5; p.vx = -Math.sin(ax) * 2.5; p.vz = -Math.cos(ax) * 2.5;
      g.fx.burst('spark', ch.x, ch.y + 0.8, ch.z, 20, { speed: 3.5, up: 5, col: [[1, 0.9, 0.5], [1, 1, 0.85]], size: 0.26, life: 0.7, grav: 6 }); g.ring(ch.x, ch.y + 0.06, ch.z, 3.6, [1, 0.85, 0.4]);
      yield* tween(g, 0.3, (k) => { ch.sq = -0.6 * (1 - k); });
      yield 0.35;
      if (ITEM[ch.content]) {
        ch.item = ITEM[ch.content]; yield* tween(g, 0.75, (k) => { ch.itemY = lerp(0.5, 2.0, k); ch.itemS = lerp(0.2, 1, k); }); yield 0.2; ch.item = null;
        if (ch.content === 'samara') { yield* st.give(g, 'samara', 'Sámara', 'Vuela y vuelve'); yield* say(g, null, '', 'La semilla con ala del arce.| Fija lo que quieras alcanzar y lánzala: *gira, golpea y regresa*.'); g.ui.toast = { t: 0, items: [['Mayús', 'Fijar'], ['I', 'Lanzar']] }; }
        else if (ch.content === 'amber') { yield* st.give(g, 'amber', 'Lágrima de Ámbar', `${(g.save.flags.ambers || 0) + 1} de 3`); yield* say(g, null, '', g.save.flags.ambers >= 3 ? 'Las tres.| Pesan poco, para lo que costó llorarlas.| *Las raíces del Tocón esperan.*' : 'Resina vieja, tibia todavía.| Dentro hay una burbuja de aire de otro otoño.'); }
        else if (ch.content === 'key') { yield* st.give(g, 'key', 'Llave de resina', 'Abre un candado'); }
        else yield* st.give(g, 'heart', 'Gota de Savia', null);
      } else { g.audio.jingle(JINGLES.small); for (let k = 0; k < 4; k++) { g.spawn(new Pickup(ch.x, ch.y + 0.8, ch.z, 'dew5')); g.sfx('dew'); yield 0.1; } p.pose = null; yield 0.6; }
      ch.glowT = 0.2; p.pose = null; yield* cineTo(g, back.e, back.t, 0.4); cam.cine = null; ui.barsT = 0;
      p.frozen = false; g.saveGame();
    })(this));
  }
  getHeart(g) {
    g.run((function* (st) {
      const p = g.player; p.frozen = true; yield* st.give(g, 'heart', 'Gota de Savia', null); g.saveGame();
      yield* say(g, null, '', 'Arriba se ha abierto una grieta.| Entra luz, y aire que huele a ~tarde~.');
      yield* st.leafSays(g, [['Ya está.', 'sad'], ['Estoy cansada, ¿sabes?| Llevo un invierno entero *sin soltarme*.', 'think'], ['Sube.| Quiero ver quién viene a por ti.', 'brave']]);
      yield* st.ending(g);
    })(this));
  }
  // ------------------------------------------------------------ zonas
  onEnter(g, id) {
    const f = g.save.flags, w = g.world; this.jay = null; this.bossIntro = false;
    if (id === 'claro' && !g.epilogue) g.spawn(new Lore({ x: 24, y: w.hAt(24, 37.4), z: 37.4 }, g, 'encina', { prompt: 'Escuchar', r: 1.7, quiet: true }));
    if (id === 'arroyo' && !g.epilogue) {
      this.sealGate = g.spawn(new Gate({ x: 25, y: w.hAt(26, 16.2), z: 16.2 }, g, 9, !!f.sealOpen)); if (f.sealOpen) this.sealGate.open = 1;
      if (!f.sealOpen) g.spawn(new Lore({ x: 26, y: w.hAt(26, 18.2), z: 18.2 }, g, 'seal', { prompt: 'Mirar', r: 1.3 }));
    }
    if (id === 'madriguera') { this.big = g.ents.find((e) => e.big); this.bigIntro = false; if (f.bigDead) g.spawn(new Chest({ x: 30, y: w.hAt(30, 8), z: 8 }, g, 'madriguera_a', 'amber')); }
    if (id === 'tocon') {
      this.gate2 = g.ents.find((e) => e.id === 6 && e.set); this.boss = g.ents.find((e) => e.boss); g.world.def.shut = false;
    }
  }
  update(g, dt) {
    const f = g.save.flags, p = g.player, id = g.world.def.id; if (p.busy || g.epilogue) return;
    if (id === 'claro' && !f.leaf && !f.brambleHint && p.z < 9.2) { f.brambleHint = 1; g.run((function* () { p.frozen = true; yield* say(g, null, '', 'Zarzas.| A manos desnudas, *ni lo intentes*.'); p.frozen = false; })()); }
    if (id === 'arroyo' && f.leaf && !f.lfArroyo && !p.frozen && !g.cam.cine) { f.lfArroyo = 1; g.run(this.leafSays(g, [['El arroyo.| Yo lo veía desde arriba.| Desde aquí abajo es más… ~mojado~.', 'look'], ['Las hojas flotamos.| Las bellotas, *según*.', 'surprise']])); }
    if (id === 'tocon' && f.leaf && !f.lfTocon && !p.frozen && !g.cam.cine) { f.lfTocon = 1; g.run(this.leafSays(g, [['Huele a serrín viejo.', 'look'], ['Este tocón fue la madre de la Encina.| La partió un rayo antes de que tú fueses flor.', 'sad'], ['Ahora dentro vive otra madre.| A ver qué opina de las visitas.', 'brave']])); }
    const aside = (zone, flag, lines, toast) => { if (id === zone && f.leaf && !f[flag] && !p.frozen && !g.cam.cine) { f[flag] = 1; if (toast) g.ui.toast = toast; g.run(this.leafSays(g, lines)); } };
    aside('hondonada', 'lfHon', [['Cuesta abajo.| Lo tuyo.', 'look'], ['Hazte una bola y *no frenes*.| Lo podrido se aparta solo.', 'brave']], { t: 0, w: 620, items: [['K (mantén)', 'Rodar en bola'], ['Espacio', 'Saltar']] });
    aside('helechal', 'lfHel', [['Helechos más altos que yo cuando era rama.', 'look'], ['Ábreme sobre la cabeza y ~déjate caer~.| De caer despacio sé *un rato*.', 'think']], { t: 0, w: 620, items: [['Espacio (mantén)', 'Planear'], ['J (mantén)', 'Vendaval']] });
    aside('charca', 'lfCha', [['Agua quieta.| No me fío del agua que no dice a dónde va.', 'sad'], ['Súbete encima de mí.| Las hojas *flotamos*.', 'brave']]);
    aside('madriguera', 'lfMad', [['Aquí abajo no llega el otoño.', 'look'], ['Huele a algo que lleva mucho ~dando vueltas~.', 'think']]);
    if (id === 'madriguera' && this.big && !this.big.dead && this.big.st === 'sleep' && !this.bigIntro && p.z < 27) { this.bigIntro = true; g.run(this.bigStart(g)); }
    if (id === 'arroyo' && !f.jayShadow && p.z < 33) {
      f.jayShadow = 1; const j = new Jay(70, 30, p.z - 2); j.yaw = -PI / 2; j.sc = 3.4; g.spawn(j); g.sfx('jay'); g.sfx('wind'); g.audio.sting(JINGLES.jayCall);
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
    if (id === 'tocon') {
      if (name === 'bossSpawn') for (const s of [-1, 1]) { const x = ent.x + s * 5, z = ent.z + 3, y = g.world.hAt(x, z); if (y < 4) { g.spawn(new Weevil({ x, z, y }, g, true)); g.fx.burst('soft', x, y + 0.3, z, 8, { speed: 2, up: 2, col: [0.6, 0.5, 0.35], size: 0.3, life: 0.5, grav: 2 }); } }
      if (name === 'bossDying') g.run(this.bossEnd(g, ent));
    }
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
      shotB(1);
      yield* S('^¿Otra?^| Creía que ya me las había bebido todas.'); cine(g, [p.x + 2.4, p.y + 1.1, p.z - 2.6], [p.x, p.y + 0.5, p.z]); p.yaw = PI; p.pose = 'brave'; p.poseAt = g.time; yield 0.9;
      shotB(-1); yield* S('No me mires con esos ojos, semilla.| Yo también tengo *hijas*.| Y hambre tienen todas.');
      yield* S('A ti te entierra un pájaro y te llaman bosque.| A las mías nadie les guarda sitio.'); p.pose = null; talking = false; }
    g.cam.cine = null; ui.barsT = 0; ui.boss = b; p.frozen = false; g.audio.play(SONGS.jefa, 0.3);
  }
  *bossEnd(g, b) {
    const p = g.player; g.audio.play(null, 0.3); g.timeScale = 0.25; p.lock = null; for (const e of g.ents) if (e.enemy && !e.boss && !e.dead) e.die(g);
    yield 0.9; g.timeScale = 1; yield 1.0;
    { const was = p.frozen; p.frozen = true; g.ui.barsT = 1; cine(g, [b.x + 3.6, b.y + 1.2, b.z + 6.2], [b.x, b.y + 1.6, b.z]); yield* say(g, { x: b.x, y: b.y, z: b.z, hy: 3 }, 'La Gran Balanina', 'Una sola…| llena…', { voice: 'talkLow', cps: 14, accent: '#8a2a12' }); yield* say(g, { x: b.x, y: b.y, z: b.z, hy: 3 }, 'La Gran Balanina', 'Que te planten hondo, semilla.| Que no te encuentre *nadie con hambre*.', { voice: 'talkLow', cps: 18, accent: '#8a2a12' }); g.cam.cine = null; g.ui.barsT = 0; p.frozen = was; }
    yield 0.6; g.sfx('crash'); g.cam.shake = 0.6; g.r.fade = 0.7; g.r.fadeC = [1, 1, 1];
    g.fx.burst('spark', b.x, b.y + 1.2, b.z, 40, { speed: 8, up: 6, col: [[1, 0.8, 0.3], [1, 1, 0.9]], size: 0.4, life: 0.9, grav: 5 });
    g.fx.burst('soft', b.x, b.y + 1, b.z, 30, { speed: 5, up: 3, col: [[0.6, 0.5, 0.4], [0.4, 0.32, 0.26]], size: 0.6, life: 1, grav: 0, drag: 2, extra: { grow: 1.5 } });
    b.dead = true; g.save.flags.bossDead = 1; g.ui.boss = null;
    yield* fade(g, 0, 0.8, [1, 1, 1]);
    g.audio.jingle(JINGLES.win); yield 1.2; this.gate2.set(g, true);
    g.spawn(new HeartContainer(b.x, g.world.hAt(b.x, b.z), b.z)); g.saveGame();
  }
  // ------------------------------------------------------------ final
  *ending(g) {
    const p = g.player, ui = g.ui, N = 'Arrendajo', o = { voice: 'talkLow' }; p.frozen = true; ui.hudT = 0;
    yield* fade(g, 1, 1.4, [1, 1, 1]);
    g.loadZone('cima', 'start'); g.audio.play(SONGS.final); p.frozen = true; ui.barsT = 1; p.yaw = PI; p.pose = 'look';
    cine(g, [15.5, 15.7, 19.5], [12, 17.2, 11]); g.sfx('wind');
    yield* fade(g, 0, 1.6, [1, 1, 1]);
    yield 1.2;
    const j = new Jay(12, 46, -60); j.yaw = 0; g.spawn(j); g.sfx('jay');
    g.run((function* () { for (let k = 0; k < 7; k++) { g.sfx('flap'); yield 0.42; } })());
    yield* tween(g, 3.2, (k, l) => { j.z = lerp(-60, 7.5, k); j.y = lerp(46, 15.1, k) + Math.sin(l * PI) * 3; j.pitch = lerp(0.35, -0.2, l); });
    j.pitch = 0; g.cam.shake = 0.45; g.sfx('land'); g.sfx('crash');
    g.fx.burst('leaf', 12, 15.6, 8.5, 26, { speed: 6, up: 5, col: [[0.8, 0.5, 0.2], [0.9, 0.7, 0.3], [0.6, 0.35, 0.15]], size: 0.14, life: 1.4, grav: 5, drag: 1.5 });
    yield* tween(g, 0.6, (k) => { j.perch = k; });
    yield* cineTo(g, [19, 16.4, 17.6], [11.4, 18.4, 10], 1.8);
    yield* say(g, j, N, '…', o);
    for (let k = 0; k < 2; k++) { yield* tween(g, 0.16, (q) => { j.pitch = q * 0.55; }); g.sfx('tock'); p.squash = 1; g.cam.shake = 0.1; yield* tween(g, 0.2, (q) => { j.pitch = 0.55 * (1 - q); }); yield 0.15; }
    yield 0.4;
    yield* say(g, j, N, 'No suenas.', o);
    yield* say(g, j, N, 'Estás llena.', o);
    yield* say(g, j, N, 'Llevo semanas encontrando solo sonajeros.', o);
    yield* say(g, j, N, 'Sé de un sitio. Un claro sin nadie, tierra blanda, sol de tarde.', o);
    yield* say(g, j, N, 'Sujétate el sombrero.', o);
    { const who = { x: p.x, y: p.y, z: p.z, hy: 1.55 }; cine(g, [p.x + 2.2, p.y + 1.0, p.z - 2.8], [p.x, p.y + 0.45, p.z]); p.pose = 'think'; p.poseAt = g.time;
      yield* say(g, who, 'La Marcescente', 'Yo me quedo.| Era a esto a lo que estaba esperando.', LEAF); p.pose = 'sad'; p.poseAt = g.time; yield* say(g, who, 'La Marcescente', 'Ya puedo ~caer~.', Object.assign({}, LEAF, { cps: 14 }));
      p.noBlade = true; g.sfx('wind'); g.fx.burst('leaf', p.x + 0.4, p.y + 1.1, p.z, 9, { speed: 1.6, up: 1.4, col: [[0.95, 0.6, 0.2], [1, 0.8, 0.35]], size: 0.2, life: 2.2, grav: 1.2, drag: 1.5 }); yield 1.3; p.pose = 'look'; cine(g, [19, 16.4, 17.6], [11.4, 18.4, 10]); yield 0.4; }
    yield* tween(g, 0.3, (q) => { j.pitch = q * 0.6; }); g.sfx('hop'); p.pose = 'held';
    yield* tween(g, 0.5, (q) => { j.perch = 1 - q; j.pitch = 0.6 * (1 - q); p.y = 15.15 + q * 3.2; p.z = lerp(15, 12.8, q); });
    g.run((function* () { for (let k = 0; k < 9; k++) { g.sfx('flap'); yield 0.4; } })());
    const c = g.cam.cine;
    yield* tween(g, 4.2, (k, l) => { j.y = 15.1 + l * l * 34; j.z = 7.5 - l * l * 80; j.pitch = -0.3 * l; p.x = j.x; p.z = j.z + 5.2; p.y = j.y + 3.3; c.t[1] = lerp(18.6, j.y + 4, l); c.t[2] = lerp(9.5, j.z, l * 0.8); });
    yield* fade(g, 1, 1.6, [1, 1, 1]);
    // epílogo: otro claro, otra luz
    g.epilogue = true; g.loadZone('arroyo', 'south', ZONES.cima.env, 'skyDusk'); p.hidden = true; p.frozen = true; ui.barsT = 1;
    const sx = 30, sz = 53, sy = g.world.hAt(sx, sz), sp = new Sprout(sx, sy, sz); sp.grow = 0; g.spawn(sp);
    let ang = 0.6; const orbit = () => { ang += g.rawDt * 0.12; cine(g, [sx + Math.sin(ang) * 5.5, sy + 1.6, sz + Math.cos(ang) * 5.5], [sx, sy + 0.7, sz]); };
    orbit(); g.run((function* () { while (g.epilogue) { orbit(); yield; } })());
    yield* fade(g, 0, 2, [1, 1, 1]);
    ui.card = 'El arrendajo la enterró y se olvidó de ella.\nAsí es como planta.'; yield 4.6; ui.card = null; yield 1.2;
    g.sfx('grow'); yield* tween(g, 3.4, (k) => { sp.grow = k; if (Math.random() < 0.3) g.fx.add('spark', { x: sx + (Math.random() - 0.5), y: sy + Math.random() * 1.4, z: sz + (Math.random() - 0.5), vy: 0.5, size: 0.14, life: 1, r: 0.8, g: 1, b: 0.5, fadeIn: 0.3 }); });
    yield 1;
    ui.card = 'La hoja cayó esa misma tarde, sin que nadie mirase.\nAsí es como abriga.'; yield 4.6; ui.card = null; yield 1.2;
    if ((g.save.flags.husks || 0) >= SISTERS) { ui.card = 'Brezo, Lila, Tomillo, Mirra, Roncha, Nuez, Cardo,\nJara, Retama, Malva, Junco y Trufa no brotaron.\nPero alguien las contó, una a una.'; yield 5.2; ui.card = null; yield 1.2; }
    ui.card = 'Las bellotas no ganan batallas.\nSe quedan quietas cien años.'; yield 5; ui.card = null; yield 1.4;
    yield* tween(g, 2, (k) => { ui.fin = k; });
    g.save.flags.done = 1; g.saveGame(); yield 2; yield () => g.input.any;
    yield* fade(g, 1, 1.2); ui.fin = 0; g.epilogue = false; p.hidden = false; p.noBlade = false; g.toTitle();
  }
}

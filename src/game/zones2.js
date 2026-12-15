// El mundo grande: la Hondonada (rodar), el Helechal (planear), la Charca (agua que sube)
// y la Madriguera (piñas, campanillas, llave de agua y el Gran Bicho Bola).
// Los mapas se dibujan con rectángulos en vez de teclearlos fila a fila.
import { props } from './models.js';
import { rng } from '../engine/tex.js';
import { PushBlock, Plate, Spinner, Chime, RotLog, Updraft, Valve, Toad, Web, Pine, Lock, Bellows, Ovillo, Vilano, Urraca, TrialStump } from './things.js';
import { Pillbug, Spider, Wasp } from './enemies.js';
import { SapGall, Burrower, Centipede, StagBoss } from './enemies2.js';
import { Chest, Pillar } from './entities.js';

const PI = Math.PI;
export function grid(W, H) {
  const h = Array.from({ length: H }, () => Array(W).fill('#')), f = Array.from({ length: H }, () => Array(W).fill('.'));
  let seed = W * 131 + H * 17; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const m = {
    h, f, W, H,
    rect(x0, z0, x1, z1, c) { for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) h[j][i] = c; return m; },
    blob(cx, cz, rx, rz, c) { for (let j = Math.floor(cz - rz); j <= Math.ceil(cz + rz); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) if (((i - cx) / rx) ** 2 + ((j - cz) / rz) ** 2 <= 1.05) h[j][i] = c; return m; },
    ramp(x0, z0, x1, z1, dir, low) { for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { h[j][i] = low; f[j][i] = dir; } return m; },
    put(c, i, j) { f[j][i] = c; return m; },
    row(c, x0, x1, j) { for (let i = x0; i <= x1; i++) if (f[j][i] === '.') f[j][i] = c; return m; },
    col(c, i, z0, z1) { for (let j = z0; j <= z1; j++) if (f[j][i] === '.') f[j][i] = c; return m; },
    // reparte decorado por las casillas libres de una altura dada
    scatter(c, n, x0, z0, x1, z1, hc) { for (let k = 0, t = 0; k < n && t < n * 40; t++) { const i = x0 + Math.floor(rnd() * (x1 - x0 + 1)), j = z0 + Math.floor(rnd() * (z1 - z0 + 1)); if (f[j][i] === '.' && h[j][i] !== '#' && (!hc || h[j][i] === hc)) { f[j][i] = c; k++; } } return m; },
    clear(x0, z0, x1, z1) { for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if ('fgmrTR'.includes(f[j][i])) f[j][i] = '.'; return m; },
    out() { return { h: h.map((r) => r.join('')), f: f.map((r) => r.join('')) }; },
  };
  return m;
}

// ------------------------------------------------------------ La Hondonada: cuatro terrazas y tres cuestas largas
const hon = grid(40, 58);
hon.rect(4, 3, 35, 9, 'c').rect(36, 5, 39, 6, 'c')
  .rect(4, 18, 35, 24, '8').rect(4, 33, 35, 39, '4').rect(4, 50, 35, 54, '2').rect(6, 48, 7, 49, '2')
  .rect(36, 20, 39, 21, '8').put('y', 36, 20).put('n', 38, 20).rect(22, 36, 23, 37, '9').put('u', 20, 36).put('n', 22, 36).put('n', 4, 4).put('n', 30, 53).put('l', 6, 49).put('O', 30, 7)
  .ramp(5, 10, 8, 17, '^', '8').ramp(31, 25, 34, 32, '^', '4').ramp(5, 40, 8, 47, '^', '2')
  .rect(6, 25, 7, 28, '8').rect(32, 40, 33, 43, '4').rect(19, 55, 20, 56, '2').rect(36, 50, 39, 51, '2')
  .rect(15, 25, 17, 27, '8').put('d', 16, 26)
  .rect(34, 45, 35, 49, '2').put('u', 35, 46).put('u', 35, 34).put('u', 34, 18)
  .row('p', 7, 39, 5).row('p', 7, 39, 6).row('p', 7, 33, 21).row('p', 7, 33, 36).row('p', 7, 39, 50).row('p', 7, 39, 51)
  .put('l', 6, 25).put('k', 6, 28).put('d', 7, 27)
  .put('l', 32, 40).put('h', 33, 43).put('d', 32, 42)
  .put('1', 19, 55).put('c', 19, 56)
  .put('x', 20, 4).put('x', 14, 8).put('h', 34, 3)
  .put('i', 22, 20).put('x', 28, 23).put('o', 12, 19)
  .put('i', 14, 35).put('i', 24, 38).put('w', 19, 34)
  .put('i', 14, 51).put('i', 22, 53).put('i', 28, 51)
  .scatter('T', 5, 10, 3, 34, 4, 'c').scatter('T', 4, 12, 18, 30, 19, '8').scatter('T', 4, 6, 38, 28, 39, '4').scatter('R', 3, 10, 48, 34, 54, '2')
  .scatter('g', 16, 4, 3, 35, 9).scatter('g', 16, 10, 18, 35, 24).scatter('g', 14, 4, 33, 28, 39).scatter('g', 12, 9, 48, 35, 54)
  .scatter('f', 8, 4, 3, 35, 9).scatter('f', 8, 10, 18, 35, 24).scatter('f', 8, 4, 33, 28, 39).scatter('r', 5, 10, 18, 35, 39).scatter('m', 6, 4, 3, 35, 54).scatter('d', 5, 9, 3, 35, 54)
  .clear(28, 5, 32, 9).clear(18, 34, 24, 39).clear(15, 20, 22, 22).clear(33, 18, 35, 19).clear(34, 33, 35, 35);

// ------------------------------------------------------------ El Helechal: mesas entre helechos, se cruza planeando
const hel = grid(44, 44);
hel.rect(3, 3, 40, 40, '2').rect(0, 20, 2, 21, '2')
  .rect(3, 3, 7, 6, '#').rect(36, 36, 40, 40, '#').rect(3, 36, 6, 40, '#').rect(20, 3, 26, 5, '#').rect(22, 36, 27, 40, '#')
  .rect(8, 16, 12, 24, '9').rect(18, 14, 22, 20, '7').rect(27, 18, 31, 24, '5').rect(28, 5, 39, 13, 'a').rect(34, 3, 35, 4, 'a').rect(14, 30, 19, 35, '7')
  .rect(40, 8, 43, 10, 'a').rect(28, 3, 32, 4, 'a').rect(20, 32, 24, 33, '7').rect(25, 31, 28, 34, '7')
  .rect(4, 36, 5, 39, '2').rect(4, 4, 7, 5, '2')
  .row('p', 0, 5, 20).row('p', 0, 5, 21).row('p', 39, 43, 9)
  .put('u', 5, 23).put('u', 29, 21)
  .put('1', 34, 4).put('c', 34, 3).put('s', 32, 8).put('s', 37, 7).put('s', 35, 11)
  .put('k', 16, 32).put('h', 18, 34).put('o', 10, 17)
  .put('s', 15, 10).put('s', 24, 27).put('s', 9, 32).put('x', 14, 24).put('x', 25, 10).put('x', 33, 30).put('i', 30, 33)
  .put('d', 20, 15).put('d', 29, 19).put('d', 38, 12).put('d', 30, 3).put('d', 27, 32)
  .put('Y', 4, 36).put('d', 5, 39).put('y', 7, 4).put('d', 5, 5)
  .scatter('T', 9, 3, 3, 40, 40, '2').scatter('f', 70, 3, 3, 40, 40, '2').scatter('g', 30, 3, 3, 40, 40, '2').scatter('m', 10, 3, 3, 40, 40, '2').scatter('r', 5, 3, 3, 40, 40, '2')
  .clear(33, 3, 36, 6).clear(0, 17, 10, 24).clear(38, 7, 43, 11).clear(28, 3, 32, 4).clear(20, 31, 28, 34).clear(4, 36, 5, 39).clear(4, 4, 7, 5)
  .put('E', 7, 19).put('n', 11, 22).put('n', 21, 19).put('n', 15, 34).put('n', 8, 38).scatter('f', 5, 8, 16, 12, 24, '9').scatter('f', 4, 18, 14, 22, 20, '7').scatter('g', 5, 30, 5, 39, 13, 'a').scatter('f', 4, 14, 30, 19, 35, '7');

// ------------------------------------------------------------ La Charca: el agua sube con la llave y deja llegar a las orillas altas
const cha = grid(44, 40);
cha.rect(2, 2, 41, 37, '4').rect(5, 5, 38, 34, '1').rect(0, 19, 4, 20, '1').rect(21, 0, 22, 1, '4')
  .blob(12, 22, 2.2, 2.2, '2').blob(32, 25, 2.4, 2, '2').blob(21, 30, 2, 1.6, '2').blob(31, 10, 2, 1.8, '2').blob(11, 10, 1.8, 1.8, '2').blob(11, 30, 2.0, 1.8, '2')
  .rect(20, 15, 24, 19, '6').ramp(25, 17, 26, 18, '<', '4').rect(27, 17, 28, 18, '4').rect(27, 21, 28, 22, '2').ramp(27, 19, 28, 20, '^', '2').blob(21.5, 23, 1.7, 1.5, '2').put('u', 21, 23).put('n', 12, 10).put('n', 3, 3).put('n', 20, 18)
  .put('D', 21, 16).put('V', 23, 18)
  .put('a', 12, 22).put('a', 32, 25).put('w', 16, 14).put('w', 28, 18).put('w', 24, 27).put('w', 34, 14).put('A', 40, 16)
  .put('c', 40, 10).put('h', 3, 30).put('k', 30, 36).put('i', 10, 3).put('i', 36, 36).put('o', 19, 3)
  .put('d', 21, 30).put('d', 31, 10).put('d', 11, 10).put('d', 11, 30).put('d', 12, 30).put('g', 13, 21).put('g', 31, 24).put('f', 22, 31).put('f', 30, 9)
  .row('p', 21, 22, 0).row('p', 21, 22, 1).row('p', 21, 22, 2).row('p', 21, 22, 3)
  .scatter('T', 12, 2, 2, 41, 4, '4').scatter('T', 8, 2, 35, 41, 37, '4').scatter('T', 5, 39, 5, 41, 34, '4').scatter('T', 5, 2, 5, 4, 34, '4')
  .scatter('f', 24, 2, 2, 41, 37, '4').scatter('g', 26, 2, 2, 41, 37, '4').scatter('m', 8, 2, 2, 41, 37, '4').scatter('r', 5, 2, 2, 41, 37, '4')
  .clear(20, 15, 24, 19).clear(19, 0, 26, 5).clear(2, 2, 4, 4).clear(27, 17, 28, 22).clear(39, 15, 41, 17).put('g', 24, 15).put('1', 21, 1).put('W', 24, 3);

// ------------------------------------------------------------ La Madriguera
const mad = grid(30, 66);
mad.rect(12, 60, 17, 64, '5').rect(14, 65, 15, 65, '5').rect(14, 56, 15, 59, '5')           // entrada
  .rect(8, 48, 21, 55, '5').rect(4, 51, 7, 52, '5').rect(1, 49, 4, 54, '5')                    // sala de la piña y cámara de la sámara
  .rect(14, 44, 15, 47, '5').rect(8, 36, 21, 43, '5').rect(11, 38, 18, 41, '4').rect(12, 38, 12, 38, '5').rect(14, 40, 14, 40, '5')  // sala de las campanillas
  .rect(14, 32, 15, 35, '5').rect(6, 18, 23, 31, '5').rect(6, 23, 23, 27, '1').ramp(6, 25, 7, 27, 'v', '1')   // sala del agua
  .rect(14, 14, 15, 17, '5').rect(7, 2, 22, 13, '5')                                           // sala del Gran Bicho Bola
  .row('p', 14, 15, 65).col('p', 14, 56, 64).col('p', 15, 56, 64).col('p', 14, 44, 47).col('p', 15, 44, 47).col('p', 14, 32, 35).col('p', 15, 32, 35).col('p', 14, 14, 17).col('p', 15, 14, 17)
  .put('P', 18, 53).put('_', 11, 50).put('1', 14, 47).put('c', 2, 51).put('o', 9, 55).put('y', 6, 51)
  .put('q', 12, 38).put('q', 14, 40).put('2', 14, 35).put('x', 19, 37).put('x', 9, 42).put('G', 19, 41).put('h', 20, 43)
  .put('V', 8, 29).put('W', 20, 20).put('3', 14, 17).put('w', 12, 25).put('w', 18, 24).put('i', 10, 20).put('i', 17, 19).put('A', 9, 21).put('C', 19, 29).put('o', 21, 30)
  .put('I', 14, 5).put('d', 8, 3).put('d', 21, 12).put('n', 2, 53).put('n', 8, 12)
  .scatter('m', 16, 1, 2, 23, 64).scatter('r', 6, 7, 2, 22, 13)
  .put('r', 15, 52).put('r', 14, 50);

// ------------------------------------------------------------ cosas que salen del mapa
export function spawnExtra(g, s, id, cnt, def) {
  const c = s.c, n = (k) => id + (cnt[k] = (cnt[k] || 0) + 1);
  if (c === 'P') return new PushBlock(s, g); if (c === '_') return new Plate(s, g, n('pl')); if (c === 'W') return new Spinner(s, g, n('sp')); if (c === 'q') return new Chime(s, g, n('q'));
  if (c === 'l') return new RotLog(s, g, n('lg'), false); if (c === 'j') return new RotLog(s, g, n('lg'), true); if (c === 'u') return new Updraft(s, g, def.updraft || 9); if (c === 'V') return new Valve(s, g);
  if (c === 'i') return new Pillbug(s, g); if (c === 'I') return g.save.flags.bigDead ? null : new Pillbug(s, g, true); if (c === 's') return new Spider(s); if (c === 'w') return new Wasp(s); if (c === 'D') return new Toad(s, g);
  if (c === 'Y') return new Web(s, g, n('wb'), false); if (c === 'y') return new Web(s, g, n('wb'), true); if (c === 'n') return new Pine(s, g, n('pn')); if (c === 'H') return new Lock(s, g, 4); if (c === 'F') return new Bellows(s, g, def.updraft || 9);
  if (c === 'O') return new Ovillo(s, g); if (c === 'E') return new Vilano(s, g); if (c === 'U') return new Urraca(s, g); if (c === 'K') return new Chest(s, g, id + '_K', 'key');
  if (c === 'A') return new SapGall(s); if (c === 'G') return new Burrower(s); if (c === 'C') return new Centipede(s); if (c === 'J') return g.save.flags.stagDead ? null : new StagBoss(s);
  if (c === 'X') return new Pillar(s, g); if (c === 't') return new TrialStump(s, g); if (c === 'e') return new Updraft(s, g, def.updraft || 9, true);
  return null;
}
const inBox = (e, b) => e.home && e.home.x > b[0] && e.home.x < b[2] && e.home.z > b[1] && e.home.z < b[3];
export const cleared = (g, box) => !g.ents.some((e) => e.enemy && !e.dead && inBox(e, box));
const forestEnv = (fogC, o = {}) => Object.assign({ fogC, fogP: [16, 90, 0.9], grade: [1.02, 1.0, 0.95], tint: [1, 1, 1, 1], amb: [0.8, 0.83, 0.76], lcol: [0.5, 0.47, 0.35] }, o);

export const ZONES2 = {
  hondonada: Object.assign(hon.out(), {
    id: 'hondonada', name: 'La Hondonada', theme: 'forest', sky: 'sky', song: 'hondonada', chest: 'amber',
    env: forestEnv([0.56, 0.66, 0.46], { grade: [1.05, 1.0, 0.9], lcol: [0.56, 0.48, 0.3] }), cam: { dist: 7.4, pitch: 0.46 },
    spawns: { east: [74, 12, -PI / 2], low: [74, 102, -PI / 2] },
    exits: [{ x0: 78.7, x1: 82, z0: 9, z1: 15, to: 'claro', spawn: 'west' }, { x0: 78.7, x1: 82, z0: 99, z1: 105, to: 'claro', spawn: 'west' }],
    rays: [{ x: 40, z: 12, y: 9, r: 2.6, h: 16 }, { x: 40, z: 102, y: 1.5, r: 3, h: 18 }, { x: 14, z: 72, y: 3, r: 2.2, h: 15 }],
    arena: [8, 94, 72, 110],
    raceRings: [[13, 28, 0], [44, 42, PI / 2], [65, 58, 0], [36, 72, -PI / 2], [13, 88, 0]],
    build(w, set, rnd) {
      props.hollowLog(set, 36, w.hAt(36, 43), 43, 8.5, 2.7, PI / 2);
      // A la salida de la terraza, el claro asoma entre dos troncos.
      const border=rng(731);
      for(const side of [-1,1]){
        set('bark').lathe([[5.1,-3],[4.32,5],[3.58,12],[3.75,24]],9,
          {cx:79.7,cz:12+side*6.28,uRep:5,vRep:6,color:(_,h)=>[.21,.17+.005*h,.16,1]});
        props.fern(set,77.4,8.48,12+side*3.1,border,1.08);
      }
      props.gateArch(set, 76.5, 9.0, 12, PI / 2, 4.8, 4.4);
      props.gateArch(set, 76.5, 1.5, 102, PI / 2, 4.8, 4.4);
    },
    tick(g, st) { if (!g.save.flags.hondonada_g1 && cleared(g, this.arena) && !g.player.busy) st.openGate(g, 1); },
  }),
  helechal: Object.assign(hel.out(), {
    id: 'helechal', name: 'El Helechal', theme: 'forest', sky: 'sky', song: 'helechal', chest: 'amber', critters: { butterfly: 12, bug: 6 },
    env: forestEnv([0.36, 0.62, 0.5], { fogP: [14, 76, 0.93], grade: [0.97, 1.03, 0.98], amb: [0.74, 0.86, 0.78] }), cam: { dist: 7.6, pitch: 0.5 },
    spawns: { west: [5, 42, PI / 2], east: [81, 18, -PI / 2] },
    exits: [{ x0: -2, x1: 1.3, z0: 40, z1: 44, to: 'claro', spawn: 'east' }, { x0: 84.7, x1: 88, z0: 15, z1: 21, to: 'ramas', spawn: 'west' }],
    rays: [{ x: 20, z: 40, y: 6.75, r: 2.4, h: 14 }, { x: 69, z: 18, y: 7.5, r: 3.4, h: 16 }, { x: 40, z: 34, y: 5.25, r: 2, h: 12 }],
    arena: [56, 10, 80, 28],
    build(w, set, rnd) {
      props.gateArch(set, 2.4, 1.5, 42, PI / 2, 4.8, 4.4);
      props.gateArch(set, 83.2, 7.5, 19, PI / 2, 5.2, 4.6);
      props.branchBridge(set, 39.5, 5.25, 66, 50.5, 5.25, 66, 3.8);
      for (const [x, z, s] of [[16, 16, 3.4], [50, 22, 3.2], [22, 66, 3.5], [68, 64, 3.3]]) props.giantFern(set, x, 1.5, z, rnd, s);
    },
    tick(g, st) { if (!g.save.flags.helechal_g1 && cleared(g, this.arena) && !g.player.busy) st.openGate(g, 1); },
  }),
  charca: Object.assign(cha.out(), {
    id: 'charca', name: 'La Charca', theme: 'forest', sky: 'sky', song: 'charca', chest: 'heart', waterHi: 1.55, updraft: 5,
    tick(g, st) { if (!g.save.flags.charca_g1 && g.save.flags.spin_charca1 && !g.player.busy) st.openGate(g, 1); }, critters: { frog: 12, butterfly: 8, bug: 4 },
    env: forestEnv([0.52, 0.74, 0.72], { fogP: [18, 96, 0.9], grade: [0.98, 1.02, 1.02], amb: [0.8, 0.86, 0.84] }), cam: { dist: 7.6, pitch: 0.48 },
    spawns: { west: [4, 40, PI / 2], north: [44, 6, 0] },
    exits: [{ x0: -2, x1: 1.2, z0: 37, z1: 43, to: 'arroyo', spawn: 'east' }, { x0: 41, x1: 47, z0: -2, z1: 1.3, to: 'madriguera', spawn: 'south' }],
    rays: [{ x: 44, z: 34, y: 3, r: 3, h: 16 }, { x: 24, z: 44, y: 1.5, r: 2.2, h: 14 }, { x: 64, z: 50, y: 1.5, r: 2.2, h: 14 }],
    build(w, set, rnd) {
      props.gateArch(set, 2.1, 1.5, 40, PI / 2, 4.9, 5.37);
      props.rootArc(set, 38, 2.9, 0.5, 50, 2.9, 0.5, 4.6, 0.5, 'bark');
      props.gateArch(set, 44, 3.0, 1.6, 0, 4.8, 4.5);
      props.willow(set, 48.2, 4.5, 31.5, rnd, 1.05);
      w.solids.push({ x: 48.2, z: 31.5, r: 0.72 });
    },
  }),
  madriguera: Object.assign(mad.out(), {
    id: 'madriguera', name: 'La Madriguera', theme: 'burrow', sky: 'skyDark', song: 'madriguera', chest: 'samara', waterHi: 2.0, critters: { firefly: 16 },
    env: { fogC: [0.06, 0.05, 0.05], fogP: [8, 40, 0.97], grade: [1.0, 0.99, 0.96], tint: [0.8, 0.78, 0.72, 1], amb: [0.6, 0.56, 0.5], lcol: [0.6, 0.52, 0.34], glow: 1.5 },
    cam: { dist: 7, pitch: 0.5 },
    spawns: { south: [30, 127.5, PI], boss: [30, 31, PI] }, exits: [{ x0: 27, x1: 33, z0: 130.8, z1: 134, to: 'charca', spawn: 'north' }],
    lights: [
      { x: 30, y: 4.5, z: 124, r: 10, col: [0.95, 0.72, 0.36], k: 0.42 },
      { x: 6, y: 4.5, z: 104, r: 9, col: [0.3, 0.88, 0.78], k: 0.46 },
      { x: 24, y: 4.5, z: 102, r: 10, col: [0.9, 0.68, 0.32], k: 0.36 },
      { x: 28, y: 4.5, z: 79, r: 11, col: [0.35, 0.82, 0.76], k: 0.4 },
      { x: 20, y: 4.0, z: 54, r: 12, col: [0.24, 0.78, 0.85], k: 0.42 },
      { x: 40, y: 4.5, z: 42, r: 10, col: [0.32, 0.85, 0.72], k: 0.38 },
      { x: 30, y: 4.5, z: 16, r: 14, col: [1.0, 0.66, 0.28], k: 0.44 },
    ],
    rays: [{ x: 30, z: 124, y: 3.75, r: 2.2, h: 14 }, { x: 30, z: 16, y: 3.75, r: 4, h: 16 }],
    build(w, set, rnd) {
      props.gateArch(set, 30, 3.75, 130.13, 0, 5.1, 4.65);
      for (const [a, b, c, d, hh, r] of [[14, 100, 44, 106, 3.2, 0.34], [8, 74, 14, 86, 3.4, 0.36], [44, 73, 38, 85, 3, 0.3], [12, 38, 20, 60, 3.6, 0.36], [46, 40, 40, 58, 3.4, 0.32], [12, 6, 20, 26, 4.4, 0.42], [48, 6, 40, 26, 4.6, 0.4]]) props.rootArc(set, a, 3.6, b, c, 3.6, d, hh, r, 'bark');
      for (const [x, z, k] of [[25.5, 126, 0.6], [34.5, 122, 0.55], [4.5, 100, 0.65], [18, 98, 0.6], [42, 100, 0.55], [18, 74, 0.65], [42, 86, 0.6], [14, 62, 0.65], [45, 38, 0.65], [16, 8, 0.7], [44, 8, 0.7]]) props.glowShroom(set, x, w.hAt(x, z), z, rnd, k);
    },
    tick(g, st) {
      const f = g.save.flags; if (g.player.busy) return;
      if (!f.madriguera_g1 && g.ents.some((e) => e.held)) st.openGate(g, 1);
      if (!f.madriguera_g2) { const q = g.ents.filter((e) => e.kind === 'chime'); if (q.length > 1 && q.every((e) => e.ring > 0)) st.openGate(g, 2); }
      if (!f.madriguera_g3 && f.spin_madriguera1) { g.save.spawn = 'boss'; st.openGate(g, 3); }
      if (f.madriguera_g3 && g.player.z < 35 && g.save.spawn !== 'boss') { g.save.spawn = 'boss'; g.saveGame(); }
    },
  }),
};

// El Tocón Hueco, por dentro: siete salas alrededor de la Sala de la Savia.
// Vestíbulo → Savia (baja) → Leñera (rodar; la llave de la savia) → Savia (alta) → Carillón (sámara; la llave)
// → Galería del Viento (piña, fuelle, planear, vendaval) → el Nido (encerrona) → La Gran Balanina.
import { props } from './models.js';
import { grid, cleared } from './zones2.js';
import { Burrower, SapGall } from './enemies2.js';

const PI = Math.PI;
const toc = grid(44, 100);
toc.rect(21, 96, 22, 99, '4').rect(15, 86, 28, 95, '4').rect(21, 82, 22, 85, '4')                      // boca y vestíbulo
  .rect(9, 62, 34, 81, '4').rect(9, 67, 34, 76, '1').ramp(13, 74, 14, 76, 'v', '1')                     // Sala de la Savia
  .ramp(7, 70, 8, 71, '<', '1').rect(5, 66, 6, 71, '4').rect(1, 50, 8, 65, '4')                         // Leñera
  .rect(1, 50, 4, 52, '7').ramp(1, 53, 4, 58, '^', '4').rect(2, 66, 3, 69, '4')
  .rect(35, 70, 36, 71, '4').rect(37, 60, 42, 73, '4').rect(38, 62, 41, 69, '3')                        // Carillón
  .rect(38, 68, 38, 68, '4').rect(39, 67, 39, 67, '4').rect(40, 66, 40, 66, '4').rect(39, 56, 40, 59, '4')
  .rect(21, 58, 22, 61, '4').rect(12, 40, 31, 57, '4').rect(12, 45, 31, 52, '0').ramp(12, 49, 13, 52, 'v', '0')   // Galería del Viento
  .rect(32, 42, 32, 43, '4').rect(33, 41, 35, 43, '4')                                                   // nicho tras telaraña
  .rect(21, 36, 22, 39, '4').rect(14, 24, 29, 35, '4').rect(30, 29, 31, 30, '4')                        // el Nido
  .rect(21, 20, 22, 23, '4').rect(16, 6, 27, 19, '4').rect(14, 8, 29, 17, '4')                          // la sala de la madre
  .col('p', 21, 82, 99).col('p', 22, 82, 99).col('p', 21, 77, 81).col('p', 22, 77, 81).col('p', 21, 58, 66).col('p', 22, 58, 66).col('p', 21, 36, 39).col('p', 22, 36, 39).col('p', 21, 20, 23).col('p', 22, 20, 23)
  .put('x', 18, 89).put('x', 25, 88).put('x', 22, 91).put('w', 26, 92).put('h', 16, 94).put('o', 27, 94).put('1', 21, 83)
  .put('o', 30, 79).put('w', 20, 71).put('A', 30, 64).put('d', 11, 79).put('d', 32, 64).put('4', 21, 59).put('H', 21, 60)
  .put('i', 6, 55).put('i', 6, 61).put('G', 4, 60).put('l', 2, 66).put('V', 3, 69).put('d', 2, 68).put('n', 1, 50).put('d', 7, 51)
  .put('q', 38, 68).put('q', 39, 67).put('q', 40, 66).put('p', 37, 69).put('s', 41, 72).put('3', 39, 58).put('K', 39, 56).put('d', 42, 60)
  .put('P', 16, 55).put('_', 27, 54).put('F', 21, 48).put('n', 30, 46).put('d', 16, 47).put('W', 26, 42).put('C', 24, 42).put('w', 17, 42).put('o', 14, 41).put('5', 21, 37)
  .put('y', 32, 42).put('k', 34, 42)
  .put('i', 17, 27).put('i', 26, 32).put('s', 20, 26).put('s', 25, 30).put('x', 16, 33).put('x', 27, 26).put('h', 28, 34).put('c', 31, 29).put('6', 21, 21)
  .put('Z', 21, 10).put('n', 15, 16)
  .put('X', 17, 9).put('X', 26, 9).put('X', 17, 15).put('X', 26, 15)
  .put('e', 15, 12).put('e', 28, 12)
  .scatter('m', 26, 1, 6, 42, 95);

export const ZONES3 = {
  tocon: Object.assign(toc.out(), {
    id: 'tocon', name: 'El Tocón Hueco', theme: 'stump', sky: 'skyDark', song: 'tocon', chest: 'heart', waterHi: 1.55, updraft: 10, critters: { firefly: 22 },
    env: { fogC: [0.07, 0.05, 0.035], fogP: [8, 42, 0.97], grade: [1.03, 0.99, 0.92], tint: [0.84, 0.74, 0.64, 1], amb: [0.62, 0.52, 0.42], lcol: [0.7, 0.5, 0.25], glow: 1.5 },
    cam: { dist: 7, pitch: 0.5 },
    spawns: { south: [44, 194.5, PI], nest: [44, 78, PI], boss: [44, 45, PI] }, exits: [{ x0: 41, x1: 47, z0: 198.7, z1: 202, to: 'arroyo', spawn: 'mouth' }],
    lights: [
      { x: 44, y: 3.5, z: 182, r: 12, col: [0.95, 0.68, 0.3], k: 0.42 },
      { x: 44, y: 2.5, z: 144, r: 18, col: [1.0, 0.64, 0.18], k: 0.45 },
      { x: 24, y: 3.5, z: 154, r: 10, col: [0.28, 0.85, 0.78], k: 0.36 },
      { x: 9, y: 4.0, z: 116, r: 12, col: [0.95, 0.7, 0.32], k: 0.38 },
      { x: 6, y: 3.5, z: 136, r: 8, col: [0.3, 0.84, 0.76], k: 0.38 },
      { x: 80, y: 3.5, z: 132, r: 11, col: [0.35, 0.88, 0.8], k: 0.44 },
      { x: 44, y: 3.5, z: 98, r: 15, col: [0.95, 0.72, 0.34], k: 0.4 },
      { x: 69, y: 3.5, z: 85, r: 8, col: [0.32, 0.9, 0.82], k: 0.44 },
      { x: 44, y: 3.5, z: 60, r: 14, col: [0.92, 0.56, 0.24], k: 0.4 },
      { x: 44, y: 4.0, z: 24, r: 18, col: [1.0, 0.62, 0.22], k: 0.48 },
      { x: 31, y: 3.5, z: 25, r: 8, col: [0.3, 0.88, 0.78], k: 0.36 },
      { x: 57, y: 3.5, z: 25, r: 8, col: [0.3, 0.88, 0.78], k: 0.36 },
    ],
    rays: [{ x: 44, z: 182, y: 3, r: 2.4, h: 16 }, { x: 44, z: 143, y: 1.4, r: 4, h: 18 }, { x: 8, z: 104, y: 5.25, r: 2, h: 14 }, { x: 80, z: 132, y: 2.25, r: 2.6, h: 15 }, { x: 44, z: 98, y: 0, r: 2.6, h: 18 }, { x: 44, z: 26, y: 3, r: 4.4, h: 18 }],
    hall: [30, 172, 58, 192], nest: [28, 48, 60, 72],
    build(w, set, rnd) {
      props.gateArch(set, 44, 3, 198, 0, 5.1, 4.58);
      const A = (a, b, c, d, h, r) => props.rootArc(set, a, 2.9, b, c, 2.9, d, h, r, 'bark');
      A(32, 174, 40, 190, 3.2, 0.34); A(56, 176, 50, 188, 3, 0.3); A(20, 126, 36, 130, 4.2, 0.4); A(68, 128, 54, 126, 4.6, 0.42); A(20, 160, 30, 156, 2.6, 0.3); A(66, 158, 58, 162, 2.8, 0.3);
      A(4, 104, 16, 112, 3.4, 0.34); A(76, 122, 84, 146, 3.6, 0.34); A(26, 82, 40, 88, 3.4, 0.34); A(62, 84, 50, 110, 3.8, 0.36); A(30, 50, 40, 68, 3.6, 0.36); A(58, 52, 50, 70, 3.2, 0.32); A(30, 16, 38, 36, 4.6, 0.44); A(58, 14, 50, 36, 4.8, 0.42);
      for (const [x, z, k] of [[32, 188, 0.5], [56, 174, 0.4], [20, 158, 0.6], [66, 128, 0.5], [4, 128, 0.5], [16, 102, 0.4], [84, 122, 0.5], [76, 146, 0.4], [26, 112, 0.5], [62, 82, 0.6], [30, 68, 0.45], [58, 50, 0.5], [30, 14, 0.55], [58, 36, 0.5]]) props.shroom(set, x, 3, z, rnd, k);
      for (const [x, z, k] of [[34, 186, 0.6], [54, 176, 0.55], [22, 160, 0.65], [64, 126, 0.6], [14, 126, 0.6], [82, 136, 0.65], [69, 83, 0.65], [26, 82, 0.6], [30, 52, 0.6], [30, 20, 0.7], [58, 20, 0.7]]) props.glowShroom(set, x, w.hAt(x, z), z, rnd, k);
    },
    extra(g) {
      if (g.save.flags.hard) {
        const w = g.world;
        g.spawn(new Burrower({ x: 38, y: w.hAt(38, 62), z: 62 }));
        g.spawn(new SapGall({ x: 50, y: w.hAt(50, 56), z: 56 }));
      }
    },
    tick(g, st) {
      const f = g.save.flags, p = g.player; if (p.busy) return;
      if (!f.tocon_g1 && cleared(g, this.hall)) st.openGate(g, 1);
      if (!f.tocon_g3) { const q = g.ents.filter((e) => e.kind === 'chime'); if (q.length > 2 && q.every((e) => e.ring > 0)) st.openGate(g, 3); }
      if (!f.tocon_g5 && f.spin_tocon1) { g.save.spawn = 'nest'; st.openGate(g, 5); }
      if (f.tocon_g5 && !f.tocon_g6) {
        if (p.z < 82 && g.save.spawn !== 'nest') { g.save.spawn = 'nest'; g.saveGame(); }
        const g5 = g.ents.find((e) => e.id === 5 && e.set);
        if (!this.shut && p.z < 69 && p.z > 48 && g5.open > 0.9) { this.shut = true; g5.set(g, false); st.trap(g); }
        if (cleared(g, this.nest)) { if (this.shut) g5.set(g, true); this.shut = false; g.save.spawn = 'boss'; st.openGate(g, 6); }
      }
      if (f.tocon_g6 && p.z < 48 && g.save.spawn !== 'boss') { g.save.spawn = 'boss'; g.saveGame(); }
    },
  }),
};

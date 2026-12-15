// Acto II y segunda mazmorra: Las Ramas Bajas (copa aérea), El Musgal (sotobosque húmedo)
// y Las Raíces Hundidas (cuatro salas y El Ciervo Volante).
import { props } from './models.js';
import { grid, cleared } from './zones2.js';
import { TalismanPickup } from './entities.js';

const PI = Math.PI;

// ------------------------------------------------------------ Las Ramas Bajas: copas, puentes de rama y soplillos
const ram = grid(44, 36);
ram.rect(0, 16, 10, 20, '8')                                                   // entrada desde el Helechal
  .rect(11, 18, 15, 19, '8')                                                   // puente 1
  .rect(16, 13, 25, 23, '8')                                                   // copa central
  .rect(20, 24, 21, 26, '8').rect(17, 27, 25, 32, '6')                         // rama sur baja
  .rect(30, 26, 36, 32, 'a')                                                   // mirador sureste (piñón 1 y cofre)
  .rect(26, 18, 29, 19, '8').rect(30, 14, 38, 22, '8')                         // rama este (molinillo)
  .rect(34, 11, 35, 13, '8').rect(32, 6, 38, 10, '8')                          // santuario este (verja 1)
  .rect(23, 5, 27, 8, 'a')                                                     // peldaño norte intermedio
  .rect(8, 3, 18, 9, 'c')                                                      // corona alta (Espora ligera)
  .row('p', 0, 24, 18).row('p', 11, 15, 19).row('p', 26, 37, 18).row('p', 26, 29, 19)
  .col('p', 20, 18, 26).col('p', 21, 18, 26).col('p', 34, 9, 17).col('p', 35, 9, 17)
  .put('o', 6, 17)
  .put('w', 19, 15).put('w', 23, 21).put('s', 21, 18).put('u', 20, 14)
  .put('u', 18, 28).put('d', 23, 30)
  .put('a', 33, 29).put('n', 35, 31).put('k', 35, 27).put('u', 31, 27)
  .put('a', 34, 20).put('w', 32, 16).put('W', 36, 17).put('1', 34, 12)
  .put('c', 35, 7).put('n', 37, 9).put('u', 32, 8)
  .put('u', 25, 6).put('d', 25, 7)
  .put('s', 15, 6).put('w', 12, 8).put('d', 16, 4)
  .scatter('f', 12, 2, 16, 10, 20, '8').scatter('f', 14, 16, 13, 25, 23, '8')
  .scatter('f', 10, 17, 27, 25, 32, '6').scatter('f', 8, 30, 14, 38, 22, '8')
  .scatter('g', 14, 16, 13, 25, 23, '8').scatter('g', 10, 30, 14, 38, 22, '8')
  .scatter('g', 8, 8, 3, 18, 9, 'c').scatter('f', 8, 8, 3, 18, 9, 'c')
  .scatter('m', 6, 8, 3, 38, 32)
  .clear(0, 17, 5, 19).clear(11, 18, 15, 19).clear(26, 18, 29, 19).clear(20, 24, 21, 26)
  .clear(33, 11, 36, 14).clear(9, 5, 11, 7).clear(19, 13, 21, 15).clear(17, 27, 19, 29);

// ------------------------------------------------------------ El Musgal: sotobosque luminoso y camino a Las Raíces
const mus = grid(42, 38);
mus.rect(38, 22, 41, 24, '2')                                                  // entrada desde el Arroyo
  .rect(28, 18, 37, 32, '2')                                                   // pradera este
  .rect(24, 15, 27, 34, '1')                                                   // arroyo húmedo central
  .rect(10, 18, 23, 33, '2')                                                   // isla central de musgo
  .rect(15, 23, 17, 26, '1')                                                   // poza interior (obstáculo de la piña)
  .rect(3, 20, 8, 27, '2').rect(9, 23, 9, 24, '2')                             // gruta oeste tras telaraña (Savia tibia)
  .rect(4, 30, 8, 34, '2').rect(8, 30, 9, 32, '1')                             // rincón suroeste tras agua (piñón y cofre)
  .rect(19, 13, 20, 17, '2')                                                   // paso norte (verja 1)
  .rect(12, 4, 28, 12, '2').rect(13, 6, 15, 10, '1')                           // claro de las raíces
  .rect(29, 6, 33, 10, '4').ramp(27, 8, 28, 9, '>', '2')                       // repisa del cofre corazón
  .rect(19, 0, 20, 3, '2')                                                     // boca de Las Raíces Hundidas
  .row('p', 28, 41, 23).col('p', 19, 0, 17).col('p', 20, 0, 17)
  .put('o', 32, 20).put('G', 31, 27).put('A', 34, 29).put('d', 35, 19)
  .put('P', 19, 28).put('_', 13, 21)
  .put('C', 16, 30).put('A', 12, 24).put('1', 19, 15)
  .put('y', 9, 23).put('d', 4, 21)
  .put('n', 5, 32).put('k', 6, 34)
  .put('G', 23, 8).put('A', 16, 7).put('c', 31, 8).put('d', 13, 11)
  .scatter('T', 6, 28, 18, 37, 32, '2').scatter('T', 5, 12, 4, 28, 12, '2')
  .scatter('f', 26, 3, 4, 37, 34, '2').scatter('g', 28, 3, 4, 37, 34, '2')
  .scatter('m', 14, 3, 4, 37, 34, '2').scatter('r', 4, 28, 18, 37, 32, '2')
  .clear(30, 22, 41, 24).clear(18, 0, 21, 17).clear(11, 20, 21, 30)
  .clear(3, 22, 10, 25).clear(4, 30, 8, 34).clear(26, 7, 33, 10)
  .put('r', 18, 24).put('r', 14, 27);

// ------------------------------------------------------------ Las Raíces Hundidas: segunda mazmorra (4 salas + Ciervo Volante)
const rai = grid(36, 72);
rai.rect(17, 68, 18, 71, '4')                                                  // boca sur desde El Musgal
  .rect(6, 52, 29, 67, '4').rect(6, 56, 29, 61, '1').ramp(7, 60, 8, 61, 'v', '1') // Sala 1: Cámara de la Compuerta
  .rect(6, 52, 10, 55, '5').ramp(11, 53, 12, 54, '<', '4')                     // pasarela oeste de raíz
  .rect(25, 52, 29, 55, '5').ramp(23, 53, 24, 54, '>', '4')                    // pasarela este de raíz
  .rect(17, 48, 18, 51, '4')                                                   // paso 1 -> 2
  .rect(6, 33, 29, 47, '4')                                                    // Sala 2: Galería del Eco
  .rect(21, 37, 26, 42, '3').rect(22, 38, 22, 38, '4').rect(25, 41, 25, 41, '4') // foso de campanillas
  .rect(28, 32, 29, 32, '4').rect(27, 29, 31, 31, '4')                         // nicho tras telaraña (piñón y cofre)
  .rect(17, 29, 18, 32, '4')                                                   // paso 2 -> 3
  .rect(9, 18, 26, 28, '4')                                                    // Sala 3: Foso de Corteza (arena)
  .rect(17, 14, 18, 17, '4')                                                   // paso 3 -> 4 (jefe)
  .rect(11, 2, 24, 13, '4').rect(9, 4, 26, 11, '4')                            // Sala 4: Santuario del Ciervo
  .col('p', 17, 62, 71).col('p', 18, 62, 71).col('p', 17, 48, 55).col('p', 18, 48, 55)
  .col('p', 17, 29, 34).col('p', 18, 29, 34).col('p', 17, 14, 18).col('p', 18, 14, 18)
  // Sala 1
  .put('V', 10, 64).put('A', 14, 63).put('G', 23, 64).put('o', 26, 65)
  .put('d', 7, 53).put('A', 27, 53).put('W', 22, 54).put('1', 17, 50)
  // Sala 2
  .put('P', 14, 43).put('_', 9, 37)
  .put('q', 22, 38).put('q', 25, 41).put('2', 17, 31)
  .put('Y', 28, 32).put('n', 29, 30).put('c', 31, 30)
  // Sala 3 (arena)
  .put('C', 18, 23).put('G', 13, 21).put('A', 23, 21).put('o', 11, 27).put('d', 24, 27).put('3', 17, 16)
  // Sala 4 (jefe)
  .put('J', 17, 5).put('d', 11, 4).put('d', 24, 4)
  .scatter('m', 18, 6, 3, 29, 67)
  .clear(8, 36, 16, 44).clear(16, 14, 19, 71).clear(13, 4, 22, 12)
  .put('r', 12, 41).put('r', 11, 39).put('r', 14, 38);

export const ZONES4 = {
  ramas: Object.assign(ram.out(), {
    id: 'ramas', name: 'Las Ramas Bajas', theme: 'canopy', backdrop: 'canopy', backY: -18,
    sky: 'sky', song: 'ramas', noWater: true, wallH: -18, updraft: 10, chest: 'heart',
    critters: { butterfly: 14 },
    env: { fogC: [0.58, 0.72, 0.52], fogP: [18, 108, 0.88], grade: [1.06, 1.02, 0.92], tint: [1.02, 1.0, 0.94, 1], amb: [0.84, 0.86, 0.76], lcol: [0.6, 0.52, 0.32] },
    cam: { dist: 8.2, pitch: 0.44 },
    spawns: { west: [4.5, 37, PI / 2] },
    exits: [{ x0: -2, x1: 1.4, z0: 34, z1: 40, to: 'helechal', spawn: 'east' }],
    lights: [
      { x: 20, y: 9.6, z: 12, r: 10, col: [1.0, 0.92, 0.52], k: 0.44 },
      { x: 71, y: 6.6, z: 16, r: 9, col: [1.0, 0.84, 0.42], k: 0.36 },
    ],
    rays: [
      { x: 20, z: 12, y: 9.0, r: 3.0, h: 16, a: 0.16 },
      { x: 42, z: 38, y: 6.0, r: 3.2, h: 18 },
      { x: 71, z: 16, y: 6.0, r: 2.6, h: 16 },
      { x: 67, z: 58, y: 7.5, r: 2.4, h: 15 },
    ],
    build(w, set, rnd) {
      props.gateArch(set, 2.4, 6.0, 37, PI / 2, 5.2, 4.6);
      props.branchBridge(set, 21.5, 6.0, 38, 32.5, 6.0, 38, 3.8);
      props.branchBridge(set, 51.5, 6.0, 38, 60.5, 6.0, 38, 3.8);
      props.branchBridge(set, 42, 6.0, 47.5, 42, 6.0, 54.5, 3.6);
      props.rootArc(set, 17, 8.9, 9, 25, 8.9, 17, 4.8, 0.45, 'bark');
      props.rootArc(set, 65, 5.9, 12, 77, 5.9, 12, 4.4, 0.42, 'bark');
      props.giantFern(set, 48, 6.0, 30, rnd, 2.8);
      props.giantFern(set, 46, 4.5, 62, rnd, 2.9);
      props.giantFern(set, 74, 6.0, 42, rnd, 2.6);
    },
    extra(g) {
      const w = g.world;
      g.spawn(new TalismanPickup({ x: 20, y: w.hAt(20, 12), z: 12 }, g, 'espora'));
    },
    tick(g, st) {
      if (!g.save.flags.ramas_g1 && g.save.flags.spin_ramas1 && !g.player.busy) st.openGate(g, 1);
    },
  }),

  musgal: Object.assign(mus.out(), {
    id: 'musgal', name: 'El Musgal', theme: 'moss', sky: 'sky', song: 'musgal',
    waterHi: 1.5, updraft: 8, chest: 'heart', critters: { firefly: 18, frog: 8 },
    env: { fogC: [0.28, 0.52, 0.48], fogP: [14, 78, 0.92], grade: [0.94, 1.04, 1.0], tint: [0.95, 1.0, 0.98, 1], amb: [0.72, 0.84, 0.8], lcol: [0.46, 0.56, 0.44], glow: 1.25 },
    cam: { dist: 7.4, pitch: 0.46 },
    spawns: { east: [78, 47, -PI / 2], north: [40, 6.5, 0] },
    exits: [
      { x0: 82.7, x1: 86, z0: 44, z1: 50, to: 'arroyo', spawn: 'west' },
      { x0: 37, x1: 43, z0: -2, z1: 1.4, to: 'raices', spawn: 'south' },
    ],
    lights: [
      { x: 10, y: 2.2, z: 48, r: 10.5, col: [0.24, 0.95, 0.78], k: 0.54 },
      { x: 66, y: 2.2, z: 47, r: 9.5, col: [0.35, 0.85, 0.72], k: 0.36 },
      { x: 33, y: 2.2, z: 50, r: 11, col: [0.28, 0.84, 0.78], k: 0.38 },
      { x: 40, y: 2.4, z: 10, r: 11, col: [0.96, 0.72, 0.32], k: 0.42 },
      { x: 62, y: 3.5, z: 17, r: 8.5, col: [1.0, 0.78, 0.36], k: 0.4 },
      { x: 11, y: 2.2, z: 65, r: 8, col: [0.26, 0.9, 0.76], k: 0.42 },
    ],
    rays: [
      { x: 10, z: 48, y: 1.5, r: 2.4, h: 15, a: 0.14 },
      { x: 40, z: 16, y: 1.5, r: 3.0, h: 17 },
      { x: 64, z: 46, y: 1.5, r: 2.5, h: 16 },
    ],
    build(w, set, rnd) {
      props.gateArch(set, 80.5, 1.5, 47, PI / 2, 4.8, 4.4);
      props.gateArch(set, 40, 1.5, 3.2, 0, 5.2, 4.8);
      props.rootArc(set, 34.5, 1.5, 1.2, 45.5, 1.5, 1.2, 5.0, 0.55, 'bark');
      props.hollowLog(set, 66, 1.5, 47, 7.6, 2.6, PI / 2);
      for (const [x, z, k] of [
        [7.5, 44, 0.75], [13.5, 52, 0.7], [8, 52.5, 0.6],
        [57.5, 42, 0.65], [58, 53, 0.6], [46, 38, 0.7],
        [23, 62, 0.65], [34, 10, 0.72], [46, 10, 0.72], [15, 67, 0.65],
      ]) props.glowShroom(set, x, w.hAt(x, z), z, rnd, k);
    },
    extra(g) {
      const w = g.world;
      g.spawn(new TalismanPickup({ x: 10, y: w.hAt(10, 48), z: 48 }, g, 'savia'));
    },
    tick(g, st) {
      if (!g.save.flags.musgal_g1 && g.ents.some((e) => e.held) && !g.player.busy) st.openGate(g, 1);
    },
  }),

  raices: Object.assign(rai.out(), {
    id: 'raices', name: 'Las Raíces Hundidas', theme: 'burrow', sky: 'skyDark', song: 'raices',
    waterHi: 1.8, updraft: 9, chest: 'dew20', critters: { firefly: 22 },
    env: { fogC: [0.04, 0.07, 0.07], fogP: [8, 42, 0.97], grade: [0.95, 1.03, 1.02], tint: [0.78, 0.84, 0.82, 1], amb: [0.56, 0.62, 0.58], lcol: [0.52, 0.6, 0.44], glow: 1.55 },
    cam: { dist: 7.2, pitch: 0.48 },
    spawns: { south: [36, 138.5, PI], boss: [36, 35, PI] },
    exits: [{ x0: 33, x1: 39, z0: 142.6, z1: 146, to: 'musgal', spawn: 'north' }],
    arena: [18, 36, 54, 56],
    bossTriggerZ: 28,
    bossGateId: 3,
    bossRewardPos: [36, 10],
    lights: [
      { x: 36, y: 3.6, z: 132, r: 12, col: [0.95, 0.72, 0.34], k: 0.42 },
      { x: 22, y: 3.4, z: 122, r: 12, col: [0.24, 0.84, 0.86], k: 0.44 },
      { x: 48, y: 3.4, z: 112, r: 12, col: [0.28, 0.88, 0.78], k: 0.42 },
      { x: 22, y: 3.6, z: 80, r: 12, col: [0.92, 0.7, 0.34], k: 0.38 },
      { x: 48, y: 3.6, z: 79, r: 11, col: [0.3, 0.88, 0.82], k: 0.44 },
      { x: 59, y: 3.6, z: 61, r: 8, col: [1.0, 0.8, 0.36], k: 0.46 },
      { x: 36, y: 3.6, z: 46, r: 14, col: [0.95, 0.6, 0.24], k: 0.42 },
      { x: 36, y: 4.0, z: 16, r: 18, col: [1.0, 0.66, 0.24], k: 0.5 },
      { x: 22, y: 3.6, z: 16, r: 9, col: [0.28, 0.9, 0.8], k: 0.38 },
      { x: 50, y: 3.6, z: 16, r: 9, col: [0.28, 0.9, 0.8], k: 0.38 },
    ],
    rays: [
      { x: 36, z: 130, y: 3.0, r: 2.4, h: 15 },
      { x: 36, z: 80, y: 3.0, r: 2.8, h: 16 },
      { x: 36, z: 46, y: 3.0, r: 3.0, h: 16 },
      { x: 36, z: 16, y: 3.0, r: 4.2, h: 18 },
    ],
    build(w, set, rnd) {
      props.gateArch(set, 36, 3, 142, 0, 5.1, 4.55);
      const A = (a, b, c, d, h, r) => props.rootArc(set, a, 2.9, b, c, 2.9, d, h, r, 'bark');
      A(16, 126, 28, 134, 3.6, 0.38); A(56, 126, 44, 134, 3.6, 0.36);
      A(14, 108, 26, 112, 4.2, 0.4); A(58, 108, 46, 112, 4.2, 0.4);
      A(14, 70, 22, 92, 4.0, 0.38); A(58, 70, 50, 92, 3.8, 0.36);
      A(20, 40, 28, 54, 3.8, 0.38); A(52, 40, 44, 54, 3.8, 0.38);
      A(20, 8, 28, 26, 4.8, 0.44); A(52, 8, 44, 26, 4.8, 0.44);
      for (const [x, z, k] of [
        [15, 133, 0.65], [56, 133, 0.6], [14, 106, 0.7], [56, 106, 0.65],
        [14, 92, 0.65], [56, 70, 0.7], [56, 60, 0.6],
        [20, 38, 0.65], [52, 54, 0.65],
        [20, 10, 0.75], [52, 10, 0.75], [20, 22, 0.7], [52, 22, 0.7],
      ]) props.glowShroom(set, x, w.hAt(x, z), z, rnd, k);
    },
    extra(g) {
      for (const e of g.ents) if (e.lid === 'raices1' || e.lid === 'raices2') e.lid = e.z > 90 ? 'raices1' : 'raices2';
    },
    tick(g, st) {
      const f = g.save.flags, p = g.player;
      if (p.busy) return;
      if (!f.raices_g1 && f.spin_raices1) st.openGate(g, 1);
      if (!f.raices_g2 && g.ents.some((e) => e.held)) {
        const q = g.ents.filter((e) => e.kind === 'chime');
        if (q.length > 1 && q.every((e) => e.ring > 0)) st.openGate(g, 2);
      }
      if (!f.raices_g3 && f.raices_g2 && cleared(g, this.arena)) {
        g.save.spawn = 'boss';
        st.openGate(g, 3);
      }
      if (f.raices_g3 && p.z < 37 && g.save.spawn !== 'boss') {
        g.save.spawn = 'boss';
        g.saveGame();
      }
    },
  }),
};

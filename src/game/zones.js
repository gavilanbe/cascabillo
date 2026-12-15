// Las zonas. Dos capas por mapa: alturas (dígito × 0,75; «#» = talud) y objetos.
// Rampas: ^ v < > (hacia dónde suben). El agua es la altura «1».
import { props } from './models.js';
import { shade } from '../engine/mesh.js';
import { TalismanPickup, MusicalChime, Chest } from './entities.js';
import { ZONES2, grid } from './zones2.js';
import { ZONES3 } from './zones3.js';
import { ZONES4 } from './zones4.js';

const blank = (w, n) => Array.from({ length: n }, () => '.'.repeat(w));
const wallRows = (w, n) => Array.from({ length: n }, () => '#'.repeat(w));

const epi = grid(24, 24);
epi.blob(11.5, 11.5, 10.6, 10.6, '4').blob(11.5, 11.5, 9.0, 9.0, '5').blob(11.5, 11.5, 7.2, 7.2, '6')
  .scatter('T', 6, 1, 1, 22, 22, '4').scatter('f', 18, 1, 1, 22, 22, '4').scatter('f', 14, 1, 1, 22, 22, '5')
  .scatter('m', 8, 1, 1, 22, 22, '5').clear(6, 6, 17, 17);

export const ZONES = {
  claro: {
    id: 'claro', name: 'El Claro de la Encina', theme: 'forest', sky: 'sky', song: 'claro',
    env: { fogC: [0.44, 0.64, 0.5], fogP: [14, 72, 0.92], grade: [1.03, 1.0, 0.93], tint: [1, 1, 1, 1], amb: [0.8, 0.82, 0.74], lcol: [0.5, 0.46, 0.34] },
    cam: { dist: 6.4, pitch: 0.42 },
    h: [
      '###########22###########',
      '###########22###########',
      '###########22###########',
      '###########22###########',
      '#######2222222222#######',
      '#####22222222222222#####',
      '####2222222222222222####',
      '###22222222222222111##2#',
      '###22222222222222111222#',
      '###22222222222222111##2#',
      '###3#222222222222111####',
      '###3#22222222222222#####',
      '##4444222222222222222###',
      '444444222222222222222222',
      '444444222222222222222222',
      '##4444222222222222222###',
      '####22222222222222222###',
      '#####222222222222222####',
      '######2222222222222#####',
      '########22222222########',
      ...wallRows(24, 4),
    ],
    f: [
      '...........pp...........',
      '...........pp...........',
      '...........pp...........',
      '...........bb...........',
      '.......fg..pp..gf.......',
      '.....T.gg..pp...ngg.....',
      '....f......pp.....gdf...',
      '...g.......pp..m........',
      '...gg......p.........b..',
      '...p..g....p............',
      '...v......pSp...........',
      '...v.....pp.Np....r.....',
      '..f.d....pp.....t.g.....',
      '..g.......pp......gg.j..',
      '....L......p........f...',
      '..m.g......pp..d........',
      '.....f...h.pp.h..g.U....',
      '......g....pp....f......',
      '........n..pp...........',
      ...blank(24, 5),
    ],
    spawns: { start: [24, 30.5, Math.PI], north: [24, 4.5, 0], west: [3.6, 28, Math.PI / 2], east: [44.4, 28, -Math.PI / 2] },
    exits: [{ x0: 21, x1: 27, z0: -1, z1: 1.3, to: 'arroyo', spawn: 'south' }, { x0: -2, x1: 1.3, z0: 26, z1: 30, to: 'hondonada', spawn: 'east' }, { x0: 46.7, x1: 50, z0: 26, z1: 30, to: 'helechal', spawn: 'west' }],
    falls: [{ x: 39.9, z: 17, dir: -Math.PI / 2, y0: 1.35, y1: 5.6, w: 1.9 }],
    lights: [{ x: 45, y: 2.0, z: 17, r: 7.5, col: [1.0, 0.72, 0.34], k: 0.45 }],
    rays: [{ x: 26.4, z: 34.8, y: 1.56, r: 2.45, h: 8.7, a: 0.34 },
      { x: 15, z: 18.5, y: 1.55, r: 1.85, h: 13, a: 0.21 }, { x: 23, z: 21, y: 1.5, r: 2.6, h: 17 }, { x: 9, z: 29, y: 3, r: 1.8, h: 12 }],
    build(w, set, rnd) {
      props.oak(set, 24, 1.5, 45, rnd); w.solids.push({ x: 24, z: 45, r: 6.1, camR: 8.7 });
      props.gateArch(set, 24, 1.5, 2.6, 0, 4.8, 4.4);
      props.gateArch(set, 2.4, 3.0, 28, Math.PI / 2, 4.8, 4.4);
      props.gateArch(set, 45.6, 1.5, 28, Math.PI / 2, 4.8, 4.4);
    },
    extra(g) {
      g.spawn(new TalismanPickup({ x: 45, y: g.world.hAt(45, 17), z: 17 }, g, 'pua'));
    },
  },
  arroyo: {
    id: 'arroyo', name: 'El Arroyo', theme: 'forest', sky: 'sky', song: 'arroyo', current: [0.9, 0], currentEnd: 40,
    env: { fogC: [0.5, 0.72, 0.62], fogP: [16, 84, 0.9], grade: [1.0, 1.02, 0.97], tint: [1, 1, 1, 1], amb: [0.8, 0.84, 0.78], lcol: [0.5, 0.48, 0.36] },
    cam: { dist: 6.8, pitch: 0.44 },
    h: [
      ...wallRows(26, 1),
      ...Array.from({ length: 6 }, () => '####333333333333333333####'),
      '####333333333333333333####',
      '####333333333333333333####',
      '#####3333333333333333#####',
      '####333333333333333333####',
      '####333333333333333333####',
      '####333333333333333333####',
      '#####33333333333333333####',
      '####2222222222222222######',
      '####2222222222222222######',
      '#2#22222222222222222##22##',
      '#2#22222222222222222##22##',
      '#21111111111111111111111##',
      '#2111111111111111111111111',
      '#2111111111111111111111111',
      '#2#11111111111111111111###',
      '###222222222222222222#####',
      '###2222222222222222222####',
      '##22222222222222222222####',
      '##222222222222222222222###',
      '##222222222222222222222###',
      '22222222222222222222222###',
      '2222222222222222222222####',
      '####22222222222222222#####',
      '######222222222222########',
      '###########2222###########',
      '############22############',
      '############22############',
    ],
    f: [
      ...blank(26, 1),
      '.....f..d.........f.......',
      '....T................T....',
      ...blank(26, 3),
      '....f................f....',
      '.....T..............T.....',
      '....n.f...........f.......',
      '......g..a...h..a..g......',
      '.....T......pp.......T....',
      '.......w....pp....w.......',
      '....g.......pp......gd....',
      '......gg....pp...g........',
      '............^^............',
      '....f.......pp.....T......',
      '...g...x....pp...g....c...',
      '...gg.......pp...h....dn..',
      '..........................',
      '......R..........R........',
      '............R.............',
      '..........................',
      '....f.......pp......f.....',
      '...T........pp............',
      '..m.........pp.....gg.....',
      '..mM..x.....pp....g.k.....',
      '...m........pp.......d....',
      'ppppp...g...pp..x.........',
      'ppppp.......pp....T.......',
      '....f..d.h..pp...f........',
      '......g.....pp............',
      '............pp............',
      '............pp............',
      '............pp............',
    ],
    spawns: { south: [26, 64.5, Math.PI], mouth: [26, 17.5, 0], east: [47, 40, -Math.PI / 2], west: [4.2, 56, Math.PI / 2] },
    exits: [{ x0: 23, x1: 29, z0: 66.8, z1: 70, to: 'claro', spawn: 'north' }, { x0: 24.4, x1: 27.6, z0: 13, z1: 15.7, to: 'tocon', spawn: 'south', need: 'sealOpen' }, { x0: 50.7, x1: 54, z0: 38, z1: 42, to: 'charca', spawn: 'west' }, { x0: -2, x1: 1.3, z0: 54, z1: 58, to: 'musgal', spawn: 'east' }],
    chimeReward: { x: 3.1, z: 33.0 },
    falls: [{ x: 4.6, z: 39, dir: Math.PI / 2, y0: 1.35, y1: 6.4, w: 2.6 }],
    lights: [{ x: 3.0, y: 2.2, z: 38.5, r: 8.5, col: [0.32, 0.78, 0.92], k: 0.42 }, { x: 3.1, y: 2.2, z: 33.5, r: 6, col: [1.0, 0.82, 0.4], k: 0.36 }],
    rays: [{ x: 26, z: 19, y: 2.25, r: 3.2, h: 20 }, { x: 12, z: 52, y: 1.5, r: 2.4, h: 16 }, { x: 40, z: 50, y: 1.5, r: 2, h: 15 }],
    build(w, set, rnd) {
      props.bigStump(set, 26, 2.25, 6, rnd); w.solids.push({ x: 26, z: 6, r: 8.55 });
      props.gateArch(set, 26, 1.5, 65.5, 0, 4.8, 4.4);
      props.gateArch(set, 49.5, 1.35, 40, Math.PI / 2, 4.8, 4.6);
      props.gateArch(set, 2.4, 1.5, 56, Math.PI / 2, 4.8, 4.4);
    },
    extra(g) {
      const w = g.world;
      for (const [note, x, z] of [[1, 2.8, 35.0], [3, 2.8, 38.5], [5, 2.8, 42.0]]) {
        g.spawn(new MusicalChime({ x, y: w.hAt(x, z), z }, g, note));
      }
      const r = this.chimeReward;
      if (g.save.flags.arroyo_chimes && !g.save.flags.chest_arroyo_mc) {
        g.spawn(new Chest({ x: r.x, y: w.hAt(r.x, r.z), z: r.z }, g, 'arroyo_mc', 'dew20'));
      }
    },
  },
  cima: {
    id: 'cima', name: 'La Cima', theme: 'stump', backdrop: 'forest', backY: -25, sky: 'skyDusk', song: 'final', noWater: true, wallH: -24,
    env: { fogC: [0.98, 0.78, 0.56], fogP: [26, 150, 0.9], grade: [1.08, 1.0, 0.9], tint: [1.05, 0.98, 0.9, 1], amb: [0.85, 0.75, 0.66], lcol: [0.7, 0.5, 0.3], glow: 1.2 },
    cam: { dist: 7, pitch: 0.3 },
    h: ['############', '####kkkk####', '###kkkkkk###', '##kkkkkkkk##', '#kkkkkkkkkk#', '#kkkkkkkkkk#', '#kkkkkkkkkk#', '#kkkkkkkkkk#', '##kkkkkkkk##', '###kkkkkk###', '####kkkk####', '############'],
    f: blank(12, 12),
    spawns: { start: [12, 15, Math.PI] }, exits: [],
    rays: [{ x: 12, z: 14.8, y: 15, r: 2.6, h: 22, a: 0.16 }],
    build(w, set) {
      set('ringsBig').disc(10.6, 15.16, 18, { cx: 12, cz: 12, color: (x, z) => shade(0.62 - 0.02 * Math.hypot(x, z)) });
    },
  },
  epilogo: Object.assign(epi.out(), {
    id: 'epilogo', name: 'El Claro Nuevo', theme: 'meadow', backdrop: 'meadow', backY: -10, sky: 'skyDusk', song: 'final', noWater: true, wallH: -10,
    env: { fogC: [0.96, 0.76, 0.54], fogP: [24, 140, 0.9], grade: [1.07, 1.0, 0.9], tint: [1.04, 0.97, 0.89, 1], amb: [0.85, 0.76, 0.65], lcol: [0.7, 0.52, 0.32], glow: 1.15 },
    cam: { dist: 7, pitch: 0.32 },
    spawns: { start: [24, 24, Math.PI] }, exits: [], sproutPos: [24, 24],
    rays: [{ x: 24, z: 24, y: 4.5, r: 3.4, h: 20, a: 0.16 }, { x: 15, z: 18, y: 4.5, r: 2.2, h: 16, a: 0.11 }, { x: 33, z: 28, y: 4.5, r: 2.2, h: 16, a: 0.11 }],
  }),
};
Object.assign(ZONES, ZONES2, ZONES3, ZONES4);

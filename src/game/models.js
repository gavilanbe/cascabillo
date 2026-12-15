// Modelado por código: personajes, enemigos y decorado. Poca geometría, bien teñida.
import { MB, shade, GREY } from '../engine/mesh.js';
import { M4, TAU, lerp, clamp } from '../engine/math.js';
import { material } from '../engine/gl.js';
import { burstMesh, samaraParts2, heroParts2 } from './chars.js';

const PI = Math.PI;
// Perfil de esfera/elipsoide para tornear: n segmentos, radio r, semialtura h.
export function sph(r, h = r, n = 6, y0 = 0) { const o = []; for (let k = 0; k <= n; k++) { const a = -PI / 2 + (k / n) * PI; o.push([Math.max(0.0001, Math.cos(a) * r), y0 + Math.sin(a) * h]); } return o; }
const litc = (x, y, z, t, ang, nx, ny, nz) => shade(0.52 + 0.42 * ny + 0.1 * nx);
const flat = (c) => () => c;
const DARK = [0.06, 0.05, 0.07, 1];

export function tube(mb, pts, rad, sides = 5, o = {}) {
  const { uRep = 1, vRep = 1, color = null } = o, n = pts.length, base = mb.count;
  for (let k = 0; k < n; k++) {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], t = k / (n - 1);
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const up = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let bx = up[1] * tz - up[2] * ty, by = up[2] * tx - up[0] * tz, bz = up[0] * ty - up[1] * tx; const bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
    const cx = ty * bz - tz * by, cy = tz * bx - tx * bz, cz = tx * by - ty * bx;
    const r = typeof rad === 'function' ? rad(t) : rad;
    for (let s = 0; s <= sides; s++) {
      const ang = (s / sides) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = bx * ca + cx * sa, ny = by * ca + cy * sa, nz = bz * ca + cz * sa;
      mb.v(pts[k][0] + nx * r, pts[k][1] + ny * r, pts[k][2] + nz * r, (s / sides) * uRep, t * vRep, nx, ny, nz, color ? color(t, nx, ny, nz) : shade(0.5 + 0.4 * ny));
    }
  }
  const w = sides + 1;
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < sides; s++) { const a = base + k * w + s; mb.quadI(a, a + 1, a + w + 1, a + w); }
  return mb;
}

export function makeMaterials(T) {
  const m = material, lit = 0.55;
  return {
    enamel:m({t0:T.plain,lit:.96}),
    bast:m({t0:T.plain}),
    duff:m({t0:T.plain,sway:.032,cast:false}),
    fronds:m({t0:T.plain,sway:.153,cast:false}),
    drizzle:m({t0:T.plain,blend:'blend',cast:false,order:6}),
    raft:m({t0:T.plain,lit:.3,sway:-.023}),
    raftLight:m({t0:T.plain,lit:.32,emit:1.04,cast:false,sway:-.023}),
    streak:m({t0:T.plain,blend:'blend',cast:false,order:8,emit:.62}),
    painted:m({t0:T.plain,lit:.3}),
    lantern:m({t0:T.plain,lit:.32,emit:1.04,cast:false}),
    gravel:m({ t0:T.plain, cast:false }),
    herb: m({ t0: T.plain, sway: 0.058, cast: false }),
    wildflower: m({ t0: T.plain, sway: 0.058, emit: 0.24, cast: false }),
    sole:m({t0:T.sole, mode:4, blend:'decal', cast:false}),
    groundShade: m({ t0: T.dot, mode: 4, blend: 'decal', tint: [0.03,0.045,0.11,1] }),
    grass: m({ terrain:1, t0: T.grass, t1: T.moss }), path: m({ terrain:2, t0: T.grass, t1: T.dirt }), bed: m({ t0: T.riverbed }),
    burrowFloor: m({ terrain:1, t0: T.burrowFloor, t1: T.dirt }), burrowPath: m({ terrain:2, t0: T.burrowFloor, t1: T.dirt }),
    mossFloor: m({ terrain:1, t0: T.mossFloor, t1: T.moss }), mossPath: m({ terrain:2, t0: T.mossFloor, t1: T.dirt }),
    boulder:m({ t0:T.rock, t1:T.moss, terrain:4 }),
    rock: m({ t0:T.rock, t1:T.moss, terrain:3 }), bark: m({ t0: T.bark }), root: m({ t0: T.root }), rings: m({ t0: T.rings, clamp: true }), ringsBig: m({ t0: T.ringsBig, clamp: true }),
    woodFloor: m({ terrain:1, t0: T.woodFloor, t1: T.resin }), woodPath: m({ terrain:2, t0: T.woodFloor, t1: T.dirt }), woodTop: m({ t0: T.woodTop }), woodWall: m({ t0: T.woodWall }),
    leafMass: m({ cast: false, t0: T.leafMass, sway: 0.07 }),
    leaves: m({ cast: false, t0: T.leaves, blend: 'cutout', cut: 0.5, sway: 0.12 }), autumn: m({ cast: false, t0: T.autumn, blend: 'cutout', cut: 0.5, sway: 0.12 }),
    tuft: m({ t0: T.tuft, blend: 'cutout', cut: 0.5, sway: 0.09 }), fern: m({ t0: T.fern, blend: 'cutout', cut: 0.5, sway: 0.07 }),
    bramble: m({ t0: T.bramble, blend: 'cutout', cut: 0.5 }), litter: m({ cast: false, t0: T.leafbit, blend: 'cutout', cut: 0.5, clamp: true }),
    farTrunks: m({ cast: false, t0: T.farTrunks, fogK: 0.75 }), farTops: m({ cast: false, t0: T.farTops, blend: 'cutout', cut: 0.5, fogK: 0.8, sway: 0.1 }),
    sky: m({ t0: T.sky, mode: 3, blend: 'sky' }), skyDusk: m({ t0: T.skyDusk, mode: 3, blend: 'sky' }), skyDark: m({ t0: T.skyDark, mode: 3, blend: 'sky' }),
    water: m({ t0:T.waterA, t1:T.waterB, mode:1, surface:true, blend:'blend', sway:-.031, order:1 }),
    resin: m({ t0:T.waterA, t1:T.waterB, mode:1, surface:true, blend:'blend', sway:-.012, order:1 }),
    fall: m({ t0:T.fall, t1:T.waterB, mode:1, blend:'blend', pan:[0,-1.34,.036,-.74], order:2 }),
    lilies: m({ t0:T.plain, sway:-0.045, cast:false }),
    sunbeam: m({ t0:T.rays, mode:5, blend:'add', pan:[0.008,0,0,0], fogK:0, order:5 }),
    rays: m({ t0: T.rays, mode: 4, blend: 'add', tint: [1, 0.95, 0.7, 0.3], pan: [0.012, 0, 0, 0], fogK: 0, order: 5 }),
    dew: m({ t0: T.env, mode: 2, tint: [0.75, 1, 0.95, 1] }), gold: m({ t0: T.envGold, mode: 2 }),
    ink: m({ t0: T.plain, emit: -1, cast: false }),
    plain: m({ t0: T.plain }), plainLit: m({ t0: T.plain, lit }), glowAdd: m({ t0: T.dot, mode: 4, blend: 'add', fogK: 0, order: 6 }),
    shadow: m({ t0: T.dot, mode: 4, blend: 'decal', tint: [.072,.027,.093,.37], order: 0 }),
    stream: m({t0:T.stream,mode:4,blend:'add',fogK:.38,order:6}),
    flecks: m({t0:T.flecks,mode:4,blend:'blend',cut:.01,order:7}),
    lights: m({t0:T.flecks,mode:4,blend:'add',fogK:.28,order:8}),
    partAdd: m({ t0: T.spark, mode: 4, blend: 'add', fogK: 0, order: 8 }),
    wake: m({t0:T.wake,mode:4,blend:'blend',fogK:.62,order:5}),
    ringFx: m({ t0: T.ring, mode: 4, blend: 'add', fogK: 0, order: 6 }),
    arc: m({ t0: T.arc, mode: 4, blend: 'add', fogK: 0, order: 9 }),
    acorn: m({ t0: T.acorn, lit }), cap: m({ t0: T.cap, lit }), twig: m({ t0: T.twig, lit }), blade: m({ t0: T.blade, lit: 0.3 }), bladeGlow: m({ t0: T.blade, mode: 4, blend: 'add', fogK: 0, order: 6, depthWrite: false }),
    weevil: m({ t0: T.weevil, lit }), wasp: m({ t0: T.wasp, lit }), wing: m({ t0: T.wing, mode: 4, blend: 'blend', order: 7 }), gall: m({ t0: T.gall, lit }),
    shell: m({ t0: T.shell, lit }), slug: m({ t0: T.slug, lit }), shroomCap: m({ t0: T.shroomCap, lit }), shroomStem: m({ t0: T.shroomStem, lit }),
    feather: m({ t0: T.feather, lit }), jayWing: m({ t0: T.jayWing, lit }),
    plank: m({ t0: T.plank, lit: 0.6 }), paper: m({ t0: T.paper, lit: 0.25 }), hudBark: m({ t0: T.bark, lit: 0.6 }), hudFlat: m({ t0: T.white, mode: 4, blend: 'blend' }), hudRings: m({ t0: T.rings, clamp: true, lit: 0.2 }),
    sprout: m({ t0: T.sprout, lit: 0.3 }), petal: m({ t0: T.petal, lit: 0.3 }),
    toad: m({ t0: T.toad, lit }), biolum: m({ emit: 1, t0: T.biolum, lit: 0.25 }), chitin: m({ t0: T.chitin, lit: 0.6 }),
  };
}

// ---------------------------------------------------------------- piezas comunes y decorado
function shroomParts() {
  const cap = new MB(), stem = new MB();
  stem.lathe([[0.3, 0], [0.24, 0.5], [0.2, 1.05], [0.52, 1.12]], 8, { color: litc, vRep: 1 });
  cap.lathe([[0.001, 1.02], [0.5, 1.04], [0.86, 1.1], [0.8, 1.36], [0.52, 1.58], [0.2, 1.68], [0.001, 1.7]], 10, { color: (x, y, z, t, a, nx, ny) => shade(y < 1.1 ? 0.1 : 0.5 + 0.45 * ny), uRep: 2 });
  return { cap, stem };
}
function dropParts() {
  const dew = new MB().lathe([[0.001, 0], [0.12, 0.03], [0.17, 0.13], [0.14, 0.24], [0.06, 0.36], [0.001, 0.44]], 7, { color: flat(GREY), cy: -0.2 });
  const heart = new MB().lathe([[0.001, 0], [0.16, 0.04], [0.23, 0.18], [0.19, 0.33], [0.08, 0.5], [0.001, 0.6]], 8, { color: flat(GREY), cy: -0.28 });
  return { dew, heart };
}
function bellParts() {
  const stem = new MB(), bell = new MB();
  tube(stem, [[0, 0, 0], [0.05, 0.7, 0], [0.0, 1.25, 0.1], [0, 1.4, 0.32]], 0.04, 4, { color: () => [0.25, 0.42, 0.18, 1] });
  bell.lathe([[0.05, 0.02], [0.16, -0.06], [0.24, -0.26], [0.34, -0.42], [0.4, -0.44]], 8, { color: litc, uRep: 1 });
  bell.add(new MB().lathe(sph(0.06, 0.06, 3), 5, { color: flat([0.95, 0.85, 0.3, 1]) }), M4.trs(0, -0.4, 0));
  return { stem, bell };
}
function sproutParts() {
  const stem = new MB(), leaf = new MB();
  tube(stem, [[0, 0, 0], [0.03, 0.4, 0], [-0.02, 0.8, 0.02], [0, 1.1, 0]], (t) => lerp(0.05, 0.03, t), 5, { color: () => [0.42, 0.5, 0.3, 1] });
  const N = 8;
  for (let k = 0; k <= N; k++) {
    const t = k / N, w = 0.03 + 0.2 * Math.sin(PI * t) * (0.7 + 0.3 * Math.abs(Math.cos(t * PI * 3.5))), x = t * 0.75, y = 0.18 * Math.sin(t * PI * 0.8);
    leaf.v(x, y, -w, 0, 1 - t, 0, 1, 0, shade(0.6)); leaf.v(x, y + 0.02, 0, 0.5, 1 - t, 0, 1, 0, shade(0.8)); leaf.v(x, y, w, 1, 1 - t, 0, 1, 0, shade(0.6));
    if (k) { const a = (k - 1) * 3; leaf.quadI(a, a + 1, a + 4, a + 3); leaf.quadI(a + 1, a + 2, a + 5, a + 4); }
  }
  return { stem, leaf };
}

export function makeModels(r) {
  const build = (o) => { const out = {}; for (const k in o) out[k] = o[k].build(r); return out; };
  const G = {};
  G.hero = build(heroParts2());
  G.drop = build(dropParts());
  G.samara = build(samaraParts2()); G.bell = build(bellParts()); G.sprout = build(sproutParts());
  G.burst = burstMesh().build(r);
  G.ball = new MB().lathe(sph(1, 1, 5), 8, { color: litc }).build(r);
  G.husk = new MB().lathe([[0.001, 0], [0.07, 0.03], [0.2, 0.14], [0.3, 0.3], [0.335, 0.45], [0.32, 0.58], [0.27, 0.68], [0.001, 0.7]], 9, { color: (x, y, z, t, a, nx, ny) => { const c = shade(0.3 + 0.4 * ny); return [c[0] * 0.8, c[1] * 0.8, c[2] * 0.85, 1]; } })
    .add(new MB().disc(0.1, 0, 7, { color: flat(DARK) }), M4.trs(0.2, 0.38, 0.26, 0.6, PI / 2, 0)).build(r);
  // Planos sueltos
  const W = [1, 1, 1, 1];
  G.quadXZ = new MB().quad([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [W, W, W, W]).build(r);
  const tuft = new MB(), TB = [0.5, 0.5, 0.5, 0], TT = [0.56, 0.56, 0.48, 1];
  for (let k = 0; k < 3; k++) { const a = k * PI / 3 + 0.3, c = Math.cos(a) * 0.55, s = Math.sin(a) * 0.55; tuft.quad([[-c, 0, -s], [c, 0, s], [c * 1.15, 0.95, s * 1.15], [-c * 1.15, 0.95, -s * 1.15]], [[0, 1], [1, 1], [1, 0], [0, 0]], [TB, TB, TT, TT]); }
  G.tuft = tuft.build(r);
  const br = new MB();
  for (let k = 0; k < 4; k++) { const a = k * PI / 4, c = Math.cos(a) * 1.05, s = Math.sin(a) * 1.05; br.quad([[-c, 0, -s], [c, 0, s], [c, 1.7, s], [-c, 1.7, -s]], [[0, 1], [1.5, 1], [1.5, 0], [0, 0]], [shade(0.2), shade(0.2), shade(0.8), shade(0.8)]); }
  G.bramble = br.build(r);
  // Cono de rayos de luz
  const rays = new MB(), RS = 10;
  for (let s = 0; s <= RS; s++) { const a = (s / RS) * TAU, c = Math.cos(a), sn = Math.sin(a); rays.v(c * 0.55, 1, sn * 0.55, (s / RS) * 2, 0, c, 0, sn, [1, 1, 1, 0]); rays.v(c * 0.8, 0.45, sn * 0.8, (s / RS) * 2, 0.5, c, 0, sn, [1, 1, 1, 1]); rays.v(c * 1, 0, sn * 1, (s / RS) * 2, 1, c, 0, sn, [1, 1, 1, 0]); if (s) { const b = (s - 1) * 3; rays.quadI(b, b + 3, b + 4, b + 1); rays.quadI(b + 1, b + 4, b + 5, b + 2); } }
  G.rays = rays.build(r);
  return G;
}

// ---------------------------------------------------------------- decorado estático
// Cada función añade geometría a `set(material)` (un MB por material de la zona).
export const props = {
  // Árbol gigante: para una bellota, los troncos son torres.
  tree(set, x, y, z, rnd, R = 1.5, H = 20) {
    const ph = rnd() * TAU, flare = 0.5 + rnd() * 0.3, lobes = 4 + Math.floor(rnd() * 3);
    const prof = [[R * 1.25, -0.6], [R * 1.15, 0.5], [R, 2], [R * 0.92, 6], [R * 0.86, H]];
    set('bark').lathe(prof, 9, { cx: x, cy: y, cz: z, uRep: Math.round(R * 2.2), vRep: H / 5, phase: ph,
      warp: (px, py, pz, t, a) => { const k = 1 + flare * Math.pow(Math.max(0, 1 - py / 3), 2.2) * (0.5 + 0.5 * Math.sin(a * lobes + ph)); return [px * k, py, pz * k]; },
      color: (px, py) => { const c = shade(clamp(0.18 + py / 9, 0.1, 0.62)); if (py < 1.6) { c[1] += 0.1 * (1 - py / 1.6); } return c; } });
    for (let k = 0; k < 5; k++) { // ramas con hojas, altas
      const a = rnd() * TAU, hy = 7 + rnd() * 8, l = 3 + rnd() * 3, cx = x + Math.cos(a) * (R + l * 0.5), cz = z + Math.sin(a) * (R + l * 0.5);
      leafClump(set, cx, y + hy, cz, 2.6 + rnd() * 1.6, rnd, k % 2 ? 'green' : 'olive');
    }
  },
  oak(set, x, y, z, rnd) { // la Encina madre
    const R = 5.2, H = 30;
    set('bark').lathe([[R * 1.3, -1], [R * 1.18, 1], [R, 4], [R * 0.9, 12], [R * 0.84, H]], 14, { cx: x, cy: y, cz: z, uRep: 10, vRep: 6,
      warp: (px, py, pz, t, a) => { const k = 1 + 0.55 * Math.pow(Math.max(0, 1 - py / 6), 2) * (0.5 + 0.5 * Math.sin(a * 7 + 1)); return [px * k, py, pz * k]; },
      color: (px, py) => { const c = shade(clamp(0.2 + py / 14, 0.12, 0.7)); c[0] += 0.04; if (py < 2.5) c[1] += 0.09 * (1 - py / 2.5); return c; } });
    for (let k = 0; k < 7; k++) { // raíces que salen y se hunden
      const a = -0.3 - (k / 6) * 2.5 + (rnd() - 0.5) * 0.2, l = 5 + rnd() * 4, c = Math.cos(a), s = -Math.abs(Math.sin(a));
      const p0 = [x + c * R * 0.95, y + 2.2, z + s * R * 0.95], p1 = [x + c * (R + l * 0.45), y + 1.5 + rnd() * 0.5, z + s * (R + l * 0.45)], p2 = [x + c * (R + l * 0.8), y + 0.45, z + s * (R + l * 0.8)], p3 = [x + c * (R + l), y - 0.5, z + s * (R + l)];
      tube(set('root'), [p0, p1, p2, p3], (t) => lerp(1.0, 0.3, t), 6, { uRep: 2, vRep: 3, color: (t, nx, ny) => shade(0.3 + 0.4 * ny) });
    }
    // la copa: una cúpula grande arriba, un anillo de masas medianas y otro más bajo y abierto, cada una en su rama
    const KINDS = ['olive', 'gold', 'olive', 'rust', 'gold', 'green'];
    leafClump(set, x, y + 25.5, z, 10, rnd, 'olive'); leafClump(set, x + 3, y + 29, z - 2, 6.5, rnd, 'gold');
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + rnd() * 0.3, d = 9.5 + rnd() * 2.5, hy = 17.5 + rnd() * 3, S2 = 5.4 + rnd() * 1.4, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
      tube(set('bark'), [[x + Math.cos(a) * R * 0.7, y + hy - 5, z + Math.sin(a) * R * 0.7], [x + Math.cos(a) * d * 0.6, y + hy - 2.2, z + Math.sin(a) * d * 0.6], [bx, y + hy - 0.5, bz]], (t) => lerp(1.5, 0.5, t), 6, { uRep: 2, vRep: 3 });
      leafClump(set, bx, y + hy, bz, S2, rnd, KINDS[k % 6]); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.4 + rnd() * 0.3, d = 14.5 + rnd() * 2.5, hy = 12 + rnd() * 2.2, S2 = 3.4 + rnd() * 1.1, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
      tube(set('bark'), [[x + Math.cos(a) * R * 0.8, y + hy - 3, z + Math.sin(a) * R * 0.8], [x + Math.cos(a) * d * 0.55, y + hy - 0.6, z + Math.sin(a) * d * 0.55], [bx, y + hy - 0.4, bz]], (t) => lerp(0.9, 0.28, t), 5, { uRep: 2, vRep: 3 });
      leafClump(set, bx, y + hy, bz, S2, rnd, KINDS[(k + 3) % 6]); }
    // la rama baja de la que cuelga la hoja
    tube(set('bark'), [[x - 3.5, y + 7, z - 3.2], [x - 8, y + 6.3, z - 8], [x - 12, y + 5, z - 12.5], [x - 14.5, y + 3.9, z - 15.5]], (t) => lerp(0.75, 0.12, t), 6, { uRep: 2, vRep: 4 });
  },
  stump(set, x, y, z, rnd, R = 1.5, H = 0.95) {
    const ph = rnd() * TAU;
    set('bark').lathe([[R * 1.3, -0.3], [R * 1.12, 0.25], [R, H * 0.6], [R * 0.97, H]], 8, { cx: x, cy: y, cz: z, uRep: 4, vRep: 0.5, phase: ph,
      warp: (px, py, pz, t, a) => { const k = 1 + 0.3 * Math.pow(Math.max(0, 1 - py / (H * 0.6)), 2) * (0.5 + 0.5 * Math.sin(a * 4)); return [px * k, py, pz * k]; },
      color: (px, py) => shade(clamp(0.15 + py / H * 0.55, 0, 1)) });
    set('rings').disc(R * 0.97, y + H, 8, { cx: x, cz: z, phase: ph, color: (px, pz) => shade(0.62 - 0.2 * Math.hypot(px, pz) / R) });
  },
  shroom(set, x, y, z, rnd, k = 0.5) {
    const tilt = (rnd() - 0.5) * 0.4, ry = rnd() * TAU, m = M4.trs(x, y, z, ry, tilt, 0, k);
    const p = shroomParts(); set('shroomStem').add(p.stem, m); set('shroomCap').add(p.cap, m);
  },
  fern(set, x, y, z, rnd, S = 1) {
    const mb = set('fern'), n = 6 + Math.floor(rnd() * 3), a0 = rnd() * TAU;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * TAU + rnd() * 0.3, c = Math.cos(a), s = Math.sin(a), L = (1.3 + rnd() * 0.8) * S, w = 0.42 * S, rise = (0.9 + rnd() * 0.5) * S;
      const sx = -s * w, sz = c * w, seg = 3, P = [];
      for (let q = 0; q <= seg; q++) { const t = q / seg; P.push([x + c * L * t, y + rise * Math.sin(t * PI * 0.72) * 1.0, z + s * L * t]); }
      for (let q = 0; q < seg; q++) {
        const t0 = q / seg, t1 = (q + 1) / seg, A = P[q], B = P[q + 1], c0 = shade(0.3 + 0.5 * t0, t0), c1 = shade(0.3 + 0.5 * t1, t1);
        mb.quad([[A[0] - sx, A[1], A[2] - sz], [A[0] + sx, A[1], A[2] + sz], [B[0] + sx, B[1], B[2] + sz], [B[0] - sx, B[1], B[2] - sz]], [[0, 1 - t0], [1, 1 - t0], [1, 1 - t1], [0, 1 - t1]], [c0, c0, c1, c1]);
      }
    }
  },
  litter(set, x, y, z, rnd) {
    const mb = set('litter'), a = rnd() * TAU, c = Math.cos(a) * 0.22, s = Math.sin(a) * 0.22;
    const cols = [[0.6, 0.38, 0.16, 0], [0.66, 0.54, 0.22, 0], [0.46, 0.3, 0.16, 0], [0.5, 0.52, 0.24, 0]], col = cols[Math.floor(rnd() * cols.length)];
    mb.quad([[x - c + s, y + 0.03, z - s - c], [x + c + s, y + 0.03, z + s - c], [x + c - s, y + 0.035, z + s + c], [x - c - s, y + 0.035, z - s + c]], [[0, 0], [1, 0], [1, 1], [0, 1]], [col, col, col, col], [0, 1, 0]);
  },
  rootArc(set, x0, y0, z0, x1, y1, z1, h, r, mat = 'root') {
    const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * PI) * h, lerp(z0, z1, t)]); }
    tube(set(mat), pts, (t) => r * (0.8 + 0.4 * Math.sin(t * PI)), 6, { uRep: 2, vRep: 4, color: (t, nx, ny) => shade(0.3 + 0.4 * ny) });
  },
  // El Tocón Hueco visto por fuera: enorme, con la boca oscura mirando a +Z.
  bigStump(set, x, y, z, rnd) {
    const R = 7, H = 9;
    set('bark').lathe([[R * 1.25, -1], [R * 1.1, 1], [R, 3.5], [R * 0.95, H * 0.8], [R * 0.9, H], [R * 0.78, H + 1.4]], 14, { cx: x, cy: y, cz: z, uRep: 10, vRep: 2.5,
      warp: (px, py, pz, t, a) => { let k = 1 + 0.15 * Math.pow(Math.max(0, 1 - py / 4), 2) * (0.5 + 0.5 * Math.sin(a * 6)); if (py > H) k *= 0.9 + 0.2 * Math.sin(a * 9); const jag = py > H ? 1.2 * Math.abs(Math.sin(a * 5.5)) : 0; return [px * k, py + jag, pz * k]; },
      color: (px, py) => shade(clamp(0.15 + py / 10, 0.1, 0.7)) });
    set('ringsBig').disc(R * 0.86, y + H - 0.2, 14, { cx: x, cz: z, color: () => shade(0.28) });
    // boca
    const D = [0.02, 0.02, 0.02, 1], zf = z + R * 1.3;
    set('plain').quad([[x - 1.5, y - 0.2, zf], [x + 1.5, y - 0.2, zf], [x + 1.15, y + 3.0, zf - 1.75], [x - 1.15, y + 3.0, zf - 1.75]], [[0, 0], [1, 0], [1, 1], [0, 1]], [D, D, D, D]);
    props.rootArc(set, x - 2.1, y - 0.3, zf + 0.2, x + 2.1, y - 0.3, zf + 0.2, 3.9, 0.42, 'bark');
    for (let k = 0; k < 6; k++) { const a = 0.35 + k * 0.5 + rnd() * 0.2, c = Math.cos(a), s = Math.sin(a); props.rootArc(set, x + c * R, y + 1.5, z + s * R, x + c * (R + 4.5), y - 0.6, z + s * (R + 4.5), 0.6, 0.5, 'bark'); }
  },
  // Tronco caído gigantesco y hueco: Cascabillo puede pasar rodando por su bóveda.
  hollowLog(set, x, y, z, len = 7, rad = 2.6, dir = 0) {
    const cd = Math.cos(dir), sd = Math.sin(dir), SL = 6, SA = 10, ri = rad * 0.74, ay = rad * 0.12, a0 = -0.24, a1 = PI + 0.24;
    const P = (lx, ly, lz) => [x + lx * cd + lz * sd, y + ly, z - lx * sd + lz * cd];
    const N = (nx, ny, nz) => [nx * cd + nz * sd, ny, -nx * sd + nz * cd];
    if (set.tunnel) set = set.tunnel({x, y, z, cd, sd, len, rad});
    const outer = set('bark'), inner = set('woodWall'), rim = set('woodTop'), moss = set('mossFloor');
    const bOut = outer.count, bIn = inner.count, w = SA + 1, uRep = Math.max(2, Math.round(rad * 1.4));
    const oRing = [[], []], iRing = [[], []];
    for (let k = 0; k <= SL; k++) {
      const t = k / SL, lz = (t - 0.5) * len, tap = 1 + 0.08 * Math.cos(t * PI) + 0.04 * Math.sin(t * TAU * 1.5), mouth = Math.abs(t - 0.5) * 2;
      for (let s = 0; s <= SA; s++) {
        const u = s / SA, ang = lerp(a0, a1, u), ca = Math.cos(ang), sa = Math.sin(ang);
        const rib = 1 + 0.045 * Math.sin(ang * 7 + t * 5), ro = rad * tap * rib, rii = ri * tap;
        const po = P(ca * ro, ay + sa * ro, lz), pi = P(ca * rii, ay + sa * rii, lz), no = N(ca, sa, 0), ni = N(-ca, -sa, 0);
        const co = shade(clamp(0.18 + 0.65 * Math.max(0, sa), 0.1, 0.85)); if (sa > 0.35) co[1] += 0.06 * (sa - 0.35);
        outer.v(po[0], po[1], po[2], u * uRep, t * len / 3, no[0], no[1], no[2], co);
        inner.v(pi[0], pi[1], pi[2], u * 3, t * len / 2.6, ni[0], ni[1], ni[2], shade(0.12 + 0.34 * mouth * mouth + 0.12 * Math.max(0, sa)));
        if (k === 0) { oRing[0].push([po, sa]); iRing[0].push(pi); }
        if (k === SL) { oRing[1].push([po, sa]); iRing[1].push(pi); }
      }
    }
    for (let k = 0; k < SL; k++) for (let s = 0; s < SA; s++) {
      const a = bOut + k * w + s, b = bIn + k * w + s;
      outer.quadI(a, a + 1, a + w + 1, a + w); inner.quadI(b, b + w, b + w + 1, b + 1);
    }
    for (let e = 0; e < 2; e++) for (let s = 0; s < SA; s++) {
      const c0 = shade(0.42 + 0.3 * Math.max(0, oRing[e][s][1])), c1 = shade(0.42 + 0.3 * Math.max(0, oRing[e][s + 1][1]));
      rim.quad([oRing[e][s][0], oRing[e][s + 1][0], iRing[e][s + 1], iRing[e][s]], [[s / SA * 2, 0], [(s + 1) / SA * 2, 0], [(s + 1) / SA * 2, 0.4], [s / SA * 2, 0.4]], [c0, c1, shade(0.24), shade(0.24)], N(0, 0, e ? 1 : -1));
    }
    // Manto de musgo tendido sobre el lomo del tronco.
    const SM = 6, bM = moss.count, wm = SM + 1;
    for (let k = 0; k <= SL; k++) {
      const t = k / SL, lz = (t - 0.5) * len * 0.94, tap = 1 + 0.08 * Math.cos(t * PI) + 0.04 * Math.sin(t * TAU * 1.5);
      const swayE = 0.12 * Math.sin(t * PI * 3 + x + z);
      for (let s = 0; s <= SM; s++) {
        const u = s / SM, ang = lerp(PI * 0.22 + swayE, PI * 0.78 + swayE, u), ca = Math.cos(ang), sa = Math.sin(ang);
        const rib = 1 + 0.045 * Math.sin(ang * 7 + t * 5), rm = rad * tap * rib + 0.065 * Math.sin(u * PI);
        const pm = P(ca * rm, ay + sa * rm, lz), nm = N(ca, sa, 0);
        moss.v(pm[0], pm[1], pm[2], u * 1.6, t * len / 2.8, nm[0], nm[1], nm[2], shade(0.45 + 0.36 * sa, clamp(0.35 + 0.55 * Math.sin(u * PI) + 0.18 * Math.sin(t * 9), 0, 1)));
      }
    }
    for (let k = 0; k < SL; k++) for (let s = 0; s < SM; s++) { const a = bM + k * wm + s; moss.quadI(a, a + 1, a + wm + 1, a + wm); }
    // Raíces exteriores que lo anclan al suelo sin estorbar el paso.
    for (const side of [-1, 1]) for (const zf of [-0.32, 0.32]) {
      const lz = zf * len;
      tube(set('root'), [P(side * rad * 0.92, 0.85, lz), P(side * (rad + 0.45), 0.32, lz + side * 0.35), P(side * (rad + 0.95), -0.3, lz + side * 0.65)], (t) => lerp(0.28, 0.11, t), 5, { uRep: 2, vRep: 2, color: (t, nx, ny) => shade(0.26 + 0.4 * ny) });
    }
  },
  // Helecho arborescente monumental: techo parcial de frondas a 6–9 m en El Helechal.
  giantFern(set, x, y, z, rnd, S = 3.2) {
    const hT = (1.65 + rnd() * 0.55) * S, la = rnd() * TAU, ld = (0.28 + rnd() * 0.24) * S, lc = Math.cos(la), ls = Math.sin(la);
    const tPts = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4; tPts.push([x + lc * ld * t * t, y - 0.5 + (hT + 0.5) * t, z + ls * ld * t * t]); }
    tube(set('bark'), tPts, (t) => S * lerp(0.21, 0.085, t) * (1 + 0.14 * Math.pow(1 - t, 3)), 7, { uRep: 3, vRep: 3,
      color: (t, nx, ny) => { const c = shade(clamp(0.16 + t * 0.44 + ny * 0.14, 0.08, 0.72)); if (t < 0.35) c[1] += 0.07 * (1 - t / 0.35); return c; } });
    const [tx, ty, tz] = tPts[4], mb = set('fern'), n = 7 + Math.floor(rnd() * 3), a0 = rnd() * TAU;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * TAU + (rnd() - 0.5) * 0.3, c = Math.cos(a), s = Math.sin(a);
      const L = (1.45 + rnd() * 0.55) * S, rise = (0.52 + rnd() * 0.32) * S, drop = (0.48 + rnd() * 0.24) * S, hw = (0.34 + rnd() * 0.1) * S;
      const sx = -s * hw, sz = c * hw, seg = 5, C = [];
      for (let q = 0; q <= seg; q++) { const t = q / seg; C.push([tx + c * L * t, ty + rise * Math.sin(t * PI * 0.86) - drop * t * t, tz + s * L * t]); }
      tube(set('root'), C, (t) => lerp(0.032 * S, 0.008 * S, t), 4, { color: () => [0.28, 0.42, 0.2, 1] });
      for (let q = 0; q < seg; q++) {
        const t0 = q / seg, t1 = (q + 1) / seg, A = C[q], B = C[q + 1];
        const l0 = 0.07 * S * Math.sin(t0 * PI), l1 = 0.07 * S * Math.sin(t1 * PI);
        const c0 = shade(0.26 + 0.56 * t0, t0 * 0.85), c1 = shade(0.26 + 0.56 * t1, t1 * 0.85);
        const A0 = [A[0], A[1] + l0, A[2]], B0 = [B[0], B[1] + l1, B[2]];
        const AL = [A[0] - sx, A[1] - l0, A[2] - sz], AR = [A[0] + sx, A[1] - l0, A[2] + sz];
        const BL = [B[0] - sx, B[1] - l1, B[2] - sz], BR = [B[0] + sx, B[1] - l1, B[2] + sz];
        mb.quad([AL, A0, B0, BL], [[0, 1 - t0], [0.5, 1 - t0], [0.5, 1 - t1], [0, 1 - t1]], [c0, c0, c1, c1]);
        mb.quad([A0, AR, BR, B0], [[0.5, 1 - t0], [1, 1 - t0], [1, 1 - t1], [0.5, 1 - t1]], [c0, c0, c1, c1]);
      }
    }
    props.fern(set, x, y, z, rnd, S * 0.36);
  },
  // Sauce llorón: tronco nudoso, copa verde-dorada y cortinas colgantes en cascada.
  willow(set, x, y, z, rnd, S = 1.0) {
    const H = 6.8 * S, R = 0.78 * S, la = rnd() * TAU, ld = 0.85 * S, lc = Math.cos(la), ls = Math.sin(la);
    const tPts = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; tPts.push([x + lc * ld * Math.sin(t * PI * 0.65) + Math.sin(t * 5) * 0.16 * S, y - 0.5 * S + (H + 0.5 * S) * t, z + ls * ld * Math.sin(t * PI * 0.65) + Math.cos(t * 4) * 0.14 * S]); }
    tube(set('bark'), tPts, (t) => R * (lerp(1.38, 0.46, t) + 0.13 * Math.sin(t * PI * 4)), 8, { uRep: 4, vRep: 3,
      color: (t, nx, ny) => { const c = shade(clamp(0.18 + t * 0.46 + 0.15 * ny, 0.1, 0.72)); if (t < 0.3) c[1] += 0.09 * (1 - t / 0.3); return c; } });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + rnd() * 0.5, c = Math.cos(a), s = Math.sin(a), rl = (2.0 + rnd() * 1.1) * S;
      tube(set('root'), [[x + c * R * 0.8, y + 0.9 * S, z + s * R * 0.8], [x + c * rl * 0.6, y + 0.45 * S, z + s * rl * 0.6], [x + c * rl, y - 0.45 * S, z + s * rl]], (t) => lerp(0.32 * S, 0.11 * S, t), 5, { uRep: 2, vRep: 2, color: (t, nx, ny) => shade(0.28 + 0.4 * ny) });
    }
    const [tx, ty, tz] = tPts[5];
    leafClump(set, tx, ty + 1.8 * S, tz, 3.0 * S, rnd, 'olive');
    leafClump(set, tx + 0.85 * S, ty + 2.5 * S, tz - 0.6 * S, 2.2 * S, rnd, 'gold');
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + rnd() * 0.4, c = Math.cos(a), s = Math.sin(a), d = (3.0 + rnd() * 1.4) * S, by = ty + (0.6 + rnd() * 1.2) * S;
      const bx = tx + c * d, bz = tz + s * d;
      tube(set('bark'), [[tx + c * 0.3 * S, ty - 1.1 * S, tz + s * 0.3 * S], [tx + c * d * 0.55, ty + 0.5 * S, tz + s * d * 0.55], [bx, by - 0.3 * S, bz]], (t) => lerp(0.34 * S, 0.11 * S, t), 5, { uRep: 2, vRep: 3 });
      leafClump(set, bx, by + 0.5 * S, bz, (1.8 + rnd() * 0.55) * S, rnd, k % 3 === 0 ? 'gold' : k % 3 === 1 ? 'olive' : 'green');
    }
    // Cortinas colgantes de ramitas y hojas en cascada alrededor de la copa.
    const dr = set('fern'), cTop = [0.38, 0.46, 0.3, 0.05], cMid = [0.56, 0.6, 0.34, 0.55], cTip = [0.74, 0.7, 0.34, 1];
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * TAU + (rnd() - 0.5) * 0.25, c = Math.cos(a), s = Math.sin(a), rr = (2.2 + rnd() * 2.1) * S;
      const cx = tx + c * rr, cz = tz + s * rr, yTop = ty - (0.3 + rnd() * 1.1) * S, dLen = (2.8 + rnd() * 1.8) * S, w = (0.36 + rnd() * 0.16) * S;
      for (const rot of [a, a + PI * 0.48]) {
        const rx = -Math.sin(rot) * w, rz = Math.cos(rot) * w;
        const pts = [0, 0.5, 1].map((t) => [cx + c * (0.28 * S * t * t), yTop - dLen * t, cz + s * (0.28 * S * t * t)]);
        const cols = [cTop, cMid, cTip];
        for (let q = 0; q < 2; q++) {
          const A = pts[q], B = pts[q + 1], v0 = 1 - q * 0.5, v1 = 1 - (q + 1) * 0.5;
          dr.quad([[A[0] - rx, A[1], A[2] - rz], [A[0] + rx, A[1], A[2] + rz], [B[0] + rx, B[1], B[2] + rz], [B[0] - rx, B[1], B[2] - rz]], [[0, v0], [1, v0], [1, v1], [0, v1]], [cols[q], cols[q], cols[q + 1], cols[q + 1]]);
        }
      }
    }
  },
  // Arco orgánico de raíces y tronco retorcido para enmarcar entradas de zonas.
  gateArch(set, x, y, z, dir = 0, w = 4.6, h = 4.4) {
    const cd = Math.cos(dir), sd = Math.sin(dir), hw = w * 0.54, ph = x * 0.37 + z * 0.23;
    const P = (lx, ly, lz) => [x + lx * cd + lz * sd, y + ly, z - lx * sd + lz * cd];
    const main = [], vine = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10, ang = lerp(-0.14, PI + 0.14, t), s = Math.sin(ang);
      main.push(P(-Math.cos(ang) * hw + Math.sin(t * PI * 3 + ph) * 0.14 * s, s * h - (k === 0 || k === 10 ? 0.35 : 0), Math.sin(t * PI * 2 + ph) * 0.22));
    }
    set.archways?.push([main[3],main[7]]);
    tube(set('bark'), main, (t) => lerp(0.46, 0.28, Math.sin(t * PI)), 7, { uRep: 2, vRep: 5,
      color: (t, nx, ny) => { const c = shade(clamp(0.2 + 0.45 * Math.sin(t * PI) + 0.2 * ny, 0.1, 0.8)); if (Math.sin(t * PI) < 0.3) c[1] += 0.08; return c; } });
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, ang = lerp(-0.16, PI + 0.16, t), s = Math.sin(t * PI), sp = t * PI * 3.5 + ph;
      vine.push(P(-Math.cos(ang) * (hw + 0.18 * (1 - s)) + Math.cos(sp) * 0.26 * s, Math.sin(ang) * (h + 0.18) + Math.sin(sp) * 0.16 * s - (k === 0 || k === 12 ? 0.35 : 0), Math.sin(sp) * 0.28));
    }
    tube(set('root'), vine, (t) => lerp(0.22, 0.12, Math.sin(t * PI)), 5, { uRep: 2, vRep: 6, color: (t, nx, ny) => shade(0.32 + 0.42 * ny) });
    for (const side of [-1, 1]) for (const zf of [-0.55, 0.55]) {
      tube(set('root'), [P(side * hw, 0.9, zf * 0.3), P(side * (hw + 0.65), 0.35, zf * 0.8), P(side * (hw + 1.3), -0.35, zf * 1.25)], (t) => lerp(0.26, 0.1, t), 5, { uRep: 2, vRep: 2, color: (t, nx, ny) => shade(0.28 + 0.4 * ny) });
    }
    const lf = set('leaves'), lo = shade(0.34, 0.7), hi = shade(0.82, 1);
    for (const [lx, ly, sc] of [[-hw * 0.48, h * 0.92, 0.95], [0, h + 0.18, 1.15], [hw * 0.48, h * 0.92, 0.9]]) {
      for (const rot of [0, PI * 0.45]) {
        const cr = Math.cos(rot) * sc, sr = Math.sin(rot) * sc;
        lf.quad([P(lx - cr, ly - sc * 0.45, -sr), P(lx + cr, ly - sc * 0.45, sr), P(lx + cr, ly + sc * 0.75, sr), P(lx - cr, ly + sc * 0.75, -sr)], [[0, 1], [1, 1], [1, 0], [0, 0]], [lo, lo, hi, hi]);
      }
    }
  },
  // Grupito de 2–3 setas bioluminiscentes con tallo curvo y sombrero aguamarina.
  glowShroom(set, x, y, z, rnd, k = 0.6) {
    const c=[0.06,0.96,0.91,0.34], r=k*3.1, h=y+0.055;
    set('glowAdd').quad([[x-r,h,z-r],[x+r,h,z-r],[x+r,h,z+r],[x-r,h,z+r]],
      [[0,0],[1,0],[1,1],[0,1]],[c,c,c,c]);
    const CAP = [[0.001, -0.05], [0.42, -0.02], [0.76, 0.04], [0.82, 0.16], [0.62, 0.36], [0.3, 0.48], [0.001, 0.52]];
    const capCol = (px, py, pz, t, a, nx, ny) => (py < 0.02 ? [0.58, 0.94, 0.88, 1] : [0.54 + 0.18 * ny, 0.66 + 0.22 * ny, 0.64 + 0.2 * ny, 1]);
    const capMb = new MB().lathe(CAP, 9, { uRep: 2, color: capCol });
    const n = rnd() < 0.3 ? 2 : 3, a0 = rnd() * TAU;
    for (let q = 0; q < n; q++) {
      const sc = q === 0 ? k : q === 1 ? k * (0.62 + rnd() * 0.16) : k * (0.38 + rnd() * 0.16);
      const a = a0 + q * 2.15 + (rnd() - 0.5) * 0.4, ca = Math.cos(a), sa = Math.sin(a);
      const off = q === 0 ? 0 : (0.32 + rnd() * 0.26) * k, ox = x + ca * off, oz = z + sa * off;
      const h = (1.35 + rnd() * 0.35) * sc, ln = (0.18 + rnd() * 0.22) * sc;
      const pts = [[ox, y - 0.05, oz], [ox + ca * ln * 0.35, y + h * 0.45, oz + sa * ln * 0.35], [ox + ca * ln * 0.85, y + h * 0.82, oz + sa * ln * 0.85], [ox + ca * ln, y + h, oz + sa * ln]];
      tube(set('shroomStem'), pts, (t) => sc * lerp(0.14, 0.075, t * 0.85), 6, { uRep: 1, vRep: 1,
        color: (t, nx, ny) => { const b = shade(0.28 + 0.38 * t + 0.12 * ny); return [b[0] * (1 - t * 0.15), clamp(b[1] + 0.22 * t, 0, 1), clamp(b[2] + 0.2 * t, 0, 1), 1]; } });
      const tip = pts[3], tilt = Math.atan2(ln * 0.6, h);
      set('biolum').add(capMb, M4.trs(tip[0], tip[1], tip[2], Math.atan2(ca, sa), tilt, 0, sc));
    }
  },
  // Pasarela rústica de rama y corteza con bordes nudosos y ramitas laterales.
  branchBridge(set, x0, y0, z0, x1, y1, z1, w = 1.8) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, rx = fz, rz = -fx;
    const N = Math.max(4, Math.round(L / 1.5)), ph = x0 * 0.3 + z0 * 0.2;
    const deck = set('woodFloor'), bark = set('bark'), bDeck = deck.count, bBark = bark.count;
    const railL = [], railR = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N, arch = 0.06 * Math.sin(t * PI), hw = w * 0.5 * (1 + 0.05 * Math.sin(t * 7 + ph));
      const cx = lerp(x0, x1, t), cy = lerp(y0, y1, t) + 0.05 + arch, cz = lerp(z0, z1, t), v = t * L / 2.6;
      const cE = shade(0.42, 0.12), cC = shade(0.64, 0.18);
      deck.v(cx - rx * hw, cy, cz - rz * hw, 0, v, 0, 1, 0, cE);
      deck.v(cx, cy + 0.02, cz, 0.5, v, 0, 1, 0, cC);
      deck.v(cx + rx * hw, cy, cz + rz * hw, 1, v, 0, 1, 0, cE);
      // Panza de corteza redondeada bajo el tablero.
      const prof = [[-hw, 0, -0.8, 0.2, 0.44], [-hw * 0.82, -0.28, -0.6, -0.7, 0.24], [0, -0.52, 0, -1, 0.14], [hw * 0.82, -0.28, 0.6, -0.7, 0.24], [hw, 0, 0.8, 0.2, 0.44]];
      for (let s = 0; s < prof.length; s++) {
        const [ox, oy, nx, ny, sh] = prof[s];
        bark.v(cx + rx * ox, cy + oy, cz + rz * ox, s / 2, v, rx * nx, ny, rz * nx, shade(sh));
      }
      const wv = 0.05 * Math.sin(t * 11 + ph);
      railL.push([cx - rx * (hw + 0.07), cy + 0.14 + wv, cz - rz * (hw + 0.07)]);
      railR.push([cx + rx * (hw + 0.07), cy + 0.14 - wv, cz + rz * (hw + 0.07)]);
    }
    for (let k = 0; k < N; k++) {
      const a = bDeck + k * 3, b = bBark + k * 5;
      deck.quadI(a, a + 1, a + 4, a + 3); deck.quadI(a + 1, a + 2, a + 5, a + 4);
      for (let s = 0; s < 4; s++) bark.quadI(b + s, b + s + 1, b + s + 6, b + s + 5);
    }
    tube(bark, railL, (t) => 0.11 + 0.025 * Math.sin(t * PI * 5), 5, { uRep: 1, vRep: L / 2.2, color: (t, nx, ny) => shade(0.32 + 0.4 * ny) });
    tube(bark, railR, (t) => 0.11 + 0.025 * Math.cos(t * PI * 5), 5, { uRep: 1, vRep: L / 2.2, color: (t, nx, ny) => shade(0.32 + 0.4 * ny) });
    // Ramitas saliendo por los costados con brotes de hojas.
    const lf = set('leaves'), lo = shade(0.36, 0.6), hi = shade(0.8, 1), twigs = Math.max(2, Math.floor(L / 2.4));
    for (let k = 0; k < twigs; k++) {
      const t = (k + 0.5) / twigs, sd = k % 2 ? 1 : -1, hw = w * 0.52;
      const cx = lerp(x0, x1, t) + rx * sd * hw, cy = lerp(y0, y1, t) + 0.06, cz = lerp(z0, z1, t) + rz * sd * hw;
      const tx = cx + rx * sd * 0.65 + fx * 0.35, ty = cy + 0.28 + 0.12 * Math.sin(k * 2.7), tz = cz + rz * sd * 0.65 + fz * 0.35;
      tube(set('root'), [[cx, cy, cz], [lerp(cx, tx, 0.55), cy + 0.12, lerp(cz, tz, 0.55)], [tx, ty, tz]], (u) => lerp(0.065, 0.022, u), 4, { color: () => [0.38, 0.28, 0.16, 1] });
      const sc = 0.38;
      lf.quad([[tx - sc, ty - sc * 0.3, tz], [tx + sc, ty - sc * 0.3, tz], [tx + sc, ty + sc * 0.7, tz], [tx - sc, ty + sc * 0.7, tz]], [[0, 1], [1, 1], [1, 0], [0, 0]], [lo, lo, hi, hi]);
      lf.quad([[tx, ty - sc * 0.3, tz - sc], [tx, ty - sc * 0.3, tz + sc], [tx, ty + sc * 0.7, tz + sc], [tx, ty + sc * 0.7, tz - sc]], [[0, 1], [1, 1], [1, 0], [0, 0]], [lo, lo, hi, hi]);
    }
  },
};
// Copa con volumen: una masa opaca y abollada (oscura por debajo, clara por arriba) con un fleco
// de hojas recortadas alrededor que le rompe la silueta.
const HUES = { green: [[0.3, 0.52, 0.2], 'leaves'], olive: [[0.44, 0.56, 0.18], 'leaves'], gold: [[0.8, 0.62, 0.16], 'autumn'], rust: [[0.78, 0.4, 0.14], 'autumn'] };
function leafClump(set, x, y, z, S, rnd, kind = 'green') {
  const [hue, fr] = HUES[kind], sy = 0.6 + rnd() * 0.14, sd = rnd() * 100, ph = rnd() * TAU, H = S * sy;
  set('leafMass').lathe(sph(S, H, 5), 8, { cx: x, cy: y, cz: z, phase: ph, uRep: Math.max(2, Math.round(S * 1.3)), vRep: Math.max(1, Math.round(S * 0.7)),
    warp: (px, py, pz, t, a) => { const k = 1 + 0.2 * Math.sin(a * 3 + sd) * Math.cos(py / S * 2.2 + sd) + 0.11 * Math.sin(a * 5 + sd * 2.3 + py); return [px * k, py * (1 + 0.12 * Math.sin(a * 2 + sd)), pz * k]; },
    color: (px, py, pz, t, a) => { const l = 0.6 + 0.62 * Math.pow(t, 1.2) + 0.07 * Math.sin(a * 4 + sd); return [clamp(hue[0] * l, 0, 1), clamp(hue[1] * l, 0, 1), clamp(hue[2] * l, 0, 1), 1]; } });
  const F = set(fr), n = 6 + Math.floor(S * 0.6);
  for (let k = 0; k < n; k++) {   // fleco: tarjetas tangentes al borde, caídas hacia fuera
    const a = ph + (k / n) * TAU + (rnd() - 0.5) * 0.5, lat = -0.35 + rnd() * 0.75, rr = Math.cos(lat) * S * 1.0, cy = y + Math.sin(lat) * H * 0.95, c = Math.cos(a), sn = Math.sin(a), w = S * (0.55 + rnd() * 0.25), h = S * (0.5 + rnd() * 0.2), out = h * 0.5;
    const cx = x + c * rr, cz = z + sn * rr, tx = -sn * w, tz = c * w, lo = shade(0.3, 1), hi = shade(0.82, 1);
    F.quad([[cx - tx + c * out, cy - h, cz - tz + sn * out], [cx + tx + c * out, cy - h, cz + tz + sn * out], [cx + tx - c * out * 0.4, cy + h * 0.6, cz + tz - sn * out * 0.4], [cx - tx - c * out * 0.4, cy + h * 0.6, cz - tz - sn * out * 0.4]], [[0, 1.6], [1.6, 1.6], [1.6, 0], [0, 0]], [lo, lo, hi, hi]);
  }
}

// Modelado por código: personajes, enemigos y decorado. Poca geometría, bien teñida.
import { MB, shade, GREY } from '../engine/mesh.js';
import { M4, TAU, lerp, clamp } from '../engine/math.js';
import { material } from '../engine/gl.js';
import { burstMesh, samaraParts2, heroParts2, weevilParts2, waspParts2, gallParts2, snailParts2, shroomParts2 } from './chars.js';

const PI = Math.PI;
// Perfil de esfera/elipsoide para tornear: n segmentos, radio r, semialtura h.
export function sph(r, h = r, n = 6, y0 = 0) { const o = []; for (let k = 0; k <= n; k++) { const a = -PI / 2 + (k / n) * PI; o.push([Math.max(0.0001, Math.cos(a) * r), y0 + Math.sin(a) * h]); } return o; }
const litc = (x, y, z, t, ang, nx, ny, nz) => shade(0.52 + 0.42 * ny + 0.1 * nx);
const flat = (c) => () => c;
const DARK = [0.06, 0.05, 0.07, 1], WHITE = [0.98, 0.98, 0.95, 1];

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
const RX90 = M4.trs(0, 0, 0, 0, PI / 2, 0);
function ellipsoidZ(rx, ry, rz, n = 6, sides = 8, color = litc, uRep = 1) { // eje largo en Z
  const m = new MB(); m.lathe(sph(1, 1, n), sides, { color: (x, y, z, t, a, nx, ny, nz) => color(x, -z, y, t, a, nx, -nz, ny), uRep });
  return new MB().add(m, M4.mul(M4.trs(0, 0, 0, 0, 0, 0, rx, ry, rz), RX90));
}

export function makeMaterials(T) {
  const m = material, lit = 0.55;
  return {
    grass: m({ t0: T.grass, t1: T.moss }), path: m({ t0: T.grass, t1: T.dirt }), bed: m({ t0: T.riverbed }),
    rockTop: m({ t0: T.rockTop }), rock: m({ t0: T.rock }), bark: m({ t0: T.bark }), root: m({ t0: T.root }), rings: m({ t0: T.rings, clamp: true }), ringsBig: m({ t0: T.ringsBig, clamp: true }),
    woodFloor: m({ t0: T.woodFloor, t1: T.resin }), woodPath: m({ t0: T.woodFloor, t1: T.dirt }), woodTop: m({ t0: T.woodTop }), woodWall: m({ t0: T.woodWall }),
    leafMass: m({ t0: T.leafMass, sway: 0.07 }),
    leaves: m({ t0: T.leaves, blend: 'cutout', cut: 0.5, sway: 0.12 }), autumn: m({ t0: T.autumn, blend: 'cutout', cut: 0.5, sway: 0.12 }),
    tuft: m({ t0: T.tuft, blend: 'cutout', cut: 0.5, sway: 0.09 }), fern: m({ t0: T.fern, blend: 'cutout', cut: 0.5, sway: 0.07 }),
    bramble: m({ t0: T.bramble, blend: 'cutout', cut: 0.5 }), litter: m({ t0: T.leafbit, blend: 'cutout', cut: 0.5, clamp: true }),
    farTrunks: m({ t0: T.farTrunks, fogK: 0.75 }), farTops: m({ t0: T.farTops, blend: 'cutout', cut: 0.5, fogK: 0.8, sway: 0.1 }),
    sky: m({ t0: T.sky, mode: 3, blend: 'sky' }), skyDusk: m({ t0: T.skyDusk, mode: 3, blend: 'sky' }), skyDark: m({ t0: T.skyDark, mode: 3, blend: 'sky' }),
    water: m({ t0: T.waterA, t1: T.waterB, mode: 1, blend: 'blend', sway: -0.045, tint: [0.25, 0.5, 0.5, 0.76], tint1: [0.6, 0.86, 0.82], pan: [0.021, 0.013, -0.012, 0.027], uvs: [1, 1.7], order: 1 }),
    resin: m({ t0: T.waterA, t1: T.waterB, mode: 1, blend: 'blend', tint: [0.95, 0.6, 0.12, 0.9], tint1: [0.9, 0.7, 0.3], pan: [0.006, 0.004, -0.004, 0.007], uvs: [1, 1.7], order: 1 }),
    fall: m({ t0: T.fall, t1: T.waterB, mode: 1, blend: 'blend', tint: [0.62, 0.84, 0.88, 0.9], tint1: [0.95, 1, 1], pan: [0, -0.55, 0.02, -0.33], uvs: [1, 0.7], order: 2 }),
    rays: m({ t0: T.rays, mode: 4, blend: 'add', tint: [1, 0.95, 0.7, 0.3], pan: [0.012, 0, 0, 0], fogK: 0, order: 5 }),
    dew: m({ t0: T.env, mode: 2, tint: [0.75, 1, 0.95, 1] }), gold: m({ t0: T.envGold, mode: 2 }),
    plain: m({ t0: T.plain }), plainLit: m({ t0: T.plain, lit }), glowAdd: m({ t0: T.dot, mode: 4, blend: 'add', fogK: 0, order: 6 }),
    shadow: m({ t0: T.dot, mode: 4, blend: 'decal', tint: [0, 0, 0, 0.42], order: 0 }),
    part: m({ t0: T.dot, mode: 4, blend: 'blend', order: 7 }), partAdd: m({ t0: T.spark, mode: 4, blend: 'add', fogK: 0, order: 8 }),
    partLeaf: m({ t0: T.leafbit, mode: 4, blend: 'cutout', cut: 0.5, tint: [2, 2, 2, 1] }), ringFx: m({ t0: T.ring, mode: 4, blend: 'add', fogK: 0, order: 6 }),
    arc: m({ t0: T.arc, mode: 4, blend: 'add', fogK: 0, order: 9 }),
    acorn: m({ t0: T.acorn, lit }), cap: m({ t0: T.cap, lit }), twig: m({ t0: T.twig, lit }), blade: m({ t0: T.blade, lit: 0.3 }), bladeGlow: m({ t0: T.blade, mode: 4, blend: 'add', fogK: 0, order: 6, depthWrite: false }),
    weevil: m({ t0: T.weevil, lit }), wasp: m({ t0: T.wasp, lit }), wing: m({ t0: T.wing, mode: 4, blend: 'blend', order: 7 }), gall: m({ t0: T.gall, lit }),
    shell: m({ t0: T.shell, lit }), slug: m({ t0: T.slug, lit }), shroomCap: m({ t0: T.shroomCap, lit }), shroomStem: m({ t0: T.shroomStem, lit }),
    walnut: m({ t0: T.walnut, lit }), walnutIn: m({ t0: T.walnutIn, lit }), feather: m({ t0: T.feather, lit }), jayWing: m({ t0: T.jayWing, lit }),
    plank: m({ t0: T.plank, lit: 0.6 }), paper: m({ t0: T.paper, lit: 0.25 }), hudBark: m({ t0: T.bark, lit: 0.6 }), hudFlat: m({ t0: T.white, mode: 4, blend: 'blend' }), hudRings: m({ t0: T.rings, clamp: true, lit: 0.2 }),
    sprout: m({ t0: T.sprout, lit: 0.3 }), petal: m({ t0: T.petal, lit: 0.3 }),
  };
}

// ---------------------------------------------------------------- personajes
function heroParts() {
  const P = {};
  P.body = new MB().lathe([[0.001, 0], [0.07, 0.03], [0.2, 0.14], [0.3, 0.3], [0.335, 0.45], [0.32, 0.58], [0.27, 0.68], [0.001, 0.7]], 10, { color: (x, y, z, t, a, nx, ny, nz) => { const c = shade(0.5 + 0.4 * ny + 0.1 * nx); if (z > 0.1 && Math.abs(Math.abs(x) - 0.2) < 0.09 && y > 0.25 && y < 0.36) { c[0] += 0.16; c[2] -= 0.05; } return c; }, phase: PI / 10 });
  P.cap = new MB().lathe([[0.001, -0.02], [0.3, -0.03], [0.385, 0.0], [0.39, 0.07], [0.33, 0.2], [0.2, 0.29], [0.07, 0.33], [0.045, 0.4], [0.05, 0.45], [0.001, 0.46]], 10, { uRep: 2, vRep: 1.2, color: litc, warp: (x, y, z) => (y > 0.33 ? [x + (y - 0.33) * 0.5, y, z] : [x, y, z]) });
  const eyes = new MB();
  for (const s of [-1, 1]) {
    eyes.add(new MB().lathe(sph(0.058, 0.082, 5), 7, { color: flat(DARK) }), M4.trs(s * 0.115, 0, 0));
    eyes.add(new MB().lathe(sph(0.02, 0.024, 3), 5, { color: flat(WHITE) }), M4.trs(s * 0.115 + 0.018, 0.035, 0.045));
  }
  P.eyes = eyes;
  const arm = new MB(); tube(arm, [[0, 0, 0], [0, -0.11, 0.01], [0, -0.22, 0]], 0.034, 5);
  arm.lathe(sph(0.066, 0.066, 4), 6, { cy: -0.25, color: litc }); P.arm = arm;
  const leg = new MB(); tube(leg, [[0, 0, 0], [0, -0.19, 0]], 0.036, 5);
  leg.add(new MB().lathe(sph(0.08, 0.05, 4), 7, { color: litc }), M4.trs(0, -0.21, 0.035, 0, 0, 0, 1, 1, 1.45)); P.leg = leg;
  // La Marcescente: hoja de roble lobulada, pivote en el peciolo, crece hacia +Y.
  const bl = new MB(), N = 14, len = 1.0, halfW = (t) => 0.02 + 0.19 * Math.pow(Math.sin(PI * clamp(t * 0.96 + 0.02, 0, 1)), 0.7) * (0.66 + 0.34 * Math.abs(Math.cos(t * PI * 4.5)));
  for (let k = 0; k <= N; k++) {
    const t = k / N, y = 0.14 + t * len, w = halfW(t), z = 0.07 * Math.sin(PI * t), c = shade(0.45 + 0.4 * t);
    bl.v(-w, y, z - w * 0.25, 0, 1 - t, 0, 0, 1, c); bl.v(0, y, z, 0.5, 1 - t, 0, 0, 1, shade(0.75)); bl.v(w, y, z - w * 0.25, 1, 1 - t, 0, 0, 1, c);
    if (k) { const a = (k - 1) * 3; bl.quadI(a, a + 1, a + 4, a + 3); bl.quadI(a + 1, a + 2, a + 5, a + 4); }
  }
  tube(bl, [[0, -0.06, 0], [0, 0.16, 0.005]], 0.022, 4, { color: () => [0.3, 0.2, 0.12, 1] });
  P.blade = bl;
  // Estela del tajo: sector de anillo en el plano XZ, de -75° a +75° alrededor de +Z.
  const arc = new MB(), AN = 12;
  for (let k = 0; k <= AN; k++) {
    const t = k / AN, a = lerp(-1.35, 1.35, t), s = Math.sin(a), c = Math.cos(a);
    arc.v(s * 1.55, 0, c * 1.55, t, 0, 0, 1, 0, [1, 1, 1, 1]); arc.v(s * 0.55, 0, c * 0.55, t, 1, 0, 1, 0, [1, 1, 1, 1]);
    if (k) { const b = (k - 1) * 2; arc.quadI(b, b + 2, b + 3, b + 1); }
  }
  P.arc = arc;
  return P;
}

function weevilParts() {
  const main = new MB(), dark = new MB();
  main.add(ellipsoidZ(0.27, 0.25, 0.36, 6, 8, litc, 2), M4.trs(0, 0.34, -0.12));
  main.add(ellipsoidZ(0.17, 0.16, 0.17, 5, 7, litc, 1), M4.trs(0, 0.33, 0.28));
  tube(main, [[0, 0.33, 0.4], [0, 0.31, 0.58], [0, 0.22, 0.74], [0, 0.1, 0.82]], (t) => lerp(0.06, 0.028, t), 5);
  for (const s of [-1, 1]) {
    dark.add(new MB().lathe(sph(0.045, 0.045, 3), 5, { color: flat(DARK) }), M4.trs(s * 0.13, 0.4, 0.36));
    tube(dark, [[s * 0.03, 0.27, 0.66], [s * 0.14, 0.34, 0.74], [s * 0.2, 0.3, 0.84]], 0.012, 3, { color: () => DARK });
    for (const [z, dz] of [[0.22, 0.14], [0.0, 0.0], [-0.22, -0.16]]) tube(dark, [[s * 0.16, 0.26, z], [s * 0.4, 0.34, z + dz * 0.5], [s * 0.5, 0.0, z + dz]], 0.022, 3, { color: () => [0.12, 0.09, 0.08, 1] });
  }
  return { main, dark };
}
function waspParts() {
  const main = new MB(), dark = new MB(), wing = new MB();
  main.add(ellipsoidZ(0.16, 0.15, 0.3, 6, 7, litc, 1), M4.trs(0, 0, -0.2, 0, 0.25));
  dark.add(ellipsoidZ(0.13, 0.13, 0.15, 4, 6, (x, y, z, t, a, nx, ny) => { const c = shade(0.5 + 0.4 * ny); return [c[0] * 0.3, c[1] * 0.3, c[2] * 0.32, 1]; }), M4.trs(0, 0.04, 0.12));
  dark.add(new MB().lathe(sph(0.11, 0.11, 4), 6, { color: (x, y, z, t, a, nx, ny) => [0.75 + 0.2 * ny, 0.6 + 0.2 * ny, 0.1, 1] }), M4.trs(0, 0.06, 0.32));
  tube(dark, [[0, -0.1, -0.46], [0, -0.18, -0.62]], (t) => lerp(0.03, 0.004, t), 4, { color: () => DARK });
  for (const s of [-1, 1]) dark.add(new MB().lathe(sph(0.04, 0.05, 3), 5, { color: flat(DARK) }), M4.trs(s * 0.07, 0.1, 0.39));
  const W = [1, 1, 1, 1];
  wing.quad([[0, 0, 0.1], [0.62, 0.1, 0.0], [0.6, 0.1, -0.32], [0.05, 0, -0.14]], [[0, 0], [1, 0], [1, 1], [0, 1]], [W, W, W, W]);
  return { main, dark, wing };
}
function gallParts() {
  const main = new MB(), dark = new MB();
  main.lathe(sph(0.42, 0.4, 6, 0.55), 9, { color: litc, uRep: 2 });
  tube(dark, [[0, 0, 0], [0.04, 0.14, 0]], 0.07, 5, { color: () => [0.3, 0.22, 0.14, 1] });
  dark.add(new MB().disc(0.13, 0, 8, { color: flat(DARK) }), M4.trs(0, 0.6, 0.405, 0, PI / 2, 0));
  for (const s of [-1, 1]) {
    dark.add(new MB().lathe(sph(0.05, 0.065, 3), 5, { color: flat([0.98, 0.9, 0.4, 1]) }), M4.trs(s * 0.16, 0.76, 0.33));
    dark.add(new MB().lathe(sph(0.022, 0.03, 3), 4, { color: flat(DARK) }), M4.trs(s * 0.16, 0.76, 0.375));
  }
  return { main, dark };
}
function snailParts() {
  const shell = new MB(), slug = new MB(), dark = new MB();
  shell.add(new MB().lathe(sph(0.6, 0.6, 7), 10, { color: litc, uRep: 2, vRep: 2 }), M4.trs(0, 0.72, -0.2, 0, 0, PI / 2, 1, 0.62, 1));
  slug.add(ellipsoidZ(0.3, 0.2, 0.85, 6, 8, litc, 1), M4.trs(0, 0.17, 0.1));
  slug.add(ellipsoidZ(0.2, 0.26, 0.24, 5, 7, litc), M4.trs(0, 0.46, 0.78, 0, -0.5));
  for (const s of [-1, 1]) {
    tube(slug, [[s * 0.1, 0.6, 0.84], [s * 0.15, 0.86, 0.9], [s * 0.17, 1.02, 0.9]], 0.028, 4);
    dark.add(new MB().lathe(sph(0.062, 0.062, 4), 6, { color: flat(DARK) }), M4.trs(s * 0.17, 1.06, 0.9));
    dark.add(new MB().lathe(sph(0.02, 0.02, 3), 4, { color: flat(WHITE) }), M4.trs(s * 0.17 + 0.02, 1.09, 0.94));
  }
  return { shell, slug, dark };
}
function shroomParts(big = true) {
  const cap = new MB(), stem = new MB(), dark = new MB(), k = big ? 1 : 0.4;
  stem.lathe([[0.3 * k, 0], [0.24 * k, 0.5 * k], [0.2 * k, 1.05 * k], [0.52 * k, 1.12 * k]], 8, { color: litc, vRep: 1 });
  cap.lathe([[0.001, 1.02 * k], [0.5 * k, 1.04 * k], [0.86 * k, 1.1 * k], [0.8 * k, 1.36 * k], [0.52 * k, 1.58 * k], [0.2 * k, 1.68 * k], [0.001, 1.7 * k]], 10, { color: (x, y, z, t, a, nx, ny) => shade(y < 1.1 * k ? 0.1 : 0.5 + 0.45 * ny), uRep: 2 });
  if (big) for (const s of [-1, 1]) {
    dark.add(new MB().lathe(sph(0.05, 0.075, 4), 6, { color: flat(DARK) }), M4.trs(s * 0.1, 0.74, 0.215));
    dark.add(new MB().lathe(sph(0.018, 0.02, 3), 4, { color: flat(WHITE) }), M4.trs(s * 0.1 + 0.015, 0.78, 0.26));
  }
  return { cap, stem, dark };
}
function walnutParts() {
  const half = (flip) => new MB().lathe([[0.001, 0], [0.26, 0.04], [0.46, 0.18], [0.52, 0.36], [0.5, 0.4]], 10, { color: litc, uRep: 2, squashZ: 0.8 });
  const inside = new MB().disc(0.47, 0.39, 10, { color: flat(shade(0.35)), uvScale: 0.45 });
  return { half: half(), inside: new MB().add(inside, M4.trs(0, 0, 0, 0, 0, 0, 1, 1, 0.8)) };
}
function dropParts() {
  const dew = new MB().lathe([[0.001, 0], [0.12, 0.03], [0.17, 0.13], [0.14, 0.24], [0.06, 0.36], [0.001, 0.44]], 7, { color: flat(GREY), cy: -0.2 });
  const heart = new MB().lathe([[0.001, 0], [0.16, 0.04], [0.23, 0.18], [0.19, 0.33], [0.08, 0.5], [0.001, 0.6]], 8, { color: flat(GREY), cy: -0.28 });
  return { dew, heart };
}
function samaraParts() {
  const seed = new MB(), wing = new MB();
  seed.add(new MB().lathe(sph(0.09, 0.07, 4), 6, { color: litc }), M4.trs(0, 0, 0));
  const c0 = [0.62, 0.5, 0.3, 1], c1 = [0.78, 0.66, 0.4, 1];
  for (const s of [-1, 1]) wing.quad([[s * 0.05, 0, 0.05], [s * 0.6, 0.05, 0.14], [s * 0.62, 0.05, -0.1], [s * 0.05, 0, -0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c0, c1, c1, c0]);
  return { seed, wing };
}
function bellParts() {
  const stem = new MB(), bell = new MB();
  tube(stem, [[0, 0, 0], [0.05, 0.7, 0], [0.0, 1.25, 0.1], [0, 1.4, 0.32]], 0.04, 4, { color: () => [0.25, 0.42, 0.18, 1] });
  bell.lathe([[0.05, 0.02], [0.16, -0.06], [0.24, -0.26], [0.34, -0.42], [0.4, -0.44]], 8, { color: litc, uRep: 1 });
  bell.add(new MB().lathe(sph(0.06, 0.06, 3), 5, { color: flat([0.95, 0.85, 0.3, 1]) }), M4.trs(0, -0.4, 0));
  return { stem, bell };
}
function gateParts() {
  const g = new MB();
  for (let k = 0; k < 5; k++) {
    const x = -0.8 + k * 0.4, ph = k * 1.9;
    tube(g, [[x, -0.2, 0], [x + 0.08 * Math.sin(ph), 0.8, 0.08 * Math.cos(ph)], [x - 0.06 * Math.sin(ph), 1.7, -0.06 * Math.cos(ph)], [x + 0.05, 2.5, 0]], (t) => lerp(0.17, 0.11, t), 5, { vRep: 2 });
  }
  tube(g, [[-1.0, 2.2, 0.05], [0, 2.45, -0.05], [1.0, 2.2, 0.05]], 0.1, 5, { vRep: 2 });
  tube(g, [[-1.0, 0.9, -0.05], [0, 0.7, 0.08], [1.0, 0.95, -0.05]], 0.09, 5, { vRep: 2 });
  return { g };
}
function jayParts() {
  const body = new MB(), dark = new MB(), wing = new MB(), tail = new MB(), pale = new MB();
  // rosado por abajo, más pardo por el lomo
  const pink = (x, y, z, t, a, nx, ny) => { const c = shade(0.5 + 0.42 * ny), k = ny > 0.15 ? 0.86 : 1.04; return [(c[0] + 0.07) * k, c[1] * k, (c[2] - 0.02) * k, 1]; };
  const SL = [0.16, 0.15, 0.18, 1], WH = [0.97, 0.96, 0.93, 1];
  body.add(ellipsoidZ(0.5, 0.52, 0.92, 7, 10, pink, 2), M4.trs(0, 1.12, -0.02, 0, -0.6));
  body.add(new MB().lathe(sph(0.35, 0.34, 6), 10, { color: pink, uRep: 2 }), M4.trs(0, 1.8, 0.56));
  pale.add(ellipsoidZ(0.22, 0.17, 0.16, 4, 7, () => WH), M4.trs(0, 1.6, 0.8));               // garganta blanca
  pale.add(ellipsoidZ(0.25, 0.09, 0.3, 4, 7, (x, y, z, t, a) => (Math.sin(a * 7) > 0.2 ? [0.2, 0.19, 0.22, 1] : WH)), M4.trs(0, 2.07, 0.52, 0, -0.15)); // píleo listado
  pale.add(ellipsoidZ(0.3, 0.24, 0.34, 4, 7, () => WH), M4.trs(0, 0.86, -0.62));               // obispillo blanco
  tube(dark, [[0, 1.8, 0.84], [0, 1.76, 1.12], [0, 1.7, 1.36]], (t) => lerp(0.13, 0.012, t), 6, { color: (t, nx, ny) => [0.2 + 0.1 * ny, 0.2 + 0.1 * ny, 0.24 + 0.1 * ny, 1] }); // pico
  for (const s of [-1, 1]) {
    dark.add(new MB().lathe(sph(0.062, 0.068, 4), 7, { color: flat(DARK) }), M4.trs(s * 0.23, 1.88, 0.8));
    dark.add(new MB().lathe(sph(0.02, 0.02, 3), 4, { color: flat(WHITE) }), M4.trs(s * 0.25, 1.91, 0.85));
    dark.add(ellipsoidZ(0.05, 0.1, 0.15, 4, 6, () => SL), M4.trs(s * 0.25, 1.66, 0.8, 0, 0.5));  // bigotera
    tube(dark, [[s * 0.17, 0.78, 0.12], [s * 0.18, 0.3, 0.16], [s * 0.18, 0.0, 0.2]], 0.036, 4, { color: () => [0.6, 0.45, 0.36, 1] });
    for (const tz of [-0.14, 0, 0.14]) tube(dark, [[s * 0.18, 0.03, 0.18], [s * 0.18 + tz, 0.02, 0.5]], 0.022, 3, { color: () => [0.6, 0.45, 0.36, 1] });
  }
  // Ala: pivote en el hombro, se extiende hacia +X.
  const NW = 6;
  for (let k = 0; k <= NW; k++) {
    const t = k / NW, x = t * 2.1, ch = lerp(0.72, 0.2, t * t), c = shade(0.55);
    wing.v(x, 0.05 * Math.sin(t * PI), ch * 0.45, 0, t, 0, 1, 0, c); wing.v(x, 0, -ch, 1, t, 0, 1, 0, c);
    if (k) { const b = (k - 1) * 2; wing.quadI(b, b + 2, b + 3, b + 1); }
  }
  const TN = 4;
  for (let k = 0; k <= TN; k++) { const t = k / TN, z = -t * 1.5, w = lerp(0.2, 0.3, t), c = [0.1 + 0.05 * t, 0.1 + 0.05 * t, 0.13 + 0.05 * t, 1]; tail.v(-w, 0, z, 0, t, 0, 1, 0, c); tail.v(0, 0.04, z, 0.5, t, 0, 1, 0, c); tail.v(w, 0, z, 1, t, 0, 1, 0, c); if (k) { const a = (k - 1) * 3; tail.quadI(a, a + 1, a + 4, a + 3); tail.quadI(a + 1, a + 2, a + 5, a + 4); } }
  return { body, dark, wing, tail, pale };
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
  G.hero = build(heroParts()); G.weevil = build(weevilParts()); G.wasp = build(waspParts()); G.gall = build(gallParts());
  G.snail = build(snailParts()); G.shroom = build(shroomParts(true)); G.walnut = build(walnutParts()); G.drop = build(dropParts());
  G.samara = build(samaraParts()); G.bell = build(bellParts()); G.gate = build(gateParts()); G.jay = build(jayParts()); G.sprout = build(sproutParts());
  G.burst = burstMesh().build(r); G.samara = build(samaraParts2());
  Object.assign(G.hero, build(heroParts2())); G.weevil = build(weevilParts2()); G.wasp = build(waspParts2()); G.gall = build(gallParts2()); G.snail = build(snailParts2()); G.shroom = build(shroomParts2());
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
  rock(set, x, y, z, rnd, R = 0.8) {
    const sd = rnd() * 100, sy = 0.6 + rnd() * 0.35;
    set('rock').lathe(sph(R, R * sy, 4, R * sy * 0.55), 6, { cx: x, cy: y, cz: z, phase: rnd() * TAU, uRep: 1, vRep: 0.6,
      warp: (px, py, pz, t, a) => { const k = 0.82 + 0.36 * Math.abs(Math.sin(a * 2.3 + sd + py * 2)); return [px * k, py, pz * k]; },
      color: (px, py, pz, t, a, nx, ny) => shade(clamp(0.25 + 0.5 * ny + py / (R * 2) * 0.3, 0.05, 1)) });
  },
  shroom(set, x, y, z, rnd, k = 0.5) {
    const tilt = (rnd() - 0.5) * 0.4, ry = rnd() * TAU, m = M4.trs(x, y, z, ry, tilt, 0, k);
    const p = shroomParts(true); set('shroomStem').add(p.stem, m); set('shroomCap').add(p.cap, m);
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
function leafBlob(mb, x, y, z, S, rnd) {
  for (let k = 0; k < 3; k++) {
    const a = rnd() * PI, c = Math.cos(a) * S, s = Math.sin(a) * S, tilt = (rnd() - 0.5) * S * 0.8;
    const lo = shade(0.25, 0.6), hi = shade(0.85, 1);
    mb.quad([[x - c, y - S * 0.7 + tilt, z - s], [x + c, y - S * 0.7 - tilt, z + s], [x + c, y + S * 0.7 - tilt, z + s], [x - c, y + S * 0.7 + tilt, z - s]], [[0, 2], [2, 2], [2, 0], [0, 0]], [lo, lo, hi, hi]);
  }
  mb.quad([[x - S, y, z - S], [x + S, y, z - S], [x + S, y, z + S], [x - S, y, z + S]], [[0, 0], [2, 0], [2, 2], [0, 2]], [shade(0.3, 0.5), shade(0.3, 0.5), shade(0.3, 0.5), shade(0.3, 0.5)], [0, 1, 0]);
}

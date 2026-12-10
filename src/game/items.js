// Lo que se recoge. Cada cosa con su silueta: la savia es una gota gorda con su cáliz verde, el ámbar una
// lágrima tallada arrancada con su trozo de corteza, el piñón una almendra dorada con capucha, el rocío una cuenta.
// Las mismas piezas sirven en el mundo y en la interfaz: `draw` decide por dónde se pintan.
import { M4, TAU } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';

const PI = Math.PI, K = {}, kit = (g, key, fn) => K[key] || (K[key] = fn().build(g.r));
const env = (lo, hi) => (x, y, z, t) => { const k = lo + (hi - lo) * t; return [k, k, k, 1]; };            // para materiales de reflejo: 0.5 es neutro
const lit = (c, k = 0.4) => (x, y, z, t, a, nx, ny) => { const s = 0.7 + k * (Number.isFinite(ny) ? ny : 0.2); return [c[0] * s, c[1] * s, c[2] * s, 1]; };
const WHITE = () => [1, 1, 1, 1];
const blob = (r, h = r) => new MB().lathe(sph(r, h, 4), 6, { color: WHITE });

// ---- Gota de Savia
const sapBody = () => new MB().lathe([[0.001, 0], [0.13, 0.015], [0.215, 0.09], [0.25, 0.21], [0.225, 0.34], [0.15, 0.47], [0.07, 0.58], [0.03, 0.64]], 10, { color: env(0.34, 0.62), cy: -0.3 });
const sapLow = () => new MB().lathe([[0.001, 0], [0.13, 0.015], [0.215, 0.09], [0.25, 0.21], [0.247, 0.26], [0.001, 0.26]], 10, { color: env(0.36, 0.6), cy: -0.3 });
const sapHigh = () => new MB().lathe([[0.247, 0.26], [0.225, 0.34], [0.15, 0.47], [0.07, 0.58], [0.03, 0.64]], 10, { color: lit([0.5, 0.3, 0.2], 0.5), cy: -0.3 });
const sapCap = () => {
  const mb = new MB(), G1 = [0.36, 0.62, 0.2], G2 = [0.52, 0.78, 0.26];
  mb.add(new MB().lathe([[0.1, 0.27], [0.075, 0.31], [0.04, 0.36], [0.001, 0.38]], 7, { color: lit(G1) }));
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4; mb.add(new MB().lathe(sph(0.1, 0.022, 3), 6, { color: lit(G2), squashZ: 0.5 }), M4.mul(M4.trs(0, 0.33, 0, a), M4.trs(0.1, -0.015, 0, 0, 0, -0.75))); }
  tube(mb, [[0, 0.36, 0], [0.01, 0.45, 0], [0.06, 0.52, 0.01], [0.12, 0.51, 0.02]], 0.02, 4, { color: () => [0.34, 0.24, 0.12, 1] });
  mb.add(new MB().lathe(sph(0.075, 0.018, 3), 6, { color: lit(G2), squashZ: 0.55 }), M4.trs(0.17, 0.5, 0.02, 0, 0, -0.3));
  return mb;
};
const shine = (x, y, z, r) => () => { const mb = new MB(); for (let k = 0; k < 3; k++) { const R = M4.trs(0, 0, 0, k * TAU / 3); mb.add(blob(r, r * 1.5), M4.mul(R, M4.trs(x, y, z, 0, 0, -0.5))); mb.add(blob(r * 0.42), M4.mul(R, M4.trs(x - r * 1.1, y - r * 2.6, z + r * 0.3))); } return mb; };   // tres brillos: siempre hay uno de cara
export function sap(g, M, o = {}, draw = (a, b, c, d) => g.r.draw(a, b, c, d)) {
  const m = g.mats, fill = o.fill ?? 1, red = o.tint || [1.55, 0.62, 0.3, 1];
  if (fill >= 1) { draw(kit(g, 'sapBody', sapBody), m.gold, M, { tint: red }); draw(kit(g, 'sapShine', shine(0.13, 0.06, 0.2, 0.05)), m.plain, M); }
  else {   // vacía: cáscara oscura; a medias: un culo de savia dentro
    if (fill > 0) { draw(kit(g, 'sapLow', sapLow), m.gold, M, { tint: red }); draw(kit(g, 'sapHigh', sapHigh), m.plain, M, { tint: [0.62, 0.42, 0.32, 1] }); }
    else draw(kit(g, 'sapBody', sapBody), m.plainLit, M, { tint: [0.4, 0.22, 0.14, 1] });
  }
  draw(kit(g, 'sapCap', sapCap), m.plain, M, fill > 0 ? null : { tint: [0.55, 0.55, 0.5, 1] });
}

// ---- Lágrima de Ámbar
const amberBody = () => {   // tallada: seis caras, con las aristas más claras
  const mb = new MB().lathe([[0.001, -0.46], [0.13, -0.33], [0.27, -0.06], [0.25, 0.12], [0.13, 0.36], [0.05, 0.46]], 6, { color: (x, y, z, t, a) => { const e = Math.abs(((a / (TAU / 6)) % 1 + 1) % 1 - 0.5) * 2, k = 0.5 - 0.2 * t + 0.16 * e; return [k, k * (0.92 - 0.1 * t), k * 0.8, 1]; } });
  return mb;
};
const amberChip = () => {
  const mb = new MB(), B = [0.4, 0.27, 0.15];
  mb.add(new MB().lathe([[0.001, 0.4], [0.065, 0.4], [0.105, 0.44], [0.095, 0.5], [0.04, 0.54], [0.001, 0.54]], 5, { color: (x, y, z, t, a, nx, ny) => { const s = 0.7 + 0.4 * (ny || 0) + Math.sin(a * 5) * 0.1; return [B[0] * s, B[1] * s, B[2] * s, 1]; }, squashZ: 0.8 }), M4.trs(0, 0, 0, 0.4, 0, 0.12));
  tube(mb, [[0.01, 0.52, 0], [0.0, 0.6, 0.02], [-0.05, 0.64, 0.02]], 0.018, 4, { color: () => [0.32, 0.22, 0.12, 1] });
  return mb;
};
const amberDrips = () => { const mb = new MB(), c = () => [0.62, 0.62, 0.62, 1]; mb.add(new MB().lathe(sph(0.05, 0.07, 3), 6, { color: c }), M4.trs(0.1, 0.38, 0.06)); mb.add(new MB().lathe(sph(0.035, 0.05, 3), 5, { color: c }), M4.trs(-0.09, 0.4, -0.05)); return mb; };
const bead = () => new MB().lathe(sph(0.05, 0.05, 4), 6, { color: () => [0.6, 0.6, 0.6, 1] });
export function amber(g, M, o = {}, draw = (a, b, c, d) => g.r.draw(a, b, c, d)) {
  const m = g.mats, T = g.time, gold = o.tint || [1.3, 0.86, 0.22, 1];
  draw(kit(g, 'amberBody', amberBody), m.gold, M, { tint: gold }); draw(kit(g, 'amberDrips', amberDrips), m.gold, M, { tint: gold });
  draw(kit(g, 'amberChip', amberChip), m.plain, M); draw(kit(g, 'amberShine', shine(0.12, 0.02, 0.22, 0.042)), m.plain, M);
  if (!o.still) for (let k = 0; k < 3; k++) { const a = T * 2.2 + k * TAU / 3; draw(kit(g, 'bead', bead), m.gold, M4.mul(M, M4.trs(Math.cos(a) * 0.46, Math.sin(a * 1.3 + k) * 0.16, Math.sin(a) * 0.46)), { tint: [1.7, 1.3, 0.6, 1] }); }
}

// ---- Piñón dorado
const pineBody = () => new MB().lathe([[0.001, -0.4], [0.07, -0.33], [0.15, -0.17], [0.185, 0.02], [0.16, 0.2], [0.09, 0.33], [0.03, 0.39]], 10, { squashZ: 0.6, color: (x, y, z, t, a) => { const r = Math.pow(Math.abs(Math.cos(a)), 18), k = 0.56 - 0.1 * t - r * 0.22 + (Math.floor(t * 7) % 2 ? 0.035 : 0); return [k, k, k * 0.9, 1]; } });
const pineHood = () => {
  const mb = new MB(), B = [0.4, 0.22, 0.08];
  mb.add(new MB().lathe([[0.1, 0.31], [0.075, 0.37], [0.035, 0.42], [0.001, 0.44]], 8, { squashZ: 0.62, color: (x, y, z, t, a, nx, ny) => { const s2 = 0.8 + 0.3 * (ny || 0); return [B[0] * s2, B[1] * s2, B[2] * s2, 1]; } }));
  mb.add(new MB().lathe([[0.001, -0.42], [0.03, -0.4], [0.05, -0.36], [0.001, -0.34]], 6, { squashZ: 0.6, color: () => [B[0] * 0.8, B[1] * 0.8, B[2] * 0.8, 1] }));
  return mb;
};
export function pine(g, M, o = {}, draw = (a, b, c, d) => g.r.draw(a, b, c, d)) {
  const m = g.mats; draw(kit(g, 'pineBody', pineBody), m.gold, M, { tint: o.tint || [1.25, 1.12, 0.5, 1] }); draw(kit(g, 'pineHood', pineHood), m.plain, M); draw(kit(g, 'pineShine', shine(0.08, 0.08, 0.115, 0.032)), m.plain, M);
}

// ---- Rocío
const dewBead = () => new MB().lathe([[0.001, -0.12], [0.07, -0.11], [0.125, -0.075], [0.16, -0.02], [0.165, 0.04], [0.14, 0.1], [0.09, 0.145], [0.04, 0.165], [0.001, 0.17]], 10, { color: (x, y, z, t) => { const k = 0.62 - 0.26 * t; return [k * 0.92, k, k * 1.05, 1]; } });
export function dew(g, M, o = {}, draw = (a, b, c, d) => g.r.draw(a, b, c, d)) {
  const m = g.mats, c = o.big ? [0.62, 0.9, 1.5, 1] : [0.85, 1.35, 1.4, 1], B = kit(g, 'dewBead', dewBead), S = kit(g, 'dewShine', shine(0.08, 0.05, 0.125, 0.032));
  draw(B, m.dew, M, { tint: c }); draw(S, m.plain, M);
  if (o.big) for (const [x, y, z, s] of [[0.2, -0.07, 0.06, 0.55], [-0.17, -0.08, -0.1, 0.45], [0.02, 0.17, -0.02, 0.4]]) { const M2 = M4.mul(M, M4.trs(x, y, z, 0, 0, 0, s)); draw(B, m.dew, M2, { tint: c }); draw(S, m.plain, M2); }
}
export const ITEMS = { sap, amber, pine, dew };

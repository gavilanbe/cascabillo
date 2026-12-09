// Personajes: diseño (silueta, cara, proporciones) y animación por código.
// La animación sale de tres cosas: muelles (arrastre y rebote), cinemática inversa
// en brazos y piernas (poses por objetivos) y curvas con anticipación y remate.
import { MB, shade } from '../engine/mesh.js';
import { M4, TAU, clamp, lerp, damp, smooth, angDiff } from '../engine/math.js';
import { sph, tube } from './models.js';

const PI = Math.PI;
const litc = (x, y, z, t, a, nx, ny) => shade(0.52 + 0.42 * ny + 0.1 * nx);
const flat = (c) => () => c;
const pc = (r, g, b) => (x, y, z, t, a, nx, ny) => { const k = 0.8 + 0.28 * ny; return [r * k, g * k, b * k, 1]; };
const DARK = [0.06, 0.05, 0.07, 1], WHITE = [0.98, 0.98, 0.95, 1];
const ell = (rx, ry, rz, n = 5, sides = 8, color = litc, uRep = 1) => new MB().add(new MB().lathe(sph(1, 1, n), sides, { color, uRep }), M4.trs(0, 0, 0, 0, 0, 0, rx, ry, rz));
const RX90 = M4.trs(0, 0, 0, 0, PI / 2, 0);
const ellZ = (rx, ry, rz, n = 6, sides = 8, color = litc, uRep = 1) => new MB().add(new MB().lathe(sph(1, 1, n), sides, { color: (x, y, z, t, a, nx, ny, nz) => color(x, -z, y, t, a, nx, -nz, ny), uRep }), M4.mul(M4.trs(0, 0, 0, 0, 0, 0, rx, ry, rz), RX90));
const oq = (t) => 1 - (1 - t) * (1 - t), oc = (t) => 1 - Math.pow(1 - t, 3);
const bounce = (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const swingQ = (f) => (f < 0.12 ? -0.12 * oq(f / 0.12) : f < 0.5 ? lerp(-0.12, 1.06, oc((f - 0.12) / 0.38)) : lerp(1.06, 1, smooth(0.5, 1, f)));
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Muelle amortiguado: lo que hace que las cosas lleguen tarde, se pasen y vuelvan.
export class Spring {
  constructor(k = 200, d = 12) { this.x = 0; this.v = 0; this.k = k; this.d = d; }
  step(target, dt) {
    let n = Math.ceil(dt / 0.006) || 0; if (n > 12) n = 12; const h = n ? dt / n : 0;
    for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; }
    return this.x;
  }
}
// Codo o rodilla de una cadena de dos huesos. Si el objetivo no llega, se estira (goma).
function ik(a, t, l1, l2, pole) {
  const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-4;
  if (d >= l1 + l2 - 1e-4) return [a[0] + dx * 0.5, a[1] + dy * 0.5, a[2] + dz * 0.5];
  const al = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - al * al));
  const ux = dx / d, uy = dy / d, uz = dz / d, pd = pole[0] * ux + pole[1] * uy + pole[2] * uz;
  const px = pole[0] - ux * pd, py = pole[1] - uy * pd, pz = pole[2] - uz * pd, pl = Math.hypot(px, py, pz) || 1;
  return [a[0] + ux * al + px / pl * h, a[1] + uy * al + py / pl * h, a[2] + uz * al + pz / pl * h];
}
// Matriz que tiende una malla unidad (eje Y de 0 a 1) de a hasta b, con ancho w.
function aim(a, b, w, hint = [0, 0, 1]) {
  const yx = b[0] - a[0], yy = b[1] - a[1], yz = b[2] - a[2];
  let xx = yy * hint[2] - yz * hint[1], xy = yz * hint[0] - yx * hint[2], xz = yx * hint[1] - yy * hint[0], l = Math.hypot(xx, xy, xz);
  if (l < 1e-5) { xx = 1; xy = 0; xz = 0; l = 1; } xx /= l; xy /= l; xz /= l;
  let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx; l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  const m = new Float32Array(16);
  m[0] = xx * w; m[1] = xy * w; m[2] = xz * w; m[4] = yx; m[5] = yy; m[6] = yz; m[8] = zx * w; m[9] = zy * w; m[10] = zz * w; m[12] = a[0]; m[13] = a[1]; m[14] = a[2]; m[15] = 1;
  return m;
}

// ================================================================ CASCABILLO
// Cuerpo = cabeza: una bellota rechoncha con la cara grande, sombrero con visera
// que sobresale, guantes y botas grandes (se leen las poses) y un pañuelo azul
// de pluma de arrendajo que arrastra todo lo que hace.
const BP = [[0.001, -0.04], [0.06, -0.01], [0.2, 0.07], [0.31, 0.2], [0.36, 0.36], [0.35, 0.5], [0.31, 0.6], [0.2, 0.66], [0.001, 0.68]];
export function heroParts2() {
  const P = {};
  P.body = new MB().lathe(BP, 12, { cy: 0.2, phase: -PI / 2, color: (x, y, z, t, a, nx, ny, nz) => {
    const c = shade(0.5 + 0.4 * ny + 0.08 * nx), k = smooth(0.3, 0.95, nz) * smooth(0.1, 0.28, y) * smooth(0.66, 0.5, y);
    return [c[0] + 0.17 * k, c[1] + 0.15 * k, c[2] + 0.08 * k, 1];
  } });
  const face = new MB();
  for (const s of [-1, 1]) face.add(ell(0.058, 0.036, 0.012, 3, 7, flat([0.97, 0.5, 0.36, 1])), M4.trs(s * 0.238, 0.415, 0.2, s * 0.86));
  P.face = face;
  const eye = ell(0.076, 0.108, 0.04, 5, 9, flat(DARK));
  eye.add(ell(0.027, 0.033, 0.012, 3, 6, flat(WHITE)), M4.trs(0.022, 0.046, 0.034));
  eye.add(ell(0.012, 0.014, 0.008, 3, 5, flat(WHITE)), M4.trs(-0.026, -0.042, 0.036));
  P.eye = eye;
  P.brow = tube(new MB(), [[-0.055, 0, 0], [0, 0.008, 0.004], [0.055, 0, 0]], 0.014, 4, { color: () => [0.3, 0.17, 0.07, 1] });
  const sm = []; for (let k = 0; k <= 6; k++) { const x = lerp(-0.058, 0.058, k / 6); sm.push([x, 0.03 * (x / 0.058) * (x / 0.058), -0.02 * (x / 0.058) * (x / 0.058)]); }
  P.smile = tube(new MB(), sm, 0.011, 4, { color: () => [0.32, 0.14, 0.06, 1] });
  P.mouthO = ell(0.05, 0.055, 0.018, 4, 8, flat([0.24, 0.08, 0.05, 1])).add(ell(0.03, 0.02, 0.012, 3, 6, flat([0.92, 0.42, 0.36, 1])), M4.trs(0, -0.028, 0.01));
  P.cap = new MB().lathe([[0.001, -0.02], [0.33, -0.05], [0.43, -0.025], [0.45, 0.05], [0.4, 0.17], [0.29, 0.27], [0.13, 0.33], [0.055, 0.36], [0.042, 0.44], [0.058, 0.5], [0.001, 0.515]], 12, { uRep: 2, vRep: 1.2,
    color: (x, y, z, t, a, nx, ny) => (y < -0.02 ? shade(0.12) : shade(0.52 + 0.42 * ny + 0.1 * nx)),
    warp: (x, y, z) => (y > 0.36 ? [x + (y - 0.36) * 0.6, y, z - (y - 0.36) * 0.25] : [x, y, z]) });
  P.seg = tube(new MB(), [[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 1, 6);
  P.hand = ell(1, 1, 1, 4, 7).add(ell(0.5, 0.5, 0.5, 3, 5), M4.trs(0, 0.35, 0.75));
  P.foot = new MB().add(ellZ(0.088, 0.064, 0.135, 5, 8, (x, y, z, t, a, nx, ny) => shade(0.4 + 0.45 * ny)), M4.trs(0, 0.012, 0.05));
  const BLUE = pc(0.2, 0.5, 0.95), ring = [];
  for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU; ring.push([Math.cos(a) * 0.262, 0.315 + 0.012 * Math.sin(a * 2), Math.sin(a) * 0.262]); }
  P.scarf = tube(new MB(), ring, 0.05, 5, { color: (t, nx, ny) => { const k = 0.8 + 0.28 * ny; return [0.2 * k, 0.5 * k, 0.95 * k, 1]; } }).add(ell(0.062, 0.062, 0.062, 4, 6, BLUE), M4.trs(-0.13, 0.31, -0.25));
  const B0 = [0.16, 0.42, 0.85, 1], B1 = [0.26, 0.6, 1, 1], WH = [0.95, 0.97, 1, 1], BK = [0.08, 0.08, 0.12, 1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  P.ribbon = new MB().quad([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]], uv, [B0, B1, B1, B0], [0, 0, 1]);
  P.ribbonTip = new MB().quad([[-1, 0, 0], [1, 0, 0], [1, 0.45, 0], [-1, 0.45, 0]], uv, [B0, B1, WH, WH], [0, 0, 1])
    .triP([[-1, 0.45, 0], [0, 0.45, 0], [-0.75, 1.1, 0]], uv, [BK, BK, BK], [0, 0, 1]).triP([[0, 0.45, 0], [1, 0.45, 0], [0.75, 1.1, 0]], uv, [BK, BK, BK], [0, 0, 1]);
  // La Marcescente: hoja de roble con cuatro lóbulos por lado, sección en V con el nervio
  // alzado, punta que se riza, y un mango de verdad: peciolo liado con hilo azul, gavilanes y pomo.
  const bl = new MB(), N = 24, len = 1.04;
  const halfW = (t) => 0.028 + 0.215 * Math.pow(Math.sin(PI * clamp(t * 0.93 + 0.05, 0, 1)), 0.6) * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(t * PI * 4.2 + 0.3)), 0.8));
  for (let k = 0; k <= N; k++) {
    const t = k / N, y = 0.17 + t * len, w = halfW(t), zm = 0.1 * Math.sin(PI * t) - 0.09 * t * t * t, tw = 0.05 * Math.sin(t * PI * 1.3);
    for (let j = 0; j < 5; j++) { const q = (j - 2) / 2, x = q * w, z = zm - Math.abs(q) * w * 0.42 + q * tw - (1 - Math.abs(q)) * 0.0, c = j === 2 ? shade(0.9) : shade(Math.abs(q) > 0.9 ? 0.36 + 0.3 * t : 0.6 + 0.15 * t); bl.v(x, y, z, 0.5 + q * 0.5, 1 - t, q * 0.4, 0, 0.9, c); }
    if (k) { const a = (k - 1) * 5; for (let j = 0; j < 4; j++) bl.quadI(a + j, a + j + 1, a + j + 6, a + j + 5); }
  }
  P.blade = bl;
  const hilt = new MB(), WOOD = (t, nx, ny) => { const k = 0.8 + 0.3 * ny; return [0.42 * k, 0.26 * k, 0.12 * k, 1]; }, GLD = (t, nx, ny) => { const k = 0.8 + 0.3 * ny; return [0.95 * k, 0.68 * k, 0.2 * k, 1]; };
  tube(hilt, [[0, -0.1, 0], [0, 0.06, 0.004], [0, 0.2, 0.012]], (t) => lerp(0.03, 0.026, t), 6, { color: WOOD });
  for (let k = 0; k < 4; k++) { const r = []; for (let q = 0; q <= 8; q++) { const a = q / 8 * TAU; r.push([Math.cos(a) * 0.034, -0.06 + k * 0.045 + q * 0.004, Math.sin(a) * 0.034]); } tube(hilt, r, 0.012, 3, { color: (t, nx, ny) => { const g = 0.8 + 0.3 * ny; return [0.2 * g, 0.5 * g, 0.95 * g, 1]; } }); }
  for (const sd of [-1, 1]) tube(hilt, [[0, 0.17, 0.01], [sd * 0.1, 0.215, 0.02], [sd * 0.17, 0.25, 0.01], [sd * 0.2, 0.31, -0.01]], (t) => lerp(0.032, 0.006, t), 5, { color: GLD });
  hilt.add(ell(0.05, 0.04, 0.05, 4, 7, pc(0.95, 0.68, 0.2)), M4.trs(0, -0.12, 0));
  hilt.add(ell(0.03, 0.03, 0.03, 3, 6, pc(0.95, 0.68, 0.2)), M4.trs(0, 0.185, 0.03));
  P.hilt = hilt;
  return P;
}
// La sámara doble del arce: dos semillas y dos alas en V, un bumerán que ya existía.
export function samaraParts2() {
  const seed = new MB(), wing = new MB();
  for (const sd of [-1, 1]) {
    seed.add(ellZ(0.085, 0.07, 0.115, 5, 7, litc), M4.trs(sd * 0.075, 0, 0.03, sd * 0.35));
    const N = 9, base = wing.count;
    for (let k = 0; k <= N; k++) {
      const t = k / N, cx = sd * (0.1 + t * 0.62), cz = -0.02 - t * 0.34 - 0.1 * t * t, w = 0.035 + 0.17 * Math.pow(Math.sin(PI * clamp(t * 0.8 + 0.12, 0, 1)), 0.8), y = 0.02 + 0.07 * Math.sin(PI * t * 0.9);
      const st = k % 2 ? 0.93 : 0.8;
      wing.v(cx + sd * 0.03, y + 0.012, cz + w * 0.45, 0, t, 0, 1, 0, [0.5, 0.33, 0.13, 1]);
      wing.v(cx, y, cz - w * 0.1, 0.5, t, 0, 1, 0, [0.98 * st, 0.84 * st, 0.5 * st, 1]);
      wing.v(cx - sd * 0.05, y - 0.012, cz - w * 0.75, 1, t, 0, 1, 0, [1, 0.93, 0.68, 1]);
      if (k) { const a = base + (k - 1) * 3; wing.quadI(a, a + 1, a + 4, a + 3); wing.quadI(a + 1, a + 2, a + 5, a + 4); }
    }
  }
  tube(seed, [[0, 0.02, 0.08], [0, 0.05, 0.2]], (t) => lerp(0.02, 0.012, t), 4);
  return { seed, wing };
}

const SH = [0.31, 0.43, 0], HIP = [0.12, 0.24, 0];
export class HeroRig {
  constructor() {
    this.sq = new Spring(260, 11); this.capP = new Spring(120, 8); this.capR = new Spring(120, 8); this.capB = new Spring(210, 11); this.capT = new Spring(90, 9); this.bl = new Spring(100, 9);
    this.pvx = 0; this.pvz = 0; this.pyaw = 0; this.ptw = 0; this.pst = 'idle'; this.psq = 0; this.pground = true; this.accL = 0; this.bank = 0; this.fEye = 1; this.fBrow = 0; this.fMouth = 0; this.fLookX = 0; this.fLookY = 0; this.nodes = null; this.landed = false;
  }
  draw(p, g) {
    const dt = Math.min(g.dt || 0, 0.05), T = g.time, st = p.state, H = g.G.hero, m = g.mats, r = g.r;
    const grounded = p.onGround && !p.swim, leaf = !!g.save.flags.leaf && !p.noBlade && !p.dropBlade;
    // --- lo que el cuerpo hereda del movimiento
    const sny = Math.sin(p.yaw), csy = Math.cos(p.yaw);
    let fAcc = 0, yawRate = 0;
    if (dt > 0) { fAcc = ((p.vx - this.pvx) * sny + (p.vz - this.pvz) * csy) / dt; yawRate = angDiff(this.pyaw, p.yaw) / dt; }
    this.pvx = p.vx; this.pvz = p.vz; this.pyaw = p.yaw;
    this.accL = damp(this.accL, clamp(fAcc * 0.006, -0.2, 0.24), 9, dt);
    this.bank = damp(this.bank, clamp(-yawRate * 0.035, -0.3, 0.3) * clamp(p.speed / 4, 0, 1), 9, dt);
    if (st !== this.pst) {
      if (st === 'attack') this.sq.v -= 2.2; else if (st === 'roll') this.sq.v -= 3.5; else if (st === 'hurt') this.sq.v += 5; else if (st === 'guard') this.sq.v -= 3; else if (this.pst === 'roll') this.sq.v += 3.2; else if (this.pst === 'guard') this.sq.v += 2;
      this.pst = st; this.landed = false;
    } else if (st === 'attack' && p.t < 0.03 && !this.landed) { this.sq.v -= 1.6; this.landed = true; }
    const sqv = p.squash || 0; if (sqv > this.psq + 0.3) this.sq.v -= 5.5; this.psq = sqv;
    if (this.pground && !p.onGround && p.vy > 2) this.sq.v += 4; this.pground = p.onGround;
    if (p.capHit > 0.9) this.sq.v -= 1.5;
    const s = clamp(this.sq.step(0, dt), -0.4, 0.4);

    // --- pose base: quieto / andar
    const sp = clamp(p.speed / 5.5, 0, 1), ph = p.walk, still = 1 - sp, br = Math.sin(T * 2.2);
    let yb = 0, twist = 0, lean = 0.2 * sp + this.accL, bank = this.bank, side = 0, rollA = 0, sy = 1 + s + br * 0.014 * still, pivotY = 0.7;
    let fA = [0.12, 0.045, 0], fB = [-0.12, 0.045, 0], fpA = 0, fpB = 0, feetBody = false;
    let hA = [0.4, 0.3 + br * 0.008, 0.03], hB = [-0.4, 0.3 + br * 0.008, 0.03], hARoot = false;
    let bd = [0.12, 0.82, -0.55 - this.bl.step(sp * 0.22 + Math.abs(Math.cos(ph)) * 0.1 * sp, dt)], bn = [0, 0.5, 1], bdRoot = false, bladeS = 1;
    let capY = 0, capRx = -0.1, capS = 1, capZ = 0;
    let eye = 1, brow = 0, browY = 0, mouth = 0, lookX = Math.sin(T * 0.7) * Math.sin(T * 0.23) * 0.8 * still, lookY = 0;
    const foot = (off, x) => {
      const u = (((ph / TAU + off) % 1) + 1) % 1, S = 0.19 * sp, h = 0.15 * sp;
      if (u < 0.5) { const k = u * 2; return [[x, 0.045, lerp(S, -S, k)], lerp(-0.4, 0.5, k) * sp]; }
      const k = (u - 0.5) * 2, e = k * k * (3 - 2 * k); return [[x, 0.045 + Math.sin(PI * k) * h, lerp(-S, S, e)], (lerp(0.5, -0.4, k) + Math.sin(PI * k) * 0.5) * sp];
    };
    if (grounded) {
      [fA, fpA] = foot(0, 0.12); [fB, fpB] = foot(0.5, -0.12);
      yb = 0.055 * sp * (0.5 - 0.5 * Math.cos(2 * ph)) - 0.02 * sp; twist = -Math.cos(ph) * 0.13 * sp; bank += Math.sin(ph) * 0.03 * sp + Math.sin(T * 0.9) * 0.018 * still;
      hB = [-0.39 + 0.04 * sp, 0.3 + 0.08 * sp + 0.05 * sp * Math.abs(Math.cos(ph)), 0.03 + 0.22 * sp * Math.cos(ph)];
      hA = leaf ? [0.37, 0.4 + 0.02 * sp * Math.abs(Math.cos(ph)), 0.06 - 0.07 * sp * Math.cos(ph)] : [0.39 - 0.04 * sp, 0.3 + 0.08 * sp + 0.05 * sp * Math.abs(Math.cos(ph)), 0.03 - 0.22 * sp * Math.cos(ph)];
      if (sp > 0.6) { brow = 0.12; }
    } else if (!p.swim) { // en el aire
      const v = clamp(p.vy, -9, 9); feetBody = true; fA = [0.13, 0.06 - v * 0.006, 0.04 + v * 0.008]; fB = [-0.13, 0.05 - v * 0.006, -0.03 - v * 0.004];
      hA = leaf ? [0.42, 0.46, 0.05] : [0.46, 0.5 - v * 0.02, 0]; hB = [-0.46, 0.5 - v * 0.02, 0]; sy += Math.abs(v) * 0.012; browY = 0.02; mouth = 0.4;
    }

    if (st === 'attack') {
      if (p.combo < 2) {
        const f = clamp(p.t / 0.3, 0, 1), dir = p.combo === 0 ? 1 : -1;
        const q = swingQ(f), qc = clamp(q, 0, 1), arc = Math.sin(PI * qc);
        const th = dir * lerp(1.9, -1.7, q), thB = dir * lerp(1.9, -1.7, q - 0.22 * arc);
        twist = th * 0.32; hARoot = true; hA = [Math.sin(th) * 0.48, 0.54 - 0.12 * qc, Math.cos(th) * 0.48 + 0.05];
        bdRoot = true; bd = [Math.sin(thB), 0.12 - 0.2 * qc, Math.cos(thB)]; bn = [0, 1, 0];
        hB = [-0.38, 0.5, -0.22 + 0.1 * qc]; lean = 0.08 + 0.2 * arc; yb = -0.05 * arc; bank = -dir * 0.12 * Math.cos(PI * qc);
        fA = [0.18, 0.045, dir * lerp(-0.1, 0.15, qc)]; fB = [-0.18, 0.045, -dir * lerp(-0.1, 0.15, qc)]; fpA = fpB = 0; feetBody = false;
        sy += 0.07 * arc; brow = 0.5; mouth = 0.75 * (1 - smooth(0.45, 0.9, f)); eye = 0.85; lookX = 0;
      } else {
        const f = clamp(p.t / 0.52, 0, 1), k0 = f < 0.15 ? oq(f / 0.15) : 1, k1 = clamp((f - 0.15) / 0.6, 0, 1), up = Math.sin(PI * k1);
        twist = f < 0.15 ? 0.7 * k0 : lerp(0.7, -TAU, oc(k1)); yb = -0.08 * k0 * (1 - k1) + 0.3 * up; sy += -0.16 * k0 * (1 - k1) + 0.13 * up; lean = 0; bank = 0;
        hA = [0.52, 0.5, 0]; bd = [1, 0.08, 0]; bn = [0, 1, 0]; hB = [-0.48, 0.54, 0];
        if (k1 > 0 && k1 < 1) { feetBody = true; fA = [0.11, 0.1, 0.04]; fB = [-0.11, 0.08, -0.03]; fpA = fpB = 0.6; } else { fA = [0.19, 0.045, 0.05]; fB = [-0.19, 0.045, -0.05]; fpA = fpB = 0; feetBody = false; }
        if (k1 >= 1 && !this.landed) { this.landed = true; this.sq.v -= 4.5; }
        brow = 0.55; mouth = 0.9 * (1 - smooth(0.75, 1, f)); eye = 0.8; lookX = 0;
      }
    } else if (st === 'roll') {
      const k = clamp(p.t / 0.42, 0, 1), tk = smooth(0, 0.14, k) * (1 - smooth(0.82, 1, k));
      rollA = TAU * 2 * (1 - Math.pow(1 - k, 1.7)); lean = 0; bank = 0; twist = 0; yb = -0.1 * tk; sy -= 0.07 * tk;
      feetBody = true; fA = [0.12, lerp(0.045, 0.2, tk), 0.1 * tk]; fB = [-0.12, lerp(0.045, 0.2, tk), 0.1 * tk]; fpA = fpB = 0;
      hA = [lerp(0.4, 0.3, tk), lerp(0.3, 0.5, tk), 0.14 * tk]; hB = [-hA[0], hA[1], hA[2]]; bladeS = 1 - 0.88 * tk; bd = [0.1, 0.9, -0.3]; eye = lerp(1, 0.25, tk); brow = 0.3;
    } else if (st === 'ball') {
      rollA = p.ballA || 0; lean = 0; bank = 0; twist = 0; yb = -0.1; sy -= 0.07; feetBody = true; fA = [0.12, 0.2, 0.1]; fB = [-0.12, 0.2, 0.1]; fpA = fpB = 0;
      hA = [0.3, 0.5, 0.14]; hB = [-0.3, 0.5, 0.14]; bladeS = 0.12; bd = [0.1, 0.9, -0.3]; eye = 0.25; brow = 0.3;
    } else if (st === 'charge') {
      const k = smooth(0, 0.5, p.t), tr = Math.sin(T * 46) * 0.012 * k; twist = 0.95 * k; sy -= 0.13 * k; yb = -0.04 * k + tr; lean = 0.12 * k;
      hARoot = false; hA = [0.44 + tr, 0.42, -0.34 * k]; bd = [0.9, 0.18 + 0.1 * Math.sin(T * 30) * k, -0.75]; bn = [0, 1, 0]; hB = [-0.3, 0.46, 0.26]; bladeS = 1 + 0.12 * k;
      fA = [0.2, 0.045, -0.1 * k]; fB = [-0.2, 0.045, 0.12 * k]; fpA = fpB = 0; brow = 0.6; eye = 0.8; mouth = 0.15; lookX = 0;
    } else if (st === 'plunge') {
      const k = smooth(0, 0.12, p.t); lean = 0.5 * k; twist = 0; feetBody = true; fA = [0.14, 0.3, -0.2]; fB = [-0.14, 0.26, -0.28]; fpA = fpB = 0.9;
      hA = [0.1, lerp(1.0, 0.5, k), 0.2]; hB = [-0.1, lerp(1.0, 0.56, k), 0.2]; bd = [0, -1, 0.35]; bn = [1, 0, 0]; bladeS = 1.15; sy += 0.12 * k; brow = 0.6; mouth = 0.9; eye = 0.85; lookX = 0; lookY = -0.8;
    } else if (st === 'recover') {
      const k = 1 - smooth(0, 0.24, p.t); sy -= 0.2 * k; yb = -0.05 * k; lean = 0.3 * k; hA = [0.2, 0.36, 0.3]; hB = [-0.36, 0.36, 0.2]; bd = [0.1, -0.7, 0.7]; brow = 0.4; eye = lerp(1, 0.6, k);
    } else if (st === 'hurt') {
      lean = -0.45; hA = [0.5, 0.8, -0.05]; hB = [-0.5, 0.8, -0.05]; feetBody = true; fA = [0.14, 0.05, 0.15]; fB = [-0.14, 0.07, 0.1]; fpA = fpB = -0.5;
      eye = 0.12; brow = -0.5; mouth = 1; bd = [0.6, 0.6, -0.5]; lookX = 0;
    } else if (st === 'dead') {
      side = 1.45 * bounce(clamp(p.t / 0.7, 0, 1)); hA = [0.44, 0.34, 0.1]; hB = [-0.44, 0.3, 0.1]; feetBody = true; fA = [0.12, 0.03, 0.06]; fB = [-0.12, 0.03, -0.02]; eye = 0.1; brow = -0.4; mouth = 0.3; lean = 0; lookX = 0;
    }
    if (p.glide) { // la hoja de paraguas: se mece colgada de ella
      const sw = Math.sin(T * 3.1); bank = sw * 0.13; lean = 0.14 + 0.05 * Math.sin(T * 2.3); twist = 0; feetBody = true; fA = [0.11, 0.0, 0.05 + 0.07 * sw]; fB = [-0.11, -0.02, -0.03 - 0.07 * sw]; fpA = fpB = 0.7;
      hA = [0.13, 1.08, -0.2]; hB = [-0.13, 1.08, -0.2]; bd = [0, 0.16, 1]; bn = [0, 1, -0.1]; bladeS = 1.3; sy += 0.05; eye = 1.1; browY = 0.03; mouth = 0.5; lookY = -0.4; lookX = 0;
    }
    if (p.swim && leaf) { // la hoja de tabla: se agarra a ella y patalea
      const a = T * 13; lean = 0.62; twist = Math.sin(a * 0.5) * 0.05; feetBody = true; yb = 0.05;
      hA = [0.15, 0.4, 0.36]; hB = [-0.15, 0.4, 0.36]; bd = [0, 0.62, 1]; bn = [0, 1, -0.62]; bladeS = 1.25;
      fA = [0.12, 0.08, -0.1 + 0.16 * Math.sin(a)]; fB = [-0.12, 0.08, -0.1 - 0.16 * Math.sin(a)]; fpA = fpB = 1.1; mouth = 0.5; browY = 0.02;
    } else if (p.swim) {
      const a = T * 7; lean = 0.5; twist = Math.sin(a) * 0.12; feetBody = true;
      hA = [0.42, 0.42 + 0.1 * Math.sin(a), 0.14 + 0.2 * Math.cos(a)]; hB = [-0.42, 0.42 - 0.1 * Math.sin(a), 0.14 - 0.2 * Math.cos(a)];
      fA = [0.12, 0.08, -0.06 + 0.12 * Math.sin(a * 1.3)]; fB = [-0.12, 0.08, -0.06 - 0.12 * Math.sin(a * 1.3)]; fpA = fpB = 0.9; bd = [0.1, 0.6, -0.8]; mouth = 0.35;
    }
    this.idleT = st === 'idle' && grounded && p.speed < 0.2 && !p.frozen && !p.pose && !g.ui.dialog ? (this.idleT || 0) + dt : 0;
    if (this.idleT > 5) {
      const u = (this.idleT - 5) % 13;
      if (u < 3) { const k = smooth(0, 0.4, u) * (1 - smooth(2.6, 3, u)), a = Math.sin(u * 2.1) * k; lookX = a * 1.2; twist = a * 0.45; lookY = 0.3 * k; browY = 0.02 * k; hB = [-0.3, 0.62 * k + 0.3 * (1 - k), 0.26 * k]; }
      else if (u > 4.5 && u < 7) { const k = smooth(4.5, 5.1, u) * (1 - smooth(6.3, 7, u)); sy += 0.12 * k; lean = -0.16 * k; hA = mix(hA, [0.5, 1.02, -0.05], k); hB = mix(hB, [-0.5, 1.02, -0.05], k); eye = lerp(1, 0.1, k); mouth = 0.9 * k; fpA = fpB = 0.4 * k; yb = 0.03 * k; }
      else if (u > 8.5 && u < 11.5) { const k = smooth(8.5, 8.9, u) * (1 - smooth(11.1, 11.5, u)), tp = Math.max(0, Math.sin(u * 13)); fpA = -0.55 * tp * k; fA = [0.14, 0.045 + 0.025 * tp * k, 0.05]; hB = mix(hB, [-0.3, 0.42, 0.2], k); bank += 0.06 * k; lookX = -0.6 * k; brow = 0.2 * k; }
    }
    const gT = p.guardT;
    if (gT > 0.01) { // agazapado bajo el sombrero, sujetando el ala
      sy *= 1 - 0.2 * gT; capRx = lerp(capRx, 0.78, gT); capZ = 0.17 * gT; capS = 1 + 0.4 * gT; capY = -0.13 * gT; lean = lerp(lean, 0.1, gT);
      hA = mix(hA, [0.34, 0.68, 0.27], gT); hB = mix(hB, [-0.34, 0.68, 0.27], gT); bd = mix(bd, [0.5, 0.1, -0.85], gT); eye = lerp(eye, 0.7, gT); brow = lerp(brow, -0.3, gT);
      fA = [fA[0] + 0.05 * gT, fA[1], fA[2]]; fB = [fB[0] - 0.05 * gT, fB[1], fB[2]];
      if (p.capHit) { capS += p.capHit * 0.25; p.capHit = Math.max(0, p.capHit - 0.08); }
    }
    const pt = g.time - (p.poseAt || 0);
    if (p.pose === 'lie') { side = 1.5; eye = 0.08; hA = [0.44, 0.34, 0.1]; hB = [-0.44, 0.3, 0.1]; feetBody = true; fA = [0.12, 0.03, 0.06]; fB = [-0.12, 0.03, -0.02]; lean = 0; sy = 1 + Math.sin(T * 1.6) * 0.03; lookX = 0; }
    else if (p.pose === 'wake') { const k = p.poseT || 0, up = Math.sin(PI * smooth(0.55, 1, k)); side = lerp(1.5, 0, smooth(0, 0.7, k)); eye = k > 0.6 ? 1 : 0.08; sy += 0.1 * up; hA = [0.4, 0.3 + 0.5 * up, 0.03]; hB = [-0.4, 0.3 + 0.5 * up, 0.03]; mouth = 0.6 * up; lean = 0; lookX = 0; }
    else if (p.pose === 'get') { if (p.holdItem) { hA = [0.5, 1.14, 0.08]; hB = [-0.5, 1.14, 0.08]; bd = [0.5, -0.3, -0.8]; } else { hA = [0.46, 1.12, 0.12]; hB = [-0.37, 0.36, 0.14]; bd = [0.06, 1, 0.02]; bn = [0, 0, 1]; twist = -0.25; } lean = -0.1; eye = 1.15; browY = 0.035; mouth = 0.85; yb = 0.03 + Math.abs(Math.sin(T * 5)) * 0.02; fpA = fpB = 0.5; lookX = 0; lookY = 0.6; }
    else if (p.pose === 'prep') { sy -= 0.16; hA = [0.2, 0.3, 0.3]; hB = [-0.2, 0.3, 0.3]; lean = 0.15; eye = 1.1; browY = 0.03; mouth = 0.3; lookX = 0; lookY = -0.5; bd = [0.3, 0.5, 0.6]; }
    else if (p.pose === 'look') { lean = -0.28; lookY = 1; lookX = 0; mouth = 0.35; browY = 0.025; hA = [0.44, 0.34, -0.05]; hB = [-0.44, 0.34, -0.05]; }
    else if (p.pose === 'surprise') { const k = Math.exp(-pt * 5); sy += 0.16 * k * Math.cos(pt * 16); yb = 0.1 * Math.max(0, Math.sin(Math.min(pt, 0.3) / 0.3 * PI)); lean = -0.16; eye = 1.25; browY = 0.045; mouth = 0.8; hA = [0.52, 0.62 + 0.1 * k, 0.05]; hB = [-0.52, 0.62 + 0.1 * k, 0.05]; lookX = 0; lookY = 0.3; }
    else if (p.pose === 'sad') { const k = smooth(0, 0.5, pt); lean = 0.2 * k; sy -= 0.07 * k; eye = 0.72; brow = 0.55 * k; browY = -0.01; mouth = 0.12; hA = [0.4, 0.3, 0.12]; hB = [-0.4, 0.3, 0.12]; lookX = 0; lookY = -0.8 * k; capRx += 0.12 * k; }
    else if (p.pose === 'think') { const k = smooth(0, 0.4, pt); twist = 0.22 * k; lean = -0.05; eye = 0.85; brow = -0.15; browY = 0.02; mouth = 0.1; hA = [0.2, 0.52 + Math.sin(T * 2.2) * 0.015, 0.34]; hB = [-0.42, 0.34, 0.08]; lookX = 0.7 * k; lookY = 0.7 * k; }
    else if (p.pose === 'nod') { const a = Math.max(0, Math.sin(pt * 11)) * Math.exp(-pt * 1.6); lean = 0.3 * a; sy -= 0.06 * a; eye = 1.05; browY = 0.02; mouth = 0.25; lookX = 0; lookY = 0.2; }
    else if (p.pose === 'brave') { const k = oq(clamp(pt / 0.25, 0, 1)); sy += 0.07 * k - 0.1 * Math.exp(-pt * 7); lean = -0.1 * k; eye = 1.05; brow = -0.5 * k; mouth = 0.3; hA = [0.34, 0.6, 0.3]; hB = [-0.5, 0.42, -0.05]; lookX = 0; lookY = 0.3; yb = 0.03 * Math.abs(Math.sin(T * 6)) * Math.exp(-pt * 1.5); }
    else if (p.pose === 'held') { const a = T * 9; hA = [0.3, 0.98, 0]; hB = [-0.3, 0.98, 0]; feetBody = true; fA = [0.12, 0.05 + 0.05 * Math.sin(a), 0.1 * Math.sin(a)]; fB = [-0.12, 0.05 - 0.05 * Math.sin(a), -0.1 * Math.sin(a)]; eye = 1.2; mouth = 0.9; browY = 0.035; lookX = 0; lean = 0; }
    if (p.blink < 0) eye = Math.min(eye, 0.08);
    if (g.near && !p.frozen) lookX = clamp(angDiff(p.yaw, Math.atan2(g.near.x - p.x, g.near.z - p.z)), -1, 1);
    this.fEye = damp(this.fEye, eye, eye < this.fEye ? 60 : 22, dt); this.fBrow = damp(this.fBrow, brow, 20, dt); this.fMouth = damp(this.fMouth, mouth, 24, dt);
    this.fLookX = damp(this.fLookX, lookX, 8, dt); this.fLookY = damp(this.fLookY, lookY, 8, dt);

    // --- matrices
    p.twist = twist; sy = clamp(sy, 0.55, 1.5);
    const sxz = 1 / Math.sqrt(sy), Rw = M4.trs(p.x, p.y, p.z, p.yaw);
    let Bm = M4.trs(0, yb + 0.3 * Math.sin(Math.min(side, PI / 2)), 0, twist, lean, bank + side);
    if (rollA) Bm = M4.mul(M4.mul(Bm, M4.trs(0, pivotY, 0, 0, rollA, 0)), M4.trs(0, -pivotY, 0));
    Bm = M4.mul(Bm, M4.trs(0, 0, 0, 0, 0, 0, sxz, sy, sxz));
    const W = M4.mul(Rw, Bm), bp = (v) => M4.point(Bm, v[0], v[1], v[2]), o0 = bp([0, 0, 0]), bdir = (v) => { const q = bp(v); return [q[0] - o0[0], q[1] - o0[1], q[2] - o0[2]]; };
    // muelles del sombrero: llega tarde a todo lo que hace el cuerpo
    const dTw = dt > 0 ? clamp(angDiff(this.ptw, twist) / dt, -30, 30) : 0; this.ptw = twist;
    const cP = this.capP.step(-this.accL * 1.3 - (lean - 0.2 * sp) * 0.25, dt), cR = this.capR.step(-bank * 1.1, dt), cB = this.capB.step(clamp(-p.vy * 0.012, -0.07, 0.09) + 0.03 * sp * Math.cos(2 * ph), dt), cT = this.capT.step(-dTw * 0.03, dt);
    const vis = !(p.inv > 0 && st !== 'hurt' && st !== 'dead' && Math.floor(T * 22) % 2 === 0);
    const ov = p.flash > 0 ? { flash: [1, 0.3, 0.2], flashA: p.flash * 0.7 } : (p.hollow > 0.01 ? { tint: [1 - 0.38 * p.hollow, 1 - 0.4 * p.hollow, 1 - 0.4 * p.hollow, 1] } : p.wet > 0.05 ? { tint: [1 - 0.18 * p.wet, 1 - 0.14 * p.wet, 1 - 0.1 * p.wet, 1] } : null);
    const D = (mesh, mat, M, o) => { if (vis) r.draw(mesh, mat, M, ov || o || null); }, DB = (mesh, mat, L, o) => D(mesh, mat, M4.mul(W, L), o), sv = [null, { tint: [4.5, 0.3, 0.18, 1] }, { tint: [4.6, 1.9, 1.05, 1] }][g.save.flags.scarf | 0], cv = g.save.flags.goldCap ? { tint: [1.7, 1.35, 0.5, 1] } : null, DR = (mesh, mat, L) => D(mesh, mat, M4.mul(Rw, L));

    DB(H.body, m.acorn, M4.ident()); DB(H.face, m.plain, M4.ident()); DB(H.scarf, m.plainLit, M4.ident(), sv);
    if (p.capOff < 1) DB(H.cap, m.cap, M4.trs(0, 0.8 + capY + cB + p.capOff * 2, capZ, cT + p.capOff * 5, capRx + cP, cR, capS), cv);
    const eS = this.fEye, lx = this.fLookX * 0.02, ly = this.fLookY * 0.022;
    for (const sd of [-1, 1]) {
      DB(H.eye, m.plain, M4.trs(sd * 0.125 + lx, 0.56 + ly, 0.322, sd * 0.36, 0, 0, 1, clamp(eS, 0.06, 1.25), 1));
      DB(H.brow, m.plain, M4.trs(sd * 0.125 + lx * 0.5, 0.695 + browY - (1 - Math.min(eS, 1)) * 0.07, 0.33, sd * 0.36, 0, sd * this.fBrow));
    }
    if (this.fMouth > 0.08) DB(H.mouthO, m.plain, M4.trs(0, 0.405, 0.318, 0, 0.1, 0, 0.7 + 0.3 * this.fMouth, this.fMouth, 1)); else DB(H.smile, m.plain, M4.trs(0, 0.395, 0.322));
    // objetivos suavizados: ninguna pose salta a la siguiente, se funde
    const tg = { hA: hARoot ? hA : bp(hA), hB: bp(hB), fA: feetBody ? bp(fA) : fA, fB: feetBody ? bp(fB) : fB, bd: nrm(bdRoot ? bd : bdir(bd)), bn: bdRoot ? bn : nrm(bdir(bn)) };
    const rate = st === 'attack' ? 60 : st === 'roll' ? 80 : 28, kS = dt > 0 ? 1 - Math.exp(-rate * dt) : 0, S = this.sm || (this.sm = tg);
    for (const key in tg) for (let i = 0; i < 3; i++) S[key][i] += (tg[key][i] - S[key][i]) * kS;
    const pf = bdir([0, 0, 1]), fPit = feetBody ? lean + rollA : 0;
    const leg = (sd, t, pitch) => {
      const hip = bp([sd * HIP[0], HIP[1], 0]), kn = ik(hip, t, 0.115, 0.115, feetBody ? pf : [sd * 0.15, 0, 1]);
      DR(H.seg, m.twig, aim(hip, kn, 0.036)); DR(H.seg, m.twig, aim(kn, t, 0.032)); DR(H.foot, m.twig, M4.trs(t[0], t[1], t[2], twist * 0.5 + sd * 0.22, pitch + fPit, 0));
    };
    leg(1, S.fA, fpA); leg(-1, S.fB, fpB);
    const arm = (sd, t) => {
      const sh = bp([sd * SH[0], SH[1], 0]), el = ik(sh, t, 0.13, 0.13, bdir([sd * 0.5, -0.5, -0.7]));
      DR(H.seg, m.twig, aim(sh, el, 0.034)); DR(H.seg, m.twig, aim(el, t, 0.03)); DR(H.hand, m.twig, M4.trs(t[0], t[1], t[2], twist, 0, 0, 0.078 * sd, 0.078, 0.078));
    };
    arm(1, S.hA); arm(-1, S.hB);
    if (leaf) {
      const d = nrm(S.bd), h = S.hA;
      const Bl = aim(h, [h[0] + d[0] * bladeS, h[1] + d[1] * bladeS, h[2] + d[2] * bladeS], bladeS, S.bn);
      DR(H.blade, m.blade, Bl); DR(H.hilt, m.plainLit, Bl);
      if (vis) r.draw(H.blade, m.bladeGlow, M4.mul(Rw, Bl), { tint: [1, 0.72, 0.28, (st === 'attack' ? 0.4 : 0.08 + 0.05 * Math.sin(T * 3)) * bladeS] });
      if (vis) this.trail(p, g, Rw);
    }
    this.scarf(p, g, W, dt, vis, ov || sv);
    if (p.holdItem) p.holdItem(g, M4.mul(Rw, M4.trs(0, 1.8 + Math.sin(T * 3) * 0.05, 0, T * 2, 0, 0, p.holdK ?? 1)));
    g.shadow(p.x, p.z, 0.44, p.swim ? null : undefined);
  }
  // Estela de la hoja: una cinta que recorre exactamente el camino del filo.
  trail(p, g, Rw) {
    if (p.state !== 'attack') return; const N = 10, two = p.combo < 2, f = clamp(p.t / (two ? 0.3 : 0.52), 0, 1), fade = two ? 1 - smooth(0.42, 0.8, f) : 1 - smooth(0.7, 0.95, f); if (fade <= 0.01) return;
    const P = [];
    for (let i = 0; i <= N; i++) {
      const fi = f - i * (two ? 0.03 : 0.028); if (fi < (two ? 0.12 : 0.15)) break; let h, d;
      if (two) { const dir = p.combo === 0 ? 1 : -1, q = swingQ(fi), qc = clamp(q, 0, 1), th = dir * lerp(1.9, -1.7, q), thB = dir * lerp(1.9, -1.7, q - 0.22 * Math.sin(PI * qc)); h = [Math.sin(th) * 0.48, 0.54 - 0.12 * qc, Math.cos(th) * 0.48 + 0.05]; d = nrm([Math.sin(thB), 0.12 - 0.2 * qc, Math.cos(thB)]); }
      else { const k1 = clamp((fi - 0.15) / 0.6, 0, 1), tw = lerp(0.7, -TAU, oc(k1)); h = [0.52 * Math.cos(tw), 0.5 + 0.3 * Math.sin(PI * k1), -0.52 * Math.sin(tw)]; d = nrm([Math.cos(tw), 0.08, -Math.sin(tw)]); }
      P.push([h, d]);
    }
    if (P.length < 2) return;
    const D = this.td || (this.td = { p: new Float32Array((N + 1) * 6), u: new Float32Array((N + 1) * 4), n: new Float32Array((N + 1) * 6), c: new Uint8Array((N + 1) * 8), i: new Uint16Array(N * 6) });
    for (let i = 0; i < P.length; i++) {
      const [h, d] = P[i], a = Math.pow(1 - i / N, 1.4) * fade * 255, o = i * 6;
      D.p[o] = h[0] + d[0] * 1.16; D.p[o + 1] = h[1] + d[1] * 1.16; D.p[o + 2] = h[2] + d[2] * 1.16; D.p[o + 3] = h[0] + d[0] * 0.28; D.p[o + 4] = h[1] + d[1] * 0.28; D.p[o + 5] = h[2] + d[2] * 0.28;
      D.u[i * 4] = 0.45; D.u[i * 4 + 1] = 0; D.u[i * 4 + 2] = 0.45; D.u[i * 4 + 3] = 0.92; D.n[o + 1] = 1; D.n[o + 4] = 1;
      for (let q = 0; q < 2; q++) { D.c[i * 8 + q * 4] = 255; D.c[i * 8 + q * 4 + 1] = 255; D.c[i * 8 + q * 4 + 2] = 255; D.c[i * 8 + q * 4 + 3] = a; }
      if (i) { const b = (i - 1) * 2, e = (i - 1) * 6; D.i[e] = b; D.i[e + 1] = b + 2; D.i[e + 2] = b + 3; D.i[e + 3] = b; D.i[e + 4] = b + 3; D.i[e + 5] = b + 1; }
    }
    if (!this.tm) this.tm = g.r.mesh(D, true);
    g.r.updateMesh(this.tm, D, (P.length - 1) * 6);
    g.r.draw(this.tm, g.mats.arc, Rw, { tint: [1, 0.88, 0.5, 1] });
  }
  // El pañuelo: una cadena de puntos en el mundo que cuelga del nudo y lo persigue.
  scarf(p, g, W, dt, vis, ov) {
    const N = 4, L = 0.125, a = M4.point(W, -0.13, 0.31, -0.27), T = g.time;
    if (!this.nodes || Math.hypot(this.nodes[0].x - a[0], this.nodes[0].y - a[1], this.nodes[0].z - a[2]) > 2.5) { this.nodes = []; for (let k = 0; k <= N; k++) this.nodes.push({ x: a[0], y: a[1] - k * L, z: a[2], px: a[0], py: a[1] - k * L, pz: a[2] }); }
    const nd = this.nodes, cx = p.x, cy = p.y + 0.52, cz = p.z, floor = p.swim ? p.y + 0.3 : p.y + 0.03;
    nd[0].x = a[0]; nd[0].y = a[1]; nd[0].z = a[2];
    if (dt > 0) {
      for (let k = 1; k <= N; k++) {
        const n = nd[k], vx = (n.x - n.px) * 0.93, vy = (n.y - n.py) * 0.93, vz = (n.z - n.pz) * 0.93; n.px = n.x; n.py = n.y; n.pz = n.z;
        n.x += vx + Math.sin(T * 4.3 + k * 1.3) * 1.2 * dt * dt; n.y += vy - 7.5 * dt * dt; n.z += vz + Math.cos(T * 3.1 + k) * 1.2 * dt * dt;
      }
      for (let it = 0; it < 3; it++) for (let k = 1; k <= N; k++) {
        const n = nd[k], q = nd[k - 1]; let dx = n.x - q.x, dy = n.y - q.y, dz = n.z - q.z, d = Math.hypot(dx, dy, dz) || 1e-4; const f = L / d; n.x = q.x + dx * f; n.y = q.y + dy * f; n.z = q.z + dz * f;
        dx = n.x - cx; dy = (n.y - cy) * 0.8; dz = n.z - cz; d = Math.hypot(dx, dy, dz) || 1e-4; if (d < 0.4) { const e = 0.4 / d; n.x = cx + dx * e; n.z = cz + dz * e; }
        if (n.y < floor) n.y = floor;
      }
    }
    if (!vis) return;
    for (let k = 0; k < N; k++) {
      const q = nd[k], n = nd[k + 1], hint = [q.x - cx, 0.35, q.z - cz], w = lerp(0.055, 0.075, k / (N - 1));
      g.r.draw(k === N - 1 ? g.G.hero.ribbonTip : g.G.hero.ribbon, g.mats.plainLit, aim([q.x, q.y, q.z], [n.x, n.y, n.z], w, hint), ov);
    }
  }
}

// ================================================================== GORGOJO
// Lomo jorobado, ojos amarillos con ceño (lenguaje de enemigo) y una trompa que
// actúa: husmea, se alza antes de embestir y va por delante como una lanza.
export function weevilParts2() {
  const body = new MB(), snout = new MB(), snoutD = new MB(), face = new MB(), leg = new MB();
  body.add(ellZ(0.3, 0.3, 0.4, 6, 9, litc, 2), M4.trs(0, 0.44, -0.16, 0, 0.16));
  body.add(ellZ(0.2, 0.19, 0.2, 5, 8, litc, 1), M4.trs(0, 0.36, 0.26));
  body.add(ellZ(0.145, 0.14, 0.14, 5, 8, litc, 1), M4.trs(0, 0.34, 0.46));
  tube(snout, [[0, 0, 0], [0, -0.01, 0.16], [0, -0.08, 0.3], [0, -0.19, 0.4]], (t) => lerp(0.06, 0.032, t), 6);
  snoutD.add(ell(0.036, 0.03, 0.03, 3, 5, flat([0.1, 0.07, 0.06, 1])), M4.trs(0, -0.2, 0.41));
  for (const s of [-1, 1]) {
    tube(snoutD, [[s * 0.03, -0.02, 0.2], [s * 0.18, 0.07, 0.25], [s * 0.25, 0.02, 0.37]], 0.012, 4, { color: () => [0.1, 0.07, 0.06, 1] });
    snoutD.add(ell(0.03, 0.03, 0.04, 3, 5, flat([0.1, 0.07, 0.06, 1])), M4.trs(s * 0.26, 0.01, 0.4));
    face.add(ell(0.062, 0.066, 0.03, 4, 8, flat([1, 0.86, 0.25, 1])), M4.trs(s * 0.098, 0.4, 0.545, s * 0.62));
    face.add(ell(0.024, 0.042, 0.014, 3, 6, flat(DARK)), M4.trs(s * 0.105, 0.395, 0.572, s * 0.62));
    tube(face, [[s * 0.02, 0.425, 0.6], [s * 0.1, 0.475, 0.57], [s * 0.18, 0.5, 0.5]], 0.024, 4, { color: () => [0.12, 0.08, 0.07, 1] });
  }
  tube(leg, [[0, 0, 0], [0.15, 0.09, 0], [0.23, -0.08, 0], [0.26, -0.235, 0]], (t) => lerp(0.05, 0.026, t), 5, { color: (t, nx, ny) => { const k = 0.8 + 0.3 * ny; return [0.3 * k, 0.2 * k, 0.13 * k, 1]; } });
  leg.add(ell(0.045, 0.024, 0.055, 3, 5, flat([0.16, 0.1, 0.07, 1])), M4.trs(0.27, -0.245, 0.012));
  return { body, snout, snoutD, face, leg };
}
const LEGZ = [0.22, 0.02, -0.2], LEGB = [0.55, 0.0, -0.6];
// Rm: raíz con escala. P: { walk, amp, rx, rz, yb, zb, sy, sz, snout, front, shx }
export function drawWeevil(g, Rm, P, ov) {
  const W = g.G.weevil, m = g.mats, r = g.r, sy = P.sy || 1, sz = P.sz || 1, sx = 1 / Math.sqrt(sy * sz), yb = P.yb || 0;
  const Bm = M4.mul(Rm, M4.mul(M4.trs(P.shx || 0, 0.3 + yb, P.zb || 0, 0, P.rx || 0, P.rz || 0, sx, sy, sz), M4.trs(0, -0.3, 0)));
  r.draw(W.body, m.weevil, Bm, ov); r.draw(W.face, m.plain, Bm, ov);
  const Sm = M4.mul(Bm, M4.trs(0, 0.33, 0.56, P.snoutY || 0, P.snout || 0, 0)); r.draw(W.snout, m.weevil, Sm, ov); r.draw(W.snoutD, m.plainLit, Sm, ov);
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
    const ph = P.walk + (((i + (sd > 0 ? 0 : 1)) % 2) ? PI : 0), sw = Math.sin(ph) * 0.5 * P.amp, lift = Math.max(0, Math.cos(ph)) * 0.42 * P.amp + (i === 0 ? (P.front || 0) : 0) + (P.curl || 0);
    r.draw(W.leg, m.plainLit, M4.mul(Rm, M4.trs(sd * 0.17, 0.26 + yb * 0.6, LEGZ[i] + (P.zb || 0) * 0.5, -(LEGB[i] + sw) * sd, 0, lift * sd, sd, 1, 1)), ov);
  }
}

// ==================================================================== AVISPA
export function waspParts2() {
  const main = new MB(), face = new MB(), abdo = new MB(), sting = new MB(), legs = new MB(), wing = new MB();
  main.add(ell(0.15, 0.14, 0.17, 5, 8, pc(0.2, 0.15, 0.12)), M4.trs(0, 0, 0));
  main.add(ell(0.155, 0.14, 0.13, 5, 8, pc(0.98, 0.72, 0.16)), M4.trs(0, 0.03, 0.22));
  for (const s of [-1, 1]) {
    face.add(ell(0.062, 0.088, 0.03, 4, 7, flat(DARK)), M4.trs(s * 0.092, 0.06, 0.305, s * 0.62, 0, s * 0.45));
    face.add(ell(0.018, 0.022, 0.01, 3, 5, flat(WHITE)), M4.trs(s * 0.085, 0.1, 0.335));
    tube(face, [[s * 0.04, -0.06, 0.32], [s * 0.02, -0.12, 0.37]], (t) => lerp(0.022, 0.006, t), 4, { color: () => [0.35, 0.16, 0.05, 1] });
    tube(face, [[s * 0.05, 0.14, 0.26], [s * 0.1, 0.27, 0.34], [s * 0.13, 0.25, 0.44]], 0.01, 3, { color: () => DARK });
    for (const z of [0.08, 0, -0.08]) tube(legs, [[s * 0.08, -0.1, z], [s * 0.15, -0.22, z - 0.04], [s * 0.11, -0.35, z - 0.1]], 0.012, 3, { color: () => [0.9, 0.62, 0.14, 1] });
  }
  abdo.add(ellZ(0.155, 0.145, 0.27, 6, 8, litc, 1), M4.trs(0, 0, -0.27));
  tube(sting, [[0, 0, -0.5], [0, -0.015, -0.62], [0, -0.03, -0.74]], (t) => lerp(0.04, 0.003, t), 5, { color: () => [0.1, 0.07, 0.06, 1] });
  const Wc = [1, 1, 1, 1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  wing.quad([[0, 0, 0.07], [0.72, 0.06, 0.03], [0.68, 0.06, -0.2], [0.05, 0, -0.08]], uv, [Wc, Wc, Wc, Wc]);
  wing.quad([[0.02, -0.01, -0.07], [0.5, 0.03, -0.2], [0.42, 0.03, -0.38], [0.04, -0.01, -0.2]], uv, [Wc, Wc, Wc, Wc]);
  return { main, face, abdo, sting, legs, wing };
}
export function drawWasp(g, M, P, ov) {
  const W = g.G.wasp, m = g.mats, r = g.r, T = g.time;
  r.draw(W.main, m.plainLit, M, ov); r.draw(W.face, m.plain, M, ov);
  const A = M4.mul(M, M4.trs(0, -0.02, -0.1, 0, P.curl, 0)); r.draw(W.abdo, m.wasp, A, ov); r.draw(W.sting, m.plainLit, A, ov);
  r.draw(W.legs, m.plainLit, M4.mul(M, M4.trs(0, 0, 0, 0, P.legs || 0, 0)), ov);
  const fl = P.limp ? Math.sin(T * 12) * 0.25 - 0.5 : Math.sin(T * 95) * 0.75, fl2 = P.limp ? fl : Math.cos(T * 95) * 0.75;
  for (const s of [-1, 1]) {
    r.draw(W.wing, m.wing, M4.mul(M, M4.trs(s * 0.07, 0.13, 0.02, 0, 0, s * (0.3 + fl), s, 1, 1)));
    if (!P.limp) r.draw(W.wing, m.wing, M4.mul(M, M4.trs(s * 0.07, 0.13, 0.02, 0, 0, s * (0.3 + fl2), s, 1, 1)), { tint: [1, 1, 1, 0.5] });
  }
}

// ==================================================================== AGALLA
export function gallParts2() {
  const main = new MB(), dark = new MB(), face = new MB(), lips = new MB();
  main.lathe(sph(0.44, 0.42, 7, 0.58), 10, { color: litc, uRep: 2 });
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; main.add(new MB().lathe([[0.09, 0], [0.06, 0.08], [0.001, 0.17]], 5, { color: litc }), M4.trs(Math.cos(a) * 0.22, 0.92, Math.sin(a) * 0.22 - 0.03, 0, Math.sin(a) * 0.5, -Math.cos(a) * 0.5)); }
  tube(dark, [[0, 0, 0], [0.03, 0.1, 0], [0, 0.2, 0]], 0.08, 5, { color: () => [0.3, 0.22, 0.14, 1] });
  for (const s of [-1, 1]) {
    face.add(ell(0.07, 0.075, 0.03, 4, 8, flat([1, 0.9, 0.35, 1])), M4.trs(s * 0.17, 0.78, 0.37, s * 0.45, -0.3));
    face.add(ell(0.028, 0.04, 0.014, 3, 6, flat(DARK)), M4.trs(s * 0.165, 0.775, 0.4, s * 0.45, -0.3));
    tube(face, [[s * 0.06, 0.82, 0.42], [s * 0.26, 0.9, 0.3]], 0.026, 4, { color: () => [0.25, 0.1, 0.06, 1] });
  }
  lips.add(new MB().lathe([[0.06, 0], [0.13, 0.0], [0.16, 0.05], [0.12, 0.1], [0.07, 0.06]], 9, { color: pc(0.78, 0.3, 0.2) }), RX90);
  lips.add(new MB().disc(0.08, 0, 8, { color: flat(DARK) }), M4.trs(0, 0, 0.03, 0, PI / 2, 0));
  return { main, dark, face, lips };
}

// ============================================================ DOÑA CALMA
export function snailParts2() {
  const shell = new MB(), body = new MB(), head = new MB(), hface = new MB(), stalk = new MB(), eye = new MB(), lid = new MB();
  const pts = [], rad = [], N = 30;
  for (let k = 0; k <= N; k++) { const t = k / N, a = -0.75 + t * TAU * 2.25, R = 0.34 * (1 - 0.92 * t); pts.push([0.2 * t, 0.74 + Math.sin(a) * R, -0.16 + Math.cos(a) * R]); rad.push(0.25 * (1 - 0.86 * t) + 0.015); }
  tube(shell, pts, (t) => rad[Math.round(t * N)], 8, { vRep: 7, color: (t, nx, ny) => shade(0.5 + 0.4 * ny + 0.1 * nx) });
  body.add(ellZ(0.3, 0.17, 0.82, 6, 9, litc, 1), M4.trs(0, 0.15, -0.05));
  body.add(ellZ(0.36, 0.06, 0.9, 4, 9, (x, y, z, t, a, nx, ny) => shade(0.3 + 0.3 * ny), 1), M4.trs(0, 0.05, -0.05));
  tube(head, [[0, 0, 0], [0, 0.16, 0.1], [0, 0.3, 0.2]], (t) => lerp(0.19, 0.17, t), 7);
  head.add(ell(0.23, 0.21, 0.23, 5, 9), M4.trs(0, 0.38, 0.25));
  for (const s of [-1, 1]) hface.add(ell(0.05, 0.03, 0.012, 3, 6, flat([0.95, 0.55, 0.42, 1])), M4.trs(s * 0.15, 0.33, 0.41, s * 0.7));
  const sm = []; for (let k = 0; k <= 5; k++) { const x = lerp(-0.06, 0.06, k / 5); sm.push([x, 0.3 + 0.03 * (x / 0.06) * (x / 0.06), 0.47 - 0.03 * (x / 0.06) * (x / 0.06)]); }
  tube(hface, sm, 0.011, 4, { color: () => [0.3, 0.22, 0.1, 1] });
  tube(stalk, [[0, 0, 0], [0, 0.19, 0.02], [0, 0.36, 0]], (t) => lerp(0.04, 0.028, t), 5);
  eye.add(ell(0.08, 0.08, 0.08, 5, 8, flat(WHITE)), M4.trs(0, 0.4, 0));
  eye.add(ell(0.042, 0.05, 0.02, 3, 6, flat(DARK)), M4.trs(0, 0.395, 0.068));
  eye.add(ell(0.014, 0.014, 0.008, 3, 4, flat(WHITE)), M4.trs(0.016, 0.42, 0.084));
  lid.lathe(sph(0.088, 0.088, 6).slice(3), 8, { color: litc });
  const mouthO = ell(0.04, 0.045, 0.015, 3, 6, flat([0.25, 0.1, 0.06, 1]));
  return { shell, body, head, hface, stalk, eye, lid, mouthO };
}
export function drawSnail(g, e) {
  const S = g.G.snail, m = g.mats, r = g.r, T = g.time, dt = Math.min(g.dt || 0, 0.05), A = e.an || (e.an = { sA: new Spring(40, 5), sB: new Spring(34, 4.5), shy: new Spring(26, 5.5), pyaw: e.yaw, near: false, blink: 2 });
  const p = g.player, d = Math.hypot(p.x - e.x, p.z - e.z), near = d < 4.5 && !p.hidden, tk = e.talkT;
  if (near && !A.near) A.shy.v -= 5; A.near = near;   // se encoge un instante y luego asoma más
  const yr = dt > 0 ? angDiff(A.pyaw, e.yaw) / dt : 0; A.pyaw = e.yaw;
  const lagA = A.sA.step(-yr * 0.5, dt), lagB = A.sB.step(-yr * 0.5, dt), ext0 = 0.92 + (near ? 0.2 : 0) + A.shy.step(0, dt);
  A.blink -= dt; if (A.blink < -0.22) A.blink = 2.5 + Math.random() * 3;
  // gestos de conversación: cada frase la dice con el cuello, los cuernos y los párpados
  const em = e.emote, et = e.emoteT || 0, E = A.em || (A.em = { rx: new Spring(50, 9), ry: new Spring(40, 9), ex: new Spring(60, 10), fw: new Spring(50, 9) });
  let gRx = 0, gRy = 0, gEx = 0, gFw = 0, gLid = null, gSpread = 0, gShell = 0;
  if (em === 'lean') { gRx = 0.22; gFw = 0.14; gEx = 0.22; gLid = 0.1; }
  else if (em === 'sad') { gRx = 0.3; gEx = -0.35; gLid = 0.85; gSpread = 0.3; }
  else if (em === 'up') { gRx = -0.5; gEx = 0.3; gLid = 0.2; }
  else if (em === 'nod') { gRx = 0.32 * Math.max(0, Math.sin(et * 5.5)) * Math.exp(-et * 0.9); gLid = 0.4; }
  else if (em === 'point') { gRy = -0.75 * smooth(0, 0.5, et) * (0.75 + 0.25 * Math.sin(et * 5)); gEx = 0.3; gLid = 0.2; }
  else if (em === 'laugh') { gRx = -0.12 + Math.sin(et * 15) * 0.07; gLid = 1.2; gShell = Math.sin(et * 15) * 0.03; gEx = 0.1; }
  gRx = E.rx.step(gRx, dt); gRy = E.ry.step(gRy, dt); gEx = E.ex.step(gEx, dt); gFw = E.fw.step(gFw, dt);
  const ext = clamp(ext0 + gEx, 0.25, 1.5);
  const br = Math.sin(T * 1.4), b = M4.trs(e.x, e.y, e.z, e.yaw);
  r.draw(S.body, m.slug, M4.mul(b, M4.trs(0, 0, 0, 0, 0, 0, 1 + br * 0.012, 1, 1 - br * 0.012)));
  r.draw(S.shell, m.shell, M4.mul(b, M4.trs(0, br * 0.014 + Math.abs(gShell), 0, 0, br * 0.02 + tk * Math.sin(T * 9) * 0.015 + gShell, 0)));
  const Hm = M4.mul(b, M4.trs(0, 0.2, 0.55 + gFw, Math.sin(T * 0.5) * 0.12 * (em ? 0 : 1 - tk) + gRy, 0.1 + br * 0.03 + tk * Math.sin(T * 9) * 0.05 - (near ? 0.12 : 0) + gRx, Math.sin(T * 0.8) * 0.04));
  r.draw(S.head, m.slug, Hm); r.draw(S.hface, m.plain, Hm);
  const mo = tk * (0.5 + 0.5 * Math.sin(T * 13)); if (mo > 0.15) r.draw(S.mouthO, m.plain, M4.mul(Hm, M4.trs(0, 0.29, 0.475, 0, 0, 0, 1, mo, 1)));
  const lidA = A.blink < 0 ? 1.45 : gLid !== null ? gLid : near ? 0.25 : 0.62;
  for (const sd of [-1, 1]) {
    const lag = sd > 0 ? lagA : lagB, sw = Math.sin(T * 1.7 + sd * 1.3) * 0.12;
    const Sm = M4.mul(Hm, M4.trs(sd * 0.11, 0.53, 0.25, 0, 0.12 + sw * 0.6 + tk * Math.sin(T * 9 + sd) * 0.12, -sd * (0.32 + gSpread) + sw + lag, 1, ext, 1));
    r.draw(S.stalk, m.slug, Sm);
    const Em = M4.mul(Sm, M4.trs(0, 0, 0, 0, 0, 0, 1, 1 / ext, 1)), Eo = M4.mul(Em, M4.trs(0, 0.36 * ext - 0.36, 0));
    r.draw(S.eye, m.plain, Eo); r.draw(S.lid, m.slug, M4.mul(Eo, M4.trs(0, 0.4, 0, 0, lidA, 0)));
  }
  g.shadow(e.x, e.z, 1.0);
}

// ================================================================== NÍSCALO
export function shroomParts2() {
  const stem = new MB(), face = new MB(), cap = new MB(), arm = new MB();
  stem.lathe([[0.001, 0], [0.3, 0.02], [0.4, 0.2], [0.38, 0.5], [0.3, 0.85], [0.27, 1.08], [0.001, 1.1]], 10, { color: litc, phase: -PI / 2 });
  for (const s of [-1, 1]) face.add(ell(0.06, 0.036, 0.012, 3, 6, flat([0.98, 0.56, 0.4, 1])), M4.trs(s * 0.22, 0.63, 0.25, s * 0.75));
  const eye = ell(0.07, 0.1, 0.035, 5, 8, flat(DARK)); eye.add(ell(0.025, 0.03, 0.012, 3, 6, flat(WHITE)), M4.trs(0.02, 0.042, 0.03)); eye.add(ell(0.011, 0.013, 0.008, 3, 5, flat(WHITE)), M4.trs(-0.024, -0.04, 0.032));
  const mouth = ell(0.075, 0.06, 0.02, 4, 8, flat([0.3, 0.1, 0.06, 1])).add(ell(0.045, 0.022, 0.014, 3, 6, flat([0.95, 0.45, 0.38, 1])), M4.trs(0, -0.03, 0.01));
  cap.lathe([[0.001, 0.0], [0.45, -0.02], [0.85, 0.05], [0.9, 0.15], [0.78, 0.35], [0.5, 0.52], [0.2, 0.6], [0.001, 0.62]], 11, { color: (x, y, z, t, a, nx, ny) => shade(y < 0.06 ? 0.14 : 0.5 + 0.45 * ny), uRep: 2 });
  tube(arm, [[0, 0, 0], [0.16, -0.05, 0.03], [0.3, -0.02, 0.06]], 0.05, 5);
  arm.add(ell(0.075, 0.075, 0.075, 4, 6), M4.trs(0.33, -0.02, 0.07));
  return { stem, face, eye, mouth, cap, arm };
}
export function drawShroom(g, e) {
  const S = g.G.shroom, m = g.mats, r = g.r, T = g.time, dt = Math.min(g.dt || 0, 0.05), A = e.an || (e.an = { capB: new Spring(120, 7), capR: new Spring(70, 5), py: 0, blink: 2 });
  const p = g.player, d = Math.hypot(p.x - e.x, p.z - e.z), call = d < 9 && !p.hidden, tk = e.talkT, per = tk > 0.5 ? 0.62 : 1.5;
  // saltito de vendedor: se agacha, se estira, vuela, aterriza aplastado y rebota
  let y = 0, sy = 1 + Math.sin(T * 2.4) * 0.02;
  if (call) {
    const u = (T / per) % 1;
    if (u < 0.14) sy = 1 - 0.16 * oq(u / 0.14);
    else if (u < 0.5) { const k = (u - 0.14) / 0.36; y = 0.2 * Math.sin(PI * k); sy = 1 + 0.16 * Math.cos(PI * k) * (k < 0.5 ? 1 : 0.5); }
    else if (u < 0.75) { const k = (u - 0.5) / 0.25; sy = 1 - 0.2 * Math.exp(-k * 4) * Math.cos(k * 9); }
  }
  const em = e.emote, et = e.emoteT || 0; let gLean = 0, gYaw = 0, gArm = null, gEye = 1;
  if (em) { // en conversación deja de anunciarse y actúa la frase
    y = 0; sy = 1 + Math.sin(T * 2.4) * 0.02;
    if (em === 'hop') { const u = (et / 0.46) % 1, n = Math.floor(et / 0.46); if (n < 3) { y = 0.26 * Math.sin(PI * u); sy = 1 + 0.14 * Math.cos(PI * u); } gArm = [1.3 + Math.sin(et * 16) * 0.2, 1.3 - Math.sin(et * 16) * 0.2]; gEye = 1.15; }
    else if (em === 'lean') { gLean = 0.24 * smooth(0, 0.3, et); gArm = [0.5 + Math.sin(et * 3) * 0.1, -0.3]; sy -= 0.04; }
    else if (em === 'laugh') { sy += Math.sin(et * 17) * 0.05; gLean = -0.1; gArm = [0.2 + Math.sin(et * 17) * 0.15, 0.2 - Math.sin(et * 17) * 0.15]; gEye = 0.12; }
    else if (em === 'no') { gYaw = Math.sin(et * 9) * 0.4 * Math.exp(-et * 0.8); gArm = [-0.1, -0.1]; gLean = 0.08; gEye = 0.75; }
  }
  A.ln = damp(A.ln || 0, gLean, 9, dt);
  const vy = dt > 0 ? (y - A.py) / dt : 0; A.py = y; if (vy < -0.5 && y < 0.02) A.capR.v += (Math.random() - 0.5) * 2;
  const cb = clamp(A.capB.step(-vy * 0.035, dt), -0.12, 0.2), cr = A.capR.step(0, dt), sxz = 1 / Math.sqrt(sy);
  A.blink -= dt; if (A.blink < -0.12) A.blink = 1.5 + Math.random() * 3;
  const b = M4.mul(M4.trs(e.x, e.y + y, e.z, e.yaw + gYaw, A.ln, Math.sin(T * 1.8) * 0.03), M4.trs(0, 0, 0, 0, 0, 0, sxz, sy, sxz));
  r.draw(S.stem, m.shroomStem, b); r.draw(S.face, m.plain, b);
  r.draw(S.cap, m.shroomCap, M4.mul(b, M4.trs(0, 1.04 + cb, 0, 0, -0.08 + cb * 1.2, cr * 0.25 + Math.sin(T * 1.3) * 0.03)));
  for (const sd of [-1, 1]) r.draw(S.eye, m.plain, M4.mul(b, M4.trs(sd * 0.125, 0.78, 0.292, sd * 0.4, -0.08, 0, 1, A.blink < 0 ? 0.1 : gEye !== 1 ? gEye : (y > 0.05 ? 1.12 : 1), 1)));
  const mo = tk > 0.3 ? 0.35 + 0.65 * Math.abs(Math.sin(T * 12)) : em ? (em === 'laugh' ? 1 : 0.45) : call ? 0.75 + 0.25 * (y > 0.05 ? 1 : 0) : 0.4;
  r.draw(S.mouth, m.plain, M4.mul(b, M4.trs(0, 0.6, 0.345, 0, 0.05, 0, 1, mo, 1)));
  for (const sd of [-1, 1]) {
    const wave = gArm ? gArm[sd > 0 ? 0 : 1] : tk > 0.3 ? 0.2 + Math.sin(T * 7 + sd) * 0.45 : call ? (sd > 0 ? 0.9 + Math.sin(T * 9) * 0.45 : -0.2 + y * 3) : -0.55 + Math.sin(T * 2 + sd) * 0.06;
    r.draw(S.arm, m.shroomStem, M4.mul(b, M4.trs(sd * 0.36, 0.5, 0.06, 0, 0, wave * sd, sd, 1, 1)));
  }
  g.shadow(e.x, e.z, 0.9 * (1 - y * 1.2));
}

// Sol de rayos (plano XY) para cuando se consigue algo.
export function burstMesh() {
  const b = new MB(), N = 14, C1 = [1, 1, 1, 0.9], C0 = [1, 1, 1, 0];
  for (let k = 0; k < N; k++) { const a = (k / N) * TAU, da = 0.1, R = k % 2 ? 0.62 : 1; b.triP([[Math.cos(a - da) * 0.1, Math.sin(a - da) * 0.1, 0], [Math.cos(a + da) * 0.1, Math.sin(a + da) * 0.1, 0], [Math.cos(a) * R, Math.sin(a) * R, 0]], [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], [C1, C1, C0], [0, 0, 1]); }
  const C2 = [1, 1, 1, 0.45]; b.quad([[-0.45, -0.45, 0], [0.45, -0.45, 0], [0.45, 0.45, 0], [-0.45, 0.45, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [C2, C2, C2, C2], [0, 0, 1]);
  return b;
}

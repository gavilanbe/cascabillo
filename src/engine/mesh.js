// Constructor de mallas con color de vértice. Todo el modelado del juego sale de aquí.
import { TAU } from './math.js';

export const GREY = [0.5, 0.5, 0.5, 1];

export class MB {
  constructor() { this.p = []; this.u = []; this.n = []; this.c = []; this.i = []; this.count = 0; }
  v(x, y, z, u, v, nx, ny, nz, c = GREY) {
    this.p.push(x, y, z); this.u.push(u, v); this.n.push(nx, ny, nz);
    this.c.push(c[0] * 255, c[1] * 255, c[2] * 255, (c.length > 3 ? c[3] : 1) * 255);
    return this.count++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quadI(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // Cuatro puntos en orden de perímetro, con normal de cara.
  quad(P, UV, C = [GREY, GREY, GREY, GREY], N = null) {
    if (!N) {
      const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2];
      const bx = P[3][0] - P[0][0], by = P[3][1] - P[0][1], bz = P[3][2] - P[0][2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
      N = [nx / l, ny / l, nz / l];
    }
    const k = [];
    for (let j = 0; j < 4; j++) k.push(this.v(P[j][0], P[j][1], P[j][2], UV[j][0], UV[j][1], N[0], N[1], N[2], C[j]));
    this.quadI(k[0], k[1], k[2], k[3]);
    return this;
  }
  triP(P, UV, C = [GREY, GREY, GREY], N = [0, 1, 0]) {
    const k = [];
    for (let j = 0; j < 3; j++) k.push(this.v(P[j][0], P[j][1], P[j][2], UV[j][0], UV[j][1], N[0], N[1], N[2], C[j]));
    this.tri(k[0], k[1], k[2]);
    return this;
  }
  // Sólido de revolución sobre Y. profile: [[radio, y], ...] de abajo arriba.
  // opts.color(x, y, z, t, ang, nx, ny, nz) -> color; opts.warp(x, y, z, t, ang) -> [x, y, z]
  lathe(profile, sides = 8, o = {}) {
    const { uRep = 1, vRep = 1, color = null, warp = null, cx = 0, cy = 0, cz = 0, phase = 0, squashZ = 1, arc = TAU } = o;
    const L = [0]; for (let k = 1; k < profile.length; k++) L.push(L[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
    const tot = L[L.length - 1] || 1, base = this.count;
    for (let k = 0; k < profile.length; k++) {
      const a = profile[Math.max(0, k - 1)], b = profile[Math.min(profile.length - 1, k + 1)];
      let dr = b[0] - a[0], dy = b[1] - a[1]; const dl = Math.hypot(dr, dy) || 1; dr /= dl; dy /= dl;
      const nr = dy, ny = -dr, t = L[k] / tot;
      for (let s = 0; s <= sides; s++) {
        const ang = phase + (s / sides) * arc, ca = Math.cos(ang), sa = Math.sin(ang);
        let x = profile[k][0] * ca, y = profile[k][1], z = profile[k][0] * sa * squashZ;
        if (warp) [x, y, z] = warp(x, y, z, t, ang);
        const nx = nr * ca, nz = nr * sa;
        const c = color ? color(x, y, z, t, ang, nx, ny, nz) : GREY;
        this.v(x + cx, y + cy, z + cz, (s / sides) * uRep, (1 - t) * vRep, nx, ny, nz, c);
      }
    }
    const w = sides + 1;
    for (let k = 0; k < profile.length - 1; k++) for (let s = 0; s < sides; s++) {
      const a = base + k * w + s; this.quadI(a, a + 1, a + w + 1, a + w);
    }
    return this;
  }
  // Disco horizontal con mapeado plano (para tapas de tocón, etc.).
  disc(r, y, sides = 8, o = {}) {
    const { color = null, cx = 0, cz = 0, phase = 0, uvScale = 0.5, down = false, edge = null } = o;
    const c0 = color ? color(0, 0) : GREY;
    const cen = this.v(cx, y, cz, 0.5, 0.5, 0, down ? -1 : 1, 0, c0);
    const first = this.count;
    for (let s = 0; s <= sides; s++) {
      const ang = phase + (s / sides) * TAU, rr = edge ? edge(ang) * r : r, x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
      this.v(x + cx, y, z + cz, 0.5 + Math.cos(ang) * uvScale, 0.5 + Math.sin(ang) * uvScale, 0, down ? -1 : 1, 0, color ? color(x, z) : GREY);
    }
    for (let s = 0; s < sides; s++) this.tri(cen, first + s, first + s + 1);
    return this;
  }
  box(x0, y0, z0, x1, y1, z1, o = {}) {
    const { cb = GREY, ct = GREY, uv = 1 } = o;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    const f = (a, b, c, d, cols) => this.quad([P[a], P[b], P[c], P[d]], [[0, uv], [uv, uv], [uv, 0], [0, 0]], cols);
    f(3, 2, 6, 7, [cb, cb, ct, ct]); f(1, 0, 4, 5, [cb, cb, ct, ct]); f(0, 3, 7, 4, [cb, cb, ct, ct]); f(2, 1, 5, 6, [cb, cb, ct, ct]);
    this.quad([P[7], P[6], P[5], P[4]], [[0, uv], [uv, uv], [uv, 0], [0, 0]], [ct, ct, ct, ct]);
    this.quad([P[0], P[1], P[2], P[3]], [[0, uv], [uv, uv], [uv, 0], [0, 0]], [cb, cb, cb, cb]);
    return this;
  }
  // Añade otra malla transformada por una matriz 4x4 (y opcionalmente teñida).
  add(o, m = null, tint = null) {
    const base = this.count;
    for (let k = 0; k < o.count; k++) {
      let x = o.p[k * 3], y = o.p[k * 3 + 1], z = o.p[k * 3 + 2], nx = o.n[k * 3], ny = o.n[k * 3 + 1], nz = o.n[k * 3 + 2];
      if (m) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        const NX = m[0] * nx + m[4] * ny + m[8] * nz, NY = m[1] * nx + m[5] * ny + m[9] * nz, NZ = m[2] * nx + m[6] * ny + m[10] * nz;
        const l = Math.hypot(NX, NY, NZ) || 1; x = X; y = Y; z = Z; nx = NX / l; ny = NY / l; nz = NZ / l;
      }
      this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(o.u[k * 2], o.u[k * 2 + 1]);
      if (tint) this.c.push(o.c[k * 4] * tint[0], o.c[k * 4 + 1] * tint[1], o.c[k * 4 + 2] * tint[2], o.c[k * 4 + 3]);
      else this.c.push(o.c[k * 4], o.c[k * 4 + 1], o.c[k * 4 + 2], o.c[k * 4 + 3]);
    }
    for (const ix of o.i) this.i.push(ix + base);
    this.count += o.count;
    return this;
  }
  data() {
    return {
      p: new Float32Array(this.p), u: new Float32Array(this.u), n: new Float32Array(this.n),
      c: new Uint8Array(this.c.map((x) => (x < 0 ? 0 : x > 255 ? 255 : x))),
      i: this.count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i),
    };
  }
  build(r) { return r.mesh(this.data()); }
}

// Luz falsa pintada en los vértices: azul oscuro abajo y en pliegues, amarillo pálido arriba.
export const SHADE_LO = [0.26, 0.3, 0.46], SHADE_HI = [0.66, 0.64, 0.5];
export function shade(t, a = 1) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [SHADE_LO[0] + (SHADE_HI[0] - SHADE_LO[0]) * k, SHADE_LO[1] + (SHADE_HI[1] - SHADE_LO[1]) * k, SHADE_LO[2] + (SHADE_HI[2] - SHADE_LO[2]) * k, a];
}

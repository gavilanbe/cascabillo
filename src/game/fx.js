// Partículas: carteles que miran a la cámara, en tres familias (blandas, chispas, hojas).
import { M4 } from '../engine/math.js';

const MAXP = 900;
class Pool {
  constructor(r, mat) {
    this.r = r; this.mat = mat; this.list = [];
    this.p = new Float32Array(MAXP * 12); this.u = new Float32Array(MAXP * 8); this.n = new Float32Array(MAXP * 12); this.c = new Uint8Array(MAXP * 16); this.i = new Uint16Array(MAXP * 6);
    for (let k = 0; k < MAXP; k++) { this.i.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6); this.u.set([0, 1, 1, 1, 1, 0, 0, 0], k * 8); }
    this.mesh = r.mesh({ p: this.p, u: this.u, n: this.n, c: this.c, i: this.i }, true); this.mesh.count = 0;
  }
  update(dt) {
    const L = this.list;
    for (let k = L.length - 1; k >= 0; k--) {
      const q = L[k]; q.t += dt; if (q.t >= q.life) { L[k] = L[L.length - 1]; L.pop(); continue; }
      q.vy -= q.grav * dt; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vz *= d; if (q.grav <= 0) q.vy *= d;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.spin * dt;
      if (q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy = 0; q.vx *= 0.5; q.vz *= 0.5; q.spin = 0; }
    }
  }
  draw(cam) {
    const L = this.list, n = Math.min(L.length, MAXP), P = this.p, C = this.c, v = cam.view;
    const rx = v[0], ry = v[4], rz = v[8], ux = v[1], uy = v[5], uz = v[9];
    for (let k = 0; k < n; k++) {
      const q = L[k], f = q.t / q.life, s = q.size * (q.grow ? 1 + q.grow * f : 1) * (q.shrink ? 1 - f : 1);
      const cs = Math.cos(q.rot) * s, sn = Math.sin(q.rot) * s;
      const ax = rx * cs + ux * sn, ay = ry * cs + uy * sn, az = rz * cs + uz * sn, bx = -rx * sn + ux * cs, by = -ry * sn + uy * cs, bz = -rz * sn + uz * cs;
      const o = k * 12;
      P[o] = q.x - ax - bx; P[o + 1] = q.y - ay - by; P[o + 2] = q.z - az - bz; P[o + 3] = q.x + ax - bx; P[o + 4] = q.y + ay - by; P[o + 5] = q.z + az - bz;
      P[o + 6] = q.x + ax + bx; P[o + 7] = q.y + ay + by; P[o + 8] = q.z + az + bz; P[o + 9] = q.x - ax + bx; P[o + 10] = q.y - ay + by; P[o + 11] = q.z - az + bz;
      const a = (q.fadeIn ? Math.min(1, f / q.fadeIn) : 1) * (q.hold ? Math.min(1, (1 - f) / (1 - q.hold)) : 1 - f) * q.a * 255;
      for (let w = 0; w < 4; w++) { const co = k * 16 + w * 4; C[co] = q.r * 255; C[co + 1] = q.g * 255; C[co + 2] = q.b * 255; C[co + 3] = a; }
    }
    this.r.updateMesh(this.mesh, this, n * 6);
    if (n) this.r.draw(this.mesh, this.mat);
  }
}

export class Fx {
  constructor(r, mats) { this.pools = { soft: new Pool(r, mats.part), spark: new Pool(r, mats.partAdd), leaf: new Pool(r, mats.partLeaf) }; }
  add(kind, o) {
    const L = this.pools[kind].list; if (L.length >= MAXP) return;
    L.push(Object.assign({ t: 0, life: 0.6, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0, size: 0.1, rot: 0, spin: 0, r: 1, g: 1, b: 1, a: 1 }, o));
  }
  burst(kind, x, y, z, n, o = {}) {
    const { speed = 3, up = 2, col = [1, 1, 1], size = 0.12, life = 0.5, grav = 9, drag = 1, spread = 1, jitter = 0.4, extra = {} } = o;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, s = speed * (1 - jitter + Math.random() * jitter * 2) * spread, c = Array.isArray(col[0]) ? col[Math.floor(Math.random() * col.length)] : col;
      this.add(kind, Object.assign({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.5 + Math.random()), size: size * (0.7 + Math.random() * 0.6), life: life * (0.7 + Math.random() * 0.6), grav, drag, r: c[0], g: c[1], b: c[2], rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 10 }, extra));
    }
  }
  update(dt) { for (const k in this.pools) this.pools[k].update(dt); }
  draw(cam) { for (const k in this.pools) this.pools[k].draw(cam); }
  clear() { for (const k in this.pools) this.pools[k].list.length = 0; }
}

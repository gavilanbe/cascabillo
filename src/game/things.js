// Cosas del mundo grande: piñas que se empujan, losas, molinillos, campanillas gemelas,
// troncos podridos, soplillos, llaves de agua y los bichos que sólo están de paso.
import { M4, TAU, clamp, lerp, damp, smooth, angDiff } from '../engine/math.js';
import { MB, shade } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { Bell, Npc } from './entities.js';
import { CELL } from './world.js';
import { pine as drawPine } from './items.js';
import { drawBird, BirdLife } from './birds.js';

const PI = Math.PI;
export const kit = (g, key, fn) => { const c = g.G.x2 || (g.G.x2 = {}); return c[key] || (c[key] = fn().build(g.r)); };
const flat = (c) => () => c;
const lit = (c, k = 0.45) => (x, y, z, t, a, nx, ny) => { const s = 0.62 + k * ny + 0.1 * nx; return [c[0] * s, c[1] * s, c[2] * s, 1]; };

// ---------------------------------------------------------------- la piña: se empuja de casilla en casilla
export class PushBlock {
  constructor(s, g) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.85, kind: 'block', hittable: true, prompt: 'Empujar', pushT: 0, mv: null, rx: 0, rz: 0, wob: 0, home: { x: s.x, z: s.z } });
    this.solid = { x: s.x, z: s.z, r: 0.85, ent: this }; g.world.solids.push(this.solid);
  }
  free(g, dx, dz) {
    const w = g.world, nx = this.x + dx * CELL, nz = this.z + dz * CELL, h = w.hAt(nx, nz);
    if (w.isWall(nx, nz) || Math.abs(h - this.y) > 0.3 || w.waterAt(nx, nz) > h) return false;
    for (const s of w.solids) if (s !== this.solid && !s.off && Math.hypot(s.x - nx, s.z - nz) < s.r + 0.7) return false;
    return true;
  }
  shove(g, dx, dz) {
    if (this.mv || (!dx && !dz)) return false;
    if (!this.free(g, dx, dz)) { if (this.wob < 0.3) g.sfx('bonk'); this.wob = 1; return false; }
    this.mv = { x0: this.x, z0: this.z, dx, dz, t: 0 }; g.sfx('push'); return true;
  }
  onHit(g) { if (this.wob < 0.3) g.sfx('clink'); this.wob = 1; return true; }
  get canInteract() { return !this.mv; }
  // K junto a la piña: un empujón hacia donde mira la bellota
  interact(g) { const p = g.player, dx = this.x - p.x, dz = this.z - p.z, ax = Math.abs(dx) > Math.abs(dz); p.pushing = 1; this.shove(g, ax ? Math.sign(dx) : 0, ax ? 0 : Math.sign(dz)); }
  onGust(g, yaw, d) {
    const p = g.player; if (d > 5.5 || Math.abs(angDiff(yaw, Math.atan2(this.x - p.x, this.z - p.z))) > 0.9) return;
    const sx = Math.sin(yaw), sz = Math.cos(yaw), ax = Math.abs(sx) > Math.abs(sz); this.shove(g, ax ? Math.sign(sx) : 0, ax ? 0 : Math.sign(sz));
  }
  update(g, dt) {
    const p = g.player; this.wob = Math.max(0, this.wob - dt * 3);
    if (this.mv) {
      const m = this.mv; m.t += dt / 0.36; const k = smooth(0, 1, clamp(m.t, 0, 1));
      this.x = m.x0 + m.dx * CELL * k; this.z = m.z0 + m.dz * CELL * k; this.rx = m.dz * k * PI; this.rz = -m.dx * k * PI; this.solid.x = this.x; this.solid.z = this.z; this.y = g.world.hAt(this.x, this.z);
      if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.6, size: 0.18, grow: 1.4, life: 0.4, r: 0.8, g: 0.76, b: 0.6, a: 0.5 });
      if (m.t >= 1) { this.mv = null; this.rx = this.rz = 0; g.sfx('land'); g.cam.shake = Math.max(g.cam.shake, 0.08); }
      return;
    }
    const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < 4.5 && !g.save.flags.lfPine && !p.busy && g.story.leafSays) { g.save.flags.lfPine = 1; g.run(g.story.leafSays(g, [['Una piña.| Pesa menos de lo que parece: *empújala*.', 'look'], ['Y esa *losa* que brilla igual que ella… quiere tenerla encima.', 'think']])); }
    // si se queda atascada y la bellota se aleja, vuelve a su sitio
    if (d > 22 && !this.onPlate && (this.x !== this.home.x || this.z !== this.home.z)) { this.x = this.solid.x = this.home.x; this.z = this.solid.z = this.home.z; this.y = g.world.hAt(this.x, this.z); }
    const push = d < this.r + p.r + 0.16 && p.onGround && p.state === 'idle' && !p.busy && (p.vx * dx + p.vz * dz) / d > 1.6;
    this.pushT = push ? this.pushT + dt : 0; p.pushing = push ? 1 : p.pushing;
    if (this.pushT > 0.3) { this.pushT = 0; const ax = Math.abs(dx) > Math.abs(dz); this.shove(g, ax ? Math.sign(dx) : 0, ax ? 0 : Math.sign(dz)); }
  }
  draw(g) {
    // piña de verdad: corazón oscuro y siete filas de escamas en espiral, con la punta clara
    const mesh = kit(g, 'pineCone', () => {
      const mb = new MB().lathe([[0.001, -0.74], [0.4, -0.7], [0.56, -0.4], [0.58, 0], [0.46, 0.38], [0.26, 0.64], [0.001, 0.78]], 9, { color: () => [0.2, 0.13, 0.08, 1] });
      for (let r = 0; r < 7; r++) {
        const t = r / 6, y = -0.6 + t * 1.24, R = 0.26 + 0.42 * Math.sin(PI * (0.16 + t * 0.78)), n = r > 4 ? 6 : 9, S = 1.15 - t * 0.35;
        for (let k = 0; k < n; k++) { const a = k * TAU / n + r * 0.36; mb.add(new MB().lathe(sph(0.24, 0.085, 3), 5, { color: (x, yy) => { const u = clamp(0.5 + x * 2.6, 0, 1), c = 0.62 + yy * 3; return [(0.42 + 0.44 * u) * c, (0.26 + 0.4 * u) * c, (0.13 + 0.26 * u) * c, 1]; } }), M4.trs(Math.cos(a) * R, y, Math.sin(a) * R, -a, 0, 0.55, S, 1, S * 0.8)); }
      }
      tube(mb, [[0, 0.74, 0], [0.03, 0.9, 0.02], [0.1, 1.0, 0.04]], 0.05, 5, { color: () => [0.3, 0.2, 0.1, 1] });
      return mb;
    });
    const chev = kit(g, 'chevron', () => { const mb = new MB(), W = [1, 1, 1, 1], U = [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]]; for (const sg of [-1, 1]) mb.quad([[sg * 0.36, 0, -0.06], [0, 0, 0.3], [0, 0, 0.1], [sg * 0.36, 0, -0.26]], U, [W, W, W, W], [0, 1, 0]); return mb; });
    const p = g.player, k = Math.sin(g.time * 34) * this.wob * 0.07, d = Math.hypot(p.x - this.x, p.z - this.z), T = g.time;
    g.r.draw(mesh, g.mats.plain, M4.trs(this.x, this.y + 0.76, this.z, 0.4, this.rx + k, this.rz + k, 1.05));
    g.shadow(this.x, this.z, 1.05);
    if (this.mv) return;
    // el mismo aro azul que la losa: van juntas
    if (!this.onPlate) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.07, this.z, -T * 0.6, 0, 0, 1.25 + 0.06 * Math.sin(T * 3)), { tint: [0.6, 0.9, 1, 0.4 + 0.15 * Math.sin(T * 3)] });
    // de cerca, flechas en el suelo hacia donde puede ir; la del lado contrario a la bellota, más viva
    const near = clamp((5.5 - d) / 1.5, 0, 1); if (near <= 0 || this.onPlate) return;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!this.free(g, dx, dz)) continue; const mine = ((this.x - p.x) * dx + (this.z - p.z) * dz) / (d || 1) > 0.7 ? 1 : 0.32;
      for (let q = 0; q < 2; q++) { const ph = (T * 0.9 + q * 0.5) % 1, r = 1.2 + ph * 0.75; g.r.draw(chev, g.mats.glowAdd, M4.trs(this.x + dx * r, this.y + 0.08, this.z + dz * r, Math.atan2(dx, dz), 0, 0, 1.1), { tint: [1, 0.9, 0.45, near * mine * Math.sin(ph * PI) * 0.9] }); }
    }
  }
}

// ---------------------------------------------------------------- la losa: algo tiene que quedarse encima
export class Plate {
  constructor(s, g, id) { Object.assign(this, { x: s.x, y: s.y, z: s.z, id, on: false, held: false, down: 0 }); }
  update(g, dt) {
    const p = g.player; this.held = false;
    for (const e of g.ents) if (e.kind === 'block') { e.onPlate = !e.mv && Math.hypot(e.x - this.x, e.z - this.z) < 0.8; if (e.onPlate) this.held = true; }
    const on = this.held || (p.onGround && Math.hypot(p.x - this.x, p.z - this.z) < 0.95 && Math.abs(p.y - this.y) < 0.5);
    if (on !== this.on) { this.on = on; g.sfx('click'); if (on) g.ring(this.x, this.y + 0.1, this.z, 2.4, [1, 0.9, 0.5]); g.event('plate', this); }
    this.down = damp(this.down, on ? 1 : 0, 14, dt);
  }
  draw(g) {
    const mesh = kit(g, 'plateCone', () => {
      const mb = new MB().lathe([[1.12, 0], [1.12, 0.09], [0.96, 0.19], [0.7, 0.19], [0.62, 0.1], [0.001, 0.1]], 12, { uRep: 2, color: (x, y, z, t) => shade(0.32 + 0.55 * t) });
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8; mb.add(new MB().lathe(sph(0.15, 0.05, 3), 5, { color: () => shade(0.62) }), M4.trs(Math.cos(a) * 0.4, 0.11, Math.sin(a) * 0.4, -a, 0, 0, 1.2, 1, 0.8)); }
      return mb.lathe(sph(0.16, 0.05, 3), 6, { cy: 0.11, color: () => shade(0.5) });
    });
    const T = g.time, col = this.on ? [1, 0.85, 0.3] : [0.6, 0.9, 1];
    g.r.draw(mesh, g.mats.root, M4.trs(this.x, this.y - this.down * 0.1, this.z));
    g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.22 - this.down * 0.1, this.z, T * 0.5, 0, 0, 0.9), { tint: [...col, this.on ? 0.9 : 0.4 + 0.15 * Math.sin(T * 3)] });
    if (!this.on) for (let q = 0; q < 3; q++) { const ph = (T * 0.45 + q / 3) % 1; g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.3 + ph * 2.2, this.z, T, 0, 0, 0.75 - ph * 0.3), { tint: [...col, Math.sin(ph * PI) * 0.3] }); }
  }
}

// ---------------------------------------------------------------- el molinillo: sólo gira con el vendaval de la hoja
const pinMesh = () => {
  const mb = new MB();
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4, c = Math.cos(a), s = Math.sin(a), R = (x, y) => [x * c - y * s, x * s + y * c, 0], col = k % 2 ? [0.92, 0.66, 0.26, 1] : [0.8, 0.44, 0.18, 1], dk = [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6, 1];
    mb.quad([R(0.06, 0), R(0.5, -0.1), R(1.0, 0.28), R(0.34, 0.36)], [[0, 0], [1, 0], [1, 1], [0, 1]], [dk, col, col, col], [0, 0, 1]);
    mb.quad([R(0.34, 0.36), R(1.0, 0.28), R(0.5, -0.1), R(0.06, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [dk, dk, dk, dk], [0, 0, -1]);
  }
  return mb.lathe(sph(0.13, 0.13, 4), 6, { color: flat([0.35, 0.22, 0.12, 1]) });
};
export class Spinner {
  constructor(s, g, id) { Object.assign(this, { x: s.x, y: s.y, z: s.z, id, r: 0.4, spin: 0, ang: Math.random() * 6, on: !!g.save.flags['spin_' + id], yaw: 0 }); g.world.solids.push({ x: s.x, z: s.z, r: 0.3, ent: this }); }
  onGust(g, yaw, d) {
    if (d > 6.5) return; this.spin = 1; g.sfx('whirr');
    if (!this.on) { this.on = true; g.save.flags['spin_' + this.id] = 1; g.ring(this.x, this.y + 2, this.z, 3, [1, 0.9, 0.5]); g.event('spin', this); }
  }
  update(g, dt) { this.spin = Math.max(this.on ? 0.12 : 0, this.spin - dt * 0.3); this.ang += (0.5 + this.spin * 30) * dt; }
  draw(g) {
    const stem = kit(g, 'pinStem', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0.04, 1.0, 0], [0, 2.0, 0]], 0.07, 5, { color: () => shade(0.55) }); return mb; });
    g.r.draw(stem, g.mats.twig, M4.trs(this.x, this.y, this.z));
    g.r.draw(kit(g, 'pin', pinMesh), g.mats.plain, M4.trs(this.x, this.y + 2.0, this.z + 0.12, this.yaw, 0, this.ang, 0.95));
    if (this.spin > 0.3) g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 2.0, this.z + 0.2, 0, PI / 2, 0, 1.6), { tint: [1, 0.85, 0.4, 0.3 * this.spin] });
    g.shadow(this.x, this.z, 0.5);
  }
}

// ---------------------------------------------------------------- campanillas gemelas: tienen que sonar a la vez
export class Chime extends Bell {
  constructor(s, g, id) { super(s, g, 'q' + id); this.rung = true; this.ring = 0; this.lockable = true; this.kind = 'chime'; }
  onHit(g) {
    this.swing = 1; this.ring = 3; g.sfx('bell'); g.fx.burst('spark', this.x, this.y + 1.2, this.z, 10, { speed: 2.5, up: 2, col: [1, 0.9, 0.5], size: 0.18, life: 0.6, grav: 2 });
    g.event('chime', this); return false; // la sámara no se frena: puede alcanzar a la otra
  }
  update(g, dt) { super.update(g, dt); this.ring = Math.max(0, this.ring - dt); if (this.ring > 0) this.swing = Math.max(this.swing, 0.35); }
  draw(g) {
    super.draw(g);
    if (this.ring > 0) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.1, this.z, g.time * 2, 0, 0, 1.4 + 0.2 * Math.sin(g.time * 9)), { tint: [1, 0.85, 0.3, clamp(this.ring, 0, 1)] });
  }
}

// ---------------------------------------------------------------- el tronco podrido: sólo cede a una bola con carrerilla
export class RotLog {
  constructor(s, g, id, turned) {
    Object.assign(this, { x: s.x + (turned ? 0 : 1), y: s.y, z: s.z + (turned ? 1 : 0), id, r: 1.0, hittable: true, shake: 0, turned });
    if (g.save.flags['log_' + id]) { this.dead = true; return; }
    this.solids = [-1.3, 0, 1.3].map((o) => ({ x: this.x + (turned ? 0 : o), z: this.z + (turned ? o : 0), r: 0.85, ent: this })); g.world.solids.push(...this.solids);
  }
  smash(g) {
    this.dead = true; for (const s of this.solids) s.off = true; g.save.flags['log_' + this.id] = 1; g.sfx('crack'); g.sfx('crash'); g.hitstop(0.07); g.cam.shake = Math.max(g.cam.shake, 0.4); g.input.rumble(1, 200);
    g.fx.burst('leaf', this.x, this.y + 0.7, this.z, 26, { speed: 6, up: 6, col: [[0.42, 0.28, 0.16], [0.6, 0.42, 0.24], [0.3, 0.2, 0.12]], size: 0.16, life: 1.1, grav: 12 });
    g.fx.burst('soft', this.x, this.y + 0.6, this.z, 16, { speed: 3.5, up: 2, col: [0.7, 0.6, 0.45], size: 0.4, life: 0.7, grav: 0, drag: 3, extra: { grow: 1.6 } });
    g.loot(this.x, this.y + 0.6, this.z, { dew: 3 });
  }
  onHit(g, dmg, fx, fz, kb, src) { if (this.shake < 0.3) g.sfx('bonk'); this.shake = 1; return true; }
  update(g, dt) {
    this.shake = Math.max(0, this.shake - dt * 3); const p = g.player; if (p.state !== 'ball') return;
    const ax = this.turned ? p.z - this.z : p.x - this.x, ac = this.turned ? p.x - this.x : p.z - this.z;
    if (Math.abs(ax) < 2.3 && Math.abs(ac) < 1.35) { if (p.ballV > 7) this.smash(g); else { this.shake = 1; p.bonk(g, 1); } }
  }
  draw(g) {
    const body = kit(g, 'rotlog', () => new MB().lathe([[0.001, -2.15], [0.62, -2.15], [0.74, -2.0], [0.7, -0.8], [0.78, 0.2], [0.7, 1.2], [0.74, 2.0], [0.62, 2.15], [0.001, 2.15]], 8, { uRep: 2, vRep: 2, color: (x, y, z, t, a, nx, ny, nz) => shade(0.34 + 0.34 * nz + 0.1 * Math.sin(y * 5), 0.5) }));
    const k = Math.sin(g.time * 40) * this.shake * 0.05;
    g.r.draw(body, g.mats.bark, M4.trs(this.x, this.y + 0.68, this.z + k, this.turned ? PI / 2 : 0, 0, PI / 2, 1));
    g.shadow(this.x, this.z, 1.6);
  }
}

// ---------------------------------------------------------------- el soplillo: un pedo de lobo que sopla hacia arriba
export class Updraft {
  constructor(s, g, h = 9) { Object.assign(this, { x: s.x, y: s.y, z: s.z, h, r: 1.9, puff: 0 }); }
  update(g, dt) {
    const p = g.player, T = g.time, d = Math.hypot(p.x - this.x, p.z - this.z), inCol = d < this.r && p.y < this.y + this.h && p.y > this.y - 0.5;
    if (inCol && !p.onGround && !p.swim && !p.busy && g.save.flags.leaf && g.save.flags.glide && g.input.held('jump') && p.state === 'idle') {
      p.vy = damp(p.vy, 7.2, 6, dt); p.glide = true; p.airT = 1; this.puff = 1;
      if (!this.hum || T - this.hum > 0.5) { this.hum = T; g.sfx('whirr'); }
    }
    this.puff = Math.max(0, this.puff - dt * 2);
    if (Math.random() < dt * 22) { const a = Math.random() * TAU, q = Math.random() * this.r * 0.8; g.fx.add(Math.random() < 0.25 ? 'spark' : 'soft', { x: this.x + Math.cos(a) * q, y: this.y + 0.5, z: this.z + Math.sin(a) * q, vx: Math.cos(a) * 0.3, vy: 3.2 + Math.random() * 2.5, vz: Math.sin(a) * 0.3, size: 0.09 + Math.random() * 0.08, life: this.h / 4.4, r: 1, g: 1, b: 0.9, a: 0.5, fadeIn: 0.15 }); }
  }
  draw(g) {
    const mesh = kit(g, 'puff', () => new MB().lathe([[0.001, 0], [0.34, 0.03], [0.6, 0.24], [0.66, 0.5], [0.5, 0.78], [0.22, 0.9], [0.16, 0.98], [0.001, 0.96]], 9, { uRep: 2, color: (x, y, z, t, a, nx, ny) => shade(0.5 + 0.38 * ny) }));
    const b = 1 + Math.sin(g.time * 5) * 0.05 + this.puff * 0.12;
    g.r.draw(mesh, g.mats.shroomStem, M4.trs(this.x, this.y - 0.03, this.z, 0, 0, 0, 1.15 * b, 1.15 / b, 1.15 * b));
    g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.08, this.z, -g.time * 0.8, 0, 0, this.r * 0.95), { tint: [1, 1, 0.8, 0.35 + 0.15 * Math.sin(g.time * 4)] });
  }
}

// ---------------------------------------------------------------- la llave de agua: sube y baja el nivel
export class Valve {
  constructor(s, g) {
    const id = g.world.def.id; Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.6, prompt: 'Girar', ang: 0, spin: 0, on: !!g.save.flags['valve_' + id], zid: id });
    g.world.solids.push({ x: s.x, z: s.z, r: 0.45, ent: this }); if (this.on) g.world.waterOff = g.world.waterT = g.world.def.waterHi;
  }
  get canInteract() { return this.spin < 0.05; }
  interact(g) {
    this.on = !this.on; this.spin = 1; g.save.flags['valve_' + this.zid] = this.on ? 1 : 0; g.world.waterT = this.on ? g.world.def.waterHi : 0;
    g.sfx('whirr'); g.sfx('gate'); g.sfx('splash'); g.cam.shake = Math.max(g.cam.shake, 0.25); g.input.rumble(0.5, 400); g.event('valve', this); g.saveGame();
  }
  update(g, dt) { this.spin = Math.max(0, this.spin - dt * 0.6); this.ang += this.spin * 9 * dt * (this.on ? 1 : -1); }
  draw(g) {
    const stem = kit(g, 'valveStem', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0, 0.5, 0.03], [0, 1.0, 0]], (t) => 0.1 - 0.03 * t, 6, { color: () => shade(0.5) }); return mb.lathe([[0.34, 0], [0.3, 0.1], [0.12, 0.16], [0.001, 0.16]], 7, { color: () => shade(0.4) }); });
    const wheel = kit(g, 'valveWheel', () => { const mb = new MB(); for (let k = 0; k < 5; k++) { const a = k * TAU / 5; mb.add(new MB().lathe(sph(0.2, 0.07, 3), 6, { color: lit([0.42, 0.72, 0.9]) }), M4.trs(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, -a, 0, 0, 1.5, 1, 0.8)); } return mb.lathe(sph(0.14, 0.12, 4), 6, { color: lit([1, 0.85, 0.35]) }); });
    g.r.draw(stem, g.mats.twig, M4.trs(this.x, this.y, this.z)); g.r.draw(wheel, g.mats.plain, M4.trs(this.x, this.y + 1.05, this.z, this.ang));
    g.shadow(this.x, this.z, 0.5);
  }
}

// ---------------------------------------------------------------- Don Sapo: el tendero de la charca
const toadBody = () => {
  const skin = (x, y, z, t, a, nx, ny) => { if (ny < -0.3 || (z > 0.34 && y < 0.3 && Math.abs(x) < 0.4)) return [0.9, 0.86, 0.6, 1]; const w = Math.sin(x * 23) * Math.sin(z * 19 + y * 9) > 0.72 ? 0.78 : 1, k = (0.62 + 0.4 * ny) * w; return [0.36 * k, 0.6 * k, 0.24 * k, 1]; };
  const mb = new MB().lathe([[0.001, 0], [0.5, 0.02], [0.72, 0.22], [0.74, 0.46], [0.6, 0.72], [0.36, 0.88], [0.001, 0.92]], 11, { warp: (x, y, z) => [x * 1.08, y, z * 0.96 + y * 0.12], color: skin });
  for (const s of [-1, 1]) {
    mb.add(new MB().lathe(sph(0.21, 0.2, 4), 8, { color: skin }), M4.trs(s * 0.32, 0.9, 0.24));
    mb.add(new MB().lathe(sph(0.26, 0.13, 4), 7, { color: skin }), M4.trs(s * 0.62, 0.12, 0.3, s * 0.5, 0, 0, 1, 1, 1.5));
    mb.add(new MB().lathe(sph(0.3, 0.2, 4), 7, { color: skin }), M4.trs(s * 0.62, 0.2, -0.3, 0, 0, 0, 1, 1, 1.5));
  }
  mb.add(new MB().lathe(sph(0.5, 0.022, 3), 9, { color: flat([0.13, 0.2, 0.08, 1]) }), M4.trs(0, 0.55, 0.57, 0, 0.3, 0, 1.1, 1, 0.5));
  return mb;
};
const toadEye = () => { const mb = new MB().lathe(sph(0.16, 0.16, 5), 8, { color: flat([1, 0.86, 0.3, 1]) }); return mb.add(new MB().lathe(sph(0.1, 0.045, 3), 7, { color: flat([0.05, 0.05, 0.06, 1]) }), M4.trs(0, 0, 0.125)); };
const toadLid = () => new MB().lathe(sph(0.175, 0.175, 4), 8, { arc: PI, color: flat([0.4, 0.5, 0.2, 1]) });
const toadSac = () => new MB().lathe(sph(0.3, 0.26, 5), 9, { color: (x, y, z, t, a, nx, ny) => { const k = 0.8 + 0.2 * ny; return [0.96 * k, 0.9 * k, 0.62 * k, 1]; } });
const toadPad = () => { const mb = new MB(); mb.lathe([[0.001, 0.0], [0.5, 0.03], [0.56, 0.0], [0.001, -0.03]], 9, { arc: TAU * 0.9, color: (x, y, z, t) => [0.26 + 0.2 * t, 0.56 + 0.16 * t, 0.2, 1] }); return mb.lathe(sph(0.09, 0.07, 3), 6, { cy: 0.07, color: flat([1, 0.8, 0.9, 1]) }); };
export class Toad extends Npc {
  constructor(s, g) { super(s, g, 'toad'); this.r = 1.0; this.hy = 1.35; this.headF = 0.3; this.bl = 2; }
  update(g, dt) { super.update(g, dt); hail(g, this, 'gust'); }
  draw(g) {
    const T = g.time, m = g.mats.plain, e = this.emote, et = this.emoteT, talk = this.talkT, br = Math.sin(T * 1.9);
    let sy = 1 + br * 0.025, lean = 0, hop = 0, sac = 0.25 + 0.2 * Math.max(0, br) + talk * (0.5 + 0.4 * Math.sin(T * 17)), lid = 0.08;
    if (e === 'puff') { const k = Math.sin(clamp(et / 0.9, 0, 1) * PI); sac += k * 0.9; sy += k * 0.08; } else if (e === 'lean') lean = 0.2 * smooth(0, 0.4, et);
    else if (e === 'hop') hop = Math.abs(Math.sin(et * 7)) * 0.32 * Math.exp(-et * 1.4); else if (e === 'no') lean = -0.1; else if (e === 'laugh') { sy += Math.sin(et * 20) * 0.04 * Math.exp(-et); sac += 0.4 * Math.exp(-et); lid = 0.7; }
    this.bl -= g.dt || 0; if (this.bl < -0.14) this.bl = 1.5 + Math.random() * 3; if (this.bl < 0) lid = 1;
    const M = M4.trs(this.x, this.y + hop, this.z, this.yaw, lean, 0, 1.25 / Math.sqrt(sy), 1.25 * sy, 1.25 / Math.sqrt(sy));
    g.r.draw(kit(g, 'toad', toadBody), m, M);
    g.r.draw(kit(g, 'toadSac', toadSac), m, M4.mul(M, M4.trs(0, 0.3, 0.5, 0, 0, 0, 0.5 + sac * 0.5, 0.42 + sac * 0.5, 0.4 + sac * 0.6)));
    for (const s of [-1, 1]) { g.r.draw(kit(g, 'toadEye', toadEye), m, M4.mul(M, M4.trs(s * 0.32, 0.98, 0.36, s * 0.3, -0.12, 0))); g.r.draw(kit(g, 'toadLid', toadLid), m, M4.mul(M, M4.trs(s * 0.32, 0.98, 0.36, s * 0.3, -1.5 + lid * 1.35, 0, 1, 1, 1))); }
    g.r.draw(kit(g, 'toadPad', toadPad), m, M4.mul(M, M4.trs(0.1, 0.98, -0.28, 0.4, -0.5, 0.1, 0.5)));
    g.shadow(this.x, this.z, 1.3);
    if (!g.save.flags.gust && !this.talkT) teachMark(g, this, 'gust', 2.6);
  }
}

// ---------------------------------------------------------------- bichos de paso: no hacen nada, pero están
const flyMesh = () => { const mb = new MB(), c = [1, 1, 1, 1], d = [0.7, 0.7, 0.7, 1]; mb.quad([[0, 0, -0.1], [0.24, 0, -0.16], [0.26, 0, 0.12], [0, 0, 0.08]], [[0, 0], [1, 0], [1, 1], [0, 1]], [d, c, c, d], [0, 1, 0]); mb.quad([[0, 0, 0.08], [0.26, 0, 0.12], [0.24, 0, -0.16], [0, 0, -0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [d, c, c, d], [0, -1, 0]); return mb; };
const bugMesh = () => new MB().lathe([[0.001, 0], [0.13, 0.0], [0.15, 0.05], [0.1, 0.12], [0.001, 0.14]], 7, { color: (x, y, z) => (z > 0.08 ? [0.08, 0.07, 0.08, 1] : (Math.abs(Math.abs(x) - 0.07) < 0.03 && Math.abs(z + 0.02) < 0.035) ? [0.08, 0.07, 0.08, 1] : [0.86, 0.16, 0.1, 1]) });
const frogMesh = () => { const mb = new MB().lathe(sph(0.2, 0.15, 5), 8, { cy: 0.15, color: (x, y, z, t, a, nx, ny) => (ny < -0.2 ? [0.86, 0.9, 0.62, 1] : [0.3 + 0.1 * ny, 0.62 + 0.15 * ny, 0.22, 1]) }); for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.07, 0.07, 3), 6, { color: flat([0.34, 0.66, 0.24, 1]) }), M4.trs(s * 0.1, 0.29, 0.1)); mb.add(new MB().lathe(sph(0.035, 0.04, 3), 5, { color: flat([0.05, 0.05, 0.06, 1]) }), M4.trs(s * 0.11, 0.3, 0.15)); mb.add(new MB().lathe(sph(0.1, 0.05, 3), 6, { color: flat([0.26, 0.54, 0.2, 1]) }), M4.trs(s * 0.2, 0.05, -0.08, 0, 0, 0, 1, 1, 1.6)); } return mb; };
export class Critter {
  constructor(kind, x, y, z) { Object.assign(this, { kind2: kind, x, y, z, hx: x, hz: z, hy: y, t: Math.random() * 20, yaw: Math.random() * TAU, run: 0, vy: 0, air: false, col: [[1, 0.85, 0.3], [0.95, 0.5, 0.25], [0.7, 0.8, 1], [1, 1, 1]][Math.floor(Math.random() * 4)] }); }
  update(g, dt) {
    this.t += dt; const p = g.player, w = g.world, pd = Math.hypot(p.x - this.x, p.z - this.z), k = this.kind2;
    if (k === 'butterfly') {
      const a = this.t * 0.6, flee = pd < 2.2 ? 1 : 0; this.away = damp(this.away || 0, flee, 3, dt);
      const tx = this.hx + Math.sin(a) * 2.6 + Math.sin(a * 2.3) * 1.2, tz = this.hz + Math.cos(a * 0.8) * 2.6, nx = damp(this.x, tx, 1.5, dt), nz = damp(this.z, tz, 1.5, dt);
      this.yaw = Math.atan2(nx - this.x, nz - this.z); this.x = nx; this.z = nz; this.y = this.hy + 1.0 + Math.sin(this.t * 2.2) * 0.35 + this.away * 1.6;
    } else if (k === 'bug') {
      if (pd < 2.2 && this.run <= 0) { this.run = 0.9; this.yaw = Math.atan2(this.x - p.x, this.z - p.z) + (Math.random() - 0.5); }
      if (this.run > 0) { this.run -= dt; w.move(this, Math.sin(this.yaw) * 4 * dt, Math.cos(this.yaw) * 4 * dt, 0.15, { noDrop: true, noWater: true }); this.y = w.hAt(this.x, this.z); }
      else if (Math.sin(this.t * 0.7 + this.hx) > 0.92) { w.move(this, Math.sin(this.yaw) * 0.5 * dt, Math.cos(this.yaw) * 0.5 * dt, 0.15, { noDrop: true, noWater: true }); this.y = w.hAt(this.x, this.z); }
    } else if (k === 'frog') {
      if (!this.air && (pd < 3 || Math.sin(this.t * 0.31 + this.hx) > 0.985)) { this.air = true; this.vy = 5.5; this.yaw = pd < 3 ? Math.atan2(this.x - p.x, this.z - p.z) + (Math.random() - 0.5) * 0.8 : Math.random() * TAU; if (Math.random() < 0.5) g.sfx('croak'); }
      if (this.air) {
        const nx = this.x + Math.sin(this.yaw) * 4 * dt, nz = this.z + Math.cos(this.yaw) * 4 * dt; if (!w.isWall(nx, nz) && w.hAt(nx, nz) < this.y + 0.6) { this.x = nx; this.z = nz; }
        this.vy -= 22 * dt; this.y += this.vy * dt; const gy = Math.max(w.hAt(this.x, this.z), w.waterAt(this.x, this.z) - 0.1);
        if (this.y <= gy && this.vy < 0) { this.y = gy; this.air = false; if (w.waterAt(this.x, this.z) > w.hAt(this.x, this.z)) { g.ring(this.x, gy + 0.12, this.z, 1, [0.8, 1, 1]); if (pd < 12) g.sfx('step'); } }
      } else { const wy = w.waterAt(this.x, this.z) - 0.1; if (wy > w.hAt(this.x, this.z)) this.y = wy + Math.sin(this.t * 2) * 0.02; }
    } else { // luciérnaga
      this.x = this.hx + Math.sin(this.t * 0.4) * 1.8; this.z = this.hz + Math.cos(this.t * 0.33) * 1.8; this.y = this.hy + 1.2 + Math.sin(this.t * 0.9) * 0.5;
    }
  }
  draw(g) {
    const k = this.kind2, T = g.time;
    if (k === 'butterfly') {
      const m = kit(g, 'fly', flyMesh), f = Math.sin(T * 22 + this.hx) * 1.0, tint = { tint: [this.col[0], this.col[1], this.col[2], 1] };
      g.r.draw(m, g.mats.plain, M4.trs(this.x, this.y, this.z, this.yaw, 0, f, 1), tint); g.r.draw(m, g.mats.plain, M4.trs(this.x, this.y, this.z, this.yaw, 0, PI - f, 1), tint);
    } else if (k === 'bug') g.r.draw(kit(g, 'ladybug', bugMesh), g.mats.plain, M4.trs(this.x, this.y, this.z, this.yaw, 0, 0, 1.1));
    else if (k === 'frog') { const s = this.air ? 1.2 : 1 + Math.sin(T * 3 + this.hx) * 0.06; g.r.draw(kit(g, 'frog', frogMesh), g.mats.plain, M4.trs(this.x, this.y, this.z, this.yaw, this.air ? -0.4 : 0, 0, 1.1, 1.1 * s, 1.1 * (this.air ? 1.3 : 1))); if (!this.air) g.shadow(this.x, this.z, 0.3, this.y); }
    else g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.mul(M4.trs(this.x, this.y, this.z, g.cam.yaw, PI / 2, 0, 0.3 + 0.1 * Math.sin(T * 4 + this.hx)), M4.ident()), { tint: [0.9, 1, 0.5, 0.5 + 0.4 * Math.sin(T * 2.3 + this.hz)] });
  }
}
// Reparte los bichos de paso por la zona.
export function populate(g) {
  const w = g.world, def = w.def, want = def.critters || (def.theme === 'forest' ? { butterfly: 7, bug: 7 } : { firefly: 10 });
  for (const kind in want) for (let n = 0, tries = 0; n < want[kind] && tries < 400; tries++) {
    const i = Math.floor(Math.random() * w.W), j = Math.floor(Math.random() * w.H), x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, k = j * w.W + i;
    if (w.wall[k] || w.vd[k]) continue; const wet = w.water[k];
    if (kind === 'frog') { if (wet) continue; let near = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (j + b) * w.W + i + a; if (w.water[q]) near = true; } if (!near) continue; } else if (wet && kind === 'bug') continue;
    g.spawn(new Critter(kind, x, wet ? w.waterAt(x, z) : w.hAt(x, z), z)); n++;
  }
}

// ================================================================ el camino: barreras, piñones, candado y vecinos que enseñan
RotLog.prototype.prompt = 'Mirar'; RotLog.prototype.interact = function (g) { g.story.hint(g, 'log'); };
Object.defineProperty(RotLog.prototype, 'canInteract', { get() { return !this.dead; } });

// ---------------------------------------------------------------- telaraña espesa: la hoja no la corta, el vendaval la arranca
const webMesh = () => {
  const mb = new MB(), W = 2.3, H = 2.9, c = [0.93, 0.95, 0.97, 1], d = [0.7, 0.74, 0.8, 1], P = (a, r) => [Math.cos(a) * r * W, 1.5 + Math.sin(a) * r * H * 0.5, 0];
  const strand = (A, B, w, ca, cb) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; for (const s of [1, -1]) mb.quad(s > 0 ? [[A[0] - nx, A[1] - ny, 0], [B[0] - nx, B[1] - ny, 0], [B[0] + nx, B[1] + ny, 0], [A[0] + nx, A[1] + ny, 0]] : [[A[0] + nx, A[1] + ny, 0], [B[0] + nx, B[1] + ny, 0], [B[0] - nx, B[1] - ny, 0], [A[0] - nx, A[1] - ny, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [ca, cb, cb, ca], [0, 0, s]); };
  const N = 12; for (let k = 0; k < N; k++) { const a = k / N * TAU; strand(P(a, 0.02), P(a, 1.08), 0.03, c, d); for (const r of [0.2, 0.36, 0.52, 0.68, 0.84, 1]) { const b = (k + 1) / N * TAU, A = P(a, r), B = P(b, r), M = [(A[0] + B[0]) / 2 * 0.93, 1.5 + ((A[1] + B[1]) / 2 - 1.5) * 0.93, 0]; strand(A, M, 0.022, c, c); strand(M, B, 0.022, c, c); } }
  for (const [x, y, s] of [[-0.9, 2.1, 0.16], [0.7, 1.0, 0.13], [0.2, 2.3, 0.1], [-0.4, 0.8, 0.12]]) mb.add(new MB().lathe(sph(s, s * 1.3, 4), 6, { color: lit([0.86, 0.88, 0.9, 1], 0.2) }), M4.trs(x, y, 0));
  return mb;
};
export class Web {
  constructor(s, g, id, turned) {
    Object.assign(this, { x: s.x + (turned ? 0 : 1), y: s.y, z: s.z + (turned ? 1 : 0), id, r: 1.3, shake: 0, turned, prompt: 'Mirar' });
    if (g.save.flags['web_' + id]) { this.dead = true; return; }
    this.solids = [-1.3, 0, 1.3].map((o) => ({ x: this.x + (turned ? 0 : o), z: this.z + (turned ? o : 0), r: 0.85, ent: this })); g.world.solids.push(...this.solids);
  }
  get canInteract() { return !this.dead; }
  interact(g) { g.story.hint(g, 'web'); }
  onHit(g) { this.shake = 1; g.sfx('bonk'); return false; }
  onGust(g, yaw, d) {
    if (this.dead || d > 5.5) return; this.dead = true; g.save.flags['web_' + this.id] = 1; for (const s of this.solids) s.off = true; g.sfx('gust'); g.sfx('shine'); g.cam.shake = Math.max(g.cam.shake, 0.25);
    for (let k = 0; k < 34; k++) { const a = yaw + (Math.random() - 0.5) * 1.2, sp = 5 + Math.random() * 9; g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * (this.turned ? 0.3 : 3.6), y: this.y + 0.3 + Math.random() * 2.6, z: this.z + (Math.random() - 0.5) * (this.turned ? 3.6 : 0.3), vx: Math.sin(a) * sp, vy: 1 + Math.random() * 2, vz: Math.cos(a) * sp, drag: 2.4, size: 0.12 + Math.random() * 0.16, life: 0.9, r: 1, g: 1, b: 1, a: 0.8 }); }
    g.ring(this.x, this.y + 0.1, this.z, 5, [1, 1, 1]); g.event('web', this); g.saveGame();
  }
  update(g, dt) { this.shake = damp(this.shake, 0, 4, dt); }
  draw(g) { const T = g.time, sw = Math.sin(T * 1.3) * 0.03 + Math.sin(T * 38) * 0.05 * this.shake; g.r.draw(kit(g, 'web', webMesh), g.mats.plain, M4.trs(this.x, this.y, this.z, this.turned ? PI / 2 : 0, sw, 0, 1, 1, 1)); }
}

// ---------------------------------------------------------------- piñón dorado: lo que colecciona Doña Brillos
const pineMesh = () => new MB().lathe([[0.001, -0.26], [0.1, -0.2], [0.17, -0.06], [0.16, 0.08], [0.09, 0.2], [0.001, 0.27]], 8, { color: (x, y, z, t, a, nx, ny) => { const b = (Math.floor((y + 0.3) * 13 + a * 1.3) % 2) ? 1 : 0.8, s = 0.75 + 0.3 * ny + 0.12 * nx; return [1.0 * b * s, 0.78 * b * s, 0.22 * b * s, 1]; } });
export const PINES = 20;
export const pineKit = (g) => kit(g, 'pine', pineMesh);
export const keyKit = (g) => kit(g, 'key', keyMesh);
export class Pine {
  constructor(s, g, id, up = 0.75) { Object.assign(this, { x: s.x, y: s.y + up, z: s.z, id, t: Math.random() * 9 }); if (g.save.flags['pin_' + id]) this.dead = true; }
  update(g, dt) {
    this.t += dt; const p = g.player, f = g.save.flags;
    if (Math.random() < dt * 2.5) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 0.5, y: this.y + (Math.random() - 0.3) * 0.5, z: this.z + (Math.random() - 0.5) * 0.5, vy: 0.5, size: 0.1 + Math.random() * 0.08, life: 0.7, r: 1, g: 0.86, b: 0.4, fadeIn: 0.2 });
    if (p.busy || Math.hypot(p.x - this.x, p.z - this.z) > 0.95 || Math.abs(p.y + 0.6 - this.y) > 1.3) return;
    this.dead = true; f['pin_' + this.id] = 1; f.pines = (f.pines || 0) + 1; g.sfx('shine'); g.sfx('dew'); g.ui.banner = { title: 'Piñón dorado', sub: `${f.pines} de ${PINES}`, t: 0, d: 2.2 }; g.input.rumble(0.3, 80);
    g.fx.burst('spark', this.x, this.y, this.z, 18, { speed: 3.5, up: 3, col: [[1, 0.86, 0.4], [1, 1, 0.85]], size: 0.22, life: 0.6, grav: 4 }); g.ring(this.x, p.y + 0.06, this.z, 3, [1, 0.85, 0.4]); g.saveGame();
  }
  draw(g) { const t = this.t; drawPine(g, M4.trs(this.x, this.y + Math.sin(t * 2.2) * 0.12, this.z, t * 1.8, Math.sin(t * 1.3) * 0.18, 0.3, 1.25)); g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, g.world.hAt(this.x, this.z) + 0.06, this.z, t, 0, 0, 0.75 + Math.sin(t * 3) * 0.06), { tint: [1, 0.85, 0.4, 0.5] }); g.shadow(this.x, this.z, 0.4); }
}

// ---------------------------------------------------------------- candado de resina y su llave
const keyMesh = () => { const c = lit([1, 0.72, 0.25, 1], 0.35), mb = new MB(); mb.add(new MB().lathe(sph(0.16, 0.05, 4), 8, { color: c }), M4.trs(0, 0.3, 0, 0, PI / 2, 0)); mb.add(new MB().lathe([[0.001, -0.3], [0.035, -0.3], [0.035, 0.16], [0.001, 0.16]], 6, { color: c })); for (const y of [-0.26, -0.14]) mb.add(new MB().lathe(sph(0.045, 0.03, 3), 5, { color: c }), M4.trs(0.07, y, 0, 0, 0, 0, 1.6, 1, 0.7)); return mb; };
const lockMesh = () => { const a = (x, y, z, t, an, nx, ny) => { const s = 0.7 + 0.35 * ny + 0.12 * nx; return [1.0 * s, 0.62 * s, 0.16 * s, 1]; }, mb = new MB().lathe(sph(0.42, 0.36, 5), 8, { cy: 0, color: a }); mb.add(tube(new MB(), Array.from({ length: 9 }, (_, k) => { const an = k / 8 * PI; return [Math.cos(an) * 0.24, 0.3 + Math.sin(an) * 0.34, 0]; }), 0.06, 5, { color: () => [0.36, 0.22, 0.12, 1] })); mb.add(new MB().lathe(sph(0.09, 0.09, 3), 6, { color: flat([0.12, 0.07, 0.04, 1]) }), M4.trs(0, 0.02, 0.36)); return mb; };
export class Lock {
  constructor(s, g, n) { Object.assign(this, { x: s.x + 1, y: s.y, z: s.z, n, r: 1.2, prompt: 'Abrir', zid: g.world.def.id, t: 0, g }); if (g.save.flags[this.zid + '_g' + n]) this.dead = true; }
  get canInteract() { return !this.dead; }
  interact(g) { g.story.lock(g, this); }
  update(g, dt) { this.t += dt; if (g.save.flags[this.zid + '_g' + this.n]) this.dead = true; }
  draw(g) { g.r.draw(kit(g, 'lock', lockMesh), g.mats.plain, M4.trs(this.x, this.y + 1.5 + Math.sin(this.t * 2) * 0.03, this.z - 0.7, 0, 0, Math.sin(this.t * 1.3) * 0.05, 1.5)); }
}
// fuelle: un soplillo que sólo sopla mientras algo pise su losa
export class Bellows extends Updraft {
  update(g, dt) { const pl = g.ents.find((e) => e.down !== undefined && e.held !== undefined), fk = 'fan_' + g.world.def.id; if (pl && pl.held) g.save.flags[fk] = 1; const was = this.off; this.off = !(g.save.flags[fk] || (pl && pl.on)); if (was && !this.off) g.sfx('gust'); if (this.off) { this.puff = 0; return; } super.update(g, dt); }
  draw(g) { if (!this.off) super.draw(g); }
}

// ---------------------------------------------------------------- emblemas de lo aprendido
const ballIcon = () => new MB().lathe(sph(0.3, 0.3, 6), 10, { color: (x, y, z, t, a, nx, ny) => { const b = Math.floor((y + 0.3) * 9) % 2 ? 0.78 : 1, s = 0.7 + 0.35 * ny; return [0.56 * b * s, 0.52 * b * s, 0.7 * b * s, 1]; } });
const gustIcon = () => { const mb = new MB(); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, c = k % 2 ? [1, 0.62, 0.2, 1] : [1, 0.86, 0.4, 1], P = (r, o) => [Math.cos(a + o) * r, Math.sin(a + o) * r, 0]; for (const s of [1, -1]) mb.quad(s > 0 ? [P(0.02, 0), P(0.38, 0), P(0.3, 0.75), P(0.02, 0.4)] : [P(0.02, 0.4), P(0.3, 0.75), P(0.38, 0), P(0.02, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, c, c, c], [0, 0, s]); } mb.add(new MB().lathe(sph(0.06, 0.06, 3), 6, { color: flat([0.4, 0.26, 0.14, 1]) })); return mb; };
const crownMesh = () => { const mb = new MB(), w = [1, 1, 0.97, 1]; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, up = 0.32 + (k % 2) * 0.12, e = [Math.cos(a) * 0.5, up, Math.sin(a) * 0.5]; tube(mb, [[0, 0, 0], [e[0] * 0.5, e[1] * 0.75, e[2] * 0.5], e], 0.011, 3, { color: () => w }); mb.add(new MB().lathe(sph(0.045, 0.045, 3), 5, { color: lit([1, 1, 0.98, 1], 0.2) }), M4.trs(e[0], e[1], e[2])); } return mb; };
export const ICONS = {
  ball: (g, m) => g.r.draw(kit(g, 'icoBall', ballIcon), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, g.time * 2, 0, 0.3, 1.1))),
  gust: (g, m) => g.r.draw(kit(g, 'icoGust', gustIcon), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, 0, 0, -g.time * 7, 1.15))),
  glide: (g, m) => g.r.draw(kit(g, 'vilCrown', crownMesh), g.mats.plain, M4.mul(m, M4.trs(0, -0.2, 0, g.time * 2.4, 0, 0, 0.9))),
  key: (g, m) => g.r.draw(kit(g, 'key', keyMesh), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, g.time * 2, 0, 0, 1.2))),
  pine: (g, m) => g.r.draw(kit(g, 'pine', pineMesh), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, g.time * 2, 0, 0.25, 1.3))),
};

// ---------------------------------------------------------------- quien tiene algo que enseñar, se nota
// Lleva encima el emblema de lo que enseña, con su aviso, y la primera vez que pasas cerca te llama.
function teachMark(g, n, kind, h) {
  const T = g.time, y = n.y + h + Math.sin(T * 2.4) * 0.12, pop = 1 + Math.max(0, Math.sin(T * 2.4)) * 0.08;
  g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(n.x, n.y + 0.07, n.z, T * 1.2, 0, 0, 1.7 + Math.sin(T * 3) * 0.12), { tint: [1, 0.86, 0.4, 0.55] });
  ICONS[kind](g, M4.trs(n.x, y, n.z, 0, 0, 0, 1.05 * pop));
  g.r.draw(kit(g, 'bang', bangMesh), g.mats.plain, M4.trs(n.x, y + 0.62, n.z, Math.atan2(g.cam.eye[0] - n.x, g.cam.eye[2] - n.z), 0, Math.sin(T * 5) * 0.12, 1.1 * pop));
  if (Math.random() < (g.dt || 0) * 5) g.fx.add('spark', { x: n.x + (Math.random() - 0.5) * 0.8, y: y + (Math.random() - 0.5) * 0.6, z: n.z + (Math.random() - 0.5) * 0.8, vy: 0.6, size: 0.1 + Math.random() * 0.08, life: 0.7, r: 1, g: 0.86, b: 0.4, fadeIn: 0.2 });
}
const bangMesh = () => { const c = lit([1, 0.82, 0.25, 1], 0.3), k = flat([0.25, 0.13, 0.04, 1]), mb = new MB(); mb.add(new MB().lathe([[0.001, 0.14], [0.1, 0.16], [0.14, 0.5], [0.1, 0.58], [0.001, 0.6]], 6, { color: k }), M4.trs(0, -0.03, 0, 0, 0, 0, 1.25, 1.06, 1.25)); mb.add(new MB().lathe(sph(0.11, 0.11, 3), 6, { color: k })); mb.add(new MB().lathe([[0.001, 0.14], [0.1, 0.16], [0.14, 0.5], [0.1, 0.58], [0.001, 0.6]], 6, { color: c }), M4.trs(0, 0, 0.02)); mb.add(new MB().lathe(sph(0.08, 0.08, 3), 6, { color: c }), M4.trs(0, 0, 0.03)); return mb; };
function hail(g, n, flag) {
  const p = g.player; if (n.hailed || g.save.flags[flag] || window.__noHail) return;
  if (!p.busy && p.onGround && !p.swim && p.state === 'idle' && !g.cam.cine && !g.ui.dialog && Math.hypot(p.x - n.x, p.z - n.z) < 5.2 && Math.abs(p.y - n.y) < 1.6) { n.hailed = true; g.sfx('shine'); g.story.talk(g, n); }
}

// ---------------------------------------------------------------- Tío Ovillo: cochinilla vieja, de boina y bigote
const SLATE = [[0.44, 0.5, 0.62], [0.36, 0.41, 0.54]];
const ovSeg = (k) => () => { const c = SLATE[k % 2]; return new MB().lathe([[0.001, -0.5], [0.3, -0.46], [0.47, -0.24], [0.52, 0], [0.5, 0.2], [0.4, 0.4], [0.22, 0.5], [0.001, 0.52]], 12, { color: (x, y, z, t, a, nx, ny) => { const s = 0.62 + 0.42 * ny + 0.1 * nx, rim = Math.abs(z) > 0.3 && ny > -0.2 ? 1.25 : 1; return y < -0.3 ? [0.85, 0.78, 0.7, 1] : [c[0] * s * rim, c[1] * s * rim, c[2] * s * rim, 1]; } }); };
const ovHead = () => {
  const mb = new MB().lathe(sph(0.34, 0.3, 6), 10, { color: (x, y, z, t, a, nx, ny) => { const s = 0.66 + 0.4 * ny; return [0.5 * s, 0.56 * s, 0.68 * s, 1]; } }), W = lit([1, 1, 0.98, 1], 0.2), K = flat([0.06, 0.05, 0.08, 1]);
  for (const sd of [-1, 1]) {
    mb.add(new MB().lathe(sph(0.115, 0.13, 4), 8, { color: W }), M4.trs(sd * 0.15, 0.04, 0.27)); mb.add(new MB().lathe(sph(0.06, 0.075, 3), 6, { color: K }), M4.trs(sd * 0.15, 0.03, 0.365)); mb.add(new MB().lathe(sph(0.022, 0.022, 3), 5, { color: flat([1, 1, 1, 1]) }), M4.trs(sd * 0.13, 0.07, 0.42));
    mb.add(new MB().lathe(sph(0.14, 0.05, 3), 6, { color: W }), M4.trs(sd * 0.16, 0.2, 0.26, 0, 0, sd * -0.32));
    tube(mb, [[sd * 0.1, 0.22, 0.12], [sd * 0.26, 0.5, 0.3], [sd * 0.4, 0.52, 0.52]], 0.018, 4, { color: () => [0.24, 0.27, 0.36, 1] }); mb.add(new MB().lathe(sph(0.035, 0.035, 3), 5, { color: flat([0.24, 0.27, 0.36, 1]) }), M4.trs(sd * 0.4, 0.52, 0.52));
    mb.add(new MB().lathe(sph(0.045, 0.03, 3), 5, { color: flat([0.95, 0.6, 0.55, 1]) }), M4.trs(sd * 0.27, -0.07, 0.24));
  }
  // la boina, ladeada, con su rabito
  mb.add(new MB().lathe([[0.001, 0], [0.3, 0.0], [0.38, 0.05], [0.34, 0.12], [0.16, 0.17], [0.001, 0.18]], 10, { color: (x, y, z, t, a, nx, ny) => { const s = 0.6 + 0.5 * ny; return [0.16 * s + 0.03, 0.1 * s + 0.02, 0.12 * s + 0.03, 1]; } }), M4.trs(0.03, 0.24, -0.02, 0, -0.16, 0.2));
  mb.add(new MB().lathe([[0.001, 0], [0.02, 0], [0.02, 0.07], [0.001, 0.07]], 5, { color: flat([0.12, 0.07, 0.09, 1]) }), M4.trs(0, 0.42, -0.02));
  return mb;
};
const ovTache = () => { const mb = new MB(), W = lit([1, 1, 0.98, 1], 0.25); for (const sd of [-1, 1]) { mb.add(new MB().lathe(sph(0.2, 0.075, 4), 7, { color: W }), M4.trs(sd * 0.17, -0.14, 0.3, 0, 0, sd * 0.42)); mb.add(new MB().lathe(sph(0.08, 0.07, 3), 5, { color: W }), M4.trs(sd * 0.35, -0.24, 0.24)); } return mb; };
const ovLegs = () => { const mb = new MB(); for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) tube(mb, [[sd * 0.26, 0.2, -0.52 + k * 0.2], [sd * 0.44, 0.12, -0.52 + k * 0.2], [sd * 0.48, 0, -0.5 + k * 0.2]], 0.028, 4, { color: () => [0.2, 0.2, 0.28, 1] }); return mb; };
export class Ovillo extends Npc {
  constructor(s, g) { super(s, g, 'ovillo'); this.r = 1.05; this.hy = 1.5; this.headF = 0.5; }
  update(g, dt) { super.update(g, dt); hail(g, this, 'ball'); }
  draw(g) {
    const T = g.time, m = g.mats.plain, e = this.emote, et = this.emoteT, talk = this.talkT; let hop = 0, lean = 0, curl = 0, spin = 0, sy = 1 + Math.sin(T * 1.6) * 0.02, nod = Math.sin(T * 1.3) * 0.04 + talk * Math.sin(T * 13) * 0.05;
    if (e === 'curl') { const k = clamp(et / 2.0, 0, 1); curl = smooth(0, 0.18, k) * (1 - smooth(0.82, 1, k)); spin = smooth(0.12, 0.9, k) * TAU * 4; hop = Math.sin(clamp((k - 0.12) / 0.76, 0, 1) * PI) * 0.35 * curl; }
    else if (e === 'hop') hop = Math.abs(Math.sin(et * 8)) * 0.3 * Math.exp(-et * 1.5); else if (e === 'lean') lean = 0.14 * smooth(0, 0.4, et); else if (e === 'sad') { lean = 0.12; nod -= 0.25 * smooth(0, 0.4, et); } else if (e === 'laugh') { sy += Math.sin(et * 22) * 0.05 * Math.exp(-et * 0.8); nod += Math.sin(et * 22) * 0.12 * Math.exp(-et * 0.8); }
    const S = 1.3, R = 0.46 * S, base = M4.trs(this.x, this.y + hop, this.z, this.yaw, 0, 0, S, S * sy, S);
    // siete placas: tendido forman un lomo; al encogerse se cierran en rueda
    const M = M4.mul(base, M4.trs(0, 0.5 + curl * 0.06, 0, 0, lean + spin, 0));
    for (let k = 0; k < 7; k++) {
      const u = (k - 3) / 3, flatZ = u * 0.6, a = u * PI * 0.86, cz = Math.sin(a) * 0.3, cy = Math.cos(a) * 0.3 - 0.02, sz = lerp(1 - Math.abs(u) * 0.34, 1, curl);
      g.r.draw(kit(g, 'ovSeg' + (k % 2), ovSeg(k)), m, M4.mul(M, M4.trs(0, lerp(0.02, cy, curl), lerp(flatZ, cz, curl), 0, a * curl, 0, sz, sz * lerp(1 - Math.abs(u) * 0.2, 0.62, curl), lerp(0.34, 0.5, curl))));
    }
    if (curl < 0.6) { const k = 1 - curl / 0.6, Hm = M4.mul(M, M4.trs(0, 0.36, 0.78, 0, nod - 0.05, 0, k, k, k)); g.r.draw(kit(g, 'ovHead', ovHead), m, Hm); g.r.draw(kit(g, 'ovTache', ovTache), m, M4.mul(Hm, M4.trs(0, talk * Math.abs(Math.sin(T * 15)) * -0.045, 0))); g.r.draw(kit(g, 'ovLegs', ovLegs), m, M4.mul(M, M4.trs(0, -0.5 + 0.0, 0, 0, 0, 0, 1, k, 1))); }
    g.shadow(this.x, this.z, 1.5);
    if (!g.save.flags.ball && !this.talkT) teachMark(g, this, 'ball', 2.5);
  }
}
// ---------------------------------------------------------------- Vilano: semilla de diente de león que no acaba de irse
const vilSeed = () => { const mb = new MB().lathe(sph(0.15, 0.25, 6), 8, { color: lit([0.62, 0.42, 0.24, 1], 0.4) }), W = flat([1, 1, 1, 1]), K = flat([0.08, 0.05, 0.04, 1]); for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.05, 0.065, 3), 6, { color: W }), M4.trs(s * 0.065, 0.06, 0.125)); mb.add(new MB().lathe(sph(0.026, 0.036, 3), 5, { color: K }), M4.trs(s * 0.065, 0.055, 0.165)); mb.add(new MB().lathe(sph(0.03, 0.02, 3), 5, { color: flat([0.95, 0.55, 0.45, 1]) }), M4.trs(s * 0.11, -0.03, 0.1)); } tube(mb, [[0, 0.22, 0], [0.02, 0.6, 0], [0, 0.95, 0]], 0.014, 4, { color: () => [0.86, 0.9, 0.7, 1] }); return mb; };
export class Vilano extends Npc {
  constructor(s, g) { super(s, g, 'vilano'); this.r = 0.8; this.hy = 2.1; this.headF = 0; this.spin = 0; }
  update(g, dt) { super.update(g, dt); hail(g, this, 'glide'); }
  draw(g) {
    const T = g.time, m = g.mats.plain, e = this.emote, et = this.emoteT; let up = 1.15 + Math.sin(T * 1.4) * 0.16, sp = 0.5, tilt = Math.sin(T * 0.9) * 0.12;
    if (e === 'twirl') { const k = Math.sin(clamp(et / 1.4, 0, 1) * PI); up += k * 0.8; sp = 0.5 + k * 9; } else if (e === 'rise') up += 0.35 * smooth(0, 0.5, et); else if (e === 'sad') { up -= 0.3 * smooth(0, 0.5, et); tilt += 0.2; } else if (e === 'lean') tilt = 0.25;
    this.spin += (g.dt || 0) * sp; const M = M4.trs(this.x + Math.sin(T * 0.7) * 0.1, this.y + up, this.z, this.yaw, tilt, Math.sin(T * 1.1) * 0.08, 1.2);
    g.r.draw(kit(g, 'vilSeed', vilSeed), m, M); g.r.draw(kit(g, 'vilCrown', crownMesh), m, M4.mul(M, M4.trs(0, 0.95, 0, this.spin, 0, 0)));
    g.shadow(this.x, this.z, 0.6);
    if (!g.save.flags.glide && !this.talkT) teachMark(g, this, 'glide', 3.9);
  }
}
// ---------------------------------------------------------------- Doña Brillos: la urraca que colecciona lo que brilla
const urBody = () => {
  const mb = new MB().lathe(sph(0.32, 0.38, 7), 10, { cy: 0.5, color: (x, y, z, t, a, nx, ny) => { const s = 0.7 + 0.35 * ny; return z > 0.02 && y < 0.62 ? [0.96 * s + 0.04, 0.96 * s + 0.04, 0.93 * s + 0.04, 1] : [0.07 + 0.05 * s, 0.08 + 0.07 * s, 0.14 + 0.16 * s, 1]; } });
  mb.add(new MB().lathe(sph(0.1, 0.05, 4), 6, { color: (x, y, z, t, a, nx, ny) => [0.05, 0.22 + 0.16 * ny, 0.3 + 0.2 * ny, 1] }), M4.trs(0, 0.42, -0.62, 0, 0.5, 0, 1, 1, 5));
  for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.1, 0.26, 4), 6, { color: (x, y) => (y > 0.02 ? [0.95, 0.95, 0.92, 1] : [0.06, 0.1, 0.26, 1]) }), M4.trs(s * 0.3, 0.5, -0.08, 0, 0.5, s * 0.12, 0.5, 1, 1.5)); mb.add(new MB().lathe(sph(0.05, 0.03, 3), 5, { color: flat([0.16, 0.13, 0.12, 1]) }), M4.trs(s * 0.12, 0.05, 0.1, 0, 0, 0, 1, 1, 2)); tube(mb, [[s * 0.12, 0.05, 0.05], [s * 0.11, 0.2, 0]], 0.02, 4, { color: () => [0.16, 0.13, 0.12, 1] }); }
  return mb;
};
const urHead = () => { const mb = new MB().lathe(sph(0.21, 0.2, 6), 9, { color: (x, y, z, t, a, nx, ny) => { const s = 0.7 + 0.4 * ny; return [0.07 + 0.05 * s, 0.08 + 0.06 * s, 0.13 + 0.12 * s, 1]; } }); mb.add(new MB().lathe(sph(0.055, 0.05, 3), 6, { color: lit([0.2, 0.18, 0.2, 1], 0.4) }), M4.trs(0, -0.02, 0.26, 0, 0, 0, 1, 1, 2.6)); for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.055, 0.06, 3), 6, { color: flat([1, 1, 1, 1]) }), M4.trs(s * 0.13, 0.05, 0.13)); mb.add(new MB().lathe(sph(0.03, 0.035, 3), 5, { color: flat([0.04, 0.03, 0.04, 1]) }), M4.trs(s * 0.15, 0.05, 0.165)); } return mb; };
const urNest = () => { const mb = new MB(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, b = a + 2.2; tube(mb, [[Math.cos(a) * 0.75, 0.08 + (k % 3) * 0.07, Math.sin(a) * 0.75], [Math.cos((a + b) / 2) * 0.9, 0.2, Math.sin((a + b) / 2) * 0.9], [Math.cos(b) * 0.75, 0.1 + (k % 2) * 0.08, Math.sin(b) * 0.75]], 0.045, 4, { color: (t, nx, ny) => [0.4 + 0.1 * ny, 0.28 + 0.08 * ny, 0.16, 1] }); } for (const [x, z, s, c] of [[0.5, 0.45, 0.1, [1, 0.82, 0.3, 1]], [-0.55, 0.3, 0.08, [0.75, 0.9, 1, 1]], [0.2, 0.7, 0.07, [1, 0.6, 0.5, 1]], [-0.3, 0.62, 0.09, [1, 0.9, 0.5, 1]]]) mb.add(new MB().lathe(sph(s, s, 3), 6, { color: lit(c, 0.3) }), M4.trs(x, 0.22, z)); return mb; };
export class Urraca extends Npc {
  constructor(s, g) { super(s, g, 'urraca'); this.r = 1.0; this.hy = 1.75; this.headF = 0.4; }
  draw(g) {
    const T = g.time, m = g.mats.plain, e = this.emote, et = this.emoteT, talk = this.talkT; let hop = 0, lean = 0, tilt = Math.sin(T * 0.8) * 0.08, nod = talk * Math.sin(T * 14) * 0.08;
    if (e === 'tilt') tilt = 0.5 * smooth(0, 0.25, et); else if (e === 'peck') lean = Math.abs(Math.sin(clamp(et / 0.9, 0, 1) * PI * 2)) * 0.55; else if (e === 'flap') hop = Math.abs(Math.sin(et * 9)) * 0.35 * Math.exp(-et * 1.6); else if (e === 'no') tilt = Math.sin(et * 12) * 0.3 * Math.exp(-et * 1.5); else if (e === 'lean') lean = 0.22 * smooth(0, 0.3, et);
    g.r.draw(kit(g, 'urNest', urNest), m, M4.trs(this.x, this.y, this.z, 0.4, 0, 0, 1.25));
    const L = this.life || (this.life = new BirdLife()); L.step(g.dt || 0.016, talk ? 0.3 : 1);
    const flap = e === 'flap' ? Math.exp(-et * 1.3) : 0;
    drawBird(g, 'magpie', M4.trs(this.x, this.y + 0.22 + hop, this.z, this.yaw, lean * 0.8, 0, 0.92), { fly: flap * 0.85, flap: et * 16, amp: 0.8, look: talk ? 0 : L.look, tilt: tilt + (talk ? 0 : L.tilt), nod: nod - lean * 0.5, blink: L.lid, beak: talk ? Math.abs(Math.sin(T * 13)) * 0.9 : 0, tail: flap, tailUp: L.tailUp + (e === 'peck' ? lean * 0.6 : 0) });
    g.shadow(this.x, this.z, 1.4);
    if (!g.save.flags.metUrraca && !this.talkT) teachMark(g, this, 'pine', 2.9);
  }
}

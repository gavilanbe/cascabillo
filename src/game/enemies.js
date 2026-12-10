// Enemigos: el gorgojo que embiste, la avispilla que pica en picado, la agalla que escupe
// y la Gran Balanina, madre de gorgojos.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { Spit, Debris } from './entities.js';
import { Spring, drawWeevil, drawWasp } from './chars.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { kit } from './things.js';

const PI = Math.PI;

class Enemy {
  constructor(s) { Object.assign(this, { x: s.x, y: s.y, z: s.z, yaw: Math.random() * TAU, enemy: true, hittable: true, flash: 0, stun: 0, kx: 0, kz: 0, t: 0, st: 'idle', home: { x: s.x, z: s.z } }); }
  base(g, dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 5); this.stun = Math.max(0, this.stun - dt); this.stag = Math.max(0, (this.stag || 0) - dt); this.air = Math.max(0, (this.air || 0) - dt * 3.4);
    if (this.kx || this.kz) { g.world.move(this, this.kx * dt, this.kz * dt, this.r * 0.8, { noDrop: !this.fly, noWater: !this.fly }); const d = Math.exp(-7 * dt); this.kx *= d; this.kz *= d; if (Math.abs(this.kx) + Math.abs(this.kz) < 0.1) this.kx = this.kz = 0; }
    if (this.stun > 0.2 && Math.random() < dt * 9) { const a = g.time * 7 + Math.random(); g.fx.add('spark', { x: this.x + Math.cos(a) * this.r * 0.8, y: this.y + (this.top || (this.hitY || 0.5) + 0.7), z: this.z + Math.sin(a) * this.r * 0.8, vy: 0.4, size: 0.16, life: 0.4, r: 1, g: 0.95, b: 0.5, spin: 6 }); }
    const p = g.player; this.pd = Math.hypot(p.x - this.x, p.z - this.z); this.pa = Math.atan2(p.x - this.x, p.z - this.z);
  }
  onHit(g, dmg, fx, fz, kb, src) {
    const crit = this.stun > 0.3 && src !== 'samara'; if (crit) dmg += 1;
    this.hp -= dmg; this.flash = 1; const a = Math.atan2(this.x - fx, this.z - fz); if (crit) { g.ring(this.x, this.y + (this.hitY || 0.5), this.z, 2.4, [1, 0.9, 0.4]); g.sfx('crit'); } this.kx = Math.sin(a) * kb; this.kz = Math.cos(a) * kb;
    if (src === 'samara') this.stun = Math.max(this.stun, 1.6);
    const kill = this.hp <= 0, hy = this.y + (this.hitY || 0.5); this.stag = 0.3; this.air = 1;
    g.sfx('hit'); g.hitstop(kill ? 0.11 : src ? 0.03 : 0.055); g.cam.punch(Math.sin(a), Math.cos(a), kill ? 0.3 : 0.1);
    // el golpe se lee: destello en el punto de contacto y chispas que salen en la dirección del tajo
    g.fx.add('spark', { x: this.x - Math.sin(a) * this.r * 0.5, y: hy, z: this.z - Math.cos(a) * this.r * 0.5, size: kill ? 1.5 : 1.05, life: 0.13, r: 1, g: 0.97, b: 0.8, spin: 8, rot: Math.random() * 6 });
    for (let k = 0; k < 9; k++) { const b = a + (Math.random() - 0.5) * 1.3, sp = 4 + Math.random() * 6; g.fx.add('spark', { x: this.x, y: hy, z: this.z, vx: Math.sin(b) * sp, vz: Math.cos(b) * sp, vy: 1 + Math.random() * 3.5, grav: 9, drag: 2, size: 0.12 + Math.random() * 0.12, life: 0.22 + Math.random() * 0.18, r: 1, g: 0.92, b: 0.55 }); }
    if (this.hp <= 0) this.die(g); else this.hurtReact && this.hurtReact(g);
    return true;
  }
  die(g) {
    this.dead = true; g.sfx('poof');
    g.fx.burst('soft', this.x, this.y + 0.4, this.z, 12, { speed: 2.6, up: 2, col: [[0.75, 0.7, 0.6], [0.5, 0.42, 0.36]], size: 0.3, life: 0.55, grav: 0, drag: 3, extra: { grow: 1.4 } });
    g.fx.burst('leaf', this.x, this.y + 0.4, this.z, 6, { speed: 3, up: 4, col: [[0.4, 0.3, 0.22], [0.6, 0.5, 0.35]], size: 0.09, life: 0.8 });
    const q = Math.random(); g.loot(this.x, this.y + 0.4, this.z, q < 0.3 ? { heart: 1 } : { dew: 1 + Math.floor(Math.random() * 3) });
    g.event('kill', this);
    if (!this.boss && !g.ents.some((e) => e.enemy && !e.dead && e !== this && e.st !== 'sleep' && Math.hypot(e.x - this.x, e.z - this.z) < 16)) { g.slowmo(0.22, 0.42); g.cam.fovK = -0.12; g.sfx('crit'); g.ring(this.x, this.y + 0.3, this.z, 6, [1, 0.95, 0.7]); g.input.rumble(0.6, 220); }
  }
  ov() { return this.flash > 0 ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 } : this.stun > 0 ? { tint: [0.75, 0.85, 1.25, 1] } : null; }
  stars(g) { if (this.stun > 0) for (let k = 0; k < 3; k++) { const a = g.time * 5 + k * TAU / 3; g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x + Math.cos(a) * this.r * 0.8, this.y + (this.top || 0.9), this.z + Math.sin(a) * this.r * 0.8, 0, 0, 0, 0.14), { tint: [1, 0.95, 0.4, 0.9] }); } }
}

// Lo que queda un instante al morir: sale despedido, pataleando, y se encoge.
class Corpse {
  constructor(e, fn, o = {}) { Object.assign(this, { x: e.x, y: e.y, z: e.z, yaw: e.yaw, vx: e.kx * 0.6, vz: e.kz * 0.6, vy: o.vy === undefined ? 7 : o.vy, t: 0, d: o.d || 0.5, fn, grav: o.grav === undefined ? 24 : o.grav }); }
  update(g, dt) { this.t += dt; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; this.vy -= this.grav * dt; if (this.t >= this.d) this.dead = true; }
  draw(g) { const k = this.t / this.d; this.fn(g, this, k, { flash: [1, 1, 0.9], flashA: 0.9 * (1 - k) }); }
}
// Reacción elástica al golpe, común a todos.
function hitSpring(e, dt) { if (!e.sq) { e.sq = new Spring(230, 9); e.pfl = 0; } if (e.flash > e.pfl + 0.3) e.sq.v += 7; e.pfl = e.flash; return clamp(e.sq.step(0, dt), -0.35, 0.35); }

export class Weevil extends Enemy {
  constructor(s, g, small = false) { super(s); this.small = small; this.sc = small ? 0.72 : 1.15; this.hp = small ? 1 : 3; this.r = 0.5 * this.sc; this.top = 0.9 * this.sc; this.walkT = Math.random() * 9; this.wait = 1 + Math.random() * 2; this.tx = this.x; this.tz = this.z; }
  hurtReact() { if (this.st === 'wind' || this.st === 'charge') { this.st = 'rest'; this.t = 0; } }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player; this.y = damp(this.y, w.hAt(this.x, this.z), 14, dt);
    if (this.stun > 0 || this.stag > 0) return;
    const go = (ang, sp) => { this.yaw = angDamp(this.yaw, ang, 6, dt); const hit = w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.walkT += sp * dt * 5; return hit; };
    if (this.st === 'idle') {
      this.wait -= dt;
      if (this.wait < 0) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.5; this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d; this.wait = 2 + Math.random() * 2.5; }
      if (Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4) go(Math.atan2(this.tx - this.x, this.tz - this.z), 1.2);
      if (this.pd < 8.5 && !p.busy && Math.abs(p.y - this.y) < 2.2) { this.st = 'chase'; this.t = 0; g.sfx('alert'); this.hop = 1; }
    } else if (this.st === 'chase') {
      go(this.pa, 2.9);
      if (this.pd > 14 || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < 4.2 && this.t > 0.5 && Math.abs(angDiff(this.yaw, this.pa)) < 0.5) { this.st = 'wind'; this.t = 0; g.sfx('windup'); g.fx.add('spark', { x: this.x + Math.sin(this.yaw) * 0.6 * this.sc, y: this.y + 0.62 * this.sc, z: this.z + Math.cos(this.yaw) * 0.6 * this.sc, size: 0.75, life: 0.28, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'wind') {
      this.yaw = angDamp(this.yaw, this.pa, 5, dt);
      if (this.t > 0.55) { this.st = 'charge'; this.t = 0; this.cyaw = this.yaw; g.sfx('charge'); }
    } else if (this.st === 'charge') {
      const hit = w.move(this, Math.sin(this.cyaw) * 9.5 * dt, Math.cos(this.cyaw) * 9.5 * dt, this.r, { noDrop: true, noWater: true }); this.walkT += dt * 30;
      if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.5, size: 0.16, grow: 1.4, life: 0.35, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.pd < this.r + p.r + 0.25 && Math.abs(p.y - this.y) < 1) {
        const res = p.hurt(g, 1, this.x, this.z);
        if (res === 'block') { this.stun = 1.7; this.kx = -Math.sin(this.cyaw) * 6; this.kz = -Math.cos(this.cyaw) * 6; this.st = 'rest'; this.t = 0; } else if (res) { this.st = 'rest'; this.t = 0; }
      }
      if (hit || this.t > 0.6) { this.st = 'rest'; this.t = 0; }
    } else if (this.st === 'rest') { if (this.t > 0.8) { this.st = 'chase'; this.t = 0; } }
    this.hop = damp(this.hop || 0, 0, 6, dt);
    if (this.st !== 'charge' && this.pd < this.r + p.r && Math.abs(p.y - this.y) < 0.8 && !p.busy) { const a = this.pa + PI; this.kx = Math.sin(a) * 2; this.kz = Math.cos(a) * 2; }
  }
  die(g) { super.die(g); const sc = this.sc; g.spawn(new Corpse(this, (g, c, k, ov) => drawWeevil(g, M4.trs(c.x, c.y + 0.3, c.z, c.yaw, -k * 9, 0, sc * (1 - smooth(0.55, 1, k))), { walk: g.time * 40, amp: 0.8, snout: 0.6, curl: 0.5 }, ov))); }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), st = this.st;
    const mv = dt > 0 ? Math.hypot(this.x - (this.px ?? this.x), this.z - (this.pz ?? this.z)) / dt : 0; this.px = this.x; this.pz = this.z; this.mvA = damp(this.mvA || 0, mv > 0.3 ? 1 : 0, 10, dt);
    const P = { walk: this.walkT, amp: this.mvA, rx: 0.04, rz: Math.sin(this.walkT) * 0.06 * this.mvA, yb: Math.abs(Math.sin(this.walkT)) * 0.04 * this.mvA, zb: 0, sy: 1, sz: 1, snout: 0.08 + Math.sin(T * 3.1 + this.home.x) * 0.14, snoutY: Math.sin(T * 1.7 + this.home.z) * 0.2, front: 0, shx: 0 };
    if (st === 'chase') { P.snout = -0.1 + Math.sin(this.walkT * 2) * 0.06; P.snoutY = 0; P.rx = 0.1; }
    else if (st === 'wind') { // anticipación: recula, se agacha, alza la trompa y escarba
      const k = smooth(0, 0.28, this.t), tr = smooth(0.2, 0.55, this.t);
      P.rx = -0.3 * k; P.zb = -0.2 * k; P.sy = 1 - 0.14 * k; P.sz = 1 - 0.06 * k; P.snout = -0.95 * k; P.snoutY = 0; P.walk = T * 30; P.amp = 0.55 * k; P.shx = Math.sin(T * 62) * 0.035 * tr; P.yb = 0;
    } else if (st === 'charge') { const k = smooth(0, 0.08, this.t); P.rx = 0.24; P.sz = 1 + 0.22 * k; P.sy = 1 - 0.1 * k; P.snout = -0.62; P.snoutY = 0; P.amp = 1; P.zb = 0.08; }
    else if (st === 'rest') { P.rx = 0.14; P.sy = 1 + Math.sin(T * 17) * 0.035; P.snout = 0.4 + Math.sin(T * 17) * 0.05; P.snoutY = 0; P.amp = 0; P.yb = -0.03; }
    if (this.stun > 0) { P.rz = Math.sin(T * 7) * 0.16; P.rx = 0.16; P.snout = 0.55; P.snoutY = Math.sin(T * 7) * 0.3; P.amp = 0.25; P.walk = T * 6; }
    const ar = Math.sin(PI * (this.air || 0)); P.yb += ar * 0.3; P.rx -= ar * 0.45; P.curl = ar * 0.35;
    const hop = (this.hop || 0); P.yb += hop * 0.5 * Math.abs(Math.sin(this.t * 10)); P.snout -= hop * 0.6; P.sy *= 1 + q; P.sz *= 1 - q * 0.5;
    const ov = this.ov() || (this.small ? { tint: [1.15, 0.95, 0.8, 1] } : null);
    drawWeevil(g, M4.trs(this.x, this.y, this.z, this.yaw, 0, 0, s), P, ov);
    g.shadow(this.x, this.z, 0.6 * s); this.stars(g);
  }
}

export class Wasp extends Enemy {
  constructor(s) { super(s); this.hp = 2; this.r = 0.5; this.fly = true; this.alt = 1.7; this.y = s.y + this.alt; this.gy = s.y; this.orb = Math.random() * TAU; this.dir = Math.random() < 0.5 ? 1 : -1; this.cool = 1.5 + Math.random() * 2; this.hitY = 0; this.top = 0.5; }
  hurtReact() { this.st = 'idle'; this.cool = 1.8; }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player; const ground = Math.max(w.hAt(this.x, this.z), w.waterAt(this.x, this.z));
    if (ground < 50) this.gy = damp(this.gy, ground, 4, dt);
    if (this.stun > 0) { this.y = damp(this.y, this.gy + 0.5, 4, dt); return; }
    if (this.stag > 0) return;
    const active = this.pd < 11 && !p.busy;
    if (this.st === 'idle') {
      this.orb += dt * 1.1 * this.dir; let tx, tz;
      if (active) { tx = p.x + Math.cos(this.orb) * 3.6; tz = p.z + Math.sin(this.orb) * 3.6; this.cool -= dt; } else { tx = this.home.x + Math.cos(this.orb) * 2; tz = this.home.z + Math.sin(this.orb) * 2; }
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(4.2, d * 3);
      w.move(this, dx / d * sp * dt, dz / d * sp * dt, 0.3, { step: 3 });
      this.yaw = angDamp(this.yaw, active ? this.pa : Math.atan2(dx, dz), 6, dt);
      this.y = damp(this.y, this.gy + this.alt + Math.sin(g.time * 4 + this.orb) * 0.2, 4, dt);
      if (active && this.cool < 0) { this.st = 'aim'; this.t = 0; g.sfx('buzz'); g.fx.add('spark', { x: this.x, y: this.y + 0.25, z: this.z, size: 0.75, life: 0.28, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'aim') {
      this.yaw = angDamp(this.yaw, this.pa, 10, dt); this.y = damp(this.y, this.gy + this.alt + 0.9, 6, dt);
      if (this.t > 0.6) { this.st = 'dive'; this.t = 0; const dx = p.x - this.x, dz = p.z - this.z, dy = p.y + 0.5 - this.y, d = Math.hypot(dx, dy, dz) || 1; this.dvx = dx / d * 12; this.dvy = dy / d * 12; this.dvz = dz / d * 12; g.sfx('dive'); }
    } else if (this.st === 'dive') {
      w.move(this, this.dvx * dt, this.dvz * dt, 0.3, { step: 3 }); this.y += this.dvy * dt; if (this.y < ground + 0.35) { this.y = ground + 0.35; this.dvy = 0; }
      if (this.pd < 0.8 && Math.abs(p.y + 0.5 - this.y) < 0.8) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') { this.stun = 1.5; this.kx = -this.dvx * 0.4; this.kz = -this.dvz * 0.4; this.st = 'idle'; this.cool = 2; } }
      if (this.t > 0.75) { this.st = 'idle'; this.cool = 2 + Math.random() * 1.5; }
    }
  }
  die(g) { super.die(g); g.spawn(new Corpse(this, (g, c, k, ov) => drawWasp(g, M4.trs(c.x, c.y, c.z, c.yaw + k * 14, 0.6, k * 5, 1.25 * (1 - smooth(0.6, 1, k))), { curl: 0.4, limp: true, legs: 0.5 }, ov), { vy: 4, grav: 18, d: 0.55 })); }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), st = this.st, sc = 1.25;
    // se inclina hacia donde se mueve y las patas llegan tarde
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), vx = dt > 0 ? (this.x - (this.px ?? this.x)) / dt : 0, vz = dt > 0 ? (this.z - (this.pz ?? this.z)) / dt : 0; this.px = this.x; this.pz = this.z;
    this.bk = damp(this.bk || 0, clamp(-(vx * cs - vz * sn) * 0.09, -0.5, 0.5), 8, dt); this.fw = damp(this.fw || 0, clamp((vx * sn + vz * cs) * 0.06, -0.3, 0.5), 8, dt);
    if (!this.lg) this.lg = new Spring(60, 6);
    let rx = 0.1 + this.fw, curl = -0.3 + Math.sin(T * 3 + this.orb) * 0.1, sh = 0, sy = 1, sz = 1, limp = false;
    if (st === 'aim') { const k = smooth(0, 0.25, this.t), tr = smooth(0.15, 0.6, this.t); rx = -0.6 * k; curl = -1.3 * k - 0.3; sh = Math.sin(T * 75) * 0.045 * tr; sy = 1 + 0.1 * k; sz = 1 - 0.08 * k; }
    else if (st === 'dive') { rx = 0.75; curl = -1.55; sz = 1.22; sy = 0.88; }
    if (this.stun > 0) { rx = 0.35; curl = 0.25; limp = true; this.bk = Math.sin(T * 6) * 0.3; }
    sy *= 1 + q; sz *= 1 - q * 0.5; const sx = 1 / Math.sqrt(sy * sz), legs = this.lg.step(-rx * 0.7 - this.fw, dt);
    drawWasp(g, M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, this.bk, sc * sx, sc * sy, sc * sz), { curl, legs, limp }, this.ov());
    g.shadow(this.x, this.z, 0.4, this.gy); this.stars(g);
  }
}

export class Gall extends Enemy {
  constructor(s) { super(s); this.hp = 3; this.r = 0.6; this.cool = 1.5 + Math.random(); this.swell = 0; this.hitY = 0.7; this.top = 1.3; this.yaw = 0; }
  onHit(g, dmg, fx, fz, kb, src) { const r = super.onHit(g, dmg, fx, fz, 0, src); this.kx = this.kz = 0; return r; }
  update(g, dt) {
    this.base(g, dt); const p = g.player;
    if (this.stun > 0) return;
    const active = this.pd < 12 && !p.busy && Math.abs(p.y - this.y) < 3 && !(g.world.waterAt(this.x, this.z) > this.y + 0.6);   // bajo el agua, duerme
    if (active) this.yaw = angDamp(this.yaw, this.pa, 5, dt);
    this.cool -= active ? dt : 0;
    if (this.cool < 0.5 && active) this.swell = damp(this.swell, 1, 8, dt); else this.swell = damp(this.swell, 0, 10, dt);
    if (this.cool < 0) {
      this.cool = 2.5; this.swell = -0.4; g.sfx('spit');
      const sx = this.x + Math.sin(this.yaw) * 0.6, sz = this.z + Math.cos(this.yaw) * 0.6, sy = this.y + 0.75, dx = p.x - sx, dz = p.z - sz, dy = p.y + 0.5 - sy, d = Math.hypot(dx, dy, dz) || 1;
      g.spawn(new Spit(sx, sy, sz, dx / d * 7.5, dy / d * 7.5, dz / d * 7.5, this));
    }
  }
  die(g) { super.die(g); g.spawn(new Corpse(this, (g, c, k, ov) => { const G = g.G.gall, m = M4.trs(c.x, this.y, c.z, c.yaw, 0, Math.sin(k * 30) * 0.2 * (1 - k), 1.15 * (1 + 0.35 * Math.sin(k * PI)), 1.15 * (1 - k * 0.9), 1.15 * (1 + 0.35 * Math.sin(k * PI))); g.r.draw(G.main, g.mats.gall, m, ov); g.r.draw(G.dark, g.mats.plainLit, m, ov); }, { vy: 0, grav: 0, d: 0.4 })); }
  draw(g) {
    const G = g.G.gall, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), s = 1.15, sw = Math.max(0, this.swell);
    if (!this.kick) { this.kick = new Spring(150, 7); this.wob = new Spring(90, 5); this.psw = 0; this.mp = 0; }
    if (this.swell < -0.2 && this.psw > 0.4) { this.kick.v += 9; this.mp = 1; } this.psw = this.swell;   // el escupitajo: latigazo hacia delante
    if (this.flash > 0.9) this.wob.v += (Math.random() < 0.5 ? -1 : 1) * 1.2;
    this.mp = damp(this.mp, 0, 7, dt);
    const k = sw * 0.2, rx = -0.32 * sw + clamp(this.kick.step(0, dt), -0.6, 0.6), rz = Math.sin(T * 2) * 0.04 + clamp(this.wob.step(0, dt), -0.5, 0.5), sh = sw > 0.75 ? Math.sin(T * 70) * 0.02 : 0;
    const br = Math.sin(T * 3) * 0.02, sy = (1 - k * 0.5 + br) * (1 + q), sxz = (1 + k) * (1 - q * 0.4);
    const m = M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, rz, s * sxz, s * sy, s * sxz), ov = this.ov();
    g.r.draw(G.main, g.mats.gall, m, ov); g.r.draw(G.dark, g.mats.plainLit, m, ov); g.r.draw(G.face, g.mats.plain, m, ov);
    const ms = 0.75 + 0.55 * sw + this.mp * 0.7; g.r.draw(G.lips, g.mats.plainLit, M4.mul(m, M4.trs(0, 0.56, 0.4, 0, 0.12, 0, ms, ms, 1 + sw * 0.8)), ov);
    g.shadow(this.x, this.z, 0.65); this.stars(g);
  }
}

export class Boss extends Enemy {
  constructor(s) { super(s); this.hp = this.maxHp = 16; this.r = 1.7; this.sc = 3.3; this.st = 'sleep'; this.yaw = 0; this.boss = true; this.hitY = 1.2; this.top = 3; this.walkT = 0; this.dealt = 0; this.spawned = 0; this.name = 'La Gran Balanina'; }
  get phase2() { return this.hp <= this.maxHp / 2; }
  wake(g) { this.st = 'roar'; this.t = 0; g.sfx('roar'); g.cam.shake = 0.4; }
  onHit(g, dmg, fx, fz, kb, src) {
    if (this.st === 'sleep' || this.st === 'dying') return false;
    const from = Math.atan2(fx - this.x, fz - this.z), behind = Math.abs(angDiff(this.yaw, from)) > 2.0, open = this.st === 'stuck' || this.stun > 0;
    if (!open && !behind) {
      g.sfx('clink'); g.fx.burst('spark', lerp(this.x, fx, 0.6), this.y + 1, lerp(this.z, fz, 0.6), 6, { speed: 3, up: 2, col: [1, 0.95, 0.7], size: 0.16, life: 0.25, grav: 5 });
      if (src === 'samara') return true; g.player.vx = Math.sin(from) * 5; g.player.vz = Math.cos(from) * 5; return true;
    }
    if (src === 'samara') dmg = 0.5;
    this.hp -= dmg; this.flash = 1; this.dealt += dmg; g.sfx('bosshit'); g.hitstop(0.07); g.cam.shake = Math.max(g.cam.shake, 0.15);
    g.fx.burst('spark', lerp(this.x, fx, 0.5), this.y + 1.2, lerp(this.z, fz, 0.5), 12, { speed: 5, up: 3, col: [[1, 0.8, 0.3], [1, 1, 0.8]], size: 0.24, life: 0.35, grav: 4 });
    if (this.hp <= 0) { this.st = 'dying'; this.t = 0; this.hittable = false; g.event('bossDying', this); }
    else if (this.dealt >= 5 && this.st === 'stuck') { this.st = 'roar'; this.t = 0; g.sfx('roar'); g.cam.shake = 0.35; }
    return true;
  }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, P2 = this.phase2;
    if (this.st === 'sleep') return;
    if (this.st === 'dying') { if (Math.random() < dt * 25) g.fx.burst('spark', this.x + (Math.random() - 0.5) * 3, this.y + Math.random() * 2.5, this.z + (Math.random() - 0.5) * 3, 3, { speed: 3, up: 2, col: [[1, 0.8, 0.3], [1, 1, 1]], size: 0.3, life: 0.4 }); return; }
    if (this.st === 'stalk') {
      this.yaw = angDamp(this.yaw, this.pa, 2.6, dt); this.walkT += dt * 6;
      if (this.pd > 4) w.move(this, Math.sin(this.yaw) * 1.7 * dt, Math.cos(this.yaw) * 1.7 * dt, this.r, {});
      if (this.t > (P2 ? 1.1 : 1.8) && !p.busy) { this.st = 'wind'; this.t = 0; g.sfx('bosswind'); }
    } else if (this.st === 'wind') {
      if (this.t < 0.65) this.yaw = angDamp(this.yaw, this.pa, 7, dt);
      w.move(this, -Math.sin(this.yaw) * 1.2 * dt, -Math.cos(this.yaw) * 1.2 * dt, this.r, {});
      if (this.t > (P2 ? 0.75 : 0.95)) { this.st = 'charge'; this.t = 0; g.sfx('bosscharge'); }
    } else if (this.st === 'charge') {
      const sp = P2 ? 17 : 13.5, ox = this.x, oz = this.z;
      w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, {}); this.walkT += dt * 40;
      const moved = Math.hypot(this.x - ox, this.z - oz);
      g.cam.shake = Math.max(g.cam.shake, 0.06);
      if (Math.random() < dt * 60) g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * 2, y: this.y + 0.2, z: this.z + (Math.random() - 0.5) * 2, vy: 1, size: 0.35, grow: 1.5, life: 0.5, r: 0.5, g: 0.38, b: 0.25, a: 0.6 });
      if (this.pd < this.r + p.r + 0.3) { const res = p.hurt(g, 2, this.x, this.z); if (res === 'block') { p.vx += Math.sin(this.yaw) * 9; p.vz += Math.cos(this.yaw) * 9; } }
      if (moved < sp * dt * 0.35 && this.t > 0.1) {
        this.st = 'stuck'; this.t = 0; this.dealt = 0; g.sfx('crash'); g.cam.shake = 0.55; g.hitstop(0.08);
        const fx = this.x + Math.sin(this.yaw) * 2.6, fz = this.z + Math.cos(this.yaw) * 2.6;
        g.fx.burst('soft', fx, this.y + 1, fz, 18, { speed: 4, up: 3, col: [[0.55, 0.4, 0.26], [0.75, 0.6, 0.4]], size: 0.4, life: 0.7, grav: 3, extra: { grow: 1.2 } });
        g.fx.burst('leaf', fx, this.y + 1.5, fz, 14, { speed: 5, up: 5, col: [[0.5, 0.35, 0.2], [0.7, 0.5, 0.25]], size: 0.13, life: 0.9 });
        const n = P2 ? 5 : 2; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, d = k === 0 ? 0 : 1.5 + Math.random() * 4; const dx = p.x + Math.cos(a) * d, dz = p.z + Math.sin(a) * d; if (w.hAt(dx, dz) < 3) g.spawn(new Debris(dx, dz, w.hAt(dx, dz), k * 0.28)); }
      } else if (this.t > 1.5) { this.st = 'stalk'; this.t = 0; }
    } else if (this.st === 'stuck') {
      if (this.t > (P2 ? 2.5 : 3.1)) { this.st = 'stalk'; this.t = 0; w.move(this, -Math.sin(this.yaw) * 1.5, -Math.cos(this.yaw) * 1.5, this.r, {}); g.sfx('gate'); }
    } else if (this.st === 'roar') {
      if (this.t > 0.35 && !this.roared) {
        this.roared = true; g.ring(this.x, this.y + 0.1, this.z, 9, [1, 0.8, 0.5]); g.cam.shake = 0.4;
        if (this.pd < 4.6) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') { p.vx += Math.sin(this.pa) * 8; p.vz += Math.cos(this.pa) * 8; } }
        const need = this.hp <= this.maxHp * 0.3 ? 2 : this.hp <= this.maxHp * 0.68 ? 1 : 0;
        if (this.spawned < need) { this.spawned = need; g.event('bossSpawn', this); }
      }
      if (this.t > 1.1) { this.st = 'stalk'; this.t = 0; this.roared = false; w.move(this, -Math.sin(this.yaw) * 1.2, -Math.cos(this.yaw) * 1.2, this.r, {}); }
    }
    if (this.st !== 'charge' && this.pd < this.r + p.r && !p.busy) { p.x += Math.sin(this.pa) * (this.r + p.r - this.pd); p.z += Math.cos(this.pa) * (this.r + p.r - this.pd); }
  }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt) * 0.5, st = this.st, t = this.t;
    const P = { walk: this.walkT, amp: 0, rx: 0, rz: 0, yb: 0, zb: 0, sy: 1, sz: 1, snout: 0, snoutY: 0, front: 0, shx: 0 };
    if (st === 'sleep') { P.sy = 0.9 + Math.sin(T * 1.2) * 0.035; P.rx = 0.14; P.snout = 0.5; P.yb = -0.06; P.curl = -0.25; }
    else if (st === 'stalk') { P.amp = 0.8; P.yb = Math.abs(Math.sin(this.walkT)) * 0.05; P.rz = Math.sin(this.walkT) * 0.05; P.snout = Math.sin(T * 2.4) * 0.18; P.snoutY = Math.sin(T * 1.3) * 0.25; P.rx = 0.05; }
    else if (st === 'wind') { const k = smooth(0, 0.35, t), tr = smooth(0.25, 0.8, t); P.rx = -0.32 * k; P.zb = -0.2 * k; P.sy = 1 - 0.14 * k; P.snout = -1.0 * k; P.walk = T * 26; P.amp = 0.6 * k; P.shx = Math.sin(T * 60) * 0.03 * tr; }
    else if (st === 'charge') { const k = smooth(0, 0.1, t); P.rx = 0.22; P.sz = 1 + 0.2 * k; P.sy = 1 - 0.1 * k; P.snout = -0.62; P.amp = 1; P.zb = 0.08; }
    else if (st === 'stuck') { const im = Math.exp(-t * 5); P.rx = 0.3 + 0.12 * im * Math.cos(t * 26); P.sz = 1 - 0.2 * im * Math.cos(t * 26); P.shx = Math.sin(T * 30) * 0.02 * (1 + this.flash); P.rz = Math.sin(T * 9) * 0.07; P.walk = -T * 22; P.amp = 0.7; P.snout = -0.55; }
    else if (st === 'roar') { const k = Math.sin(clamp(t / 1.1, 0, 1) * PI); P.rx = -0.55 * k; P.front = 1.0 * k; P.snout = -1.1 * k + Math.sin(T * 45) * 0.08 * k; P.sy = 1 + 0.08 * Math.sin(T * 40) * k; P.yb = 0.1 * k; }
    else if (st === 'dying') { const k = smooth(0.8, 2.2, t); P.rz = k * 1.5; P.shx = Math.sin(T * 60) * 0.03 * (1 - k); P.sy = 1 - 0.3 * smooth(2.2, 3, t); P.walk = T * 30 * (1 - k); P.amp = 0.8 * (1 - smooth(2, 2.8, t)); P.snout = 0.6 * k; P.curl = 0.5 * k; }
    P.sy *= 1 + q; P.sz *= 1 - q * 0.5;
    const Rm = M4.trs(this.x, this.y, this.z, this.yaw, 0, 0, s);
    const ov = this.flash > 0 ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 } : { tint: this.phase2 ? [1.25, 0.72, 0.6, 1] : [0.85, 0.78, 0.9, 1] };
    drawWeevil(g, Rm, P, ov);
    // la gota de resina de la espalda: su punto blando
    const open = st === 'stuck' || this.stun > 0, pulse = open ? 1 + Math.sin(T * 12) * 0.12 : 1;
    const Bm = M4.mul(Rm, M4.mul(M4.trs(P.shx, 0.3 + P.yb, P.zb, 0, P.rx, P.rz), M4.trs(0, -0.3, 0)));
    g.r.draw(g.G.drop.heart, g.mats.gold, M4.mul(Bm, M4.trs(0, 0.66, -0.34, 0, -0.95, 0, 0.58 * pulse)), open ? { tint: [1.5, 1.3, 0.9, 1] } : { tint: [0.9, 0.6, 0.4, 1] });
    g.shadow(this.x, this.z, 2.2); this.stars(g);
  }
}

// ---------------------------------------------------------------- el bicho bola: coraza que la hoja no corta
// Hay que volcarlo: sombrero a tiempo, embestida rodando, caída con la hoja o vendaval.
const BUG = [0.3, 0.34, 0.43], BUG2 = [0.5, 0.56, 0.66], BELLY = [0.78, 0.72, 0.62];
const bugBody = () => {
  const mb = new MB().lathe([[0.001, 0], [0.4, 0.0], [0.47, 0.1], [0.42, 0.3], [0.28, 0.44], [0.001, 0.5]], 10, { warp: (x, y, z) => [x, y, z * 1.55], color: (x, y, z, t, a, nx, ny) => { if (ny < -0.5) return [BELLY[0], BELLY[1], BELLY[2], 1]; const b = (Math.floor((z * 1.55 + 2) * 4.2) % 2) ? BUG : BUG2, k = 0.62 + 0.45 * ny; return [b[0] * k, b[1] * k, b[2] * k, 1]; } });
  mb.add(new MB().lathe(sph(0.17, 0.14, 4), 7, { color: () => [0.16, 0.17, 0.22, 1] }), M4.trs(0, 0.16, 0.68));
  for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.05, 0.055, 3), 5, { color: () => [0.98, 0.98, 0.9, 1] }), M4.trs(s * 0.09, 0.22, 0.8)); mb.add(new MB().lathe(sph(0.024, 0.03, 3), 5, { color: () => [0.04, 0.04, 0.05, 1] }), M4.trs(s * 0.09, 0.225, 0.84)); tube(mb, [[s * 0.06, 0.26, 0.74], [s * 0.16, 0.4, 0.9], [s * 0.24, 0.36, 1.06]], 0.016, 4, { color: () => [0.12, 0.12, 0.16, 1] }); }
  return mb;
};
const bugLegs = (ph) => () => { const mb = new MB(); for (let k = 0; k < 7; k++) if (k % 2 === ph) for (const s of [-1, 1]) tube(mb, [[s * 0.3, 0.1, -0.5 + k * 0.17], [s * 0.5, 0.07, -0.5 + k * 0.17], [s * 0.56, 0, -0.5 + k * 0.17]], 0.022, 4, { color: () => [0.2, 0.2, 0.26, 1] }); return mb; };
const bugBall = () => new MB().lathe(sph(0.5, 0.5, 8), 10, { color: (x, y, z, t, a, nx, ny) => { const b = (Math.floor(t * 9) % 2) ? BUG : BUG2, k = 0.7 + 0.3 * nx; return [b[0] * k, b[1] * k, b[2] * k, 1]; } });
export class Pillbug extends Enemy {
  constructor(s, g, big = false) {
    super(s); this.big = big; this.sc = big ? 2.3 : 1; this.hp = this.maxHp = big ? 12 : 3; this.r = 0.52 * this.sc; this.top = 0.75 * this.sc; this.hitY = 0.35 * this.sc; this.flip = 0; this.wait = 1 + Math.random() * 2;
    this.tx = this.x; this.tz = this.z; this.rollA = 0; this.walkT = 0; this.curl = 0; this.bn = 0; if (big) { this.boss = true; this.name = 'El Gran Bicho Bola'; this.st = 'sleep'; }
  }
  onParry(g) { this.toFlip(g); }
  toFlip(g) { this.flip = this.big ? 3.6 : 3.2; this.stun = this.flip; this.st = 'flip'; this.t = 0; this.jump = 1; g.sfx('bonk'); g.fx.burst('spark', this.x, this.y + this.top, this.z, 8, { speed: 3, up: 3, col: [1, 0.95, 0.6], size: 0.18, life: 0.4, grav: 5 }); }
  onHit(g, dmg, fx, fz, kb, src) {
    if (this.st === 'sleep') return false;
    if (this.flip > 0) return super.onHit(g, dmg, fx, fz, kb, src);
    const a = Math.atan2(this.x - fx, this.z - fz);
    if (src === 'ram' || src === 'shock' || dmg >= 3) { this.toFlip(g); this.kx = Math.sin(a) * 5; this.kz = Math.cos(a) * 5; g.hitstop(0.06); g.cam.shake = Math.max(g.cam.shake, 0.2); return true; }
    // la hoja resbala
    g.sfx('clink'); this.clang = 1; this.kx = Math.sin(a) * 1.5; this.kz = Math.cos(a) * 1.5; g.fx.burst('spark', this.x - Math.sin(a) * this.r, this.y + this.hitY, this.z - Math.cos(a) * this.r, 6, { speed: 3, up: 2, col: [0.8, 0.9, 1], size: 0.14, life: 0.25, grav: 4 });
    if (src !== 'samara') { const p = g.player; p.vx -= Math.sin(p.yaw) * 6; p.vz -= Math.cos(p.yaw) * 6; g.cam.shake = Math.max(g.cam.shake, 0.1); if (!g.save.flags.bugHint) { g.save.flags.bugHint = 1; g.ui.toast = { t: 0, w: 620, items: [['L', 'Sombrero, justo a tiempo'], ['K', 'Embestir rodando']] }; } }
    return true;
  }
  die(g) { super.die(g); if (this.big) g.event('bigDead', this); const sc = this.sc; g.spawn(new Corpse(this, (g, c, k, ov) => g.r.draw(kit(g, 'bugBall', bugBall), g.mats.plain, M4.trs(c.x, c.y + 0.4 * sc, c.z, c.yaw, k * 14, 0, sc * (1 - smooth(0.5, 1, k))), ov))); }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, big = this.big; this.y = damp(this.y, w.hAt(this.x, this.z), 14, dt);
    this.clang = Math.max(0, (this.clang || 0) - dt * 4); this.jump = Math.max(0, (this.jump || 0) - dt * 2.2); this.curl = damp(this.curl, this.st === 'curl' || this.st === 'roll' ? 1 : 0, 16, dt);
    if (this.st === 'sleep') return;
    if (this.flip > 0) { this.flip -= dt; this.stun = Math.max(this.stun, this.flip); if (this.flip <= 0) { this.st = 'rest'; this.t = 0; this.stun = 0; this.jump = 0.6; } return; }
    if (this.stag > 0) return;
    const go = (ang, sp) => { this.yaw = angDamp(this.yaw, ang, 5, dt); const hit = w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.walkT += sp * dt * 7; return hit; };
    if (this.st === 'idle') {
      this.wait -= dt; if (this.wait < 0) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.5; this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d; this.wait = 2 + Math.random() * 3; }
      if (Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4) go(Math.atan2(this.tx - this.x, this.tz - this.z), 1);
      if (this.pd < (big ? 30 : 9) && !p.busy && Math.abs(p.y - this.y) < 2.4) { this.st = 'chase'; this.t = 0; g.sfx('alert'); }
    } else if (this.st === 'chase') {
      go(this.pa, big ? 2.6 : 2.2);
      if (this.pd > (big ? 40 : 15) || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < (big ? 13 : 7) && this.t > (big ? 1.1 : 0.6) && Math.abs(angDiff(this.yaw, this.pa)) < 0.5) { this.st = 'curl'; this.t = 0; g.sfx('windup'); g.fx.add('spark', { x: this.x, y: this.y + this.top + 0.2, z: this.z, size: 0.8 * this.sc, life: 0.3, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'curl') {
      this.yaw = angDamp(this.yaw, this.pa, 6, dt); this.rollA -= dt * 9 * smooth(0.2, 0.6, this.t);
      if (this.t > (big ? 0.8 : 0.6)) { this.st = 'roll'; this.t = 0; this.cyaw = this.yaw; this.bn = 0; g.sfx('charge'); }
    } else if (this.st === 'roll') {
      const sp = big ? 12 : 10, hit = w.move(this, Math.sin(this.cyaw) * sp * dt, Math.cos(this.cyaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.rollA += sp * dt / (0.5 * this.sc); this.yaw = this.cyaw;
      if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.5, size: 0.18 * this.sc, grow: 1.4, life: 0.4, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.pd < this.r + p.r + 0.25 && Math.abs(p.y - this.y) < 1.2 * this.sc) {
        const res = p.hurt(g, big ? 2 : 1, this.x, this.z);
        if (this.flip <= 0 && res) { this.st = 'rest'; this.t = 0; if (res === 'block') { this.kx = -Math.sin(this.cyaw) * 6; this.kz = -Math.cos(this.cyaw) * 6; p.vx += Math.sin(this.cyaw) * (big ? 9 : 4); p.vz += Math.cos(this.cyaw) * (big ? 9 : 4); } }
      }
      if (this.st === 'roll' && hit) {
        g.sfx('bonk'); g.cam.shake = Math.max(g.cam.shake, big ? 0.35 : 0.12); g.fx.burst('soft', this.x, this.y + 0.3, this.z, 8, { speed: 3, up: 2, col: [0.8, 0.75, 0.6], size: 0.3 * this.sc, life: 0.5, grav: 0, drag: 3 });
        if (this.bn++ < (big ? 2 : 0)) { this.cyaw = this.pa; this.t = 0; } else { this.st = 'rest'; this.t = 0; this.dizzy = 1; if (big) { this.stun = 1.2; g.input.rumble(0.8, 200); } }
      } else if (this.st === 'roll' && this.t > (big ? 2.2 : 1.2)) { this.st = 'rest'; this.t = 0; }
    } else if (this.st === 'rest') { if (this.t > (big ? 1.3 : 0.9)) { this.st = 'chase'; this.t = 0; } }
    if (this.st !== 'roll' && this.pd < this.r + p.r && Math.abs(p.y - this.y) < 0.8 && !p.busy && !big) { const a = this.pa + PI; this.kx = Math.sin(a) * 2; this.kz = Math.cos(a) * 2; }
  }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov(), c = this.curl, m = g.mats.plain;
    if (c > 0.5) { const tr = this.st === 'curl' ? Math.sin(T * 60) * 0.03 * smooth(0.2, 0.6, this.t) : 0; g.r.draw(kit(g, 'bugBall', bugBall), m, M4.trs(this.x + tr, this.y + 0.5 * s * c, this.z, this.yaw, this.rollA, 0, s * (0.6 + 0.4 * c) * (1 + q)), ov); }
    else {
      const fl = this.flip > 0 ? smooth(0, 0.25, this.t) : 0, rock = fl * Math.sin(T * 9) * 0.18, hop = Math.sin(this.jump * PI) * 0.7 * s, sl = this.st === 'sleep' ? 0.86 + Math.sin(T * 1.6) * 0.03 : 1;
      const M = M4.trs(this.x, this.y + hop + fl * 0.46 * s, this.z, this.yaw, 0, fl * PI + rock, s * (1 - c * 0.4) * (1 + q), s * (1 - c * 0.4) * (1 - q * 0.6) * sl, s * (1 - c * 0.4) * (1 + q));
      g.r.draw(kit(g, 'bugBody', bugBody), m, M, ov);
      const w = fl ? T * 26 : this.walkT, amp = fl ? 0.09 : 0.05;
      g.r.draw(kit(g, 'bugLegsA', bugLegs(0)), m, M4.mul(M, M4.trs(0, 0, Math.sin(w) * amp)), ov); g.r.draw(kit(g, 'bugLegsB', bugLegs(1)), m, M4.mul(M, M4.trs(0, 0, -Math.sin(w) * amp)), ov);
    }
    g.shadow(this.x, this.z, 0.75 * s);
  }
}

// ---------------------------------------------------------------- la araña colgante: fuera del alcance de la hoja
// La sámara le corta el hilo; si no, hay que esperar a que baje a morder.
const spiderBody = () => {
  const mb = new MB().lathe(sph(0.36, 0.32, 6), 9, { cy: 0, color: (x, y, z, t, a, nx, ny) => { const mark = Math.abs(x) < 0.09 && z < 0 && ny > 0.2; const k = 0.6 + 0.4 * ny; return mark ? [0.95 * k, 0.75 * k, 0.3 * k, 1] : [0.26 * k, 0.16 * k, 0.3 * k, 1]; } });
  mb.add(new MB().lathe(sph(0.2, 0.17, 4), 7, { color: (x, y, z, t, a, nx, ny) => { const k = 0.6 + 0.4 * ny; return [0.2 * k, 0.13 * k, 0.24 * k, 1]; } }), M4.trs(0, -0.05, 0.42));
  for (const s of [-1, 1]) for (const [ex, ey, er] of [[0.07, 0.02, 0.045], [0.15, -0.02, 0.03]]) mb.add(new MB().lathe(sph(er, er, 3), 5, { color: () => [0.95, 0.3, 0.25, 1] }), M4.trs(s * ex, ey, 0.58));
  return mb;
};
const spiderLegs = (ph) => () => { const mb = new MB(); for (let k = 0; k < 4; k++) if (k % 2 === ph) for (const s of [-1, 1]) { const a = (k - 1.5) * 0.5; tube(mb, [[s * 0.2, 0, 0.3 + Math.sin(a) * 0.1], [s * 0.62 * Math.cos(a), 0.26, 0.3 + Math.sin(a) * 0.6], [s * 0.88 * Math.cos(a), -0.34, 0.3 + Math.sin(a) * 0.9]], 0.026, 4, { color: () => [0.14, 0.1, 0.18, 1] }); } return mb; };
export class Spider extends Enemy {
  constructor(s) { super(s); this.hp = 2; this.r = 0.55; this.fly = true; this.gy = s.y; this.hang = 2.9; this.y = s.y + this.hang; this.hitY = 0; this.top = 0.5; this.st = 'hang'; this.thread = 1; this.sway = Math.random() * 6; }
  onHit(g, dmg, fx, fz, kb, src) {
    if (src === 'samara' && this.thread && this.st !== 'low') { this.thread = 0; this.st = 'fall'; this.t = 0; this.vy = 0; g.sfx('cut'); g.fx.burst('soft', this.x, this.y + 1, this.z, 6, { speed: 1, up: 1, col: [1, 1, 1], size: 0.1, life: 0.5 }); this.flash = 1; return true; }
    return super.onHit(g, dmg, fx, fz, 2, src);
  }
  die(g) { super.die(g); g.spawn(new Corpse(this, (g, c, k, ov) => g.r.draw(kit(g, 'spider', spiderBody), g.mats.plain, M4.trs(c.x, c.y, c.z, c.yaw, k * 8, 0, 1 - smooth(0.5, 1, k)), ov))); }
  update(g, dt) {
    this.base(g, dt); const p = g.player, w = g.world, top = this.gy + this.hang;
    if (this.st === 'fall') { this.vy -= 26 * dt; this.y += this.vy * dt; if (this.y <= this.gy + 0.3) { this.y = this.gy + 0.3; this.st = 'back'; this.t = 0; this.stun = 3; g.sfx('land'); g.fx.burst('soft', this.x, this.gy + 0.1, this.z, 6, { speed: 2, up: 0.6, col: [0.85, 0.85, 0.7], size: 0.16, life: 0.4, grav: 0 }); } return; }
    if (this.st === 'back') { if (this.t > 3) { this.st = 'climb'; this.t = 0; this.thread = 1; } return; }
    if (this.stag > 0) return;
    if (this.st === 'hang') {
      this.y = damp(this.y, top + Math.sin(g.time * 1.7 + this.sway) * 0.15, 4, dt);
      if (this.pd < 7 && !p.busy) { const d = Math.min(1, 2.4 * dt / (this.pd || 1)); const nx = this.x + (p.x - this.x) * d, nz = this.z + (p.z - this.z) * d; if (Math.hypot(nx - this.home.x, nz - this.home.z) < 6 && !w.isWall(nx, nz) && w.hAt(nx, nz) < this.gy + 1) { this.x = nx; this.z = nz; } this.yaw = angDamp(this.yaw, this.pa, 5, dt); }
      if (this.pd < 1.1 && this.t > 1.2 && Math.abs(p.y - this.gy) < 1.5) { this.st = 'warn'; this.t = 0; g.sfx('windup'); g.fx.add('spark', { x: this.x, y: this.y - 0.4, z: this.z, size: 0.7, life: 0.3, r: 1, g: 0.4, b: 0.3, spin: 7 }); }
    } else if (this.st === 'warn') { if (this.t > 0.5) { this.st = 'drop'; this.t = 0; g.sfx('dive'); } }
    else if (this.st === 'drop') {
      this.y = Math.max(this.gy + 0.35, this.y - 15 * dt);
      if (this.y <= this.gy + 0.36) { this.st = 'low'; this.t = 0; g.sfx('land'); if (this.pd < 1.15 && Math.abs(p.y - this.gy) < 1.2) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') this.stun = 1.4; } }
    } else if (this.st === 'low') { if (this.t > 1.3) { this.st = 'climb'; this.t = 0; } }
    else if (this.st === 'climb') { this.y = Math.min(top, this.y + 3.2 * dt); if (this.y >= top) { this.st = 'hang'; this.t = 0; } }
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov(), m = g.mats.plain, back = this.st === 'back' || this.st === 'fall';
    const tr = this.st === 'warn' ? Math.sin(T * 60) * 0.05 : 0, sw = this.st === 'hang' ? Math.sin(T * 1.3 + this.sway) * 0.12 : 0, tuck = this.st === 'warn' ? 0.7 : 1;
    const M = M4.trs(this.x + tr, this.y, this.z, this.yaw, back ? PI : -0.35, sw, 1 + q, 1 - q * 0.6, 1 + q);
    g.r.draw(kit(g, 'spider', spiderBody), m, M, ov);
    const w = back ? T * 22 : this.st === 'climb' || this.st === 'low' ? T * 14 : T * 2.2, a = back ? 0.16 : 0.07;
    g.r.draw(kit(g, 'spLegsA', spiderLegs(0)), m, M4.mul(M, M4.trs(0, Math.sin(w) * a, 0, 0, 0, 0, tuck, 1, 1)), ov); g.r.draw(kit(g, 'spLegsB', spiderLegs(1)), m, M4.mul(M, M4.trs(0, -Math.sin(w) * a, 0, 0, 0, 0, tuck, 1, 1)), ov);
    if (this.thread && !back) g.r.draw(kit(g, 'thread', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0, 1, 0]], 0.012, 3, { color: () => [1, 1, 1, 1] }); return mb; }), m, M4.trs(this.x + tr, this.y + 0.25, this.z, 0, 0, 0, 1, 14, 1));
    g.shadow(this.x, this.z, 0.5 + 0.3 * clamp(1 - (this.y - this.gy) / 3, 0, 1), this.gy);
  }
}

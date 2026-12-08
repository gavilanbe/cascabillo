// Enemigos: el gorgojo que embiste, la avispilla que pica en picado, la agalla que escupe
// y la Gran Balanina, madre de gorgojos.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { Spit, Debris } from './entities.js';

const PI = Math.PI;

class Enemy {
  constructor(s) { Object.assign(this, { x: s.x, y: s.y, z: s.z, yaw: Math.random() * TAU, enemy: true, hittable: true, flash: 0, stun: 0, kx: 0, kz: 0, t: 0, st: 'idle', home: { x: s.x, z: s.z } }); }
  base(g, dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 5); this.stun = Math.max(0, this.stun - dt);
    if (this.kx || this.kz) { g.world.move(this, this.kx * dt, this.kz * dt, this.r * 0.8, { noDrop: !this.fly, noWater: !this.fly }); const d = Math.exp(-7 * dt); this.kx *= d; this.kz *= d; if (Math.abs(this.kx) + Math.abs(this.kz) < 0.1) this.kx = this.kz = 0; }
    const p = g.player; this.pd = Math.hypot(p.x - this.x, p.z - this.z); this.pa = Math.atan2(p.x - this.x, p.z - this.z);
  }
  onHit(g, dmg, fx, fz, kb, src) {
    this.hp -= dmg; this.flash = 1; const a = Math.atan2(this.x - fx, this.z - fz); this.kx = Math.sin(a) * kb; this.kz = Math.cos(a) * kb;
    if (src === 'samara') this.stun = Math.max(this.stun, 1.6);
    g.sfx('hit'); g.hitstop(src ? 0.03 : 0.06);
    g.fx.burst('spark', this.x, this.y + (this.hitY || 0.5), this.z, 7, { speed: 4, up: 2.5, col: [1, 0.95, 0.6], size: 0.2, life: 0.28, grav: 3 });
    if (this.hp <= 0) this.die(g); else this.hurtReact && this.hurtReact(g);
    return true;
  }
  die(g) {
    this.dead = true; g.sfx('poof');
    g.fx.burst('soft', this.x, this.y + 0.4, this.z, 12, { speed: 2.6, up: 2, col: [[0.75, 0.7, 0.6], [0.5, 0.42, 0.36]], size: 0.3, life: 0.55, grav: 0, drag: 3, extra: { grow: 1.4 } });
    g.fx.burst('leaf', this.x, this.y + 0.4, this.z, 6, { speed: 3, up: 4, col: [[0.4, 0.3, 0.22], [0.6, 0.5, 0.35]], size: 0.09, life: 0.8 });
    const q = Math.random(); g.loot(this.x, this.y + 0.4, this.z, q < 0.3 ? { heart: 1 } : { dew: 1 + Math.floor(Math.random() * 3) });
    g.event('kill', this);
  }
  ov() { return this.flash > 0 ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 } : this.stun > 0 ? { tint: [0.75, 0.85, 1.25, 1] } : null; }
  stars(g) { if (this.stun > 0) for (let k = 0; k < 3; k++) { const a = g.time * 5 + k * TAU / 3; g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x + Math.cos(a) * this.r * 0.8, this.y + (this.top || 0.9), this.z + Math.sin(a) * this.r * 0.8, 0, 0, 0, 0.14), { tint: [1, 0.95, 0.4, 0.9] }); } }
}

export class Weevil extends Enemy {
  constructor(s, g, small = false) { super(s); this.small = small; this.sc = small ? 0.72 : 1.15; this.hp = small ? 1 : 3; this.r = 0.5 * this.sc; this.top = 0.9 * this.sc; this.walkT = Math.random() * 9; this.wait = 1 + Math.random() * 2; this.tx = this.x; this.tz = this.z; }
  hurtReact() { if (this.st === 'wind' || this.st === 'charge') { this.st = 'rest'; this.t = 0; } }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player; this.y = damp(this.y, w.hAt(this.x, this.z), 14, dt);
    if (this.stun > 0) return;
    const go = (ang, sp) => { this.yaw = angDamp(this.yaw, ang, 6, dt); const hit = w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.walkT += sp * dt * 5; return hit; };
    if (this.st === 'idle') {
      this.wait -= dt;
      if (this.wait < 0) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.5; this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d; this.wait = 2 + Math.random() * 2.5; }
      if (Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4) go(Math.atan2(this.tx - this.x, this.tz - this.z), 1.2);
      if (this.pd < 8.5 && !p.busy && Math.abs(p.y - this.y) < 2.2) { this.st = 'chase'; this.t = 0; g.sfx('alert'); this.hop = 1; }
    } else if (this.st === 'chase') {
      go(this.pa, 2.9);
      if (this.pd > 14 || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < 4.2 && this.t > 0.5 && Math.abs(angDiff(this.yaw, this.pa)) < 0.5) { this.st = 'wind'; this.t = 0; g.sfx('windup'); }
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
  draw(g) {
    const W = g.G.weevil, s = this.sc; let rx = 0, yb = Math.abs(Math.sin(this.walkT)) * 0.05 + (this.hop || 0) * 0.5 * Math.abs(Math.sin(this.t * 10)), sh = 0;
    if (this.st === 'wind') { rx = -0.35 * smooth(0, 0.3, this.t); sh = Math.sin(this.t * 60) * 0.03; } else if (this.st === 'charge') rx = 0.3; else if (this.stun > 0) rx = 0.2;
    const m = M4.trs(this.x + sh, this.y + yb * s, this.z, this.yaw, rx, Math.sin(this.walkT) * 0.07, s), ov = this.ov() || (this.small ? { tint: [1.15, 0.95, 0.8, 1] } : null);
    g.r.draw(W.main, g.mats.weevil, m, ov); g.r.draw(W.dark, g.mats.plainLit, m, ov);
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
    const active = this.pd < 11 && !p.busy;
    if (this.st === 'idle') {
      this.orb += dt * 1.1 * this.dir; let tx, tz;
      if (active) { tx = p.x + Math.cos(this.orb) * 3.6; tz = p.z + Math.sin(this.orb) * 3.6; this.cool -= dt; } else { tx = this.home.x + Math.cos(this.orb) * 2; tz = this.home.z + Math.sin(this.orb) * 2; }
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(4.2, d * 3);
      w.move(this, dx / d * sp * dt, dz / d * sp * dt, 0.3, { step: 3 });
      this.yaw = angDamp(this.yaw, active ? this.pa : Math.atan2(dx, dz), 6, dt);
      this.y = damp(this.y, this.gy + this.alt + Math.sin(g.time * 4 + this.orb) * 0.2, 4, dt);
      if (active && this.cool < 0) { this.st = 'aim'; this.t = 0; g.sfx('buzz'); }
    } else if (this.st === 'aim') {
      this.yaw = angDamp(this.yaw, this.pa, 10, dt); this.y = damp(this.y, this.gy + this.alt + 0.9, 6, dt);
      if (this.t > 0.6) { this.st = 'dive'; this.t = 0; const dx = p.x - this.x, dz = p.z - this.z, dy = p.y + 0.5 - this.y, d = Math.hypot(dx, dy, dz) || 1; this.dvx = dx / d * 12; this.dvy = dy / d * 12; this.dvz = dz / d * 12; g.sfx('dive'); }
    } else if (this.st === 'dive') {
      w.move(this, this.dvx * dt, this.dvz * dt, 0.3, { step: 3 }); this.y += this.dvy * dt; if (this.y < ground + 0.35) { this.y = ground + 0.35; this.dvy = 0; }
      if (this.pd < 0.8 && Math.abs(p.y + 0.5 - this.y) < 0.8) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') { this.stun = 1.5; this.kx = -this.dvx * 0.4; this.kz = -this.dvz * 0.4; this.st = 'idle'; this.cool = 2; } }
      if (this.t > 0.75) { this.st = 'idle'; this.cool = 2 + Math.random() * 1.5; }
    }
  }
  draw(g) {
    const W = g.G.wasp, T = g.time, rx = this.st === 'dive' ? 0.5 : this.st === 'aim' ? -0.4 : 0.1, sh = this.st === 'aim' ? Math.sin(T * 70) * 0.04 : 0;
    const m = M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, 0, 1.25), ov = this.ov();
    g.r.draw(W.main, g.mats.wasp, m, ov); g.r.draw(W.dark, g.mats.plainLit, m, ov);
    const fl = this.stun > 0 ? 0.2 : Math.sin(T * 70) * 0.7;
    for (const s of [-1, 1]) g.r.draw(W.wing, g.mats.wing, M4.mul(m, M4.trs(s * 0.08, 0.14, 0.05, 0, 0, s * (0.3 + fl), s, 1, 1)));
    g.shadow(this.x, this.z, 0.4, this.gy); this.stars(g);
  }
}

export class Gall extends Enemy {
  constructor(s) { super(s); this.hp = 3; this.r = 0.6; this.cool = 1.5 + Math.random(); this.swell = 0; this.hitY = 0.7; this.top = 1.3; this.yaw = 0; }
  onHit(g, dmg, fx, fz, kb, src) { const r = super.onHit(g, dmg, fx, fz, 0, src); this.kx = this.kz = 0; return r; }
  update(g, dt) {
    this.base(g, dt); const p = g.player;
    if (this.stun > 0) return;
    const active = this.pd < 12 && !p.busy && Math.abs(p.y - this.y) < 3;
    if (active) this.yaw = angDamp(this.yaw, this.pa, 5, dt);
    this.cool -= active ? dt : 0;
    if (this.cool < 0.5 && active) this.swell = damp(this.swell, 1, 8, dt); else this.swell = damp(this.swell, 0, 10, dt);
    if (this.cool < 0) {
      this.cool = 2.5; this.swell = -0.4; g.sfx('spit');
      const sx = this.x + Math.sin(this.yaw) * 0.6, sz = this.z + Math.cos(this.yaw) * 0.6, sy = this.y + 0.75, dx = p.x - sx, dz = p.z - sz, dy = p.y + 0.5 - sy, d = Math.hypot(dx, dy, dz) || 1;
      g.spawn(new Spit(sx, sy, sz, dx / d * 7.5, dy / d * 7.5, dz / d * 7.5, this));
    }
  }
  draw(g) {
    const G = g.G.gall, s = 1.15, k = this.swell * 0.18, m = M4.trs(this.x, this.y, this.z, this.yaw, 0, Math.sin(g.time * 2) * 0.04, s * (1 + k), s * (1 - k * 0.6 + Math.sin(g.time * 3) * 0.02), s * (1 + k)), ov = this.ov();
    g.r.draw(G.main, g.mats.gall, m, ov); g.r.draw(G.dark, g.mats.plain, m, ov);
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
    const W = g.G.weevil, s = this.sc, T = g.time; let rx = 0, sh = 0, yb = Math.abs(Math.sin(this.walkT)) * 0.08, rz = Math.sin(this.walkT) * 0.04, sy = 1;
    if (this.st === 'sleep') { sy = 0.9 + Math.sin(T * 1.2) * 0.03; rx = 0.12; }
    else if (this.st === 'wind') { rx = -0.3 * smooth(0, 0.4, this.t); sh = Math.sin(T * 70) * 0.06; }
    else if (this.st === 'charge') rx = 0.22;
    else if (this.st === 'stuck') { rx = 0.3; sh = Math.sin(T * 30) * 0.05 * (1 + this.flash); rz = Math.sin(T * 9) * 0.06; }
    else if (this.st === 'roar') { rx = -0.5 * Math.sin(clamp(this.t / 1.1, 0, 1) * PI); sy = 1 + 0.1 * Math.sin(T * 40); }
    else if (this.st === 'dying') { rz = smooth(0.8, 2.2, this.t) * 1.5; sh = Math.sin(T * 60) * 0.08 * (1 - smooth(0.8, 2.2, this.t)); sy = 1 - 0.3 * smooth(2.2, 3, this.t); }
    const m = M4.trs(this.x + sh, this.y + yb, this.z, this.yaw, rx, rz, s, s * sy, s);
    const ov = this.flash > 0 ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 } : { tint: this.phase2 ? [1.25, 0.72, 0.6, 1] : [0.85, 0.78, 0.9, 1] };
    g.r.draw(W.main, g.mats.weevil, m, ov); g.r.draw(W.dark, g.mats.plainLit, m, ov);
    // la gota de resina de la espalda: su punto blando
    const open = this.st === 'stuck' || this.stun > 0, pulse = open ? 1 + Math.sin(T * 12) * 0.12 : 1;
    g.r.draw(g.G.drop.heart, g.mats.gold, M4.mul(m, M4.trs(0, 0.5, -0.42, 0, -1.1, 0, 0.62 * pulse)), open ? { tint: [1.5, 1.3, 0.9, 1] } : { tint: [0.9, 0.6, 0.4, 1] });
    g.shadow(this.x, this.z, 2.2); this.stars(g);
  }
}

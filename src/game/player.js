// Cascabillo: movimiento, combate con la hoja, rodar, cubrirse bajo el sombrero, nadar.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { HeroRig } from './chars.js';

const PI = Math.PI;
const ATK = [{ d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.52, h0: 0.1, h1: 0.36, range: 2.35, arc: 3.3, dmg: 2, kb: 9 }];

export class Player {
  constructor(g) {
    this.kind = 'player'; this.x = 0; this.y = 0; this.z = 0; this.yaw = PI; this.vx = 0; this.vz = 0; this.vy = 0; this.r = 0.36;
    this.state = 'idle'; this.t = 0; this.inv = 0; this.walk = 0; this.speed = 0; this.onGround = true; this.swim = false; this.combo = 0; this.queued = false; this.didHit = false;
    this.pose = null; this.frozen = false; this.blink = 0; this.lock = null; this.flash = 0; this.capOff = 0; this.hidden = false; this.holdItem = null; this.wet = 0; this.rollYaw = 0; this.guardT = 0; this.twist = 0; this.stepT = 0; this.rig = new HeroRig();
  }
  place(x, z, yaw, g) { this.x = x; this.z = z; this.yaw = yaw; this.y = g.world.hAt(x, z); this.vx = this.vz = this.vy = 0; this.state = 'idle'; this.t = 0; this.lock = null; this.swim = false; }
  get busy() { return this.frozen || this.state === 'dead'; }

  update(g, dt) {
    const w = g.world, inp = g.input, cam = g.cam, s = g.save;
    this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt * 4); this.t += dt;
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    const ground = w.hAt(this.x, this.z), wy = w.waterAt(this.x, this.z);
    const wasSwim = this.swim; this.swim = wy > ground + 0.3 && this.y < wy - 0.1;
    if (this.swim && !wasSwim) { g.sfx('splash'); g.fx.burst('soft', this.x, wy, this.z, 14, { speed: 2.4, up: 3.4, col: [0.8, 0.95, 1], size: 0.11, life: 0.5 }); g.ring(this.x, wy + 0.02, this.z, 1.6, [0.8, 1, 1]); }
    if (this.frozen) { this.bufA = this.bufR = 0; this.vx = this.vz = 0; this.speed = damp(this.speed, 0, 12, dt); this.settle(g, dt, ground, wy); return; }
    if (this.state === 'dead') { this.settle(g, dt, ground, wy); return; }

    // memoria de pulsaciones: lo que se pulsa un pelín antes de tiempo, cuenta
    this.bufA = Math.max(0, (this.bufA || 0) - dt); this.bufR = Math.max(0, (this.bufR || 0) - dt); this.comboT = Math.max(0, (this.comboT || 0) - dt);
    if (this.state !== 'idle') { if (inp.hit('attack')) this.bufA = 0.2; if (inp.hit('action')) this.bufR = 0.2; }
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -fz, rz = fx;
    let mx = rx * inp.x + fx * inp.y, mz = rz * inp.x + fz * inp.y; const mag = Math.min(1, Math.hypot(mx, mz));
    // fijar objetivo
    if (inp.hit('lock')) { if (this.lock) this.lock = null; else { this.lock = g.findTarget(); if (!this.lock) cam.recenter(this.yaw); else g.sfx('lock'); } }
    if (this.lock && (this.lock.dead || Math.hypot(this.lock.x - this.x, this.lock.z - this.z) > 17)) this.lock = null;
    const faceLock = () => { if (this.lock) this.yaw = angDamp(this.yaw, Math.atan2(this.lock.x - this.x, this.lock.z - this.z), 14, dt); };

    let tvx = 0, tvz = 0, acc = 12;
    if (this.state === 'idle') {
      const sp = this.swim ? 2.7 : this.lock ? 4.7 : 5.5;
      tvx = mx * sp; tvz = mz * sp;
      if (this.lock) faceLock(); else if (mag > 0.1) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 13, dt);
      if (this.swim) { if (w.def.current) { tvx += w.def.current[0]; tvz += w.def.current[1]; } }
      else if ((inp.hit('attack') || this.bufA > 0) && s.flags.leaf) this.startAttack(g, this.comboT > 0 ? this.nextC : 0, mx, mz, mag);
      else if (inp.hit('action')) { if (g.near) g.near.interact(g); else this.startRoll(g, mx, mz, mag); }
      else if (this.bufR > 0 && !g.near) this.startRoll(g, mx, mz, mag);
      else if (inp.held('guard')) { this.state = 'guard'; this.t = 0; g.sfx('guard'); }
      else if (inp.hit('item') && s.flags.samara && !g.samaraOut) g.throwSamara();
    } else if (this.state === 'attack') {
      const a = ATK[this.combo], f = this.t / a.d;
      // imán: encara al enemigo que tiene delante y avanza lo justo para quedarse a un tajo
      const aim = this.lock || (this.aim && !this.aim.dead ? this.aim : null);
      if (aim) this.yaw = angDamp(this.yaw, Math.atan2(aim.x - this.x, aim.z - this.z), 20, dt); else if (mag > 0.3) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), this.t < 0.1 ? 20 : 4, dt);
      let lunge = this.t < 0.16 ? (this.combo === 2 ? 3.5 : 5.5) : 0;
      if (aim && this.t < 0.16) lunge = clamp((Math.hypot(aim.x - this.x, aim.z - this.z) - (1.0 + (aim.r || 0.5) * 0.8)) / 0.09, -3, 9); tvx = Math.sin(this.yaw) * lunge; tvz = Math.cos(this.yaw) * lunge; acc = 30;
      if (!this.didHit && this.t >= a.h0) { this.didHit = true; g.slash(this, a, this.combo); }
      if (inp.hit('attack')) this.queued = true;
      if (this.t >= a.d) { if (this.queued && this.combo < 2) this.startAttack(g, this.combo + 1, mx, mz, mag); else { this.state = 'idle'; this.twist = 0; this.comboT = 0.3; this.nextC = this.combo < 2 ? this.combo + 1 : 0; } }
      else if (this.t > a.d * 0.75 && inp.hit('action')) this.startRoll(g, mx, mz, mag);
    } else if (this.state === 'roll') {
      const sp = lerp(11, 5, clamp(this.t / 0.42, 0, 1)); tvx = Math.sin(this.rollYaw) * sp; tvz = Math.cos(this.rollYaw) * sp; acc = 40; this.yaw = this.rollYaw;
      if (Math.random() < dt * 30 && this.onGround) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.6, size: 0.16, grow: 1.5, life: 0.4, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.t >= 0.42) { this.state = 'idle'; this.t = 0; }
    } else if (this.state === 'guard') {
      if (this.lock) faceLock(); else if (mag > 0.2) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 7, dt);
      if (!inp.held('guard')) { this.state = 'idle'; this.t = 0; }
      if (inp.hit('action')) this.startRoll(g, mx, mz, mag);
    } else if (this.state === 'hurt') {
      tvx = this.vx; tvz = this.vz; acc = 0; this.vx *= Math.exp(-6 * dt); this.vz *= Math.exp(-6 * dt);
      if (this.t > 0.34) { this.state = 'idle'; this.t = 0; }
    }
    this.guardT = damp(this.guardT, this.state === 'guard' ? 1 : 0, 18, dt);
    if (acc) { this.vx = damp(this.vx, tvx, acc, dt); this.vz = damp(this.vz, tvz, acc, dt); }
    const wasGround = this.onGround, y0 = this.y;
    w.move(this, this.vx * dt, this.vz * dt, this.r, { step: this.swim ? 0.66 : 0.42 });
    this.speed = Math.hypot(this.vx, this.vz);
    this.walk += this.speed * dt * 2.5;
    this.settle(g, dt, w.hAt(this.x, this.z), w.waterAt(this.x, this.z));
    // saltito al salir de un borde
    if (wasGround && !this.onGround && !this.swim && this.vy <= 0 && y0 - w.hAt(this.x, this.z) > 0.5) { this.vy = 4.6; g.sfx('hop'); }
    // pasos
    if (this.onGround && this.speed > 2 && this.state === 'idle') { this.stepT -= dt * this.speed; if (this.stepT <= 0) { this.stepT = 1.9; g.sfx('step'); } }
    if (this.swim && this.speed > 0.8 && Math.random() < dt * 5) g.ring(this.x, wy + 0.02, this.z, 1.1, [0.8, 1, 1]);
  }
  settle(g, dt, ground, wy) {
    if (this.swim) { this.y = damp(this.y, wy - 0.33 + Math.sin(g.time * 3) * 0.04, 10, dt); this.vy = 0; this.onGround = false; this.wet = 1; return; }
    this.wet = Math.max(0, this.wet - dt * 0.5);
    this.vy -= 27 * dt; this.y += this.vy * dt;
    if (this.y <= ground) {
      if (!this.onGround && this.vy < -6) { g.sfx('land'); g.fx.burst('soft', this.x, ground + 0.05, this.z, 6, { speed: 1.6, up: 0.6, col: [0.85, 0.85, 0.7], size: 0.13, life: 0.4, grav: 0 }); this.squash = 1; }
      this.y = ground; this.vy = 0; this.onGround = true;
    } else if (this.y - ground > 0.12) this.onGround = false;
    this.squash = damp(this.squash || 0, 0, 10, dt);
  }
  startAttack(g, n, mx = 0, mz = 0, mag = 0) {
    this.state = 'attack'; this.combo = n; this.t = 0; this.queued = false; this.didHit = false; this.bufA = 0; this.comboT = 0; g.sfx(n === 2 ? 'spin' : 'slash');
    this.aim = null; if (this.lock) return;
    const want = mag > 0.3 ? Math.atan2(mx, mz) : this.yaw; let bs = 1e9;
    for (const e of g.ents) {
      if (!e.enemy || e.dead || !e.hittable || e.st === 'sleep') continue; const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz); if (d > 3.6 + (e.r || 0) || Math.abs(e.y - this.y) > 2.2) continue;
      const da = Math.abs(angDiff(want, Math.atan2(dx, dz))); if (da > 1.15) continue; const sc = d + da * 1.5; if (sc < bs) { bs = sc; this.aim = e; }
    }
  }
  startRoll(g, mx, mz, mag) {
    if (this.swim || !this.onGround) return;
    this.state = 'roll'; this.t = 0; this.bufR = 0; this.rollYaw = mag > 0.2 ? Math.atan2(mx, mz) : this.yaw; this.twist = 0; g.sfx('roll');
  }
  // Devuelve 'block' si lo paró con el sombrero, true si dolió.
  hurt(g, dmg, fromX, fromZ, o = {}) {
    if (this.inv > 0 || this.busy || (this.state === 'roll' && this.t < 0.32)) return false;
    const ang = Math.atan2(fromX - this.x, fromZ - this.z);
    if (this.state === 'guard' && !o.unblockable && Math.abs(angDiff(this.yaw, ang)) < 1.25) {
      g.sfx('block'); g.fx.burst('spark', this.x + Math.sin(ang) * 0.5, this.y + 0.6, this.z + Math.cos(ang) * 0.5, 8, { speed: 3, up: 1.5, col: [1, 0.9, 0.5], size: 0.16, life: 0.3, grav: 4 });
      this.vx -= Math.sin(ang) * 3; this.vz -= Math.cos(ang) * 3; g.cam.shake = Math.max(g.cam.shake, 0.12); this.capHit = 1;
      return 'block';
    }
    g.save.hp = Math.max(0, g.save.hp - dmg); this.inv = 1.3; this.flash = 1; this.state = 'hurt'; this.t = 0; this.twist = 0;
    this.vx = -Math.sin(ang) * 8; this.vz = -Math.cos(ang) * 8; if (!this.swim) this.vy = 4; this.onGround = false;
    g.cam.shake = 0.3; g.cam.punch(-Math.sin(ang), -Math.cos(ang), 0.5); g.sfx('hurt'); g.hitstop(0.07); g.ui.heartShake = 1;
    g.fx.burst('leaf', this.x, this.y + 0.6, this.z, 6, { speed: 3, up: 3, col: [[0.8, 0.5, 0.2], [0.6, 0.4, 0.2]], size: 0.1, life: 0.7 });
    if (g.save.hp <= 0) g.die();
    return true;
  }

  draw(g) { if (!this.hidden) this.rig.draw(this, g); }
}

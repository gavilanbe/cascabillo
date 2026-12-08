// Cascabillo: movimiento, combate con la hoja, rodar, cubrirse bajo el sombrero, nadar.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';

const PI = Math.PI;
const ATK = [{ d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.52, h0: 0.1, h1: 0.36, range: 2.35, arc: 3.3, dmg: 2, kb: 9 }];

export class Player {
  constructor(g) {
    this.kind = 'player'; this.x = 0; this.y = 0; this.z = 0; this.yaw = PI; this.vx = 0; this.vz = 0; this.vy = 0; this.r = 0.36;
    this.state = 'idle'; this.t = 0; this.inv = 0; this.walk = 0; this.speed = 0; this.onGround = true; this.swim = false; this.combo = 0; this.queued = false; this.didHit = false;
    this.pose = null; this.frozen = false; this.blink = 0; this.lock = null; this.flash = 0; this.capOff = 0; this.hidden = false; this.holdItem = null; this.wet = 0; this.rollYaw = 0; this.guardT = 0; this.twist = 0; this.stepT = 0;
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
    if (this.frozen) { this.vx = this.vz = 0; this.speed = damp(this.speed, 0, 12, dt); this.settle(g, dt, ground, wy); return; }
    if (this.state === 'dead') { this.settle(g, dt, ground, wy); return; }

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
      else if (inp.hit('attack') && s.flags.leaf) this.startAttack(g, 0);
      else if (inp.hit('action')) { if (g.near) g.near.interact(g); else this.startRoll(g, mx, mz, mag); }
      else if (inp.held('guard')) { this.state = 'guard'; this.t = 0; g.sfx('guard'); }
      else if (inp.hit('item') && s.flags.samara && !g.samaraOut) g.throwSamara();
    } else if (this.state === 'attack') {
      const a = ATK[this.combo], f = this.t / a.d;
      if (this.lock) faceLock(); else if (mag > 0.3 && this.t < 0.08) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 20, dt);
      const lunge = this.t < 0.16 ? (this.combo === 2 ? 3.5 : 5.5) : 0; tvx = Math.sin(this.yaw) * lunge; tvz = Math.cos(this.yaw) * lunge; acc = 30;
      if (!this.didHit && this.t >= a.h0) { this.didHit = true; g.slash(this, a, this.combo); }
      if (inp.hit('attack') && this.t > 0.08) this.queued = true;
      if (this.t >= a.d) { if (this.queued && this.combo < 2) this.startAttack(g, this.combo + 1); else { this.state = 'idle'; this.twist = 0; } }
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
  startAttack(g, n) { this.state = 'attack'; this.combo = n; this.t = 0; this.queued = false; this.didHit = false; g.sfx(n === 2 ? 'spin' : 'slash'); }
  startRoll(g, mx, mz, mag) {
    if (this.swim || !this.onGround) return;
    this.state = 'roll'; this.t = 0; this.rollYaw = mag > 0.2 ? Math.atan2(mx, mz) : this.yaw; this.twist = 0; g.sfx('roll');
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
    g.cam.shake = 0.3; g.sfx('hurt'); g.hitstop(0.07); g.ui.heartShake = 1;
    g.fx.burst('leaf', this.x, this.y + 0.6, this.z, 6, { speed: 3, up: 3, col: [[0.8, 0.5, 0.2], [0.6, 0.4, 0.2]], size: 0.1, life: 0.7 });
    if (g.save.hp <= 0) g.die();
    return true;
  }

  draw(g) {
    if (this.hidden) return;
    if (this.inv > 0 && this.state !== 'hurt' && Math.floor(g.time * 22) % 2 === 0 && this.state !== 'dead') { this.shadow(g); return; }
    const H = g.G.hero, m = g.mats, r = g.r, st = this.state, T = g.time;
    const sp = clamp(this.speed / 5.5, 0, 1), sw = Math.sin(this.walk) * sp;
    let bob = Math.abs(Math.sin(this.walk)) * 0.06 * sp, lean = sp * 0.14, rollA = 0, twist = 0, sy = 1 + Math.sin(T * 2.3) * 0.015 - (this.squash || 0) * 0.25;
    let legL = sw * 0.95, legR = -sw * 0.95, armL = -sw * 0.8, armR = -0.4 + sw * 0.25, armLz = 0.18, armRz = -0.18, bladeRx = PI - 1.4, bladeRz = 0, limb = 1, yOff = 0, side = 0;
    let capY = 0.76, capZ = 0, capRx = 0, capS = 1, eyeY = 1;
    if (this.blink < 0) eyeY = 0.12;
    if (st === 'attack') {
      const a = ATK[this.combo], f = clamp(this.t / a.d, 0, 1);
      if (this.combo === 2) twist = -smooth(0.05, 0.75, f) * TAU; else { const k = smooth(0.08, 0.62, f) * 2 - 1; twist = (this.combo === 0 ? -1 : 1) * k * 1.35; }
      armR = -1.5; bladeRx = PI; armRz = -0.1; lean = 0.2; bladeRz = this.combo === 1 ? 0.5 : -0.5; sy *= 1 + 0.06 * Math.sin(f * PI);
    } else if (st === 'roll') { rollA = (this.t / 0.42) * TAU * 1.5; limb = 0.45; lean = 0; bob = 0; }
    else if (st === 'hurt') { lean = -0.45; armL = -2.2; armR = -2.2; eyeY = 0.2; }
    else if (st === 'dead') { side = smooth(0, 0.5, this.t) * 1.45; eyeY = 0.1; limb = 0.8; }
    const gT = this.guardT;
    if (gT > 0.01) { sy *= 1 - 0.22 * gT; limb = lerp(limb, 0.5, gT); capZ = 0.2 * gT; capRx = 1.0 * gT; capS = 1 + 0.42 * gT; capY -= 0.16 * gT; lean = lerp(lean, 0.1, gT); if (this.capHit) { capS += this.capHit * 0.25; this.capHit = Math.max(0, this.capHit - 0.08); } }
    if (this.swim) { lean = 0.35; armL = Math.sin(T * 6) * 1.0 - 0.8; armR = Math.sin(T * 6 + PI) * 1.0 - 0.8; legL = Math.sin(T * 7) * 0.5; legR = -legL; bladeRx = PI - 0.4; }
    if (this.pose === 'lie') { side = 1.5; eyeY = 0.1; limb = 0.9; }
    else if (this.pose === 'wake') { side = lerp(1.5, 0, smooth(0, 1, this.poseT || 0)); eyeY = (this.poseT || 0) > 0.6 ? 1 : 0.1; }
    else if (this.pose === 'get') { armL = -2.9; armR = -2.9; armLz = 0.35; armRz = -0.35; bladeRx = PI; lean = -0.08; eyeY = 1.15; }
    else if (this.pose === 'look') { lean = -0.25; }
    else if (this.pose === 'held') { armL = -2.6; armR = -2.6; legL = Math.sin(T * 9) * 0.6; legR = -legL; }
    this.twist = twist;
    let root = M4.trs(this.x, this.y + bob + yOff, this.z, this.yaw + twist, lean, side, 1, sy, 1);
    if (rollA) root = M4.mul(M4.mul(root, M4.trs(0, 0.5, 0, 0, rollA, 0)), M4.trs(0, -0.5, 0));
    if (side) root = M4.mul(M4.trs(0, 0.32 * Math.sin(side), 0), root);
    const ov = this.flash > 0 ? { flash: [1, 0.3, 0.2], flashA: this.flash * 0.7 } : (this.wet > 0.05 ? { tint: [1 - 0.18 * this.wet, 1 - 0.14 * this.wet, 1 - 0.1 * this.wet, 1] } : null);
    const P = (mesh, mat, local) => r.draw(mesh, mat, M4.mul(root, local), ov);
    P(H.body, m.acorn, M4.trs(0, 0.16, 0));
    if (this.capOff < 1) P(H.cap, m.cap, M4.trs(0, capY + this.capOff * 2, capZ, this.capOff * 5, capRx, 0, capS));
    P(H.eyes, m.plain, M4.trs(0, 0.6, 0.3, 0, 0, 0, 1, eyeY, 1));
    P(H.leg, m.twig, M4.trs(-0.12, 0.28, 0, 0, legL, 0, 1, limb, 1)); P(H.leg, m.twig, M4.trs(0.12, 0.28, 0, 0, legR, 0, 1, limb, 1));
    P(H.arm, m.twig, M4.trs(-0.33, 0.58, 0, 0, armL, armLz, 1, limb, 1));
    const armM = M4.trs(0.33, 0.58, 0, 0, armR, armRz, 1, limb, 1);
    P(H.arm, m.twig, armM);
    if (g.save.flags.leaf && st !== 'roll' && !this.noBlade) {
      const hand = M4.mul(armM, M4.trs(0, -0.25, 0, 0, bladeRx, bladeRz, 1, 1 / limb, 1));
      r.draw(H.blade, m.blade, M4.mul(root, hand), ov);
    }
    if (this.holdItem) this.holdItem(g, M4.mul(root, M4.trs(0, 1.75 + Math.sin(T * 3) * 0.05, 0, T * 2, 0, 0)));
    this.shadow(g);
  }
  shadow(g) { g.shadow(this.x, this.z, 0.42, this.swim ? null : undefined); }
}

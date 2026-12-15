import { stroke } from './pools.js';
import { accent } from './flourishes.js';
import { footfall } from './footfalls.js';
// Cascabillo: movimiento, combate con la hoja, rodar, cubrirse bajo el sombrero, nadar.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { HeroRig } from './chars.js';
import { hasTal } from './talismans.js';

const PI = Math.PI;
const ATK = [{ d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.3, h0: 0.07, h1: 0.2, range: 2.0, arc: 1.25, dmg: 1, kb: 5 }, { d: 0.52, h0: 0.1, h1: 0.36, range: 2.35, arc: 3.3, dmg: 2, kb: 9 }];
const GUST = { d: 0.52, h0: 0.1, h1: 0.36, range: 3.3, arc: 3.3, dmg: 3, kb: 13 };

export class Player {
  constructor(g) {
    this.kind = 'player'; this.x = 0; this.y = 0; this.z = 0; this.yaw = PI; this.vx = 0; this.vz = 0; this.vy = 0; this.r = 0.36;
    this.state = 'idle'; this.t = 0; this.inv = 0; this.walk = 0; this.speed = 0; this.onGround = true; this.swim = false; this.combo = 0; this.queued = false; this.didHit = false;
    this.pose = null; this.frozen = false; this.blink = 0; this.lock = null; this.flash = 0; this.capOff = 0; this.hidden = false; this.holdItem = null; this.wet = 0; this.rollYaw = 0; this.guardT = 0; this.twist = 0; this.stride = 0; this.slow = 0; this.regenT = 0; this.rig = new HeroRig();
  }
  place(x, z, yaw, g) { this.x = x; this.z = z; this.yaw = yaw; this.y = g.world.hAt(x, z); this.vx = this.vz = this.vy = 0; this.walk = this.stride = this.speed = this.guardT = this.capHit = 0;
    this.stroke=this.effort=0; this.acting=null; this.gesture=null;this.lastContact=null; this.upwind=0; this.rig.resetPose(yaw);
    this.state = 'idle'; this.t = 0; this.lock = null; this.swim = false; this.charged = this.gust = this.queued = this.revOn = this.ballJump = false; this.pushing = 0; this.pushPose=null; this.slow = 0; this.regenT = 0; }
  get busy() { return this.frozen || this.state === 'dead'; }

  update(g, dt) {
    const w = g.world, inp = g.input, cam = g.cam, s = g.save;
    this.upwind=Math.max(0,(this.upwind||0)-dt*2.7);
    this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt * 4); this.slow = Math.max(0, (this.slow || 0) - dt); this.t += dt; this.pushing = damp(this.pushing || 0, 0, 14, dt);
    if (hasTal(s, 'savia') && g.state === 'play' && !this.busy && (g.audio.combat || 0) < 0.05 && s.hp < s.maxHp) {
      this.regenT = (this.regenT || 0) + dt;
      if (this.regenT >= 10) {
        this.regenT = 0; s.hp = Math.min(s.maxHp, s.hp + 1); g.sfx('heart'); g.ui.heartPulse = 1;
        g.fx.burst('spark', this.x, this.y + 0.7, this.z, 12, { speed: 2.5, up: 2.5, col: [[0.35, 0.92, 0.72], [1, 0.88, 0.4]], size: 0.18, life: 0.6, grav: 2 });
      }
    } else this.regenT = 0;
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    const ground = w.hAt(this.x, this.z), wy = w.waterAt(this.x, this.z);
    const wasSwim = this.swim; this.swim = wy > ground + 0.3 && this.y < wy - 0.1;
    if (this.swim && !wasSwim) {
      this.stroke=0;
      g.sfx(w.pool.sap?'syrup':this.vy < -7?'deepSplash':'splash');
      g.fx.splash(g,this,wy);
    }
    if(this.swim)stroke(g,this,wy,dt,!!s.flags.leaf);
    if (this.frozen) { this.bufA = this.bufR = 0; this.vx = this.vz = 0; this.speed = damp(this.speed, 0, 12, dt); this.settle(g, dt, ground, wy); return; }
    if (this.state === 'dead') { this.settle(g, dt, ground, wy); return; }

    // memoria de pulsaciones: lo que se pulsa un pelín antes de tiempo, cuenta
    this.bufA = Math.max(0, (this.bufA || 0) - dt); this.bufR = Math.max(0, (this.bufR || 0) - dt); this.comboT = Math.max(0, (this.comboT || 0) - dt);
    if (this.state !== 'idle') { if (inp.hit('attack')) this.bufA = 0.2; if ((inp.hit('action')||inp.hit('roll'))) this.bufR = 0.2; }
    this.bufJ = inp.hit('jump') ? (g.opts.aid?.23:.13) : Math.max(0, (this.bufJ || 0) - dt); this.coy = this.onGround ? (g.opts.aid?.21:.1) : Math.max(0, (this.coy || 0) - dt); this.airT = this.onGround || this.swim ? 0 : (this.airT || 0) + dt;
    this.holdA = inp.held('attack') ? (this.holdA || 0) + dt : 0; this.glide = false; const leaf = !!s.flags.leaf;
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -fz, rz = fx;
    let mx = rx * inp.x + fx * inp.y, mz = rz * inp.x + fz * inp.y; const mag = Math.min(1, Math.hypot(mx, mz));
    // fijar objetivo
    if (inp.hit('lock')) { if (this.lock) this.lock = null; else { this.lock = g.findTarget(); if (!this.lock) cam.recenter(this.yaw); else g.sfx('lock'); } }
    if (this.lock && (this.lock.dead || Math.hypot(this.lock.x - this.x, this.lock.z - this.z) > 17)) this.lock = null;
    const faceLock = () => { if (this.lock) this.yaw = angDamp(this.yaw, Math.atan2(this.lock.x - this.x, this.lock.z - this.z), 14, dt); };

    let tvx = 0, tvz = 0, acc = 12;
    if (this.state === 'idle') {
      // planear: la hoja por encima de la cabeza, como un paraguas
      this.glide = leaf && !!s.flags.glide && !this.onGround && !this.swim && this.airT > 0.16 && this.vy < 0 && inp.held('jump');
      let sp = this.swim ? (leaf ? 4.1 : 2.7) : this.glide ? 6.6 : this.lock ? 4.7 : 5.5;
      this.glideBoost=Math.max(0,(this.glideBoost||0)-dt);
      if(this.glide){
        if(w.def.id==='ramas'&&Math.hypot(this.x-52,this.z-27)<3.9&&this.y<10.35)this.vy=Math.max(this.vy,-.18);
        if(this.ballJump)sp+=Math.min(3.6,Math.max(0,this.speed-sp)*.93);
        sp+=this.glideBoost*3.1;
      }
      if (this.slow > 0 && this.onGround && !this.swim) {
        sp *= 0.48;
        if (mag > 0.1 && Math.random() < dt * 10) g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * 0.4, y: this.y + 0.08, z: this.z + (Math.random() - 0.5) * 0.4, vy: 0.6 + Math.random() * 0.6, grav: 6, size: 0.11, life: 0.38, r: 0.36, g: 0.9, b: 0.72, a: 0.7 });
      }
      tvx = mx * sp; tvz = mz * sp;
      if (!this.onGround && !this.swim && this.ballJump) { const hv = Math.hypot(this.vx, this.vz); if (hv > sp && (mag <= 0.2 || mx * this.vx + mz * this.vz >= -0.2 * hv)) acc = 2.4; }
      if (this.lock) faceLock(); else if (mag > 0.1) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 13, dt);
      if (this.swim) { if (w.def.current && !(this.x > (w.def.currentEnd || 1e9))) { tvx += w.def.current[0]; tvz += w.def.current[1]; } }
      else if (this.bufJ > 0 && (this.onGround || this.coy > 0)) this.jump(g);
      else if (!this.onGround && inp.hit('attack') && leaf && this.airT > 0.1) { this.state = 'plunge'; this.t = 0; this.vy = 4; g.sfx('spin'); }   // golpe en caída
      else if (!this.onGround) { /* en el aire sólo se planea o se cae */ }
      else if (this.holdA > 0.42 && leaf && s.flags.gust) { this.state = 'charge'; this.t = 0; g.sfx('windup'); }
      else if ((inp.hit('attack') || this.bufA > 0) && s.flags.leaf) this.startAttack(g, this.comboT > 0 ? this.nextC : 0, mx, mz, mag);
      else if ((inp.hit('action')||inp.hit('roll'))) { if (g.near&&!inp.hit('roll')) g.near.interact(g); else this.startRoll(g, mx, mz, mag); }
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
      if (!this.didHit && this.t >= a.h0) { this.didHit = true; if (this.gust) { g.slash(this, hasTal(s, 'lagrima') ? Object.assign({}, GUST, { range: 4.5, dmg: 4 }) : GUST, 2); g.gust(this.x, this.y, this.z, this.yaw); } else g.slash(this, a, this.combo); }
      if (inp.hit('attack')) this.queued = true;
      if (this.t >= a.d) { if (this.queued && this.combo < 2) this.startAttack(g, this.combo + 1, mx, mz, mag); else { this.state = 'idle'; this.twist = 0; this.gust = false; this.holdA = 0; this.comboT = 0.3; this.nextC = this.combo < 2 ? this.combo + 1 : 0; } }
      else if (this.t > a.d * 0.75 && (inp.hit('action')||inp.hit('roll'))) this.startRoll(g, mx, mz, mag);
    } else if (this.state === 'roll') {
      const sp = lerp(11, 5, clamp(this.t / 0.42, 0, 1)); tvx = Math.sin(this.rollYaw) * sp; tvz = Math.cos(this.rollYaw) * sp; acc = 40; this.yaw = this.rollYaw;
      if (Math.random() < dt * 30 && this.onGround) g.fx.add('dust', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.6, size: 0.16, grow: 1.5, life: 0.4, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.t >= 0.42) { if ((inp.held('action')||inp.held('roll')) && this.onGround && !this.swim && g.save.flags.ball) { this.state = 'ball'; this.t = 0; this.ballV = 0; this.ballA = 0; this.rev = 0; this.revOn = true; } else { this.state = 'idle'; this.t = 0; } }
    } else if (this.state === 'ball') {
      // hecha una bola: coge velocidad cuesta abajo, embiste y rebota en las paredes
      const res = hasTal(s, 'resina');
      const sn = Math.sin(this.rollYaw), cs = Math.cos(this.rollYaw), ha = w.hAt(this.x + sn * 0.7, this.z + cs * 0.7), hb = w.hAt(this.x - sn * 0.7, this.z - cs * 0.7), gh = ha > 50 || hb > 50 ? 0 : clamp((ha - hb) / 1.4, -1, 1);
      if (this.revOn) {
        // peonza: mientras mantienes K gira en el sitio; cada toque de J o Espacio la aprieta más; al soltar, sale disparada hacia donde apuntes
        if (mag > 0.2) this.rollYaw = angDamp(this.rollYaw, Math.atan2(mx, mz), 12, dt);
        this.rev = this.rev < 0.4 ? Math.min(0.4, this.rev + dt * (res ? 1.8 : 0.9)) : Math.max(0.4, this.rev - dt * 0.1); this.pump = Math.max(0, (this.pump || 0) - dt * 5);
        if (inp.hit('attack') || this.bufJ > 0) { this.bufJ = 0; const full = this.rev >= 1; this.rev = Math.min(1, this.rev + (res ? 0.35 : 0.2)); this.pump = 1; g.sfx('roll'); g.sfx(this.rev >= 1 && !full ? 'shine' : 'click'); if (this.rev >= 1 && !full) { this.flash = 0.6; g.ring(this.x, this.y + 0.1, this.z, 3.4, [1, 0.9, 0.5]); } g.cam.shake = Math.max(g.cam.shake, 0.08 + this.rev * 0.1); inp.rumble(0.5, 70);
          g.fx.burst('soft', this.x - sn * 0.4, this.y + 0.12, this.z - cs * 0.4, 6, { speed: 3 + this.rev * 3, up: 1.4, col: [0.9, 0.85, 0.66], size: 0.22, life: 0.4, grav: 0, drag: 3, extra: { grow: 1.5 } }); }
        this.ballV = 0; this.ballA += (18 + this.rev * 52) * dt; tvx = 0; tvz = 0; acc = 60; this.yaw = this.rollYaw;
        this.revT = (this.revT || 0) - dt; if (this.revT < 0) { this.revT = 0.2 - this.rev * 0.14; g.sfx('whirr'); inp.rumble(0.15 + this.rev * 0.35, 50); }
        g.cam.shake = Math.max(g.cam.shake, this.rev * 0.045);
        for (let k = 0; k < 2; k++) if (Math.random() < dt * (16 + this.rev * 60)) { const a = this.rollYaw + PI + (Math.random() - 0.5) * 1.3, sp = 2 + this.rev * 7; g.fx.add(Math.random() < 0.2 + this.rev * 0.3 ? 'spark' : 'soft', { x: this.x - sn * 0.3, y: this.y + 0.08, z: this.z - cs * 0.3, vx: Math.sin(a) * sp, vy: 0.6 + Math.random() * (1 + this.rev * 2.4), vz: Math.cos(a) * sp, drag: 3, size: 0.14, grow: 1.6, life: 0.4, r: 0.95, g: 0.86, b: 0.6, a: 0.6 }); }
        if (!(inp.held('action')||inp.held('roll'))) {
          const k = this.rev; this.revOn = false; this.rev = 0;
          if (k < 0.14) { this.state = 'roll'; this.t = 0; this.twist = 0; }
          else { this.t = 0; this.ballV = 9 + k * 11; g.sfx('gust'); g.sfx('roll'); g.ring(this.x, this.y + 0.1, this.z, 3 + k * 3, [1, 0.95, 0.7]); g.cam.punch(Math.sin(this.rollYaw), Math.cos(this.rollYaw), 0.25 + k * 0.35); inp.rumble(0.8, 160); g.fx.burst('soft', this.x, this.y + 0.15, this.z, 14, { speed: 4, up: 1.2, col: [0.86, 0.82, 0.66], size: 0.24, life: 0.5, grav: 0, drag: 3, extra: { grow: 1.5 } }); }
        }
      } else {
        // suelta: rueda sola; se gobierna con la dirección, las cuestas la aceleran y el llano la va frenando
        if (mag > 0.2) this.rollYaw = angDamp(this.rollYaw, Math.atan2(mx, mz), (res ? 5.6 : 3.6) - clamp((this.ballV - 9) / 10, 0, 1) * 1.2, dt);
        this.ballV = clamp(this.ballV + (-gh * 20 - 0.8 - Math.max(0, this.ballV - 11) * 0.5) * dt, 0, (g.save.flags.wax ? 22 : 20) + (res ? 2 : 0)); this.ballA += this.ballV * dt / 0.4;
        tvx = Math.sin(this.rollYaw) * this.ballV; tvz = Math.cos(this.rollYaw) * this.ballV; acc = 40; this.yaw = this.rollYaw; g.cam.fovK = Math.max(g.cam.fovK, clamp((this.ballV - 8) / 10, 0, 1) * 0.2);
      }
      if (this.onGround && Math.random() < dt * (14 + this.ballV * 2)) g.fx.add('dust', { x: this.x - sn * 0.3, y: this.y + 0.1, z: this.z - cs * 0.3, vx: (Math.random() - 0.5), vy: 0.7, vz: (Math.random() - 0.5), size: 0.15, grow: 1.6, life: 0.45, r: 0.82, g: 0.8, b: 0.66, a: 0.5 });
      if (this.ballV > 10 && this.onGround && Math.random() < dt * 16) g.fx.add('leaf', { x: this.x, y: this.y + 0.2, z: this.z, vx: -sn * 2 + (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 2, vz: -cs * 2 + (Math.random() - 0.5) * 3, grav: 6, size: 0.1, life: 0.8, r: 0.8, g: 0.55, b: 0.2, spin: 6 });
      for (const e of g.ents) { if (e.dead || !e.hittable || !(e.enemy || e.breakable) || e.st === 'sleep') continue; if (Math.hypot(e.x - this.x, e.z - this.z) < this.r + e.r * 0.85 + 0.2 && Math.abs(e.y - this.y) < 1.4 && this.ballV > 5.5) { const res = e.onRam ? e.onRam(g, this) : e.onHit(g, this.ballV > 11 ? 2 : 1, this.x, this.z, 7 + this.ballV * 0.5, 'ram'); if (res !== 'pass') { g.cam.shake = Math.max(g.cam.shake, 0.2); inp.rumble(0.6, 110); if (!e.breakable) { this.bonk(g, 0.5); break; } } } }
      if (this.state === 'ball') {
        if (this.swim) { this.state = 'idle'; this.revOn = false; }
        else if (!this.revOn) {
          if (this.bufJ > 0 && this.onGround) { this.state = 'idle'; this.ballJump = true; this.jump(g, 1); tvx = this.vx; tvz = this.vz; acc = 0; }
          else if ((inp.hit('action')||inp.hit('roll')) && this.onGround && this.t > 0.12) { this.revOn = true; this.rev = 0; g.sfx('land'); g.fx.burst('soft', this.x + sn * 0.4, this.y + 0.12, this.z + cs * 0.4, 8, { speed: 3, up: 1, col: [0.86, 0.82, 0.66], size: 0.22, life: 0.4, grav: 0, drag: 3 }); }
          else if (this.ballV < 4 && this.t > 0.3 && gh > -0.1) { this.state = 'idle'; this.t = 0; }
        }
      }
    } else if (this.state === 'charge') {
      // carga el vendaval: suelta para girar con toda la hoja
      tvx = mx * 2; tvz = mz * 2; if (this.lock) faceLock(); else if (mag > 0.1) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 9, dt);
      if (this.t > 0.5 && !this.charged) { this.charged = true; g.sfx('shine'); this.flash = 0.7; g.ring(this.x, this.y + 0.1, this.z, 2.2, [1, 0.9, 0.5]); }
      if (Math.random() < dt * (this.charged ? 26 : 9)) { const a = Math.random() * TAU, d = 1.2; g.fx.add('spark', { x: this.x + Math.cos(a) * d, y: this.y + 0.3 + Math.random() * 0.8, z: this.z + Math.sin(a) * d, vx: -Math.cos(a) * 3, vz: -Math.sin(a) * 3, size: 0.12, life: 0.35, r: 1, g: 0.85, b: 0.4 }); }
      if (!inp.held('attack')) { const ok = this.charged; this.charged = false; if (ok) { this.startAttack(g, 2, mx, mz, mag); this.gust = true; g.sfx('gust'); } else { this.state = 'idle'; this.t = 0; } }
    } else if (this.state === 'plunge') {
      tvx = tvz = 0; acc = 14; if (this.t > 0.12 && this.vy > -17) this.vy = -17;
    } else if (this.state === 'recover') {
      tvx = tvz = 0; acc = 20; if (this.t > 0.24) { this.state = 'idle'; this.t = 0; }
    } else if (this.state === 'guard') {
      if (this.lock) faceLock(); else if (mag > 0.2) this.yaw = angDamp(this.yaw, Math.atan2(mx, mz), 7, dt);
      if (!inp.held('guard')) { this.state = 'idle'; this.t = 0; }
      if ((inp.hit('action')||inp.hit('roll'))) this.startRoll(g, mx, mz, mag); else if (this.bufJ > 0 && this.onGround) { this.state = 'idle'; this.jump(g); }
    } else if (this.state === 'hurt') {
      tvx = this.vx; tvz = this.vz; acc = 0; this.vx *= Math.exp(-6 * dt); this.vz *= Math.exp(-6 * dt);
      if (this.t > 0.34) { this.state = 'idle'; this.t = 0; }
    }
    this.guardT = damp(this.guardT, this.state === 'guard' ? 1 : 0, 18, dt);
    if (acc) { this.vx = damp(this.vx, tvx, acc, dt); this.vz = damp(this.vz, tvz, acc, dt); }
    const wasGround = this.onGround, y0 = this.y, x0 = this.x, z0 = this.z;
    if (this.state === 'ball' && !this.revOn) { const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; for (const e of g.ents) if (!e.dead && e.trySmash) e.trySmash(g, this, nx, nz); }
    const bump = w.move(this, this.vx * dt, this.vz * dt, this.r, { step: this.swim ? 0.66 : 0.42 });
    if (bump && this.state === 'ball' && this.ballV > 6.5 && Math.hypot(this.vx, this.vz) > 5) this.bonk(g, 1);
    this.speed = Math.hypot(this.vx, this.vz);
    // Ritmo por distancia real: al topar con una pared cesan los pasos.
    const distance = Math.min(this.speed * dt, Math.hypot(this.x-x0,this.z-z0));
    const pace = this.onGround && this.state === 'idle' ? distance / dt : 0;
    const previous = this.walk;
    this.stride = damp(this.stride, clamp(pace/5.5,0,1), 19, dt);
    this.walk += pace * dt * PI / 0.92;
    const wasAir = !this.onGround; this.settle(g, dt, w.hAt(this.x, this.z), w.waterAt(this.x, this.z));
    if (this.state === 'plunge' && (this.onGround || this.swim)) { this.state = 'recover'; this.t = 0; if (wasAir && !this.swim) g.shock(this.x, this.y, this.z, 2.6, 2); }
    if (this.glide && Math.random() < dt * 7) g.fx.add('mote', { x: this.x + (Math.random() - 0.5) * 0.9, y: this.y + 1.5, z: this.z + (Math.random() - 0.5) * 0.9, vy: 1.4, size: 0.1, grow: 0.6, life: 0.4, r: 1, g: 1, b: 0.9, a: 0.35 });
    // saltito al salir de un borde
    if (wasGround && !this.onGround && !this.swim && this.vy <= 0 && this.state !== 'ball' && y0 - w.hAt(this.x, this.z) > 0.5) { this.vy = 4.6; g.sfx('hop'); }
    if (this.onGround && pace > 0.7 && Math.floor(previous/PI) !== Math.floor(this.walk/PI)) {
      const foot = Math.floor(this.walk/PI)%2 ? -0.13 : 0.13;
      const x = this.x+Math.cos(this.yaw)*foot, z = this.z-Math.sin(this.yaw)*foot;
      footfall(g,x,z,foot);
    }
  }
  settle(g, dt, ground, wy) {
    // El desplazamiento puede haber terminado en tierra en este mismo paso.
    if (this.swim && wy <= ground + 0.3) {
      this.swim = false;
      this.effort = this.stroke = 0;
    }
    if (this.swim) { this.y = damp(this.y, wy - (g.save.flags.leaf ? 0.2 : 0.33) + Math.sin(g.time * 3) * 0.04, 10, dt); this.vy = 0; this.onGround = false; this.ballJump = false; this.wet = 1; return; }
    this.wet = Math.max(0, this.wet - dt * 0.5);
    this.vy -= 27 * dt; const gv = hasTal(g.save, 'espora') ? (g.save.flags.feather ? -0.68 : -0.82) : (g.save.flags.feather ? -1.05 : -1.7); if (this.glide && this.vy < gv) this.vy = damp(this.vy + 27 * dt, gv, 12, dt); this.y += this.vy * dt;
    if (this.y <= ground) {
      if(!this.onGround&&this.vy < -8&&!this.frozen){
        g.grassWave=[this.x,ground+.12,this.z,.001];
        if(this.vy<-11)g.input.rumble(.4,90);
        const strength=Math.min(1,-this.vy/15);
        g.cam.fovK-=.018*strength;
        for(let i=0;i<6;i++){
          const a=i*1.047+this.yaw;
          g.fx.add('leaf',{x:this.x+.31*Math.sin(a),z:this.z+.31*Math.cos(a),y:ground+.06,
            vx:Math.sin(a)*1.61,vz:Math.cos(a)*1.61,vy:1.42+strength*.67,grav:7,life:.46,spin:5,size:.081,r:.92,g:.58+.08*(i%3),b:.18});
        }
      }
      if (!this.onGround && this.vy < -6) { g.sfx('land'); g.fx.burst('dust', this.x, ground + 0.05, this.z, 6, { speed: 1.6, up: 0.6, col: [0.85, 0.85, 0.7], size: 0.13, life: 0.4, grav: 0 }); this.squash = clamp(-this.vy/10,0.55,1.25); }
      this.y = ground; this.vy = 0; this.onGround = true; this.ballJump = false;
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
  jump(g, k = 0) {
    this.vy = 7.6 + k * 0.8; this.onGround = false; this.coy = 0; this.bufJ = 0; this.airT = 0; g.sfx('hop'); this.rig.sq.v += 2.2;
    g.fx.burst('dust', this.x, this.y + 0.05, this.z, 5, { speed: 1.4, up: 0.5, col: [0.85, 0.85, 0.7], size: 0.12, life: 0.35, grav: 0 });
  }
  // Rebote de bola contra algo duro.
  bonk(g, k) {
    const sn = Math.sin(this.rollYaw), cs = Math.cos(this.rollYaw); this.state = 'recover'; this.t = 0; this.vx = -sn * 4.5 * k; this.vz = -cs * 4.5 * k; this.vy = 4.5; this.onGround = false; this.squash = 1;
    g.sfx('bonk'); g.cam.shake = Math.max(g.cam.shake, 0.22 * k); g.cam.punch(sn, cs, 0.3 * k); g.input.rumble(0.7 * k, 130);
    g.fx.burst('spark', this.x + sn * 0.5, this.y + 0.5, this.z + cs * 0.5, 7, { speed: 3, up: 2, col: [1, 0.95, 0.7], size: 0.14, life: 0.3, grav: 5 });
  }
  startRoll(g, mx, mz, mag) {
    if (this.swim || !this.onGround) return;
    if (mag <= 0.2 && g.save.flags.ball) { this.state = 'ball'; this.t = 0; this.bufR = 0; this.ballV = 0; this.ballA = 0; this.rev = 0; this.revOn = true; this.rollYaw = this.yaw; g.sfx('roll'); return; }   // quieta: directa a la peonza
    this.state = 'roll'; this.t = 0; this.bufR = 0; this.rollYaw = mag > 0.2 ? Math.atan2(mx, mz) : this.yaw; this.twist = 0; g.sfx('roll');
  }
  // Devuelve 'block' si lo paró con el sombrero, true si dolió.
  hurt(g, dmg, fromX, fromZ, o = {}) {
    if (this.inv > 0 || this.busy || (this.state === 'roll' && this.t < 0.32) || this.state === 'plunge') return false;
    const ang = Math.atan2(fromX - this.x, fromZ - this.z);
    if (this.state === 'guard' && !o.unblockable && this.t < (g.opts.aid?.52:g.save.flags.wax ? 0.38 : 0.24) && Math.abs(angDiff(this.yaw, ang)) < 1.5) {
      // justo a tiempo: el golpe rebota y quien lo dio se queda viendo estrellas
      accent(g,this.x+Math.sin(ang)*.5,this.y+.79,this.z+Math.cos(ang)*.5,'hat');
      g.sfx('parry'); g.hitstop(0.11); g.slowmo(0.3, 0.38); g.cam.shake = Math.max(g.cam.shake, 0.2); g.input.rumble(0.9, 150); this.capHit = 1; this.inv = 0.5; this.flash = 0.6;
      g.ring(this.x, this.y + 0.7, this.z, 3.2, [1, 0.95, 0.6]); g.fx.burst('spark', this.x + Math.sin(ang) * 0.5, this.y + 0.7, this.z + Math.cos(ang) * 0.5, 16, { speed: 5, up: 2.5, col: [[1, 0.95, 0.6], [1, 1, 1]], size: 0.2, life: 0.4, grav: 4 });
      let best = null, bd = 3.6; for (const e of g.ents) if (e.enemy && !e.dead) { const d = Math.hypot(e.x - fromX, e.z - fromZ); if (d < bd) { bd = d; best = e; } }
      if (best) { best.stun = Math.max(best.stun || 0, 2.2); best.parried = 2.2; best.kx = Math.sin(ang) * 4; best.kz = Math.cos(ang) * 4; if (best.onParry) best.onParry(g); }
      if (hasTal(g.save, 'pua')) {
        g.ring(this.x, this.y + 0.7, this.z, 6.4, [1, 0.45, 0.35]); g.sfx('crit');
        g.fx.burst('spark', this.x, this.y + 0.7, this.z, 14, { speed: 5.5, up: 2.5, col: [[1, 0.45, 0.35], [1, 0.85, 0.3]], size: 0.2, life: 0.4, grav: 4 });
        for (const e of g.ents) {
          if (!e.enemy || e.dead || e.st === 'sleep') continue;
          if (e === best || (Math.hypot(e.x - this.x, e.z - this.z) < 3.2 + (e.r || 0) * 0.5 && Math.abs(e.y - this.y) < 2)) {
            if (e.onHit) e.onHit(g, 2, this.x, this.z, 8, 'parry');
          }
        }
      }
      return 'block';
    }
    if (this.state === 'guard' && !o.unblockable && Math.abs(angDiff(this.yaw, ang)) < 1.25) {
      g.sfx('block'); g.fx.burst('spark', this.x + Math.sin(ang) * 0.5, this.y + 0.6, this.z + Math.cos(ang) * 0.5, 8, { speed: 3, up: 1.5, col: [1, 0.9, 0.5], size: 0.16, life: 0.3, grav: 4 });
      this.vx -= Math.sin(ang) * 3; this.vz -= Math.cos(ang) * 3; g.cam.shake = Math.max(g.cam.shake, 0.12); this.capHit = 1;
      return 'block';
    }
    // Si la hoja está descansada, se interpone una vez. Recupera el
    // aliento al quedarse juntos a salvo. La botella sigue siendo prioritaria.
    const f=g.save.flags;
    if(g.save.hp<=dmg&&f.leaf&&!f.leafSpent&&!f.hard&&!f.bottle&&!this.swim&&!o.unblockable){
      this.shelter=g.time;f.leafSpent=1;this.inv=1.86;this.rig.bl.v+=3;
      g.sfx('fold');g.sfx('parry');g.hitstop(.12);g.input.rumble(.45,154);
      g.ring(this.x,this.y+.4,this.z,3,[.36,1,.87]);
      g.ui.aside={zone:g.world.def.id,t:0,text:'¡Detrás de mí! Luego paramos un poco, ¿sí?'};
      return 'block';
    }
    g.save.hp = Math.max(0, g.save.hp - dmg); this.inv = g.opts.aid?2.45:1.3; this.flash = 1; this.state = 'hurt'; this.t = 0; this.twist = 0;
    this.charged = this.gust = this.queued = this.revOn = this.ballJump = false; this.pushing = 0;
    this.vx = -Math.sin(ang) * 8; this.vz = -Math.cos(ang) * 8; if (!this.swim) this.vy = 4; this.onGround = false;
    g.cam.shake = 0.3; g.cam.punch(-Math.sin(ang), -Math.cos(ang), 0.5); g.input.rumble(0.8, 200); g.sfx('hurt'); g.hitstop(0.07); g.ui.heartShake = 1;
    g.fx.burst('leaf', this.x, this.y + 0.6, this.z, 6, { speed: 3, up: 3, col: [[0.8, 0.5, 0.2], [0.6, 0.4, 0.2]], size: 0.1, life: 0.7 });
    if (g.save.hp <= 0) {
      if (g.save.flags.bottle > 0) {
        g.save.flags.bottle = 0; g.save.hp = Math.min(g.save.maxHp, 4); this.inv = 2.2; this.state = 'idle'; g.ui.heartPulse = 1;
        g.sfx('heart'); g.sfx('shine'); g.ring(this.x, this.y + 0.15, this.z, 4.8, [0.45, 0.95, 0.72]);
        g.fx.burst('spark', this.x, this.y + 0.7, this.z, 22, { speed: 4.2, up: 3.5, col: [[1, 0.88, 0.35], [0.35, 0.92, 0.72]], size: 0.22, life: 0.7, grav: 3 });
        g.ui.banner = { title: 'Gota de reserva', sub: 'Todavía te queda savia', t: 0, d: 2.4 };
      } else g.die();
    }
    return true;
  }

  draw(g) { if (!this.hidden) this.rig.draw(g.study ? Object.assign(Object.create(this),g.study.m) : this, g); }
}

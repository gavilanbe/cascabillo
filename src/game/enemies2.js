import { stagFeet,flinch } from './articulation.js';
import { fauna, expression, drawFlower } from './fauna.js';
// Nuevos enemigos de la expansión: charcos de savia, agalla de savia, gorgojo zapador,
// ciempiés de corteza y el jefe de Las Raíces Hundidas, El Ciervo Volante.
import { Enemy, Corpse, hitSpring } from './enemies.js';
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { kit } from './things.js';
import { Spring } from './chars.js';
import { recordBestiary } from './talismans.js';

const PI = Math.PI;
const flat = (c) => () => c;
const lit = (c, k = 0.42) => (x, y, z, t, a, nx, ny) => {
  const s = 0.62 + k * ny + 0.1 * nx;
  return [c[0] * s, c[1] * s, c[2] * s, 1];
};
const hsp = (g) => (g.save && g.save.flags && g.save.flags.hard ? 1.3 : 1);

// ================================================================ charco pegajoso de savia
// Ralentiza a Cascabillo al pisarlo; el vendaval lo barre al instante.
const sapPuddleMesh = () => {
  const mb = new MB();
  mb.disc(1, 0.045, 16, {
    edge: (a) => 0.84 + 0.11 * Math.sin(a * 3 + 0.4) + 0.07 * Math.cos(a * 5),
    uvScale: 0.45,
    color: (x, z) => {
      const d = Math.hypot(x, z);
      return [lerp(0.55, 0.3, d), lerp(0.95, 0.7, d), lerp(0.75, 0.5, d), 1];
    },
  });
  for (const [bx, bz, br] of [[0.28, 0.2, 0.14], [-0.36, 0.12, 0.11], [0.05, -0.34, 0.13], [-0.2, -0.24, 0.09]]) {
    mb.add(
      new MB().lathe(sph(br, br * 0.65, 4), 7, { color: lit([0.72, 1.0, 0.84], 0.35) }),
      M4.trs(bx, 0.03, bz),
    );
  }
  return mb;
};

export class SapPuddle {
  constructor(x, y, z, r = 1.65, dur = 8) {
    if (typeof x === 'object' && x !== null) {
      dur = z || 8; r = y || 1.65; z = x.z; y = x.y; x = x.x;
    }
    Object.assign(this, {
      x, y, z, r, dur, t: 0, squelch: 0, rot: Math.random() * TAU, kind: 'puddle',
    });
  }
  onGust(g, yaw = 0, d = 0) {
    if (this.dead || d > 7.5) return;
    this.dead = true;
    g.sfx('gust');
    for (let k = 0; k < 18; k++) {
      const a = yaw + (Math.random() - 0.5) * 1.4, sp = 5 + Math.random() * 8;
      g.fx.add(k % 3 ? 'soft' : 'spark', {
        x: this.x + (Math.random() - 0.5) * this.r, y: this.y + 0.15, z: this.z + (Math.random() - 0.5) * this.r,
        vx: Math.sin(a) * sp, vy: 1.5 + Math.random() * 2.5, vz: Math.cos(a) * sp,
        grav: 8, drag: 1.8, size: 0.14 + Math.random() * 0.14, life: 0.55,
        r: k % 2 ? 0.38 : 0.96, g: k % 2 ? 0.92 : 0.72, b: k % 2 ? 0.76 : 0.24, a: 0.85,
      });
    }
    g.ring(this.x, this.y + 0.08, this.z, this.r * 2.3, [0.45, 0.95, 0.78]);
  }
  update(g, dt) {
    this.t += dt;
    this.squelch = Math.max(0, this.squelch - dt);
    if (this.t >= this.dur) { this.dead = true; return; }
    const sc = smooth(0, 0.25, this.t) * (1 - smooth(this.dur - 0.7, this.dur, this.t));
    if (Math.random() < dt * 4.5) {
      const a = Math.random() * TAU, q = Math.random() * this.r * 0.75 * sc;
      g.fx.add('spark', {
        x: this.x + Math.cos(a) * q, y: this.y + 0.08, z: this.z + Math.sin(a) * q,
        vy: 0.55 + Math.random() * 0.4, size: 0.09 + Math.random() * 0.06, life: 0.65,
        r: 0.45, g: 0.96, b: 0.78, fadeIn: 0.15,
      });
    }
    const p = g.player;
    if (!p.busy && p.onGround && !p.swim && Math.hypot(p.x - this.x, p.z - this.z) < this.r * sc + p.r * 0.4 && Math.abs(p.y - this.y) < 0.75) {
      p.slow = 0.25;
      if (p.speed > 1.2 && this.squelch <= 0) {
        this.squelch = 0.42;
        g.sfx('puddle');
        g.fx.burst('soft', p.x, this.y + 0.1, p.z, 5, { speed: 1.8, up: 1.4, col: [[0.35, 0.88, 0.7], [0.95, 0.72, 0.2]], size: 0.13, life: 0.4, grav: 7 });
      }
    }
  }
  draw(g) {
    const T = g.time, sc = smooth(0, 0.25, this.t) * (1 - smooth(this.dur - 0.7, this.dur, this.t));
    if (sc <= 0.02) return;
    const pulse = 1 + Math.sin(T * 3.4 + this.rot) * 0.035;
    const m = M4.trs(this.x, this.y + 0.02, this.z, this.rot, 0, 0, this.r * sc * pulse, 1, this.r * sc / pulse);
    g.r.draw(kit(g, 'sapPuddle', sapPuddleMesh), g.mats.resin, m, { tint: [0.45, 0.9, 0.7, 0.88 * sc] });
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 0.05, this.z, T * 0.4, 0, 0, this.r * sc * 0.95), { tint: [0.35, 0.92, 0.75, 0.22 * sc] });
  }
}

function spawnPuddleCapped(g, x, y, z, r = 1.65) {
  const existing = g.ents.filter((e) => !e.dead && e.kind === 'puddle');
  if (existing.length >= 5) existing[0].dead = true;
  return g.spawn(new SapPuddle(x, y, z, r));
}

// Proyectil parabólico de savia: al caer crea un SapPuddle; el sombrero puede devolverlo.
export class SapBlob {
  constructor(x, y, z, vx, vy, vz, owner, pr = 1.65) {
    Object.assign(this, { x, y, z, vx, vy, vz, owner, pr, grav: 16, t: 0, reflected: false });
  }
  splat(g, makePool) {
    this.dead = true;
    g.sfx('puddle');
    g.fx.burst('soft', this.x, this.y + 0.1, this.z, 10, {
      speed: 2.8, up: 2.2, col: [[0.35, 0.9, 0.74], [0.98, 0.72, 0.2]], size: 0.18, life: 0.45, grav: 9,
    });
    if (makePool) {
      const gy = g.world.hAt(this.x, this.z);
      if (gy < 50 && !(g.world.waterAt(this.x, this.z) > gy + 0.2)) spawnPuddleCapped(g, this.x, gy, this.z, this.pr);
    }
  }
  update(g, dt) {
    this.t += dt;
    if (!this.reflected) this.vy -= this.grav * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    const p = g.player, w = g.world;
    if (Math.random() < dt * 28) {
      g.fx.add('soft', {
        x: this.x, y: this.y, z: this.z, size: 0.14, life: 0.34,
        r: this.reflected ? 1 : 0.35, g: this.reflected ? 0.85 : 0.9, b: this.reflected ? 0.3 : 0.72, a: 0.8,
      });
    }
    const gy = w.hAt(this.x, this.z);
    if (this.t > 4.5 || w.isWall(this.x, this.z) || this.y <= gy + 0.08) {
      return this.splat(g, !this.reflected);
    }
    if (!this.reflected) {
      if (Math.hypot(p.x - this.x, p.z - this.z) < 0.6 && Math.abs(p.y + 0.5 - this.y) < 0.85) {
        const res = p.hurt(g, 1, this.x - this.vx, this.z - this.vz);
        if (res === 'block' && this.owner && !this.owner.dead) {
          const dx = this.owner.x - this.x, dz = this.owner.z - this.z, dy = this.owner.y + (this.owner.hitY || 0.7) - this.y;
          const d = Math.hypot(dx, dy, dz) || 1;
          this.vx = dx / d * 15; this.vy = dy / d * 15; this.vz = dz / d * 15;
          this.reflected = true; this.t = 0;
        } else if (res) {
          this.splat(g, true);
        }
      }
    } else {
      for (const e of g.ents) {
        if (e.enemy && !e.dead && Math.hypot(e.x - this.x, e.z - this.z) < e.r + 0.35) {
          e.onHit(g, 3, this.x - this.vx, this.z - this.vz, 5, 'spit');
          return this.splat(g, false);
        }
      }
    }
  }
  draw(g) {
    const s = 0.24 + Math.sin(g.time * 16) * 0.03;
    g.r.draw(g.G.ball, g.mats.plainLit, M4.trs(this.x, this.y, this.z, 0, 0, 0, s, s * 1.15, s), {
      tint: this.reflected ? [1.6, 1.25, 0.35, 1] : [0.36, 0.95, 0.76, 1],
    });
    g.shadow(this.x, this.z, 0.26);
  }
}

// ================================================================ agalla de savia
// Variante húmeda y luminosa de la agalla; lanza arcos de savia pegajosa.
export class SapGall extends Enemy {
  constructor(s) {
    super(s);
    this.bestiaryId = 'sapgall';
    this.hp = this.maxHp = 4;
    this.r = 0.65;
    this.cool = 1.6 + Math.random();
    this.swell = 0;
    this.hitY = 0.75;
    this.top = 1.48;
    this.yaw = 0;
  }
  onHit(g, dmg, fx, fz, kb, src) {
    recordBestiary(g, this.bestiaryId);
    const r = super.onHit(g, dmg, fx, fz, 0, src);
    if (src === 'samara') this.stun = Math.max(this.stun, 2.0);
    this.kx = this.kz = 0;
    return r;
  }
  update(g, dt) {
    this.base(g, dt);
    const p = g.player, sp = hsp(g);
    if (this.stun > 0) return;
    const active = this.pd < 14 && !p.busy && Math.abs(p.y - this.y) < 4.5 && !(g.world.waterAt(this.x, this.z) > this.y + 0.6);
    if (active) {
      if (!this.seen) { this.seen = true; recordBestiary(g, this.bestiaryId); }
      this.yaw = angDamp(this.yaw, this.pa, 5 * sp, dt);
    }
    this.cool -= active ? dt * sp : 0;
    if (this.cool < 0.65 && active) {
      this.swell = damp(this.swell, 1, 8, dt);
      if (Math.random() < dt * 10) {
        g.fx.add('spark', {
          x: this.x + (Math.random() - 0.5) * 0.7, y: this.y + 1.15, z: this.z + (Math.random() - 0.5) * 0.7,
          vy: 0.9, size: 0.11, life: 0.45, r: 0.38, g: 0.95, b: 0.78,
        });
      }
    } else {
      this.swell = damp(this.swell, 0, 10, dt);
    }
    if (this.cool < 0) {
      this.cool = 2.8; this.swell = -0.45;
      g.sfx('spit'); g.sfx('puddle');
      const sx = this.x + Math.sin(this.yaw) * 0.55, sz = this.z + Math.cos(this.yaw) * 0.55, sy = this.y + 1.05;
      const lead = 0.25, tx = p.x + p.vx * lead, tz = p.z + p.vz * lead;
      const dx = tx - sx, dz = tz - sz, dy = p.y + 0.2 - sy, dist = Math.hypot(dx, dz);
      const grav = 16, T = clamp(dist / (6.8 * sp), 0.52, 1.3);
      g.spawn(new SapBlob(sx, sy, sz, dx / T, (dy + 0.5 * grav * T * T) / T, dz / T, this, 1.65));
    }
  }
  die(g) {
    recordBestiary(g, this.bestiaryId, true);
    g.fx.burst('soft', this.x, this.y + 0.7, this.z, 12, {
      speed: 3.2, up: 2.8, col: [[0.35, 0.9, 0.75], [0.98, 0.72, 0.2]], size: 0.24, life: 0.55, grav: 7,
    });
    super.die(g);
    g.spawn(new Corpse(this, (g2, c, k, ov) => {
      const s = 1.2;
      const m = M4.trs(c.x, this.y, c.z, c.yaw, 0, Math.sin(k * 28) * 0.2 * (1 - k), s * (1 + 0.35 * Math.sin(k * PI)), s * (1 - k * 0.9), s * (1 + 0.35 * Math.sin(k * PI)));
      drawFlower(g2,'sapgall',m,ov);
    }, { vy: 0, grav: 0, d: 0.42 }));
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), s = 1.2, sw = Math.max(0, this.swell);
    if (!this.kick) { this.kick = new Spring(150, 7); this.wob = new Spring(90, 5); this.psw = 0; this.mp = 0; }
    if (this.swell < -0.2 && this.psw > 0.4) { this.kick.v += 9.5; this.mp = 1; }
    this.psw = this.swell;
    if (this.flash > 0.9) this.wob.v += (Math.random() < 0.5 ? -1 : 1) * 1.2;
    this.mp = damp(this.mp, 0, 7, dt);
    const k = sw * 0.22, rx = -0.32 * sw + clamp(this.kick.step(0, dt), -0.6, 0.6), rz = Math.sin(T * 2.2) * 0.04 + clamp(this.wob.step(0, dt), -0.5, 0.5);
    const sh = sw > 0.72 ? Math.sin(T * 70) * 0.025 : 0;
    const br = Math.sin(T * 3.1) * 0.025, sy = (1 - k * 0.5 + br) * (1 + q), sxz = (1 + k) * (1 - q * 0.4);
    const m = M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, rz, s * sxz, s * sy, s * sxz);
    const ov = this.ov();
    drawFlower(g,'sapgall',m,ov,sw,this.mp,this);
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 1.28, this.z, T * 0.9, 0, 0, 0.9 + sw * 0.45), { tint: [0.35, 0.95, 0.8, 0.28 + sw * 0.3] });
    g.shadow(this.x, this.z, 0.72);
    this.stars(g);
  }
}

// ================================================================ gorgojo zapador
// Se entierra dejando un montículo móvil; el golpe en caída (onShock) lo expulsa aturdido.
const burrMoundMesh = () => {
  const mb = new MB();
  mb.lathe([[0.001, 0], [0.72, 0.02], [0.58, 0.22], [0.34, 0.36], [0.001, 0.4]], 10, {
    warp: (x, y, z, t, a) => {
      const k = 1 + 0.16 * Math.sin(a * 5) + 0.1 * Math.cos(a * 3);
      return [x * k, y * (1 + 0.14 * Math.sin(a * 4)), z * k];
    },
    color: (x, y, z, t, a, nx, ny) => {
      const s = 0.55 + 0.4 * ny + 0.12 * Math.sin(a * 7);
      return [0.46 * s, 0.34 * s, 0.21 * s, 1];
    },
  });
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU + 0.3;
    mb.add(
      new MB().lathe(sph(0.14, 0.1, 3), 6, { color: lit([0.52, 0.4, 0.26], 0.4) }),
      M4.trs(Math.cos(a) * 0.46, 0.08, Math.sin(a) * 0.46, a),
    );
  }
  return mb;
};

const burrClawMesh = (sd) => () => {
  const mb = new MB();
  tube(mb, [[0, 0, 0], [sd * 0.18, -0.02, 0.16], [sd * 0.24, -0.08, 0.36]], (t) => lerp(0.075, 0.05, t), 5, { color: () => [0.28, 0.2, 0.14, 1] });
  for (let k = -1; k <= 1; k++) {
    tube(mb, [[sd * 0.24, -0.08, 0.36], [sd * (0.28 + k * 0.05), -0.14, 0.52]], (t) => lerp(0.035, 0.008, t), 4, { color: () => [0.76, 0.68, 0.54, 1] });
  }
  return mb;
};

export class Burrower extends Enemy {
  constructor(s) {
    super(s);
    this.bestiaryId = 'burrower';
    this.hp = this.maxHp = 3;
    this.r = 0.58;
    this.hitY = 0.55;
    this.top = 1.1;
    this.airY = 0;
    this.vy = 0;
    this.walkT = Math.random() * 9;
    this.digSfx = 0;
    this.wait = 1 + Math.random() * 1.5;
    this.tx = this.x;
    this.tz = this.z;
  }
  onShock(g) {
    if (this.dead) return;
    recordBestiary(g, this.bestiaryId);
    this.st = 'stun';
    this.stun = 2.8;
    this.t = 0;
    this.airY = Math.max(this.airY, 0.15);
    this.vy = 9.2;
    this.flash = 0.9;
    g.sfx('emerge');
    g.sfx('bonk');
    g.hitstop(0.06);
    g.cam.shake = Math.max(g.cam.shake, 0.24);
    g.ring(this.x, this.y + 0.1, this.z, 3.2, [1, 0.9, 0.45]);
    g.fx.burst('soft', this.x, this.y + 0.3, this.z, 14, { speed: 4, up: 4.5, col: [[0.52, 0.38, 0.24], [0.7, 0.55, 0.36]], size: 0.26, life: 0.55, grav: 9 });
    g.fx.burst('spark', this.x, this.y + 0.6, this.z, 10, { speed: 3.5, up: 4, col: [1, 0.94, 0.5], size: 0.18, life: 0.45, grav: 5 });
  }
  onParry(g) {
    recordBestiary(g, this.bestiaryId);
    this.st = 'stun';
    this.stun = 2.8;
    this.t = 0;
    this.airY = Math.max(this.airY, 0.15);
    this.vy = 5.2;
    this.kx = -Math.sin(this.yaw) * 6;
    this.kz = -Math.cos(this.yaw) * 6;
    g.sfx('bonk');
    g.fx.burst('spark', this.x, this.y + 0.7, this.z, 10, { speed: 4, up: 3, col: [[1, 0.95, 0.6], [1, 1, 1]], size: 0.18, life: 0.4, grav: 5 });
  }
  onHit(g, dmg, fx, fz, kb, src) {
    recordBestiary(g, this.bestiaryId);
    if (this.st === 'dig' || this.st === 'warn') {
      if (src === 'shock') { this.onShock(g); return true; }
      g.sfx('clink');
      g.fx.burst('soft', this.x, this.y + 0.2, this.z, 6, { speed: 2.4, up: 2, col: [0.5, 0.38, 0.24], size: 0.22, life: 0.4, grav: 7 });
      if (src !== 'samara') {
        const a = Math.atan2(fx - this.x, fz - this.z);
        g.player.vx += Math.sin(a) * 3.5;
        g.player.vz += Math.cos(a) * 3.5;
      }
      return true;
    }
    return super.onHit(g, dmg, fx, fz, kb, src);
  }
  hurtReact() {
    if (this.st === 'leap') { this.st = 'out'; this.t = 0; }
  }
  update(g, dt) {
    this.base(g, dt);
    const w = g.world, p = g.player, sp = hsp(g);
    const gy = w.hAt(this.x, this.z);
    if (gy < 50) this.y = damp(this.y, gy, 14, dt);
    if (this.airY > 0 || this.vy > 0) {
      this.vy -= 24 * dt;
      this.airY += this.vy * dt;
      if (this.airY <= 0) {
        this.airY = 0;
        if (this.vy < -4) {
          g.sfx('land');
          g.fx.burst('soft', this.x, this.y + 0.1, this.z, 7, { speed: 2.2, up: 1.2, col: [0.52, 0.4, 0.25], size: 0.2, life: 0.4, grav: 5 });
        }
        this.vy = 0;
        if (this.st === 'leap') { this.st = 'out'; this.t = 0; }
      }
    }
    if (this.st === 'stun') {
      if (this.stun <= 0 && this.airY <= 0) {
        this.st = 'dig'; this.t = 0; g.sfx('burrow');
        g.fx.burst('soft', this.x, this.y + 0.2, this.z, 9, { speed: 2.5, up: 2, col: [0.5, 0.38, 0.24], size: 0.22, life: 0.45, grav: 7 });
      }
      return;
    }
    if (this.stun > 0 || this.stag > 0) return;
    if (this.st === 'idle') {
      this.wait -= dt;
      if (this.wait < 0) {
        const a = Math.random() * TAU, d = 1 + Math.random() * 2.2;
        this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d;
        this.wait = 2 + Math.random() * 2;
      }
      if (Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4) {
        this.yaw = angDamp(this.yaw, Math.atan2(this.tx - this.x, this.tz - this.z), 5, dt);
        w.move(this, Math.sin(this.yaw) * 1.1 * sp * dt, Math.cos(this.yaw) * 1.1 * sp * dt, this.r, { noDrop: true, noWater: true });
        this.walkT += dt * 6;
      }
      if (this.pd < 10 && !p.busy && Math.abs(p.y - this.y) < 2.5) {
        recordBestiary(g, this.bestiaryId);
        this.st = 'dig'; this.t = 0; g.sfx('burrow');
        g.fx.burst('soft', this.x, this.y + 0.2, this.z, 10, { speed: 2.8, up: 2.4, col: [0.5, 0.38, 0.24], size: 0.24, life: 0.5, grav: 7 });
      }
    } else if (this.st === 'dig') {
      this.yaw = angDamp(this.yaw, this.pa, 7 * sp, dt);
      w.move(this, Math.sin(this.yaw) * 3.8 * sp * dt, Math.cos(this.yaw) * 3.8 * sp * dt, this.r, { noDrop: true, noWater: true });
      this.walkT += dt * 16 * sp;
      this.digSfx -= dt * sp;
      if (this.digSfx <= 0) { this.digSfx = 0.58; g.sfx('burrow'); }
      if (Math.random() < dt * 26) {
        g.fx.add('soft', {
          x: this.x + (Math.random() - 0.5) * 0.7, y: this.y + 0.14, z: this.z + (Math.random() - 0.5) * 0.7,
          vx: (Math.random() - 0.5) * 1.5, vy: 1.4 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 1.5,
          grav: 8, size: 0.2, life: 0.42, r: 0.52, g: 0.4, b: 0.26, a: 0.8,
        });
      }
      if (this.pd > 16 || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < 2.2 && this.t > 0.55) {
        this.st = 'warn'; this.t = 0; g.sfx('burrow');
        g.fx.add('spark', { x: this.x, y: this.y + 0.65, z: this.z, size: 0.85, life: 0.32, r: 1, g: 0.82, b: 0.25, spin: 8 });
      }
    } else if (this.st === 'warn') {
      this.yaw = angDamp(this.yaw, this.pa, 9 * sp, dt);
      if (Math.random() < dt * 24) {
        g.fx.add('soft', {
          x: this.x + (Math.random() - 0.5) * 0.6, y: this.y + 0.16, z: this.z + (Math.random() - 0.5) * 0.6,
          vy: 2.2, grav: 9, size: 0.16, life: 0.35, r: 0.58, g: 0.44, b: 0.28, a: 0.85,
        });
      }
      if (this.t > 0.55 / sp) {
        this.st = 'leap'; this.t = 0; this.airY = 0.1; this.vy = 6.2; this.lyaw = this.pa; this.didHit = false;
        g.sfx('emerge');
        g.fx.burst('soft', this.x, this.y + 0.25, this.z, 12, { speed: 3.4, up: 3.6, col: [[0.52, 0.38, 0.24], [0.7, 0.56, 0.36]], size: 0.24, life: 0.5, grav: 9 });
      }
    } else if (this.st === 'leap') {
      w.move(this, Math.sin(this.lyaw) * 7.2 * sp * dt, Math.cos(this.lyaw) * 7.2 * sp * dt, this.r, { noDrop: true, noWater: true });
      this.yaw = this.lyaw; this.walkT += dt * 32;
      if (!this.didHit && this.pd < this.r + p.r + 0.35 && Math.abs(p.y - (this.y + this.airY)) < 1.2) {
        this.didHit = true;
        const res = p.hurt(g, 1, this.x, this.z);
        if (this.st === 'stun') return;
        if (res === 'block') {
          this.kx = -Math.sin(this.lyaw) * 5.5; this.kz = -Math.cos(this.lyaw) * 5.5;
          this.stun = 1.2; this.st = 'out'; this.t = 0;
        }
      }
      if (this.t > 0.9 && this.airY <= 0) { this.st = 'out'; this.t = 0; }
    } else if (this.st === 'out') {
      this.yaw = angDamp(this.yaw, this.pa, 4 * sp, dt);
      this.walkT += dt * 8;
      if (this.t > 2.2 / sp) {
        this.st = 'dig'; this.t = 0; g.sfx('burrow');
        g.fx.burst('soft', this.x, this.y + 0.2, this.z, 10, { speed: 2.6, up: 2.2, col: [0.5, 0.38, 0.24], size: 0.22, life: 0.45, grav: 7 });
      }
    }
  }
  die(g) {
    recordBestiary(g, this.bestiaryId, true);
    super.die(g);
    g.spawn(new Corpse(this, (g2, c, k, ov) => {
      g2.r.draw(fauna(g2,'burrower').body, g2.mats.plainLit, M4.trs(c.x, c.y + 0.3, c.z, c.yaw, k * 10, 0, 1 - smooth(0.55, 1, k)), ov);
    }));
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov();
    const buried = this.st === 'dig' || this.st === 'warn';
    if (buried) {
      const tr = this.st === 'warn' ? Math.sin(T * 72) * 0.07 : 0;
      const pulse = 1 + Math.sin(T * 14) * 0.08;
      if(this.st==='warn'){
        const k=smooth(0,.35,this.t);
        for(let i=0;i<5;i++){
          const a=i*TAU/5,h=.29*k+.045*Math.sin(T*18+i);
          g.r.draw(fauna(g,'burrower').splinter,g.mats.plainLit,M4.trs(this.x+.63*Math.sin(a),this.y+h-.21,this.z+.63*Math.cos(a),a,-.7*k,0,.7+k*.43),ov);
        }
      }
      g.r.draw(kit(g, 'burrMound', burrMoundMesh), g.mats.plain, M4.trs(this.x + tr, this.y - 0.02, this.z, T * 1.4, 0, 0, pulse, 1 / pulse, pulse), ov);
      if (this.st === 'warn') {
        const peek = smooth(0, 0.55, this.t) * 0.26;
        const head=M4.trs(this.x+tr,this.y-.34+peek,this.z,this.yaw,-.35,0,.92);
        g.r.draw(fauna(g,'burrower').body,g.mats.plainLit,head,ov); expression(g,'burrower',head,ov,this);
      }
      g.shadow(this.x, this.z, 0.82);
      return;
    }
    const fl = this.st === 'stun' ? 1 : 0;
    const rx = this.st === 'leap' ? -0.35 : 0.06;
    const rz = fl ? PI + Math.sin(T * 11) * 0.22 : Math.sin(this.walkT) * 0.07;
    const M = M4.trs(this.x, this.y + this.airY + fl * 0.52, this.z, this.yaw, rx, rz, 1 + q, 1 - q * 0.5, 1 + q);
    g.r.draw(fauna(g,'burrower').body, g.mats.plainLit, M, ov);
    expression(g,'burrower',M,ov,this);
    const dig = fl ? Math.sin(T * 26) * 0.6 : Math.sin(this.walkT * 1.6) * 0.45;
    g.r.draw(kit(g, 'burrClawL', burrClawMesh(-1)), g.mats.plain, M4.mul(M, M4.trs(-0.24, 0.24, 0.42, 0, dig, 0)), ov);
    g.r.draw(kit(g, 'burrClawR', burrClawMesh(1)), g.mats.plain, M4.mul(M, M4.trs(0.24, 0.24, 0.42, 0, -dig, 0)), ov);
    g.shadow(this.x, this.z, 0.65);
    this.stars(g);
  }
}

// ================================================================ ciempiés de corteza
// 5 segmentos articulados siguiendo el rastro; cabeza blindada frontal, flancos/cola vulnerables.
const centLegsMesh = (ph) => () => {
  const mb = new MB();
  for (const sd of [-1, 1]) {
    const z = ph ? 0.1 : -0.1;
    tube(mb, [[sd * 0.3, 0.16, z], [sd * 0.54, 0.18, z], [sd * 0.64, 0, z]], 0.028, 4, { color: () => [0.85, 0.56, 0.2, 1] });
  }
  return mb;
};

const SEG_COUNT = 5, SEG_DIST = 0.62;

export class Centipede extends Enemy {
  constructor(s) {
    super(s);
    this.bestiaryId = 'centipede';
    this.hp = this.maxHp = 5;
    this.r = 0.72;
    this.hitY = 0.45;
    this.top = 0.95;
    this.walkT = Math.random() * 9;
    this.wait = 1 + Math.random() * 2;
    this.tx = this.x;
    this.tz = this.z;
    this.segs = Array.from({ length: SEG_COUNT }, (_, i) => ({
      x: this.x - Math.sin(this.yaw) * i * SEG_DIST,
      y: this.y,
      z: this.z - Math.cos(this.yaw) * i * SEG_DIST,
      yaw: this.yaw,
    }));
  }
  onParry(g) {
    recordBestiary(g, this.bestiaryId);
    this.stun = 2.6;
    this.st = 'rest';
    this.t = 0;
    this.kx = -Math.sin(this.yaw) * 6;
    this.kz = -Math.cos(this.yaw) * 6;
    g.sfx('bonk');
    g.fx.burst('spark', this.x, this.y + 0.6, this.z, 12, { speed: 4, up: 3, col: [[1, 0.95, 0.6], [1, 1, 1]], size: 0.2, life: 0.4, grav: 5 });
  }
  onHit(g, dmg, fx, fz, kb, src) {
    recordBestiary(g, this.bestiaryId);
    const from = Math.atan2(fx - this.x, fz - this.z);
    const front = Math.abs(angDiff(this.yaw, from)) < 0.95;
    const pierce = this.stun > 0 || src === 'samara' || src === 'ram' || src === 'shock';
    if (front && !pierce) {
      g.sfx('clink');
      this.clang = 1;
      g.fx.burst('spark', this.x + Math.sin(this.yaw) * 0.55, this.y + 0.45, this.z + Math.cos(this.yaw) * 0.55, 7, { speed: 3.5, up: 2, col: [1, 0.92, 0.65], size: 0.16, life: 0.28, grav: 5 });
      const p = g.player;
      p.vx += Math.sin(from) * 4.5; p.vz += Math.cos(from) * 4.5;
      g.cam.shake = Math.max(g.cam.shake, 0.08);
      return true;
    }
    const r = super.onHit(g, dmg, fx, fz, kb, src);
    if (src === 'samara' || src === 'ram' || src === 'shock') {
      this.stun = Math.max(this.stun, 2.4);
      if (src === 'ram' || src === 'shock') g.sfx('bonk');
    }
    return r;
  }
  hurtReact() {
    if (this.st === 'coil' || this.st === 'dash') { this.st = 'rest'; this.t = 0; }
  }
  updateSegs(g, dt) {
    const w = g.world, S = this.segs;
    S[0].x = this.x; S[0].y = this.y; S[0].z = this.z; S[0].yaw = this.yaw;
    for (let i = 1; i < S.length; i++) {
      const a = S[i - 1], b = S[i];
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.001;
      if (d > 0.001) {
        b.x = a.x - (dx / d) * SEG_DIST;
        b.z = a.z - (dz / d) * SEG_DIST;
        b.yaw = Math.atan2(dx, dz);
      }
      const gy = w.hAt(b.x, b.z);
      if (gy < 50) b.y = damp(b.y, gy, 14, dt);
    }
  }
  update(g, dt) {
    this.base(g, dt);
    const w = g.world, p = g.player, sp = hsp(g);
    const gy = w.hAt(this.x, this.z);
    if (gy < 50) this.y = damp(this.y, gy, 14, dt);
    this.clang = Math.max(0, (this.clang || 0) - dt * 5);
    if (this.stun > 0 || this.stag > 0) {
      this.updateSegs(g, dt);
      return;
    }
    const go = (ang, speed) => {
      this.yaw = angDamp(this.yaw, ang, 6.5 * sp, dt);
      const hit = w.move(this, Math.sin(this.yaw) * speed * dt, Math.cos(this.yaw) * speed * dt, this.r * 0.85, { noDrop: true, noWater: true });
      this.walkT += speed * dt * 6;
      return hit;
    };
    if (this.st === 'idle') {
      this.wait -= dt;
      if (this.wait < 0) {
        const a = Math.random() * TAU, d = 1.5 + Math.random() * 2.5;
        this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d;
        this.wait = 2.2 + Math.random() * 2;
      }
      if (Math.hypot(this.tx - this.x, this.tz - this.z) > 0.5) {
        go(Math.atan2(this.tx - this.x, this.tz - this.z), 1.5 * sp);
      }
      if (this.pd < 10 && !p.busy && Math.abs(p.y - this.y) < 2.4) {
        recordBestiary(g, this.bestiaryId);
        this.st = 'slither'; this.t = 0; g.sfx('alert');
      }
    } else if (this.st === 'slither') {
      const weave = Math.sin(this.t * 4.2) * 0.44;
      go(this.pa + weave, 3.6 * sp);
      if (this.pd > 16 || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < 4.8 && this.t > 0.85 && Math.abs(angDiff(this.yaw, this.pa)) < 0.7) {
        this.st = 'coil'; this.t = 0; g.sfx('shell');
        g.fx.add('spark', { x: this.x + Math.sin(this.yaw) * 0.6, y: this.y + 0.55, z: this.z + Math.cos(this.yaw) * 0.6, size: 0.8, life: 0.3, r: 1, g: 0.78, b: 0.25, spin: 7 });
      }
    } else if (this.st === 'coil') {
      this.yaw = angDamp(this.yaw, this.pa, 7 * sp, dt);
      w.move(this, -Math.sin(this.yaw) * 1.1 * dt, -Math.cos(this.yaw) * 1.1 * dt, this.r * 0.85, { noDrop: true, noWater: true });
      if (this.t > 0.55 / sp) { this.st = 'dash'; this.t = 0; this.cyaw = this.yaw; g.sfx('charge'); }
    } else if (this.st === 'dash') {
      const hit = w.move(this, Math.sin(this.cyaw) * 9.2 * sp * dt, Math.cos(this.cyaw) * 9.2 * sp * dt, this.r * 0.85, { noDrop: true, noWater: true });
      this.yaw = this.cyaw; this.walkT += dt * 34 * sp;
      if (Math.random() < dt * 28) {
        g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.6, size: 0.18, grow: 1.4, life: 0.36, r: 0.75, g: 0.68, b: 0.52, a: 0.5 });
      }
      if (this.pd < this.r + p.r + 0.2 && Math.abs(p.y - this.y) < 1.1) {
        const res = p.hurt(g, 1, this.x, this.z);
        if (this.stun > 0) { this.updateSegs(g, dt); return; }
        if (res === 'block') {
          this.stun = 1.6; this.kx = -Math.sin(this.cyaw) * 5.5; this.kz = -Math.cos(this.cyaw) * 5.5;
          this.st = 'rest'; this.t = 0;
        } else if (res) {
          this.st = 'rest'; this.t = 0;
        }
      }
      if (hit || this.t > 0.62 / sp) { this.st = 'rest'; this.t = 0; }
    } else if (this.st === 'rest') {
      if (this.t > 0.9 / sp) { this.st = 'slither'; this.t = 0; }
    }
    this.updateSegs(g, dt);
  }
  die(g) {
    recordBestiary(g, this.bestiaryId, true);
    super.die(g);
    const snap = this.segs.map((s) => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw }));
    g.spawn(new Corpse(this, (g2, c, k, ov) => {
      const sc = 1 - smooth(0.5, 1, k);
      for (let i = 0; i < snap.length; i++) {
        const sg = snap[i];
        const m = M4.trs(sg.x, sg.y + 0.2 + Math.sin(k * PI) * (0.9 + i * 0.12), sg.z, sg.yaw + k * (4 + i), k * 9, 0, sc);
        g2.r.draw(fauna(g2,'centipede')[i===0?'body':i===SEG_COUNT-1?'tail':'seg'], g2.mats.plain, m, ov);
      }
    }));
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov();
    const mBody = g.mats.enamel, mPlain = g.mats.plainLit;
    const coil = this.st === 'coil' ? smooth(0, 0.55, this.t) : 0;
    for (let i = SEG_COUNT - 1; i >= 0; i--) {
      const sg = this.segs[i];
      const sh = this.st === 'coil' ? Math.sin(T * 65 + i) * 0.03 * coil :
        this.st==='idle'?.074*Math.sin(5.3*T-1.6*i):0;
      const rz = this.stun > 0 ? Math.sin(T * 9 + i * 0.9) * 0.45 : Math.sin(this.walkT + i * 1.1) * 0.08;
      const rx = i === 0 && coil ? -0.3 * coil : 0;
      const sc = i === 0 ? 1.05 : i === SEG_COUNT - 1 ? 0.92 : 1 - i * 0.03;
      const M = M4.trs(sg.x + sh, sg.y, sg.z, sg.yaw, rx, rz, sc * (1 + q * 0.6), sc * (1 - q * 0.35), sc * (1 + q * 0.6));
      if (i === 0) {
        expression(g,'centipede',M,ov,this);
        g.r.draw(fauna(g,'centipede').body, mBody, M, ov);
      } else if (i === SEG_COUNT - 1) {
        g.r.draw(fauna(g,'centipede').tail, mBody, M, ov);
      } else {
        g.r.draw(fauna(g,'centipede').seg, mBody, M, ov);
        const w = this.stun > 0 ? T * 22 + i : this.walkT + i * 1.15+.46*Math.sin(T*13+i*3.5);
        g.r.draw(kit(g, 'centLegsA', centLegsMesh(0)), mPlain, M4.mul(M, M4.trs(0, 0, Math.sin(w) * 0.08)), ov);
        g.r.draw(kit(g, 'centLegsB', centLegsMesh(1)), mPlain, M4.mul(M, M4.trs(0, 0, -Math.sin(w) * 0.08)), ov);
      }
      if (i === 0 || i === 2 || i === 4) g.shadow(sg.x, sg.z, 0.52 * sc);
    }
    this.stars(g);
  }
}

// ================================================================ jefe: El Ciervo Volante
// Jefe de Las Raíces Hundidas (18 HP).
// Fase 1 (100-55 %): acecho, barrido con astas (parryable -> vuelca 2.8 s) y embestida de pinza contra pared.
// Fase 2 (<55 %): salto pesado con onda expansiva (saltar/planear) + 2 charcos de savia (Vendaval).
const stagBellyMesh = () => new MB().lathe(sph(0.86, 0.32, 6), 10, {
  color: (x, y, z, t, a, nx, ny) => {
    const s = 0.75 + 0.3 * (-ny);
    return [1.0 * s, 0.78 * s, 0.24 * s, 1];
  },
});

const stagJawMesh = (sd) => () => {
  const mb = new MB();
  const col = (t, nx, ny) => {
    const s = 0.58 + 0.42 * ny;
    return [lerp(.24,1.22,t)*s, lerp(.22,.91,t)*s, lerp(.27,.44,t)*s, 1];
  };
  // asta principal curvada de ciervo volante
  tube(mb, [
    [0, 0, 0],
    [sd * 0.34, 0.14, 0.58],
    [sd * 0.54, 0.34, 1.24],
    [sd * 0.32, 0.48, 1.78],
    [sd * 0.02, 0.54, 2.02],
  ], (t) => lerp(0.19, 0.045, t), 6, { color: col });
  // punta bifurcada y dientes internos
  tube(mb, [[sd * 0.32, 0.48, 1.78], [sd * 0.16, 0.78, 2.04]], (t) => lerp(0.085, 0.025, t), 5, { color: col });
  tube(mb, [[sd * 0.5, 0.28, 1.05], [sd * 0.2, 0.28, 1.15]], (t) => lerp(0.08, 0.02, t), 5, { color: col });
  tube(mb, [[sd * 0.44, 0.38, 1.48], [sd * 0.22, 0.38, 1.54]], (t) => lerp(0.065, 0.018, t), 4, { color: col });
  return mb;
};

const stagWingMesh = () => {
  const mb = new MB(), c0 = [0.95, 0.72, 0.28, 1], c1 = [0.7, 0.42, 0.14, 1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  mb.quad([[0, 0, 0.2], [1.9, 0.15, 0.05], [1.75, 0.1, -0.75], [0.1, 0, -0.45]], uv, [c1, c0, c0, c1], [0, 1, 0]);
  mb.quad([[0.1, 0, -0.45], [1.75, 0.1, -0.75], [1.9, 0.15, 0.05], [0, 0, 0.2]], uv, [c1, c0, c0, c1], [0, -1, 0]);
  return mb;
};

export class StagBoss extends Enemy {
  constructor(s) {
    super(s);
    this.boss = true;
    this.bestiaryId = 'stag';
    this.name = 'El Ciervo Volante';
    this.hp = this.maxHp = 18;
    this.st = 'sleep';
    this.yaw = 0;
    this.r = 1.65;
    this.hitY = 1.15;
    this.top = 2.8;
    this.airY = 0;
    this.vy = 0;
    this.walkT = 0;
    this.jaw = 0;
    this.sweepA = 0;
    this.flipped = 0;
    this.didP2 = false;
    this.cycle = 0;
    this.dealt = 0;
    this.waves = [];
  }
  get phase2() { return this.hp <= this.maxHp * 0.55; }
  wake(g) {
    recordBestiary(g, this.bestiaryId);
    this.st = 'roar'; this.t = 0; this.roared = false;
    g.sfx('roar'); g.cam.shake = 0.4;
  }
  onParry(g) {
    if (this.st === 'sleep' || this.dead) return;
    this.stun = 2.8; this.st = 'stun'; this.t = 0; this.flipped = 1; this.dealt = 0; this.roared = false;
    g.world.move(this, -Math.sin(this.yaw) * 1.2, -Math.cos(this.yaw) * 1.2, this.r, {});
    g.sfx('bonk'); g.sfx('crash'); g.cam.shake = Math.max(g.cam.shake, 0.4);
    g.fx.burst('spark', this.x, this.y + 1.4, this.z, 16, { speed: 5, up: 3.5, col: [[1, 0.95, 0.55], [1, 1, 1]], size: 0.25, life: 0.45, grav: 4 });
  }
  onShock(g) {
    if (this.st === 'sleep' || this.dead) return;
    this.onHit(g, 2, g.player.x, g.player.z, 3, 'shock');
  }
  onHit(g, dmg, fx, fz, kb, src) {
    if (this.st === 'sleep' || this.dead) return false;
    recordBestiary(g, this.bestiaryId);
    const from = Math.atan2(fx - this.x, fz - this.z);
    const behind = Math.abs(angDiff(this.yaw, from)) > 1.55;
    const open = this.stun > 0 || this.st === 'stun' || this.st === 'jumpLand' || src === 'shock';
    if (!open && !behind) {
      g.sfx('clink');
      g.fx.burst('spark', lerp(this.x, fx, 0.6), this.y + 1.1, lerp(this.z, fz, 0.6), 7, { speed: 3.5, up: 2, col: [1, 0.95, 0.7], size: 0.18, life: 0.25, grav: 5 });
      if (src !== 'samara') { g.player.vx = Math.sin(from) * 5.5; g.player.vz = Math.cos(from) * 5.5; }
      return true;
    }
    if (src === 'samara') dmg = 0.5;
    else if (this.stun > 0.3) { dmg += 1; g.ring(this.x, this.y + 1.1, this.z, 3.2, [1, 0.9, 0.4]); g.sfx('crit'); }
    this.hp -= dmg; this.flash = 1; this.dealt += dmg;
    g.sfx('bosshit'); g.hitstop(0.07); g.cam.shake = Math.max(g.cam.shake, 0.18);
    g.fx.burst('spark', lerp(this.x, fx, 0.5), this.y + 1.2, lerp(this.z, fz, 0.5), 14, { speed: 5, up: 3, col: [[1, 0.85, 0.3], [1, 1, 0.8]], size: 0.26, life: 0.35, grav: 4 });
    if (this.hp <= 0) {
      this.die(g);
    } else if (this.phase2 && !this.didP2) {
      this.didP2 = true; this.stun = 0; this.flipped = 0; this.st = 'roar'; this.t = 0; this.roared = false;
      g.sfx('roar'); g.cam.shake = 0.45;
    } else if (this.st === 'stun' && this.dealt >= 6) {
      this.stun = 0; this.flipped = 0; this.st = 'roar'; this.t = 0; this.roared = false;
      g.sfx('roar'); g.cam.shake = 0.35;
    }
    return true;
  }
  die(g) {
    recordBestiary(g, this.bestiaryId, true);
    this.hittable = false;
    this.waves = [];
    g.sfx('crash'); g.cam.shake = 0.55; g.hitstop(0.12);
    g.fx.burst('spark', this.x, this.y + 1.2, this.z, 32, { speed: 7, up: 5, col: [[1, 0.82, 0.3], [1, 1, 0.85]], size: 0.36, life: 0.8, grav: 5 });
    super.die(g);
    g.spawn(new Corpse(this, (g2, c, k, ov) => {
      const sc = 1 - smooth(0.55, 1, k);
      g2.r.draw(fauna(g2,'stag').body,g2.mats.plainLit, M4.trs(c.x, c.y + 0.6, c.z, c.yaw, k * 6, PI * k, sc), ov);
    }, { vy: 6, d: 0.75 }));
    g.event('stagDead', this);
  }
  update(g, dt) {
    this.base(g, dt);
    const w = g.world, p = g.player, P2 = this.phase2, sp = hsp(g);
    // ondas expansivas activas de la fase 2
    for (const q of this.waves) {
      q.r += q.sp * dt;
      if (Math.random() < dt * 36) {
        const a = Math.random() * TAU;
        g.fx.add('spark', { x: q.x + Math.cos(a) * q.r, y: q.y + 0.15, z: q.z + Math.sin(a) * q.r, vy: 1.2, size: 0.18, life: 0.3, r: 1, g: 0.82, b: 0.3 });
      }
      if (!q.hit && !p.busy) {
        const dp = Math.hypot(p.x - q.x, p.z - q.z);
        if (Math.abs(dp - q.r) < 0.72 && p.y < q.y + 0.85) {
          q.hit = true;
          p.hurt(g, 1, q.x, q.z, { unblockable: true });
        }
      }
    }
    this.waves = this.waves.filter((q) => q.r < q.maxR);

    if (this.st === 'sleep') return;
    if(this.st==='stalk'&&!p.busy&&!this.saluted&&p.state==='guard'&&p.t>.24&&this.pd<10){
      this.saluted=true;this.bowTime=1.41;this.t=0;g.sfx('call');g.ring(this.x,this.y+.08,this.z,4.2,[1,.78,.32]);
    }
    if(this.bowTime>0&&this.st==='stalk'&&!p.busy){
      this.bowTime-=dt;this.t=0;
      this.yaw=angDamp(this.yaw,this.pa,4,dt);
      if(this.bowTime<=.59&&this.bowTime+dt>.59){g.sfx('reply');g.input.rumble(.16,80);}
      if(this.bowTime<=0){this.st='chargeWind';this.t=0;g.sfx('bosswind');}
      return;
    }
    if (this.st !== 'jumpAir') {
      const gy = w.hAt(this.x, this.z);
      if (gy < 50) this.y = damp(this.y, gy, 12, dt);
    }
    this.jaw = damp(this.jaw, 0, 8, dt);
    this.sweepA = damp(this.sweepA, 0, 9, dt);

    if (this.st === 'stun') {
      this.flipped = damp(this.flipped, 1, 10, dt);
      if (this.stun <= 0) { this.flipped = 0; this.st = 'stalk'; this.t = 0; g.sfx('hop'); }
      return;
    }
    this.flipped = damp(this.flipped, 0, 10, dt);

    if (this.st === 'roar') {
      this.jaw = 0.55;
      if (this.t > 0.35 && !this.roared) {
        this.roared = true;
        g.ring(this.x, this.y + 0.15, this.z, 8.5, [1, 0.78, 0.35]);
        g.cam.shake = 0.42;
        if (this.pd < 4.4) {
          const res = p.hurt(g, 1, this.x, this.z);
          if (this.st === 'stun') return;
          if (res === 'block') { p.vx += Math.sin(this.pa) * 8; p.vz += Math.cos(this.pa) * 8; }
        }
      }
      if (this.t > 1.05) { this.st = 'stalk'; this.t = 0; this.roared = false; }
    } else if (this.st === 'stalk') {
      this.yaw = angDamp(this.yaw, this.pa, 3.2 * sp, dt);
      this.walkT += dt * 7 * sp;
      if (this.pd > 3.6) w.move(this, Math.sin(this.yaw) * (P2 ? 2.8 : 2.2) * sp * dt, Math.cos(this.yaw) * (P2 ? 2.8 : 2.2) * sp * dt, this.r, {});
      if (this.t > (P2 ? 1.05 : 1.5) / sp && !p.busy) {
        const c = this.cycle++;
        if (P2 && c % 4 === 2) {
          this.st = 'jumpWind'; this.t = 0; g.sfx('buzz'); g.sfx('bosswind');
        } else if (P2 && c % 4 === 3) {
          this.st = 'spitWind'; this.t = 0; g.sfx('windup');
        } else if (this.pd < 5.4 && c % 2 === 0) {
          this.st = 'sweepWind'; this.t = 0; g.sfx('windup');
          g.fx.add('spark', { x: this.x + Math.sin(this.yaw) * 1.8, y: this.y + 1.3, z: this.z + Math.cos(this.yaw) * 1.8, size: 1.1, life: 0.36, r: 1, g: 0.85, b: 0.3, spin: 8 });
        } else {
          this.st = 'chargeWind'; this.t = 0; g.sfx('bosswind');
        }
      }
    } else if (this.st === 'sweepWind') {
      if (this.t < 0.42 / sp) this.yaw = angDamp(this.yaw, this.pa, 6 * sp, dt);
      this.jaw = 0.65;
      this.sweepA = lerp(0, -1.05, smooth(0, 0.55 / sp, this.t));
      if (this.t > 0.68 / sp) { this.st = 'sweep'; this.t = 0; this.sweepHit = false; g.sfx('spin'); }
    } else if (this.st === 'sweep') {
      const k = clamp(this.t / 0.34, 0, 1);
      this.sweepA = lerp(-1.05, 1.25, smooth(0, 1, k));
      this.jaw = 0.25;
      if (!this.sweepHit && this.t > 0.08 && this.t < 0.32 && this.pd < 4.1 && Math.abs(angDiff(this.yaw, this.pa)) < 1.35 && Math.abs(p.y - this.y) < 1.5) {
        this.sweepHit = true;
        const res = p.hurt(g, 2, this.x, this.z);
        if (this.st === 'stun') return;
        if (res === 'block') { p.vx += Math.sin(this.pa) * 7; p.vz += Math.cos(this.pa) * 7; }
      }
      if (this.t > 0.5) { this.st = 'stalk'; this.t = 0; }
    } else if (this.st === 'chargeWind') {
      if (this.t < 0.55 / sp) this.yaw = angDamp(this.yaw, this.pa, 7 * sp, dt);
      w.move(this, -Math.sin(this.yaw) * 1.1 * dt, -Math.cos(this.yaw) * 1.1 * dt, this.r, {});
      this.jaw = 0.72;
      if (this.t > 0.85 / sp) { this.st = 'charge'; this.t = 0; g.sfx('bosscharge'); }
    } else if (this.st === 'charge') {
      const speed = (P2 ? 15.5 : 13.0) * sp, ox = this.x, oz = this.z;
      w.move(this, Math.sin(this.yaw) * speed * dt, Math.cos(this.yaw) * speed * dt, this.r, {});
      this.walkT += dt * 42 * sp;
      this.jaw = Math.sin(this.t * 28) * 0.16;
      const moved = Math.hypot(this.x - ox, this.z - oz);
      g.cam.shake = Math.max(g.cam.shake, 0.06);
      if (Math.random() < dt * 50) {
        g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * 1.8, y: this.y + 0.2, z: this.z + (Math.random() - 0.5) * 1.8, vy: 1, size: 0.34, grow: 1.5, life: 0.45, r: 0.5, g: 0.38, b: 0.25, a: 0.6 });
      }
      if (this.pd < this.r + p.r + 0.35 && Math.abs(p.y - this.y) < 1.5) {
        const res = p.hurt(g, 2, this.x, this.z);
        if (this.st === 'stun') return;
        if (res === 'block') { p.vx += Math.sin(this.yaw) * 9; p.vz += Math.cos(this.yaw) * 9; }
      }
      if (moved < speed * dt * 0.35 && this.t > 0.12) {
        this.st = 'stun'; this.stun = P2 ? 2.8 : 3.2; this.flipped = 1; this.t = 0; this.dealt = 0;
        g.sfx('crash'); g.cam.shake = 0.55; g.hitstop(0.08);
        const fx = this.x + Math.sin(this.yaw) * 2.2, fz = this.z + Math.cos(this.yaw) * 2.2;
        g.fx.burst('soft', fx, this.y + 1, fz, 18, { speed: 4.2, up: 3.2, col: [[0.55, 0.4, 0.26], [0.75, 0.6, 0.4]], size: 0.4, life: 0.7, grav: 3, extra: { grow: 1.2 } });
        g.fx.burst('spark', fx, this.y + 1.2, fz, 12, { speed: 4.5, up: 4, col: [1, 0.88, 0.4], size: 0.22, life: 0.5, grav: 5 });
      } else if (this.t > 1.45 / sp) {
        this.st = 'stalk'; this.t = 0;
      }
    } else if (this.st === 'jumpWind') {
      this.yaw = angDamp(this.yaw, this.pa, 6 * sp, dt);
      if (this.t > 0.72 / sp) {
        this.st = 'jumpAir'; this.t = 0; this.airY = 0.1; this.vy = 13.5;
        const d = clamp(this.pd, 0, 8.5), dur = 1.04;
        this.jvx = Math.sin(this.pa) * d / dur;
        this.jvz = Math.cos(this.pa) * d / dur;
        g.sfx('emerge'); g.sfx('flap');
      }
    } else if (this.st === 'jumpAir') {
      w.move(this, this.jvx * dt, this.jvz * dt, this.r, {});
      this.vy -= 26 * dt;
      this.airY += this.vy * dt;
      if (this.airY <= 0) {
        this.airY = 0; this.vy = 0; this.st = 'jumpLand'; this.t = 0;
        const gy = w.hAt(this.x, this.z); if (gy < 50) this.y = gy;
        g.sfx('crash'); g.cam.shake = 0.55; g.hitstop(0.06);
        g.ring(this.x, this.y + 0.14, this.z, 7.5, [1, 0.84, 0.35]);
        g.fx.burst('soft', this.x, this.y + 0.2, this.z, 18, { speed: 5, up: 2, col: [0.65, 0.52, 0.36], size: 0.36, life: 0.6, grav: 2, extra: { grow: 1.4 } });
        if (this.pd < this.r + p.r + 0.6 && p.y < this.y + 1.2) {
          p.hurt(g, 2, this.x, this.z, { unblockable: true });
        }
        this.waves.push({ x: this.x, y: this.y, z: this.z, r: 1.4, maxR: 13.5, sp: 9.2 * sp, hit: false });
      }
    } else if (this.st === 'jumpLand') {
      if (this.t > 0.95 / sp) { this.st = 'stalk'; this.t = 0; }
    } else if (this.st === 'spitWind') {
      this.yaw = angDamp(this.yaw, this.pa, 7 * sp, dt);
      this.jaw = 0.5;
      if (this.t > 0.55 / sp) {
        this.st = 'spit'; this.t = 0; g.sfx('spit'); g.sfx('puddle');
        const dist = clamp(this.pd, 3.5, 9.5), grav = 16, T = clamp(dist / (7.5 * sp), 0.58, 1.15);
        for (const off of [-0.36, 0.36]) {
          const a = this.pa + off;
          const sx = this.x + Math.sin(this.yaw) * 1.6, sz = this.z + Math.cos(this.yaw) * 1.6, sy = this.y + 1.3;
          const tx = this.x + Math.sin(a) * dist, tz = this.z + Math.cos(a) * dist;
          const dx = tx - sx, dz = tz - sz, dy = this.y - sy;
          g.spawn(new SapBlob(sx, sy, sz, dx / T, (dy + 0.5 * grav * T * T) / T, dz / T, this, 1.8));
        }
      }
    } else if (this.st === 'spit') {
      if (this.t > 0.55 / sp) { this.st = 'stalk'; this.t = 0; }
    }

    if (this.st !== 'charge' && this.st !== 'jumpAir' && this.pd < this.r + p.r && !p.busy) {
      const push = this.r + p.r - this.pd;
      w.move(p, Math.sin(this.pa) * push, Math.cos(this.pa) * push, p.r, { step: 0.42 });
    }
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt) * 0.45, st = this.st;
    const fl = this.flipped;
    const rx = st==='stalk'&&this.bowTime>0?.294*Math.sin(this.bowTime*2.228):st === 'roar' ? -0.45 : st === 'jumpWind' ? 0.16 : st === 'charge' ? 0.14 : st === 'sleep' ? 0.1 : 0;
    const pressure=st==='jumpLand'?Math.exp(-5*this.t)*(.64+.36*Math.cos(this.t*19)):
      st==='chargeWind'?smooth(0,.41,this.t):st==='stalk'?.15*Math.abs(Math.sin(this.walkT)):0;
    const impact=flinch(this,T);
    const rz = .21*impact+fl * PI + (fl > 0.5 ? Math.sin(T * 8) * 0.16 : 0);
    const sy = (st === 'jumpWind' ? 0.84 : st === 'sleep' ? 0.92 + Math.sin(T * 1.3) * 0.03 : 1) * (1 + q);
    const sxz = 1 - q * 0.4;
    const sh = st === 'chargeWind' || st === 'sweepWind' ? Math.sin(T * 60) * 0.05 : 0;
    const M = M4.trs(this.x + sh, this.y + this.airY + fl * 1.45, this.z, this.yaw, rx+.141*pressure, rz, sxz, sy*(1-.096*pressure), sxz);
    const ov = this.flash > 0
      ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 }
      : this.stun > 0
        ? { tint: [0.88, 0.94, 1.25, 1] }
        : this.phase2
          ? { tint: [1.22, 0.74, 0.65, 1] }
          : null;
    const mBody = g.mats.enamel, mPlain = g.mats.plainLit;
    g.r.draw(fauna(g,'stag').body, mBody, M, ov);
    // vientre dorado vulnerable: brilla cuando vuelca o queda aturdido
    const bPulse = fl > 0.3 ? 1 + Math.sin(T * 14) * 0.12 : 1;
    g.r.draw(kit(g, 'stagBelly', stagBellyMesh), g.mats.gold, M4.mul(M, M4.trs(0, 0.26, -0.1, 0, 0, 0, bPulse, 1, bPulse)), fl > 0.3 ? { tint: [1.45, 1.28, 0.75, 1] } : null);
    // cabeza y enormes astas articuladas
    const H = M4.mul(M, M4.trs(0, 0.82, 1.45, this.sweepA-.17*impact, .23*pressure, .091*impact));
    g.r.draw(fauna(g,'stag').head,mBody,H,ov); expression(g,'stag',H,ov,this);
    g.r.draw(kit(g, 'stagJawL', stagJawMesh(-1)), mPlain, M4.mul(H, M4.trs(-0.36, 0.06, 0.36, -this.jaw, 0, 0)), ov);
    g.r.draw(kit(g, 'stagJawR', stagJawMesh(1)), mPlain, M4.mul(H, M4.trs(0.36, 0.06, 0.36, this.jaw, 0, 0)), ov);
    // seis patas articuladas
    stagFeet(g,this,M,ov,pressure);
    // alas traslúcidas durante el salto de fase 2
    if (st === 'jumpWind' || st === 'jumpAir') {
      const flap = Math.sin(T * 65) * 0.55;
      for (const sd of [-1, 1]) {
        g.r.draw(kit(g, 'stagWing', stagWingMesh), g.mats.wing || g.mats.plainLit, M4.mul(M, M4.trs(sd * 0.3, 1.38, 0.25, 0, 0, sd * (0.35 + flap), sd, 1, 1)), { tint: [1, 0.82, 0.4, 0.75] });
      }
    }
    // ondas expansivas de fase 2 en el suelo
    for (const qv of this.waves) {
      const a = clamp(1 - qv.r / qv.maxR, 0, 1);
      g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(qv.x, qv.y + 0.12, qv.z, T * 1.5, 0, 0, qv.r * 2.0), { tint: [1, 0.8, 0.3, 0.9 * a] });
      g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(qv.x, qv.y + 0.14, qv.z, -T * 1.2, 0, 0, qv.r * 1.92), { tint: [1, 0.96, 0.7, 0.65 * a] });
    }
    g.shadow(this.x, this.z, 2.2 * clamp(1 - this.airY / 10, 0.45, 1));
    this.stars(g);
  }
}

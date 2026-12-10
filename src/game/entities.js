// Objetos del mundo: hierba, zarzas, rocío, nueces-cofre, vecinos, campanilla, verja, proyectiles.
import { M4, TAU, clamp, lerp, damp, angDamp, smooth } from '../engine/math.js';
import { drawSnail, drawShroom, Spring } from './chars.js';
import { MB } from '../engine/mesh.js';
import { sap, dew } from './items.js';
import { drawBird, BirdLife } from './birds.js';
import { sph, tube } from './models.js';

const PI = Math.PI;
const LEAFCOL = [[0.45, 0.62, 0.22], [0.62, 0.72, 0.3], [0.3, 0.48, 0.18]];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Tuft {
  constructor(s) { this.x = s.x + (Math.random() - 0.5) * 0.5; this.z = s.z + (Math.random() - 0.5) * 0.5; this.y = s.y; this.hittable = true; this.r = 0.65; this.rot = Math.random() * TAU; this.sc = 0.85 + Math.random() * 0.4; this.shake = 0; }
  update(g, dt) {
    this.shake = Math.max(0, this.shake - dt * 3);
    const p = g.player; if (this.shake < 0.2 && Math.hypot(p.x - this.x, p.z - this.z) < 0.6 && p.speed > 1.5) { this.shake = 1; if (Math.random() < 0.5) g.sfx('rustle'); }
  }
  onHit(g) {
    this.dead = true; g.sfx('cut');
    g.fx.burst('leaf', this.x, this.y + 0.5, this.z, 12, { speed: 3, up: 4, col: LEAFCOL, size: 0.11, life: 0.9, grav: 7, drag: 2 });
    const q = Math.random(); if (q < 0.34) g.loot(this.x, this.y + 0.4, this.z, { dew: 1 }); else if (q < 0.42) g.loot(this.x, this.y + 0.4, this.z, { heart: 1 });
    return true;
  }
  draw(g) { const k = Math.sin(g.time * 30) * this.shake * 0.12; g.r.draw(g.G.tuft, g.mats.tuft, M4.trs(this.x, this.y - 0.03, this.z, this.rot, k, k, this.sc, this.sc * (1 - this.shake * 0.15), this.sc)); }
}

export class Bramble {
  constructor(s, g) { Object.assign(this, { x: s.x, y: s.y, z: s.z, hittable: true, r: 1.15, hp: 2, shake: 0 }); this.solid = { x: s.x, z: s.z, r: 1.05, ent: this }; g.world.solids.push(this.solid); }
  update(g, dt) { this.shake = Math.max(0, this.shake - dt * 4); }
  onHit(g) {
    this.hp--; this.shake = 1; g.sfx('cut');
    g.fx.burst('leaf', this.x, this.y + 0.8, this.z, 10, { speed: 3.5, up: 4, col: [[0.45, 0.2, 0.28], [0.3, 0.45, 0.2], [0.75, 0.62, 0.45]], size: 0.11, life: 0.8, grav: 8 });
    if (this.hp <= 0) { this.dead = true; this.solid.off = true; g.sfx('poof'); g.fx.burst('soft', this.x, this.y + 0.8, this.z, 10, { speed: 2, up: 1.5, col: [0.8, 0.75, 0.7], size: 0.3, life: 0.5, grav: 0, extra: { grow: 1.5 } }); g.event('bramble', this); }
    return true;
  }
  draw(g) { const k = Math.sin(g.time * 40) * this.shake * 0.08; g.r.draw(g.G.bramble, g.mats.bramble, M4.trs(this.x, this.y - 0.1, this.z, 0.3, k, k, 1.1, this.hp > 1 ? 1 : 0.75, 1.1)); }
}

export class Pickup {
  constructor(x, y, z, type, pop = true) {
    Object.assign(this, { x, y, z, type, t: 0, vy: pop ? 5 + Math.random() * 2 : 0, ground: y, wait: pop ? 0.35 : 0 });
    const a = Math.random() * TAU, sp = pop ? 1.5 + Math.random() * 1.5 : 0; this.vx = Math.cos(a) * sp; this.vz = Math.sin(a) * sp;
  }
  update(g, dt) {
    this.t += dt; const p = g.player, w = g.world;
    if (this.vy || this.y > this.ground + 0.01) {
      this.vy -= 18 * dt; this.y += this.vy * dt; w.move(this, this.vx * dt, this.vz * dt, 0.15, {});
      this.ground = Math.max(w.hAt(this.x, this.z), w.waterAt(this.x, this.z)) + 0.35;
      if (this.y <= this.ground) { this.y = this.ground; this.vy = Math.abs(this.vy) > 2 ? -this.vy * 0.4 : 0; this.vx *= 0.5; this.vz *= 0.5; }
    }
    const d = Math.hypot(p.x - this.x, p.z - this.z);
    if (this.t > this.wait && !p.busy) {
      if (d < 2.4 && Math.abs(p.y - this.y) < 2) { const k = 7 * dt / Math.max(d, 0.2); this.x += (p.x - this.x) * k; this.z += (p.z - this.z) * k; this.y = damp(this.y, p.y + 0.5, 6, dt); }
      if (d < 0.6) {
        this.dead = true;
        if (this.type === 'heart') { g.save.hp = Math.min(g.save.maxHp, g.save.hp + 2); g.sfx('heart'); g.ui.heartPulse = 1; g.fx.burst('spark', this.x, this.y, this.z, 8, { speed: 2, up: 2, col: [1, 0.75, 0.3], size: 0.2, life: 0.5, grav: 2 }); }
        else { const n = this.type === 'dew5' ? 5 : 1; g.save.dew += n; g.sfx('dew'); g.ui.dewPulse = 1; g.fx.burst('spark', this.x, this.y, this.z, 5, { speed: 1.5, up: 2, col: [0.7, 1, 0.95], size: 0.16, life: 0.4, grav: 2 }); }
      }
    }
    if (this.t > 14 && !this.keep) { this.dead = true; }
  }
  draw(g) {
    if (this.t > 11 && !this.keep && Math.floor(g.time * 12) % 2) return;
    const big = this.type === 'dew5', s = big ? 1.5 : 1, bob = Math.sin(g.time * 3 + this.x) * 0.06;
    if (this.type === 'heart') sap(g, M4.trs(this.x, this.y + bob, this.z, g.time * 2.2, 0, Math.sin(g.time * 3 + this.z) * 0.12, 0.8));
    else dew(g, M4.trs(this.x, this.y + bob + 0.04, this.z, g.time * 2.6, 0, 0, big ? 1.25 : 1), { big });
    g.shadow(this.x, this.z, 0.2);
  }
}

export class Chest {
  constructor(s, g, id, content) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, id, content, yaw: PI, open: 0, r: 0.8, prompt: 'Abrir' });
    this.opened = !!g.save.flags['chest_' + id]; if (this.opened) this.open = 1;
    g.world.solids.push({ x: s.x, z: s.z, r: 0.7, ent: this });
  }
  get canInteract() { return !this.opened && !this.busy; }
  interact(g) { if (this.opened || this.busy) return; this.busy = true; g.save.flags['chest_' + this.id] = 1; g.story.openChest(g, this); }
  update(g, dt) { if (!this.lidS) { this.lidS = new Spring(70, 6); this.lidS.x = this.open; } this.open = clamp(this.lidS.step(this.opened ? 1 : 0, dt), -0.05, 1.3); this.glow = damp(this.glow || 0, this.glowT || 0, 5, dt); }
  draw(g) {
    const W = g.G.walnut, m = g.mats, T = g.time, sh = this.shake || 0, sq = this.sq || 0, k = 1.25;
    const base = M4.trs(this.x + Math.sin(T * 55) * 0.03 * sh, this.y + Math.abs(Math.sin(T * 27)) * 0.06 * sh, this.z, this.yaw + Math.sin(T * 40) * 0.06 * sh, 0, Math.sin(T * 33) * 0.07 * sh, k * (1 + sq * 0.12), k * (1 - sq * 0.22), k * (1 + sq * 0.12));
    g.r.draw(W.half, m.walnut, base); g.r.draw(W.inside, m.walnutIn, base);
    const lid = M4.mul(base, M4.mul(M4.trs(0, 0.42, -0.4, 0, -this.open * 1.9 - sh * Math.abs(Math.sin(T * 31)) * 0.09, 0), M4.trs(0, 0.4, 0.4, 0, PI, 0)));
    g.r.draw(W.half, m.walnut, lid);
    if (this.glow > 0.02) { g.r.draw(g.G.quadXZ, m.glowAdd, M4.trs(this.x, this.y + 0.56, this.z, 0, 0, 0, 0.8), { tint: [1, 0.85, 0.4, this.glow] }); g.r.draw(g.G.rays, m.rays, M4.trs(this.x, this.y + 3.6, this.z, T * 0.3, 0, 0, 1.1, -3.3, 1.1), { tint: [1, 0.9, 0.55, 0.6 * this.glow] }); }
    if (this.item) this.item(g, M4.trs(this.x, this.y + this.itemY, this.z, T * 4, 0, 0, this.itemS));
    g.shadow(this.x, this.z, 0.8);
  }
}

export class Npc {
  constructor(s, g, type) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, type, yaw: 0, r: type === 'snail' ? 1.0 : 0.9, prompt: 'Hablar', talkT: 0, canInteract: true, hy: type === 'snail' ? 1.0 : 1.05, headF: type === 'snail' ? 0.55 : 0, emote: null, emoteT: 0 });
    g.world.solids.push({ x: s.x, z: s.z, r: type === 'snail' ? 0.85 : 0.6, ent: this });
  }
  interact(g) { g.story.talk(g, this); }
  update(g, dt) {
    const p = g.player, d = Math.hypot(p.x - this.x, p.z - this.z);
    if (d < 7) this.yaw = angDamp(this.yaw, Math.atan2(p.x - this.x, p.z - this.z), this.type === 'snail' ? 1.2 : 3, dt);
    const dl = g.ui.dialog; this.talkT = damp(this.talkT, dl && dl.who === this && !dl.done ? 1 : 0, 10, dt); this.emoteT += dt;
  }
  draw(g) { if (this.type === 'snail') drawSnail(g, this); else drawShroom(g, this); }
}

export class Husk {
  constructor(s, g) { Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.7, prompt: 'Mirar', canInteract: true, yaw: Math.random() * TAU, tilt: 1.2 + Math.random() * 0.5 }); g.world.solids.push({ x: s.x, z: s.z, r: 0.4, ent: this }); }
  interact(g) { g.story.husk(g, this); }
  update() {}
  draw(g) { g.r.draw(g.G.husk, g.mats.acorn, M4.trs(this.x, this.y + 0.3, this.z, this.yaw, this.tilt, 0, 1.05), { tint: [0.62, 0.58, 0.55, 1] }); g.shadow(this.x, this.z, 0.5); }
}

// Algo que leer o escuchar: los anillos del tocón, la voz de la Encina.
export class Lore {
  constructor(s, g, lid, o = {}) { Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.9, prompt: 'Leer', canInteract: true, lid }, o); }
  interact(g) { g.story.lore(g, this); }
  update(g, dt) { if (Math.random() < dt * (this.quiet ? 1.2 : 2.5)) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 1.6, y: this.y + 0.1 + Math.random() * (this.quiet ? 2 : 0.2), z: this.z + (Math.random() - 0.5) * 1.6, vy: 0.6, size: 0.12, life: 1.3, r: 1, g: 0.82, b: 0.42, fadeIn: 0.3 }); }
  draw(g) { if (this.quiet) return; const k = 0.8 + 0.2 * Math.sin(g.time * 2); for (const [q, a] of [[1.15, 0.5], [0.72, 0.42], [0.36, 0.36]]) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.06, this.z, 0, 0, 0, q), { tint: [1, 0.78, 0.38, a * k] }); }
}

// La Marcescente cuelga de la última rama seca de un retoño viejo; al cogerla, la rama da un latigazo y se queda sola.
const boughMesh = () => {
  const mb = new MB(), bark = (x, y, z, t, a, nx, ny) => { const s = 0.78 + 0.34 * (Number.isFinite(ny) ? ny : 0.2) + Math.sin((y || 0) * 11 + (x || 0) * 7) * 0.09; return [0.56 * s, 0.4 * s, 0.25 * s, 1]; }, k = 2.37 / 2.62;
  const P = (x, y, z) => [x * k, y * k, z * k];
  mb.add(new MB().lathe([[0.001, -0.1], [0.42, -0.1], [0.34, 0.1], [0.24, 0.32], [0.001, 0.4]], 7, { color: bark }), M4.trs(-1.15 * k, 0, -0.7 * k));
  tube(mb, [P(-1.15, 0, -0.7), P(-1.12, 0.7, -0.68), P(-1.0, 1.4, -0.58), P(-0.86, 1.9, -0.48)], 0.23, 7, { color: bark });
  tube(mb, [P(-0.86, 1.9, -0.48), P(-0.62, 2.42, -0.32), P(-0.3, 2.7, -0.15)], 0.15, 6, { color: bark });
  tube(mb, [P(-0.3, 2.7, -0.15), P(-0.08, 2.74, -0.04), P(0, 2.62, 0)], 0.075, 5, { color: bark });
  mb.add(new MB().lathe(sph(0.085, 0.085, 3), 5, { color: bark }), M4.trs(0, 2.37, 0));
  // ramitas peladas y un muñón
  tube(mb, [P(-1.0, 1.4, -0.58), P(-1.42, 1.86, -0.5), P(-1.6, 2.3, -0.3)], 0.05, 4, { color: bark }); tube(mb, [P(-1.42, 1.86, -0.5), P(-1.7, 1.9, -0.78)], 0.032, 4, { color: bark });
  tube(mb, [P(-0.62, 2.42, -0.32), P(-0.74, 2.95, -0.62), P(-0.56, 3.3, -0.8)], 0.04, 4, { color: bark }); tube(mb, [P(-0.74, 2.95, -0.62), P(-1.02, 3.2, -0.6)], 0.028, 4, { color: bark });
  tube(mb, [P(-1.1, 0.8, -0.67), P(-0.78, 0.98, -0.9)], 0.07, 5, { color: bark });
  for (const [x, z, r] of [[-0.75, -0.5, 0.5], [-1.45, -1.0, -0.9], [-1.5, -0.4, 2.2]]) tube(mb, [[x * k * 0.2 - 1.15 * k * 0.8, 0.22, z * k * 0.2 - 0.7 * k * 0.8], [x * k, 0.05, z * k], [x * k + Math.sin(r) * 0.3, -0.12, z * k + Math.cos(r) * 0.3]], 0.085, 5, { color: bark });
  return mb;
};
let boughM = null;
export class LeafPickup {
  constructor(s, g) { const taken = !!g.save.flags.leaf; Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 1.2, prompt: 'Coger', canInteract: !taken, taken, tug: 0, whip: 9 }); }
  interact(g) { this.canInteract = false; g.story.getLeaf(g, this); }
  update(g, dt) {
    this.whip += dt; if (this.taken) return;
    if (Math.random() < dt * (this.fall ? 16 : 2.5)) g.fx.add('spark', { x: this.x + (Math.random() - 0.5), y: this.y + (this.h ?? 2.25) - 1.4 + Math.random() * 1.2, z: this.z + (Math.random() - 0.5), vy: 0.3, size: 0.12, life: 1, r: 1, g: 0.85, b: 0.4, fadeIn: 0.3 });
  }
  draw(g) {
    const T = g.time, f = this.fall || 0, wind = Math.sin(T * 1.1) * 0.5 + Math.sin(T * 2.7 + 1) * 0.3, tug = this.tug, wh = Math.sin(this.whip * 17) * Math.exp(-this.whip * 2.6) * 0.09;
    const bz = wind * 0.012 + Math.sin(T * 31) * tug * 0.012 + wh, B = M4.trs(this.x, this.y, this.z, -0.8, wh * 0.4, bz);
    boughM = boughM || boughMesh().build(g.r); g.r.draw(boughM, g.mats.plain, B); g.shadow(this.x - 0.27, this.z - 1.18, 0.9, this.y);
    if (this.taken) return;
    // colgada del rabillo: se mece con el aire, tiembla cuando tiran de ella, y al soltarse cae haciendo eses
    const sw = f ? Math.sin(T * 5) * 0.5 * f * (1 - f) * 2 + 0.2 * (1 - f) : wind * 0.16 + Math.sin(T * 26) * tug * 0.1, tw = f ? f * 9 : 0.5 + wind * 0.22 + Math.sin(T * 19) * tug * 0.12;
    const hx = this.x + (f ? Math.sin(T * 5) * 0.35 * f * (1 - f) : -bz * 1.6), hy = this.y + (this.h ?? 2.25) + (f ? 0 : 0.02);
    g.r.draw(g.G.hero.blade, g.mats.blade, M4.mul(M4.trs(hx, hy, this.z, tw, sw * 0.35, sw), M4.trs(0, 0, 0, 0, PI, 0, 1.15)));
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 0.06, this.z, 0, 0, 0, 1.1 + Math.sin(T * 2) * 0.08), { tint: [1, 0.8, 0.3, 0.22] });
    g.shadow(this.x, this.z, 0.5, this.y);
  }
}

export class Bell {
  constructor(s, g, id) { Object.assign(this, { x: s.x, y: s.y, z: s.z, id, hittable: true, r: 0.9, swing: 0, rung: !!g.save.flags['bell_' + id], hitY: 1.2 }); }
  onHit(g) {
    this.swing = 1; g.sfx('bell'); g.fx.burst('spark', this.x, this.y + 1.2, this.z + 0.3, 10, { speed: 2.5, up: 2, col: [1, 0.9, 0.5], size: 0.18, life: 0.6, grav: 2 });
    if (!this.rung) { this.rung = true; g.save.flags['bell_' + this.id] = 1; g.event('bell', this); }
    return true;
  }
  update(g, dt) { this.swing = Math.max(0, this.swing - dt * 0.8); }
  draw(g) {
    const B = g.G.bell, T = g.time, s = Math.sin(T * 14) * this.swing * 0.5, base = M4.trs(this.x, this.y, this.z, PI, 0, 0, 1.3);
    g.r.draw(B.stem, g.mats.plainLit, base);
    g.r.draw(B.bell, g.mats.petal, M4.mul(base, M4.trs(0, 1.4, 0.32, 0, s, s * 0.6)), this.rung ? { tint: [1.5, 1.3, 0.5, 1] } : null);
    if (this.rung) g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 1.4, this.z - 0.4, 0, PI / 2, 0, 1.2), { tint: [1, 0.8, 0.3, 0.4] });
  }
}

export class Gate {
  constructor(s, g, id, open) {
    Object.assign(this, { x: s.x + 1, y: s.y, z: s.z, id, open: open ? 1 : 0, target: open ? 1 : 0 });
    this.solids = [-1.3, 0, 1.3].map((o) => ({ x: this.x + o, z: this.z, r: 0.85, ent: this, off: open })); g.world.solids.push(...this.solids);
  }
  set(g, open, quiet) { if ((this.target === 1) === open) return; this.target = open ? 1 : 0; for (const s of this.solids) s.off = open; if (!quiet) { g.sfx('gate'); g.cam.shake = Math.max(g.cam.shake, 0.15); } }
  update(g, dt) {
    const o = this.open; this.open = damp(this.open, this.target, this.speed || 3, dt);
    if (Math.abs(o - this.target) > 0.05 && Math.random() < dt * 30) g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * 3, y: this.y + 0.1, z: this.z, vy: 1, size: 0.2, grow: 1, life: 0.5, r: 0.5, g: 0.4, b: 0.3, a: 0.6 });
  }
  draw(g) { g.r.draw(g.G.gate.g, g.mats.root, M4.trs(this.x, this.y - this.open * 3.1, this.z, 0, 0, 0, 2.0, 1.15, 1.6)); }
}

// La sámara: sale recta girando y vuelve a la mano.
export class Samara {
  constructor(g) { const p = g.player; Object.assign(this, { x: p.x + Math.sin(p.yaw) * 0.5, y: p.y + 0.75, z: p.z + Math.cos(p.yaw) * 0.5, yaw: p.yaw, t: 0, back: false, hitSet: new Set() }); this.aimY = p.lock ? null : 0; this.lock = p.lock; }
  update(g, dt) {
    this.t += dt; const p = g.player, w = g.world, sp = 15;
    if (!this.back) {
      let dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), dy = 0;
      if (this.lock && !this.lock.dead) { const tx = this.lock.x - this.x, tz = this.lock.z - this.z, ty = (this.lock.y + (this.lock.hitY || 0.5)) - this.y, d = Math.hypot(tx, tz) || 1; dx = tx / d; dz = tz / d; dy = 0; this.y += Math.sign(ty) * Math.min(Math.abs(ty), 10 * dt); }
      this.x += dx * sp * dt; this.z += dz * sp * dt; this.y += dy * sp * dt;
      if (this.t > 0.62 || w.hAt(this.x, this.z) > this.y + 0.3) { this.back = true; if (w.hAt(this.x, this.z) > this.y + 0.3) { g.sfx('clink'); g.fx.burst('spark', this.x, this.y, this.z, 5, { speed: 2, up: 1, col: [1, 0.9, 0.6], size: 0.12, life: 0.3 }); } }
    } else {
      const tx = p.x - this.x, tz = p.z - this.z, ty = p.y + 0.7 - this.y, d = Math.hypot(tx, tz, ty) || 1, v = (sp + this.t * 6) * dt;
      this.x += tx / d * v; this.z += tz / d * v; this.y += ty / d * v;
      if (d < 0.6 || this.t > 4) { this.dead = true; g.samaraOut = false; g.sfx('catch'); return; }
    }
    for (const e of g.ents) {
      if (!e.hittable || e.dead || this.hitSet.has(e)) continue;
      const ey = e.y + (e.hitY || 0.5);
      if (Math.hypot(e.x - this.x, e.z - this.z) < e.r + 0.3 && Math.abs(ey - this.y) < 1.1) { this.hitSet.add(e); if (e.onHit(g, 1, this.x, this.z, 3, 'samara')) this.back = true; }
    }
    if (Math.random() < dt * 40) g.fx.add('spark', { x: this.x, y: this.y, z: this.z, size: 0.1, life: 0.3, r: 1, g: 0.9, b: 0.6 });
  }
  draw(g) {
    const S = g.G.samara, T = g.time, m = M4.trs(this.x, this.y, this.z, this.t * 34, 0.18, 0, 1.2);
    g.r.draw(S.seed, g.mats.twig, m); g.r.draw(S.wing, g.mats.plain, m);
    // disco de giro: lo que el ojo vería de unas alas dando vueltas
    g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.03, this.z, 0, 0, 0, 0.98), { tint: [1, 0.9, 0.55, 0.55] });
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 0.02, this.z, 0, 0, 0, 0.8), { tint: [1, 0.85, 0.45, 0.3] });
    g.shadow(this.x, this.z, 0.3);
  }
}

// Escupitajo de tanino de la agalla. El sombrero lo devuelve.
export class Spit {
  constructor(x, y, z, vx, vy, vz, owner) { Object.assign(this, { x, y, z, vx, vy, vz, owner, t: 0, reflected: false }); }
  update(g, dt) {
    this.t += dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const p = g.player, w = g.world;
    if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y, z: this.z, size: 0.14, life: 0.35, r: 0.5, g: 0.12, b: 0.1, a: 0.8 });
    const poof = () => { this.dead = true; g.fx.burst('soft', this.x, this.y, this.z, 6, { speed: 1.5, up: 1, col: [0.5, 0.15, 0.1], size: 0.16, life: 0.35, grav: 3 }); };
    if (this.t > 5 || w.hAt(this.x, this.z) > this.y) return poof();
    if (!this.reflected) {
      if (Math.hypot(p.x - this.x, p.z - this.z) < 0.55 && Math.abs(p.y + 0.5 - this.y) < 0.8) {
        const res = p.hurt(g, 1, this.x - this.vx, this.z - this.vz);
        if (res === 'block' && this.owner && !this.owner.dead) { const dx = this.owner.x - this.x, dz = this.owner.z - this.z, dy = this.owner.y + 0.7 - this.y, d = Math.hypot(dx, dy, dz) || 1; this.vx = dx / d * 16; this.vy = dy / d * 16; this.vz = dz / d * 16; this.reflected = true; this.t = 0; }
        else if (res) poof();
      }
    } else for (const e of g.ents) if (e.enemy && !e.dead && Math.hypot(e.x - this.x, e.z - this.z) < e.r + 0.3) { e.onHit(g, 3, this.x - this.vx, this.z - this.vz, 6, 'spit'); return poof(); }
  }
  draw(g) { g.r.draw(g.G.ball, g.mats.plainLit, M4.trs(this.x, this.y, this.z, 0, 0, 0, 0.2), { tint: this.reflected ? [1.6, 1.2, 0.4, 1] : [0.9, 0.2, 0.15, 1] }); g.shadow(this.x, this.z, 0.22); }
}

// Cascote que cae del techo del tocón: primero la sombra, luego el golpe.
export class Debris {
  constructor(x, z, y, delay) { Object.assign(this, { x, z, ground: y, y: y + 16, t: -delay, rot: Math.random() * TAU }); }
  update(g, dt) {
    this.t += dt; if (this.t < 0.7) return;
    this.y -= 26 * dt;
    if (this.y <= this.ground + 0.3) {
      this.dead = true; g.sfx('crash'); g.cam.shake = Math.max(g.cam.shake, 0.18);
      g.fx.burst('soft', this.x, this.ground + 0.2, this.z, 10, { speed: 3, up: 2, col: [0.6, 0.45, 0.3], size: 0.26, life: 0.5, grav: 3, extra: { grow: 1 } });
      g.fx.burst('leaf', this.x, this.ground + 0.3, this.z, 8, { speed: 4, up: 4, col: [[0.5, 0.35, 0.2], [0.7, 0.5, 0.25]], size: 0.12, life: 0.7 });
      const p = g.player; if (Math.hypot(p.x - this.x, p.z - this.z) < 1.25) p.hurt(g, 1, this.x, this.z, { unblockable: true });
    }
  }
  draw(g) {
    const k = clamp((this.t + 0.3) / 1.3, 0, 1);
    g.r.draw(g.G.quadXZ, g.mats.shadow, M4.trs(this.x, this.ground + 0.04, this.z, 0, 0, 0, 0.4 + k * 1.0), { tint: [0.3, 0, 0, 0.3 + 0.4 * k] });
    if (this.t >= 0.7) g.r.draw(g.G.husk, g.mats.acorn, M4.trs(this.x, this.y, this.z, this.rot, this.t * 9, 0, 1.6), { tint: [0.5, 0.45, 0.42, 1] });
  }
}

export class HeartContainer {
  constructor(x, y, z) { Object.assign(this, { x, y: y + 5, z, ground: y + 0.9, t: 0 }); }
  update(g, dt) {
    this.t += dt; this.y = damp(this.y, this.ground, 2.5, dt); const p = g.player;
    if (Math.random() < dt * 10) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 0.8, y: this.y + (Math.random() - 0.5) * 0.8, z: this.z + (Math.random() - 0.5) * 0.8, vy: 0.5, size: 0.14, life: 0.8, r: 1, g: 0.8, b: 0.3, fadeIn: 0.3 });
    if (this.t > 1.2 && !p.busy && Math.hypot(p.x - this.x, p.z - this.z) < 0.9) { this.dead = true; g.story.getHeart(g); }
  }
  draw(g) { const T = g.time; sap(g, M4.trs(this.x, this.y + Math.sin(T * 2.4) * 0.08, this.z, T * 1.6, 0, Math.sin(T * 1.9) * 0.1, 1.6)); g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.ground - 0.84, this.z, 0, 0, 0, 1.5 + Math.sin(T * 2) * 0.12), { tint: [1, 0.55, 0.3, 0.4] }); g.shadow(this.x, this.z, 0.5); }
}

// El arrendajo: actor de la escena final (y la sombra que cruza el arroyo).
export class Jay {
  constructor(x, y, z) { Object.assign(this, { x, y, z, yaw: 0, pitch: 0, flap: 0, flapAmp: 1, sc: 3.4, head: 0, perch: 0, life: new BirdLife(), beak: 0 }); }
  update(g, dt) { const fly = 1 - this.perch; this.flap += dt * (9 + 3 * fly) * (fly > 0.05 ? 1 : 0); this.life.step(dt, this.perch > 0.5 ? 1 : 0.25); this.beak = Math.max(0, this.beak - dt * 3); }
  draw(g) {
    const fly = clamp(1 - this.perch, 0, 1), L = this.life, glide = fly > 0.9 && this.flapAmp < 0.35;
    drawBird(g, 'jay', M4.trs(this.x, this.y, this.z, this.yaw, this.pitch, 0, this.sc), { fly, flap: this.flap, amp: this.flapAmp, look: L.look * (0.4 + 0.6 * this.perch) + this.head, tilt: L.tilt * this.perch, nod: -this.pitch * 0.6 * fly, blink: L.lid, beak: this.beak, crest: this.perch * (0.3 + 0.7 * Math.max(0, Math.sin(g.time * 0.7))), tail: glide ? 1 : fly * 0.55, tailUp: L.tailUp * this.perch });
    if (this.y < 60) g.shadow(this.x, this.z, 3.2 * (this.sc / 3.4), this.shadowY);
  }
}

export class Sprout {
  constructor(x, y, z) { Object.assign(this, { x, y, z, grow: 0 }); }
  update() {}
  draw(g) {
    const S = g.G.sprout, k = this.grow, sw = Math.sin(g.time * 1.6) * 0.04, b = M4.trs(this.x, this.y, this.z, 0.6, sw, sw * 0.6, 1.1, 1.1 * smooth(0, 0.7, k), 1.1);
    g.r.draw(g.G.hero.body, g.mats.acorn, M4.trs(this.x, this.y - 0.36, this.z + 0.04, 0.4, 0.3, 0.2, 0.95), { tint: [0.8, 0.66, 0.55, 1] });
    g.r.draw(g.G.hero.cap, g.mats.cap, M4.trs(this.x + 0.62, this.y + 0.2, this.z + 0.3, 0.8, 0.3, -1.9, 1));
    if (k > 0.01) g.r.draw(S.stem, g.mats.plainLit, b);
    const lk = smooth(0.45, 1, k);
    if (lk > 0) for (let q = 0; q < 4; q++) { const big = q < 2, sc = (big ? 0.8 : 0.48) * lk; g.r.draw(S.leaf, g.mats.sprout, M4.mul(b, M4.trs(0, big ? 1.02 : 1.08, 0, q * PI + (big ? 0.2 : PI / 2 + 0.2), 0, (big ? 0.42 : 0.7) - 0.2 * lk, sc))); }
    g.shadow(this.x, this.z, 0.5 * (0.4 + 0.6 * lk));
  }
}

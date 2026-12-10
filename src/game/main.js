// Cascabillo — bucle principal, cámara y pegamento entre el motor y el juego.
import { Renderer } from '../engine/gl.js';
import { Input } from '../engine/input.js';
import { Audio } from '../engine/audio.js';
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { makeTextures } from './textures.js';
import { makeMaterials, makeModels } from './models.js';
import { World } from './world.js';
import { ZONES } from './zones.js';
import { Fx } from './fx.js';
import { Player } from './player.js';
import { UI } from './ui.js';
import { Story, tween, fit } from './story.js';
import { SONGS, JINGLES, makeSfx } from './music.js';
import { Tuft, Bramble, Pickup, Chest, Npc, Husk, Lore, LeafPickup, Bell, Gate, Samara, Jay } from './entities.js';
import { Weevil, Wasp, Gall, Boss } from './enemies.js';
import { spawnExtra } from './zones2.js';
import { populate } from './things.js';

const PI = Math.PI, SAVE_KEY = 'cascabillo.save.v1', SLOT_KEY = 'cascabillo.slot.';
const newSave = () => ({ hp: 6, maxHp: 6, dew: 0, flags: { prog2: 1 }, zone: 'claro', spawn: 'start' });

class Cam {
  constructor() { this.yaw = PI; this.pitch = 0.42; this.dist = 6.4; this.d = 6.4; this.eye = [0, 5, 0]; this.target = [0, 0, 0]; this.shake = 0; this.cine = null; this.manual = 0; this.rec = null; this.fov = 0.9; this.ty = 0; this.kx = 0; this.kz = 0; this.fovK = 0; this.lx = 0; this.lz = 0; }
  punch(dx, dz, a) { this.kx += dx * a; this.kz += dz * a; this.fovK -= a * 0.07; }
  recenter(yaw) { this.rec = yaw; }
  snap(p, zc) { this.ty = p.y + 0.95; this.target = [p.x, this.ty, p.z]; this.d = this.dist = zc.dist; this.pitch = zc.pitch; }
  update(g, dt, aspect) {
    const p = g.player, w = g.world, zc = w.def.cam;
    if (this.cine) { this.eye = this.cine.e.slice(); this.target = this.cine.t.slice(); }
    else {
      const inp = g.input;
      if (inp.cam) { this.yaw -= inp.cam * 2.3 * dt; this.manual = 1.2; this.rec = null; }
      this.manual = Math.max(0, this.manual - dt);
      if (this.rec !== null) { this.yaw = angDamp(this.yaw, this.rec, 10, dt); if (Math.abs(angDiff(this.yaw, this.rec)) < 0.03) this.rec = null; }
      else if (p.lock) { const ly = Math.atan2(p.lock.x - p.x, p.lock.z - p.z); this.yaw = angDamp(this.yaw, ly, 3.2, dt); }
      else if (!this.manual && p.speed > 1.5 && p.state === 'idle') { const dd = angDiff(this.yaw, p.yaw); if (Math.abs(dd) < 2.3) this.yaw += dd * (1 - Math.exp(-0.75 * dt)); }
      // mira un poco por delante de la bellota: se ve a dónde va, no sólo dónde está
      const la = p.state === 'idle' && !p.lock && !p.frozen ? clamp(p.speed / 5.5, 0, 1) * 1.5 : 0; this.lx = damp(this.lx, Math.sin(p.yaw) * la, 2.2, dt); this.lz = damp(this.lz, Math.cos(p.yaw) * la, 2.2, dt);
      let tx = p.x + this.lx, tz = p.z + this.lz, extra = 0, ty = p.y + 0.95;
      if (p.lock) { const k = 0.3; tx = lerp(p.x, p.lock.x, k); tz = lerp(p.z, p.lock.z, k); extra = clamp(Math.hypot(p.lock.x - p.x, p.lock.z - p.z) * 0.22, 0, 2.5) + (p.lock.boss ? 1.5 : 0); ty = lerp(ty, p.lock.y + 1, 0.2); }
      this.ty = damp(this.ty, ty, 7, dt);
      this.target[0] = damp(this.target[0], tx, 14, dt); this.target[1] = this.ty; this.target[2] = damp(this.target[2], tz, 14, dt);
      this.dist = damp(this.dist, zc.dist + extra, 3, dt); this.pitch = damp(this.pitch, zc.pitch, 3, dt);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      // que el terreno no tape: acorta la distancia si hay algo entre la cámara y la bellota
      let want = this.dist;
      for (let k = 1; k <= 12; k++) { const d = this.dist * k / 12, x = this.target[0] - fx * cp * d, z = this.target[2] - fz * cp * d, y = this.target[1] + sp * d; let hit = w.hAt(x, z) > y - 0.35; if (!hit) for (const so of w.solids) if (so.r > 1.2 && !so.off && Math.hypot(so.x - x, so.z - z) < (so.camR || so.r) + 0.3 && y < 14) { hit = true; break; } if (hit) { want = Math.max(1.6, this.dist * (k - 1) / 12); break; } }
      this.d = want < this.d ? damp(this.d, want, 18, dt) : damp(this.d, want, 3, dt);
      this.eye = [this.target[0] - fx * cp * this.d, this.target[1] + sp * this.d + (this.d < 3 ? (3 - this.d) * 0.5 : 0), this.target[2] - fz * cp * this.d];
    }
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const s = this.shake * this.shake * 2.2, e = [this.eye[0] + (Math.random() - 0.5) * s, this.eye[1] + (Math.random() - 0.5) * s, this.eye[2] + (Math.random() - 0.5) * s];
    this.kx = damp(this.kx, 0, 9, dt); this.kz = damp(this.kz, 0, 9, dt); this.fovK = damp(this.fovK, 0, 7, dt); e[0] += this.kx; e[2] += this.kz;
    this.view = M4.lookAt(e, [this.target[0] + this.kx * 0.7, this.target[1], this.target[2] + this.kz * 0.7]); this.proj = M4.persp(this.fov + this.fovK, aspect, 0.15, 700); this.eyeS = e;
  }
}

export class Game {
  constructor() {
    const cv = document.getElementById('gl'), uc = document.getElementById('ui');
    this.r = new Renderer(cv); this.input = new Input(); this.audio = new Audio(); this.ui = new UI(uc);
    this.T = makeTextures(this.r); this.mats = makeMaterials(this.T); this.G = makeModels(this.r);
    this.fx = new Fx(this.r, this.mats); this.sfxTable = makeSfx(this.audio); this.story = new Story();
    this.cam = new Cam(); this.player = new Player(this); this.ents = []; this.rings = []; this.arcs = []; this.co = [];
    this.time = 0; this.dt = 0; this.rawDt = 0; this.stop = 0; this.timeScale = 1; this.samaraOut = false; this.near = null; this.state = 'title'; this.epilogue = false;
    this.q = new URLSearchParams(location.search);
    this.slots = [null, null, null]; this.slot = null; this.stored = null;
    try { for (let k = 0; k < 3; k++) this.slots[k] = JSON.parse(localStorage.getItem(SLOT_KEY + (k + 1)) || 'null');
      const old = localStorage.getItem(SAVE_KEY); if (old && !this.slots[0]) { this.slots[0] = JSON.parse(old); localStorage.setItem(SLOT_KEY + 1, old); } if (old) localStorage.removeItem(SAVE_KEY);   // la partida de antes pasa a la primera ranura
    } catch { /* sin almacenamiento */ }
    this.save = newSave();
    const fit = () => { this.r.resize(innerWidth, innerHeight, 540); this.ui.resize(this.r.iw, this.r.ih); }; addEventListener('resize', fit); fit();
    const unlock = () => this.audio.unlock(); addEventListener('keydown', unlock); addEventListener('pointerdown', unlock);
    if (this.q.get('zone')) this.debugStart(); else this.toTitle();
    this.last = performance.now(); const loop = (t) => { this.frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  // ------------------------------------------------------------ utilidades de juego
  sfx(n) { const f = this.sfxTable[n]; if (f && this.audio.ctx) f(); }
  run(gen) { this.co.push({ it: gen, wait: 0, cond: null }); }
  spawn(e) { this.ents.push(e); return e; }
  hitstop(t) { this.stop = Math.max(this.stop, t); }
  ring(x, y, z, size, col) { this.rings.push({ x, y, z, size, col, t: 0, d: 0.55 }); }
  shadow(x, z, r, y) { const w = this.world; if (y === undefined || y === null) y = Math.max(w.hAt(x, z), w.waterAt(x, z)); if (y > 60) return; this.r.draw(this.G.quadXZ, this.mats.shadow, M4.trs(x, y + 0.05, z, 0, 0, 0, r)); }
  loot(x, y, z, o) { for (let k = 0; k < (o.dew || 0); k++) this.spawn(new Pickup(x, y, z, 'dew')); for (let k = 0; k < (o.heart || 0); k++) this.spawn(new Pickup(x, y, z, 'heart')); }
  event(name, ent) { this.story.event(this, name, ent); }
  findTarget() {
    const p = this.player, c = this.cam, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let best = null, bs = 1e9;
    for (const e of this.ents) {
      if (e.dead || !(e.enemy || e.lockable) || e.st === 'sleep') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > 14 || d < 0.01) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < 0.1) continue; const sc = d * (2 - dot); if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  }
  slash(p, a, combo) {
    const yaw = p.yaw; let n = 0;
    for (const e of this.ents) {
      if (!e.hittable || e.dead) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
      if (d > a.range + e.r * 0.8) continue;
      if (d > 0.7 && Math.abs(angDiff(yaw, Math.atan2(dx, dz))) > a.arc) continue;
      if (Math.abs(e.y + (e.hitY || 0.5) - (p.y + 0.6)) > 1.7) continue;
      if (e.onHit(this, a.dmg + (this.save.flags.sharp ? 1 : 0), p.x, p.z, a.kb)) n++;
    }
    if (n) { this.cam.shake = Math.max(this.cam.shake, combo === 2 ? 0.16 : 0.08); this.cam.punch(Math.sin(yaw), Math.cos(yaw), combo === 2 ? 0.34 : 0.2); }
  }
  slowmo(scale, dur) { this.run((function* (g) { g.timeScale = scale; yield dur; g.timeScale = 1; })(this)); }
  // Vendaval de la hoja: empuja lo que tiene delante y hace girar lo que gira.
  gust(x, y, z, yaw) {
    for (let k = 0; k < 26; k++) { const a = yaw + (Math.random() - 0.5) * 1.5, sp = 7 + Math.random() * 8; this.fx.add(k % 3 ? 'soft' : 'leaf', { x: x + Math.sin(a) * 0.8, y: y + 0.3 + Math.random() * 0.9, z: z + Math.cos(a) * 0.8, vx: Math.sin(a) * sp, vy: 0.4 + Math.random(), vz: Math.cos(a) * sp, drag: 2.2, size: k % 3 ? 0.2 : 0.11, grow: 1.2, life: 0.55, r: k % 3 ? 1 : 0.85, g: k % 3 ? 1 : 0.6, b: k % 3 ? 0.9 : 0.2, a: 0.4, spin: 6 }); }
    this.ring(x, y + 0.1, z, 6.5, [1, 0.95, 0.7]); this.cam.shake = Math.max(this.cam.shake, 0.2); this.input.rumble(0.5, 160);
    for (const e of this.ents) { if (e.dead) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > 7.5) continue; if (e.onGust) e.onGust(this, yaw, d); else if (e.enemy && !e.boss && d > 0.1 && e.kx !== undefined) { e.kx += dx / d * 9; e.kz += dz / d * 9; } else if (e.shake !== undefined && d < 6) e.shake = 1; }
  }
  // Onda al caer con la hoja por delante.
  shock(x, y, z, rad, dmg) {
    this.sfx('crash'); this.cam.shake = Math.max(this.cam.shake, 0.4); this.hitstop(0.06); this.input.rumble(1, 180); this.ring(x, y + 0.08, z, rad * 2.4, [1, 0.9, 0.5]); this.ring(x, y + 0.08, z, rad * 1.4, [1, 1, 0.8]);
    this.fx.burst('soft', x, y + 0.1, z, 16, { speed: 4.5, up: 1.2, col: [0.85, 0.82, 0.66], size: 0.24, life: 0.5, grav: 0, drag: 3, extra: { grow: 1.5 } }); this.fx.burst('leaf', x, y + 0.2, z, 10, { speed: 4, up: 5, col: [[0.8, 0.5, 0.2], [0.9, 0.7, 0.3]], size: 0.1, life: 0.9 });
    for (const e of this.ents) { if (e.dead || !e.hittable) continue; if (Math.hypot(e.x - x, e.z - z) < rad + e.r * 0.6 && Math.abs(e.y - y) < 2) e.onHit(this, dmg, x, z, 9, 'shock'); else if (e.onShock && Math.hypot(e.x - x, e.z - z) < rad + 1) e.onShock(this); }
  }
  throwSamara() { this.samaraOut = true; this.spawn(new Samara(this)); this.sfx('throw'); }
  // La bellota cae: el golpe se congela, el sombrero salta, se queda hueca y gris como sus hermanas,
  // la hoja se le escapa, pasa la sombra del arrendajo (que no entierra lo que suena a hueco)
  // y el iris se cierra. Despierta donde entró, y el sombrero le cae encima.
  die() {
    const p = this.player; p.state = 'dead'; p.t = 0; p.lock = null; this.ui.boss = null;
    this.run((function* (g) {
      const cam = g.cam, ir = g.r.iris, env = g.r.env, g0 = env.grade.slice(), T0 = () => [p.x, p.y + 0.45, p.z], leaf = !!g.save.flags.leaf;
      const a0 = Math.atan2(cam.eye[0] - p.x, cam.eye[2] - p.z), eye = (a, r, h) => fit(g, [p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r], T0());
      const e0 = cam.eye.slice(), t0 = cam.target.slice(); cam.cine = { e: e0.slice(), t: t0.slice() }; g.ui.barsT = 1; g.ui.hudT = 0;
      // 1 · el golpe: todo se para, destello y crujido
      g.audio.play(null, 0.15); g.hitstop(0.2); g.sfx('crack'); g.sfx('crash'); g.input.rumble(1, 500); g.r.fadeC = [1, 0.96, 0.86]; g.r.fade = 0.7; cam.shake = 0.5; g.timeScale = 0.25;
      g.fx.burst('spark', p.x, p.y + 0.6, p.z, 22, { speed: 6, up: 3, col: [[1, 0.9, 0.5], [1, 1, 1]], size: 0.22, life: 0.5, grav: 5 }); g.ring(p.x, p.y + 0.1, p.z, 6, [1, 0.9, 0.6]);
      // 2 · el sombrero sale volando y la hoja se le escapa de la mano
      p.dropBlade = true; if (leaf) g.fx.add('leaf', { x: p.x, y: p.y + 0.9, z: p.z, vx: Math.sin(a0 + 1.6) * 1.6, vy: 3.2, vz: Math.cos(a0 + 1.6) * 1.6, grav: 2.2, drag: 1.2, size: 0.55, life: 4.5, r: 1, g: 0.62, b: 0.18, spin: 3.5 });
      g.sfx('hop'); const af = p.yaw - 0.35, e1 = eye(af, 3.2, 0.85);
      yield* tween(g, 1.0, (k, l) => {
        g.r.fade = 0.7 * Math.max(0, 1 - l * 3); g.timeScale = lerp(0.25, 1, l * l); p.capOff = Math.min(0.999, 1 - Math.pow(1 - l, 2));
        const c = cam.cine, t1 = T0(); for (let i = 0; i < 3; i++) { c.e[i] = lerp(e0[i], e1[i], k); c.t[i] = lerp(t0[i], t1[i], k); }
      });
      g.timeScale = 1; p.capOff = 1; g.fx.burst('soft', p.x, p.y + 2.6, p.z, 6, { speed: 1.2, up: 0.5, col: [0.9, 0.85, 0.7], size: 0.2, life: 0.5, grav: 0 });
      // 3 · se vacía: pierde el color y suena a hueco
      g.sfx('hollow'); g.sfx('rattle'); g.audio.jingle(JINGLES.down);
      for (let k = 0; k < 14; k++) g.fx.add('spark', { x: p.x + (Math.random() - 0.5) * 0.5, y: p.y + 0.3, z: p.z + (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 0.6, vy: 0.8 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 0.6, size: 0.12 + Math.random() * 0.1, life: 1.6 + Math.random(), r: 1, g: 0.8, b: 0.4, fadeIn: 0.2 });
      const ea = af; let t = 0, jay = null;
      while (t < 3.4) {
        t += g.rawDt; const k = clamp(t / 1.4, 0, 1); p.hollow = smooth(0, 1, k); env.grade = [lerp(g0[0], 0.74, k), lerp(g0[1], 0.8, k), lerp(g0[2], 0.86, k)]; env.vig = 0.5 + 0.4 * k;
        const e = eye(ea - t * 0.07, 3.2 - t * 0.2, 0.85 + t * 0.12), c = cam.cine, tt = T0(); for (let i = 0; i < 3; i++) { c.e[i] = e[i]; c.t[i] = tt[i]; }
        // 4 · la sombra del arrendajo: mira, escucha y pasa de largo
        if (t > 1.0 && !jay) { jay = g.spawn(new Jay(p.x - 34, p.y + 26, p.z + 3)); jay.yaw = PI / 2; jay.sc = 3.4; jay.shadowY = p.y; g.sfx('jay'); g.sfx('wind'); g.ui.banner = { title: 'Suena a hueco', sub: '… todavía no', t: 0, d: 3 }; }
        if (jay) jay.x = p.x - 34 + (t - 1.0) * 30;
        yield;
      }
      // 5 · el iris se cierra sobre la cáscara
      const aim = () => { const q = g.ui.project(g, p.x, p.y + 0.4, p.z); ir[0] = q ? clamp(q[0] / g.ui.W, 0.15, 0.85) : 0.5; ir[1] = q ? clamp(1 - q[1] / g.ui.H, 0.2, 0.8) : 0.5; };
      g.sfx('roll'); yield* tween(g, 0.7, (k, l) => { aim(); ir[2] = lerp(1.9, 0, 1 - Math.pow(1 - l, 2.4)); ir[3] = 0.4 * l; }); ir[2] = 0; yield 0.5;
      // 6 · y despierta donde entró: todavía no
      g.save.hp = g.save.maxHp; g.loadZone(g.save.zone, g.save.spawn); g.audio.play(SONGS[g.world.def.song], 1.2);
      p.frozen = true; p.hollow = 0; p.dropBlade = false; p.capOff = 1; p.pose = 'wake'; p.poseT = 0; g.ui.barsT = 0.6; ir[3] = 0;
      const ya = p.yaw, w1 = [p.x + Math.sin(ya + 0.5) * 3.1, p.y + 1.1, p.z + Math.cos(ya + 0.5) * 3.1]; cam.cine = { e: fit(g, w1, [p.x, p.y + 0.5, p.z]), t: [p.x, p.y + 0.5, p.z] };
      yield; yield; aim(); g.sfx('hop'); yield* tween(g, 0.7, (k, l) => { aim(); ir[2] = lerp(0, 2.1, l * l); }); ir[2] = 9;
      yield* tween(g, 0.9, (k, l) => { p.poseT = l; }); p.pose = 'look'; p.capOff = 0.999; yield 0.15;
      yield* tween(g, 0.3, (k, l) => { p.capOff = 0.999 * (1 - l * l); }); p.capOff = 0; p.capHit = 0; p.rig.sq.v -= 6; g.sfx('bonk'); g.sfx('land'); cam.shake = 0.12; g.input.rumble(0.4, 90);
      g.fx.burst('soft', p.x, p.y + 0.9, p.z, 6, { speed: 1.6, up: 0.4, col: [0.9, 0.85, 0.7], size: 0.14, life: 0.4, grav: 0 }); p.pose = 'surprise'; p.poseAt = g.time; yield 0.6;
      p.pose = null; cam.cine = null; cam.snap(p, g.world.def.cam); g.ui.barsT = 0; g.ui.hudT = 1; p.frozen = false;
    })(this));
  }
  saveGame() { if (this.epilogue || this.slot === null) return; this.slots[this.slot] = this.stored = JSON.parse(JSON.stringify(this.save)); try { localStorage.setItem(SLOT_KEY + (this.slot + 1), JSON.stringify(this.save)); } catch { /* sin almacenamiento */ } }
  eraseSlot(k) { this.slots[k] = null; try { localStorage.removeItem(SLOT_KEY + (k + 1)); } catch { /* sin almacenamiento */ } }
  // ------------------------------------------------------------ zonas
  loadZone(id, spawn, envOverride = null, skyOverride = null) {
    const def = ZONES[id]; if (this.world) this.world.free();
    this.world = new World(this.r, def); this.ents = []; this.rings = []; this.arcs = []; this.fx.clear(); this.samaraOut = false; this.near = null;
    Object.assign(this.r.env, { glow: 1, vig: 0.5 }, envOverride || def.env); this.skyMat = this.mats[skyOverride || def.sky]; this.envTint = (envOverride || def.env).tint || [1, 1, 1, 1];
    const f = this.save.flags, w = this.world;
    const cnt = {}; if (!this.epilogue) for (const s of w.spawns) {
      let e = null; const c = s.c;
      if (c === 'g') e = new Tuft(s); else if (c === 'b') e = new Bramble(s, this); else if (c === 'd') { e = new Pickup(s.x, s.y + 0.35, s.z, 'dew5', false); e.keep = true; }
      else if (c === 'x') e = new Weevil(s, this); else if (c === 'v') e = new Wasp(s); else if (c === 'a') e = new Gall(s);
      else if (c === 'N') e = new Npc(s, this, 'snail'); else if (c === 'M') e = new Npc(s, this, 'shroom'); else if (c === 'h') { e = new Husk(s, this); e.hid = id + (cnt.h = (cnt.h || 0) + 1); } else if (c === 'o') e = new Lore(s, this, id + (cnt.o = (cnt.o || 0) + 1));
      else if (c === 'L') e = new LeafPickup(s, this);
      else if (c === 'c') e = new Chest(s, this, id + '_c', def.chest || 'heart'); else if (c === 'k') e = new Chest(s, this, id + '_k', 'dew20');
      else if (c === 'B') { e = new Bell(s, this, 1); e.lockable = true; } else if (c >= '1' && c <= '7') { e = new Gate(s, this, +c, false); if (f[id + '_g' + c]) e.set(this, true, true), e.open = 1; }
      else if (c === 'Z') { if (!f.bossDead) e = new Boss(s); }
      else e = spawnExtra(this, s, id, cnt, def);
      if (e) this.spawn(e);
    }
    const sp = def.spawns[spawn] || Object.values(def.spawns)[0];
    this.player.place(sp[0], sp[1], sp[2], this); this.cam.yaw = sp[2]; this.cam.cine = null; this.cam.snap(this.player, def.cam);
    populate(this); this.story.onEnter(this, id);
    if (!this.epilogue && this.state === 'play' && id !== 'cima') { this.save.zone = id; this.save.spawn = spawn; }
    if (this.state === 'play') f['v_' + id] = 1;
  }
  goZone(id, spawn) {
    const p = this.player; p.frozen = true;
    this.run((function* (g) {
      // iris de bellota: se cierra sobre ella, aguanta un latido con la bellota enmarcada y se apaga
      const ir = g.r.iris, aim = (hard) => { const q = g.ui.project(g, p.x, p.y + 0.62, p.z); let u = q ? q[0] / g.ui.W : 0.5, v = q ? 1 - q[1] / g.ui.H : 0.5; u = clamp(u, 0.15, 0.85); v = clamp(v, 0.2, 0.8); if (hard) { ir[0] = u; ir[1] = v; } else { ir[0] = damp(ir[0], u, 14, g.rawDt); ir[1] = damp(ir[1], v, 14, g.rawDt); } };
      const ob = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
      aim(true); ir[3] = 0.5; g.sfx('roll'); p.yaw = g.cam.yaw + PI; p.pose = 'brave'; p.poseAt = g.time;
      yield* tween(g, 0.5, (k, l) => { aim(); ir[2] = lerp(1.9, 0.19, 1 - Math.pow(1 - l, 3)); ir[3] = 0.5 * (1 - k); });
      g.sfx('click'); let t = 0; while (t < 0.32) { t += g.rawDt; aim(); ir[2] = 0.19 + 0.012 * Math.sin(t * 20) * Math.exp(-t * 9); yield; }
      g.sfx('hop'); yield* tween(g, 0.16, (k, l) => { ir[2] = 0.19 * (1 - l * l); ir[3] = -0.6 * l; }); ir[2] = 0; p.pose = null; yield 0.12;
      g.loadZone(id, spawn); g.audio.play(SONGS[g.world.def.song]); g.ui.showZone(g.world.def.name); g.saveGame();
      const reveal = function* () { yield; yield; aim(true); g.sfx('hop'); yield* tween(g, 0.26, (k, l) => { aim(); ir[2] = 0.2 * ob(l); ir[3] = 0.5 * (1 - l); }); yield 0.1; g.sfx('gust'); yield* tween(g, 0.6, (k, l) => { aim(); ir[2] = lerp(0.2, 2.1, l * l); ir[3] = 0; }); ir[2] = 9; };
      // plano de llegada: empieza alto y abierto, enseñando el sitio, y baja hasta la espalda de la bellota
      const c = g.cam, zc = g.world.def.cam, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), cp = Math.cos(zc.pitch), sp = Math.sin(zc.pitch), ty = p.y + 0.95;
      const e1 = [p.x - sy * cp * zc.dist, ty + sp * zc.dist, p.z - cy * cp * zc.dist], t1 = [p.x, ty, p.z], e0 = [p.x - sy * zc.dist * 1.1, p.y + zc.dist * 1.75, p.z - cy * zc.dist * 1.1], t0 = [p.x + sy * 10, p.y + 1.2, p.z + cy * 10];
      // sólo si el camino de la grúa está despejado: nunca se atraviesa un tronco para lucirse
      let clear = true; for (let k = 0; k <= 10 && clear; k++) { const u = k / 10, x = lerp(e0[0], e1[0], u), y = lerp(e0[1], e1[1], u), z = lerp(e0[2], e1[2], u); if (g.world.hAt(x, z) > y - 0.5 || g.world.solids.some((q) => !q.ent && Math.hypot(q.x - x, q.z - z) < q.r + 0.9)) clear = false; }
      if (!clear) { yield 0.1; yield* reveal(); }
      else {
        c.cine = { e: e0.slice(), t: t0.slice() }; g.ui.barsT = 0.6;
        g.run(reveal());
        yield 0.5; yield* tween(g, 1.7, (k) => { for (let i = 0; i < 3; i++) { c.cine.e[i] = lerp(e0[i], e1[i], k); c.cine.t[i] = lerp(t0[i], t1[i], k); } if (k > 0.6) g.ui.barsT = 0; });
      }
      c.snap(p, zc); c.lx = c.lz = 0; c.cine = null; p.frozen = false;
    })(this));
  }
  // Título: la casa presenta, se monta el logo y la cámara va pasando por tres planos del Claro.
  toTitle() {
    this.state = 'title'; this.save = newSave(); this.save.flags.leaf = 1; this.loadZone('claro', 'start'); const p = this.player; p.hidden = false; p.frozen = true; p.place(24, 31.5, PI, this);
    this.ui.titleA = 1; this.ui.hudT = 0; this.ui.hud = 0; this.ui.barsT = 0; this.ui.menu = null; this.ui.black = 0; this.r.fade = 0; this.audio.play(SONGS.tema); this.titleAng = 0.4;
    this.ui.titleT = this.booted ? 2.6 : 0; this.booted = true; this.shotT = 0; this.shotN = 0; this.ui.logoUp = 0;
  }
  startGame(cont) {
    this.state = 'play'; const p = this.player; p.hidden = false; this.ui.menu = null;
    this.run((function* (g) {
      yield* tween(g, 0.7, (k) => { g.ui.titleA = 1 - k; g.r.fadeC = [0, 0, 0]; g.r.fade = k; });
      if (cont && g.stored) {
        g.save = JSON.parse(JSON.stringify(g.stored)); { const o = g.save.flags; if (!o.prog2) { o.prog2 = 1; if (o.leaf) o.ball = o.gust = o.glide = 1; if (o.v_helechal) o.log_claro1 = 1; } } if (g.save.flags.done && g.save.zone === 'cima') g.save.zone = 'claro';
        g.loadZone(g.save.zone, g.save.spawn); g.ui.hudT = 1; g.audio.play(SONGS[g.world.def.song]); g.ui.showZone(g.world.def.name);
        yield* tween(g, 0.6, (k) => { g.r.fade = 1 - k; }); p.frozen = false;
      } else { g.save = newSave(); g.r.fade = 0; yield* g.story.intro(g); }
    })(this));
  }
  debugStart() {
    const q = this.q; this.state = 'play'; this.save = newSave(); const f = this.save.flags; f.intro = 1;
    if (!q.get('raw')) f.ball = f.gust = f.glide = 1; for (const k of (q.get('flags') || '').split(',')) if (k) f[k] = 1;
    if (q.get('hp')) this.save.maxHp = this.save.hp = +q.get('hp'); if (q.get('dew')) this.save.dew = +q.get('dew');
    this.loadZone(q.get('zone'), q.get('spawn') || ''); this.ui.hudT = 1; this.ui.hud = 1;
    if (q.get('at')) { const [x, z, yaw] = q.get('at').split(',').map(Number); this.player.place(x, z, yaw || PI, this); this.cam.yaw = yaw || PI; this.cam.snap(this.player, this.world.def.cam); }
    if (q.get('cam')) { const c = q.get('cam').split(',').map(Number); this.cam.cine = { e: c.slice(0, 3), t: c.slice(3, 6) }; this.ui.hudT = 0; this.ui.hud = 0; }
    if (!q.get('quiet')) this.audio.play(SONGS[this.world.def.song]);
    if (q.get('ending')) this.run(this.story.ending(this));
    if (q.get('intro')) { f.intro = 0; this.run(this.story.intro(this)); }
  }
  // ------------------------------------------------------------ fotograma
  frame(now) {
    let raw = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.fixedDt) raw = this.fixedDt;
    for (let k = 0; k < (this.fast || 1); k++) this.step(raw); this.draw();
  }
  step(raw) {
    this.rawDt = raw; const inp = this.input, ui = this.ui; inp.update();
    if (inp.hit('mute')) this.audio.setMuted(!this.audio.muted);
    if (this.state === 'play' && inp.hit('start') && !ui.dialog && !this.player.frozen) { ui.pause = !ui.pause; this.sfx('menu'); }
    if (ui.pause) { this.dt = 0; return; }
    if (this.stop > 0) { this.stop -= raw; this.dt = 0; } else this.dt = raw * this.timeScale;
    const dt = this.dt; this.time += dt; this.r.time = this.time;
    // corrutinas (escenas)
    for (let k = 0; k < this.co.length; k++) {
      const c = this.co[k];
      if (c.wait > 0) { c.wait -= raw; continue; }
      if (c.cond) { if (!c.cond()) continue; c.cond = null; }
      const r = c.it.next(); if (r.done) { this.co.splice(k--, 1); continue; }
      if (typeof r.value === 'number') c.wait = r.value; else if (typeof r.value === 'function') c.cond = r.value;
    }
    if (this.state === 'title') this.titleStep(raw);
    const p = this.player, w = this.world;
    if (dt > 0) {
      p.update(this, dt);
      for (const e of this.ents) if (!e.dead) e.update(this, dt);
      if (this.ents.some((e) => e.dead)) this.ents = this.ents.filter((e) => !e.dead);
      this.fx.update(dt);
      for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < r.d);
      for (const a of this.arcs) a.t += dt; this.arcs = this.arcs.filter((a) => a.t < a.d);
      this.ambient(dt); this.story.update(this, dt); w.waterOff = damp(w.waterOff, w.waterT, 1.1, dt); if (w.def.tick && this.state === 'play' && !this.epilogue) w.def.tick(this, this.story);
      // salidas
      if (!p.busy && this.state === 'play') for (const ex of w.def.exits) if ((!ex.need || this.save.flags[ex.need]) && p.x > ex.x0 && p.x < ex.x1 && p.z > ex.z0 && p.z < ex.z1) { this.goZone(ex.to, ex.spawn); break; }
      // con quién se puede hablar
      this.near = null;
      if (!p.busy && p.state === 'idle' && !p.swim) { let bd = 9; for (const e of this.ents) { if (!e.interact || !e.canInteract || e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z) - e.r; if (d < 0.95 && d < bd && Math.abs(e.y - p.y) < 1.5) { bd = d; this.near = e; } } }
      ui.prompt = this.near ? this.near.prompt : null;
    }
    this.cam.update(this, raw, this.r.canvas.width / this.r.canvas.height);
    ui.update(this, raw);
  }
  titleStep(dt) {
    const ui = this.ui, p = this.player, lt = ui.titleT - 2.6; ui.titleT += dt; this.titleAng += dt * 0.05; this.shotT += lt > 0 ? dt : 0; const a = this.titleAng, k = this.shotT, D = 13;
    if (k > D) { this.shotT = 0; this.shotN = (this.shotN + 1) % 3; } this.r.fadeC = [0, 0, 0]; this.r.fade = lt < 0 ? 0 : Math.max(1 - smooth(0, 0.5, k), smooth(D - 0.5, D, k));
    const u = k / D, S = [
      { e: [24 + Math.sin(a) * 17, 6.4 + u * 1.2, 22 + Math.cos(a) * 13], t: [24, 4.6, 29] },                       // el Claro entero, girando
      { e: [26.2 - u * 1.2, 1.55, 28.2 + u * 0.5], t: [22.5, 3.0 + u * 0.25, 33] },                                    // ella, desde abajo, con la Encina detrás
      { e: [13 + u * 3.5, 2.3, 17.5 + u * 0.6], t: [24.5, 6.2, 44] },                                                    // a ras de hierba, hacia la Encina
    ][this.shotN]; this.cam.cine = { e: S.e, t: S.t };
    p.yaw = PI + Math.sin(this.time * 0.3) * 0.25;
    if (!this.input.any) this.keyUp = true;
    if (!ui.menu) { if (this.input.any && this.keyUp) { this.keyUp = false; this.audio.unlock(); if (lt < 0) ui.titleT = 2.6; else if (lt < 2.4) ui.titleT = 2.6 + 2.5; else { const last = +(this.slot ?? Math.max(0, this.slots.findIndex((v) => v))); ui.menu = { items: [0, 1, 2], sel: last, del: false, t: 0 }; this.sfx('menu'); } } }
    else {
      const m = ui.menu, inp = this.input, full = !!this.slots[m.sel]; m.t += dt;
      if (m.del) { if (this.keyUp && inp.hit('action')) { this.eraseSlot(m.sel); m.del = false; this.sfx('hollow'); } else if (this.keyUp && (inp.hit('guard') || inp.hit('start') || inp.hit('attack') || inp.menuY())) { m.del = false; this.sfx('menu'); } }
      else {
        const my = inp.menuY(); if (my) { m.sel = clamp(m.sel - my, 0, 2); this.sfx('menu'); }
        if (this.keyUp && inp.hit('guard') && full) { m.del = true; this.sfx('alert'); }
        else if (this.keyUp && (inp.hit('action') || inp.hit('start') || inp.hit('attack'))) { this.sfx('next'); this.r.fade = 0; this.slot = m.sel; this.stored = this.slots[m.sel]; this.startGame(full); }
      }
    }
  }
  ambient(dt) {
    const c = this.cam, w = this.world, dark = w.def.theme !== 'forest' && !w.def.backdrop, T = c.target;
    // pelea cerca: la percusión entra; si no, se va sola
    const pl = this.player; let fight = 0; for (const e of this.ents) if (e.enemy && !e.dead && e.st !== 'idle' && e.st !== 'sleep' && e.st !== 'hang' && Math.hypot(e.x - pl.x, e.z - pl.z) < 13) { fight = 1; break; }
    this.audio.combat = damp(this.audio.combat || 0, fight, fight ? 4 : 0.7, dt);
    // el sitio suena: pájaros, agua cerca, madera que cruje
    this.ambT = (this.ambT || 2) - dt; if (this.ambT <= 0 && this.state === 'play') { this.ambT = dark ? 4 + Math.random() * 6 : 1.4 + Math.random() * 3.5; this.sfx(dark ? 'creak' : 'chirp'); }
    this.brT = (this.brT || 0) - dt; if (this.brT <= 0) { this.brT = 0.55; let wet = false; for (let k = 0; k < 8 && !wet; k++) { const a = k * TAU / 8; if (w.waterAt(pl.x + Math.cos(a) * 7, pl.z + Math.sin(a) * 7) > -50 || w.waterAt(pl.x + Math.cos(a) * 3, pl.z + Math.sin(a) * 3) > -50) wet = true; } if (wet && this.state === 'play') this.sfx('brook'); }
    // motas flotando alrededor de la cámara
    if (Math.random() < dt * 16) { const a = Math.random() * TAU, d = 2 + Math.random() * 13, col = dark ? [1, 0.7, 0.3] : [0.95, 1, 0.6]; this.fx.add('spark', { x: T[0] + Math.cos(a) * d, y: T[1] - 0.6 + Math.random() * 4, z: T[2] + Math.sin(a) * d, vx: (Math.random() - 0.5) * 0.4, vy: 0.1 + Math.random() * 0.25, vz: (Math.random() - 0.5) * 0.4, size: 0.05 + Math.random() * 0.06, life: 3 + Math.random() * 3, r: col[0], g: col[1], b: col[2], a: 0.8, fadeIn: 0.25, hold: 0.6 }); }
    // hojas que caen
    if (!dark && Math.random() < dt * 1.6) { const a = Math.random() * TAU, d = 3 + Math.random() * 12, x = T[0] + Math.cos(a) * d, z = T[2] + Math.sin(a) * d, gy = w.hAt(x, z); if (gy < 50) { const col = [[0.85, 0.5, 0.15], [0.9, 0.72, 0.2], [0.6, 0.32, 0.12]][Math.floor(Math.random() * 3)]; this.fx.add('leaf', { x, y: T[1] + 7 + Math.random() * 3, z, vx: 0.5 + Math.random() * 0.6, vy: -1.1, vz: (Math.random() - 0.5) * 0.6, size: 0.13, life: 12, r: col[0], g: col[1], b: col[2], spin: 2 + Math.random() * 3, floor: gy + 0.06, hold: 0.9 }); } }
    // espuma de las cascadas
    for (const f of w.def.falls || []) {
      const bx = f.x + Math.sin(f.dir) * 1.25, bz = f.z + Math.cos(f.dir) * 1.25;
      if (Math.random() < dt * 24) this.fx.add('soft', { x: bx + (Math.random() - 0.5) * f.w, y: f.y0 + 0.1, z: bz + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * 1.2, vy: 1 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 1.2, grav: 4, size: 0.16 + Math.random() * 0.16, grow: 1, life: 0.7, r: 0.9, g: 1, b: 1, a: 0.6 });
      if (Math.random() < dt * 1.6) this.ring(bx + (Math.random() - 0.5) * f.w, f.y0 + 0.03, bz, 2.2, [0.85, 1, 1]);
    }
  }
  draw() {
    const r = this.r, m = this.mats, G = this.G, w = this.world, c = this.cam, T = this.time;
    r.draw(w.skyMesh, this.skyMat, M4.trs(c.eye[0], c.eye[1] * 0.2, c.eye[2], T * 0.004, 0, 0));
    const wt = { tint: this.envTint }; for (const ms of w.meshes) { const mt = m[ms.mat]; r.draw(ms.mesh, mt, ms.mat === w.th.water && w.waterOff ? M4.trs(0, w.waterOff, 0) : undefined, mt.mode === 0 ? wt : null); }
    for (const e of this.ents) e.draw(this);
    this.player.draw(this);
    for (const ry of w.def.rays || []) r.draw(G.rays, m.rays, M4.trs(ry.x, ry.y - 0.2, ry.z, 0, 0, 0, ry.r, ry.h, ry.r));
    for (const q of this.rings) { const k = q.t / q.d; r.draw(G.quadXZ, m.ringFx, M4.trs(q.x, q.y, q.z, 0, 0, 0, q.size * (0.2 + 0.8 * k) * 0.5), { tint: [q.col[0], q.col[1], q.col[2], (1 - k) * 0.8] }); }
    for (const a of this.arcs) {
      const k = a.t / a.d, p = a.p, yaw = a.spin ? a.yaw - k * TAU * 0.9 : a.yaw;
      r.draw(G.hero.arc, m.arc, M4.trs(p.x, p.y + a.y, p.z, yaw, 0, a.flip * 0.12, a.sc * a.flip, 1, a.sc), { tint: [1, 0.86, 0.45, (1 - k) * 0.95] });
      if (a.spin) r.draw(G.hero.arc, m.arc, M4.trs(p.x, p.y + a.y, p.z, yaw + PI, 0, 0, a.sc, 1, a.sc), { tint: [1, 0.86, 0.45, (1 - k) * 0.7] });
    }
    if (this.itemGlow) { const q = this.itemGlow, e = c.eye, yw = Math.atan2(e[0] - q.x, e[2] - q.z), pt = -Math.atan2(e[1] - q.y, Math.hypot(e[0] - q.x, e[2] - q.z)), k = q.k;
      r.draw(G.burst, m.glowAdd, M4.trs(q.x, q.y, q.z, yw, pt, T * 0.5, 2.9 * k), { tint: [1, 0.8, 0.38, 0.42 * k] }); r.draw(G.burst, m.glowAdd, M4.trs(q.x, q.y, q.z, yw, pt, -T * 0.33 + 0.2, 2.0 * k), { tint: [1, 0.92, 0.62, 0.3 * k] }); }
    const L = this.player.lock; if (L && !L.dead) { const s = 0.9 + Math.sin(T * 8) * 0.1, y = L.y + (L.top || (L.hitY || 0.5) + 0.8) + 0.45; r.draw(G.quadXZ, m.ringFx, M4.trs(L.x, y, L.z, T * 2, 0, 0, 0.36 * s), { tint: [1, 0.9, 0.3, 1] }); r.draw(G.drop.dew, m.gold, M4.trs(L.x, y + 0.1 + Math.sin(T * 6) * 0.06, L.z, T * 3, PI, 0, 0.7)); }
    this.fx.draw(c);
    this.ui.draw(this);
    r.render({ view: c.view, proj: c.proj, eye: c.eyeS });
  }
}

window.__g = new Game();

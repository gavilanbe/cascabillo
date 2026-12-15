import { diction } from './speech.js';
import { summit } from './doors.js';
import { drawChest, nests } from './reliquaries.js';
// Objetos del mundo: hierba, zarzas, rocío, reliquias, vecinos, campanilla, verja, proyectiles.
import { drawBough } from './twig.js';
import { M4, TAU, clamp, lerp, damp, angDamp, smooth } from '../engine/math.js';
import { drawNeighbor } from './neighbors.js';
import { MB, shade } from '../engine/mesh.js';
import { sap, dew } from './items.js';
import { drawBird, BirdLife } from './birds.js';
import { sph, tube } from './models.js';
import { hasTal, recordBestiary, TALISMANS } from './talismans.js';

const PI = Math.PI;
const kit = (g, key, fn) => { const c = g.G.x2 || (g.G.x2 = {}); return c[key] || (c[key] = fn().build(g.r)); };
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
  constructor(x, y, z, type, pop = true, pid = null, g = null) {
    Object.assign(this, { x, y, z, type, kind: 'pickup', pid, t: 0, vy: pop ? 5 + Math.random() * 2 : 0, ground: y, wait: pop ? 0.35 : 0 });
    const a = Math.random() * TAU, sp = pop ? 1.5 + Math.random() * 1.5 : 0; this.vx = Math.cos(a) * sp; this.vz = Math.sin(a) * sp;
    if (pid && g && g.save && g.save.flags && g.save.flags['dw_' + pid]) this.dead = true;
  }
  update(g, dt) {
    if (this.pid && g.save.flags['dw_' + this.pid]) { this.dead = true; return; }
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
        if (this.pid) g.save.flags['dw_' + this.pid] = 1;
        if(this.type!=='heart'||g.save.hp<g.save.maxHp)g.ui.collect(g,this,this.type);
        if (this.type === 'heart') { g.save.hp = Math.min(g.save.maxHp, g.save.hp + (hasTal(g.save, 'savia') ? 3 : 2)); g.sfx('heart'); g.ui.heartPulse = 1; g.fx.burst('spark', this.x, this.y, this.z, 8, { speed: 2, up: 2, col: [1, 0.75, 0.3], size: 0.2, life: 0.5, grav: 2 }); }
        else { const n = this.type === 'dew5' ? 5 : 1; g.save.dew += n; g.sfx(n===5?'cluster':'dew'); g.ui.dewPulse = 1; g.fx.burst('spark', this.x, this.y, this.z, 5, { speed: 1.5, up: 2, col: [0.7, 1, 0.95], size: 0.16, life: 0.4, grav: 2 }); }
      }
    }
    if (this.t > 14 && !this.keep) { this.dead = true; }
  }
  draw(g) {
    if (this.dead || (this.pid && g.save.flags['dw_' + this.pid])) return;
    if (this.t > 11 && !this.keep && Math.floor(g.time * 12) % 2) return;
    const big = this.type === 'dew5', s = big ? 1.5 : 1, bob = Math.sin(g.time * 3 + this.x) * 0.06;
    if (this.type === 'heart') sap(g, M4.trs(this.x, this.y + bob, this.z, g.cam.yaw + Math.PI + .24*Math.sin(this.t*3), 0, Math.sin(g.time * 3 + this.z) * 0.12, .91));
    else dew(g, M4.trs(this.x, this.y + bob + 0.04, this.z, g.time * 2.6, 0, 0, big ? 1.38 : 1.12), { big });
    g.shadow(this.x, this.z, 0.2);
  }
}

export class Chest {
  constructor(s, g, id, content) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, id, content, yaw: PI, open: 0, r: 0.8, prompt: 'Abrir' });
    this.style=nests[content];
    this.opened = !!g.save.flags['chest_' + id]; if (this.opened) this.open = 1;
    g.world.solids.push({ x: s.x, z: s.z, r: 0.7, ent: this });
  }
  get canInteract() { return !this.opened && !this.busy; }
  interact(g) { if (this.opened || this.busy) return; this.busy = true; g.save.flags['chest_' + this.id] = 1; g.story.openChest(g, this); }
  update(g,dt){
    if(this.content==='dew20'&&this.busy){
      this.age+=dt;
      this.shake=1-smooth(0,.15,this.age);
      this.open=smooth(.04,this.style.span,this.age);
      this.glowT=this.age<.5?1:0;
      if(this.age>.79)this.busy=false;
    }
    this.glow=damp(this.glow||0,this.glowT||0,7,dt);
  }
  draw(g){drawChest(g,this);}
}

export class Npc {
  constructor(s, g, type) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, type, yaw: 0, r: type === 'snail' ? 1.0 : 0.9, prompt: 'Hablar', talkT: 0, canInteract: true, hy: type === 'snail' ? 1.0 : 1.05, headF: type === 'snail' ? 0.55 : 0, emote: null, emoteT: 0 });
    g.world.solids.push({ x: s.x, z: s.z, r: type === 'snail' ? 0.85 : 0.6, ent: this });
  }
  interact(g) { recordBestiary(g, this.type, false); g.story.talk(g, this); }
  update(g, dt) {
    const p = g.player, d = Math.hypot(p.x - this.x, p.z - this.z);
    const notice=1-smooth(2.5,6.6,d);
    const echo=g.echo;
    this.listening=echo?.listener===this&&!g.conv&&echo.t>.56&&echo.t<2.31?echo.t-.56:0;
    this.greeting=damp(this.greeting||0,this.emote?0:notice*.67,this.type==='snail'?1.04:this.type==='toad'?1.73:5,dt);
    if (d < 6 && !this.seenBst) { this.seenBst = true; recordBestiary(g, this.type, false); }
    if(d<7){
      const onStage=g.conv?.n===this;
      const front=onStage?-.29*g.conv.side:0;
      this.yaw=angDamp(this.yaw,Math.atan2(p.x-this.x,p.z-this.z)+front,onStage?6:this.type==='snail'?1.2:3,dt);
    }
    const dl = g.ui.dialog; this.talkT = damp(this.talkT, dl && dl.who === this && !dl.done ? 1 : 0, 10, dt); this.emoteT += dt;
  }
  draw(g) { drawNeighbor(g,this); }
}

export class Husk {
  constructor(s, g) { Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.7, prompt: 'Mirar', canInteract: true, yaw: Math.random() * TAU, tilt: 1.2 + Math.random() * 0.5 }); g.world.solids.push({ x: s.x, z: s.z, r: 0.4, ent: this }); }
  interact(g) { g.story.husk(g, this); }
  update(g) {
    this.prompt=g.save.flags['h_'+this.hid]?'Recordar':'Escuchar';
  }
  draw(g) { g.r.draw(g.G.husk, g.mats.acorn, M4.trs(this.x, this.y + 0.3, this.z, this.yaw, this.tilt, 0, 1.05), { tint: [0.62, 0.58, 0.55, 1] }); g.shadow(this.x, this.z, 0.5);
    if(g.save.flags['h_'+this.hid])keepsake(g,this.hid,this.x+.28,this.y,this.z-.17,g.time-(this.bloomAt??-4));
  }
}

// Algo que leer o escuchar: los anillos del tocón, la voz de la Encina.
export class Lore {
  constructor(s, g, lid, o = {}) { Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.9, prompt: 'Leer', canInteract: true, lid }, o); }
  interact(g) { g.story.lore(g, this); }
  update(g, dt) { if (Math.random() < dt * (this.quiet ? 1.2 : 2.5)) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 1.6, y: this.y + 0.1 + Math.random() * (this.quiet ? 2 : 0.2), z: this.z + (Math.random() - 0.5) * 1.6, vy: 0.6, size: 0.12, life: 1.3, r: 1, g: 0.82, b: 0.42, fadeIn: 0.3 }); }
  draw(g) { if (this.quiet) return; const k = 0.8 + 0.2 * Math.sin(g.time * 2); for (const [q, a] of [[1.15, 0.5], [0.72, 0.42], [0.36, 0.36]]) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.06, this.z, 0, 0, 0, q), { tint: [1, 0.78, 0.38, a * k] }); }
}

// La Marcescente cuelga de la última rama seca de un retoño viejo; al soltarla, la rama guarda el recuerdo de las hermanas.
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
  constructor(s,g){
    const taken=!!g.save.flags.leaf;
    Object.assign(this,{x:s.x,y:s.y,z:s.z,r:1.2,prompt:taken?'Recordar':'Coger',canInteract:true,taken,tug:0,whip:9});
  }
  interact(g){this.canInteract=false;g.story.getLeaf(g,this);}
  update(g,dt){
    this.whip+=dt;
    const v=g.oath;
    if(v){v.tap+=dt;if(v.free)v.free+=dt;}
    const d=Math.hypot(g.player.x-this.x,g.player.z-this.z);
    if(this.waitForLeave&&d>2.42){this.waitForLeave=false;this.canInteract=true;}
    if(this.taken||d>26)return;
    if(Math.random()<dt*(v?7:2.5))g.fx.add('spark',{x:this.x+Math.random()-.5,y:this.y+.66+Math.random()*1.32,z:this.z+Math.random()-.5,vy:.32,size:.092,life:1.04,r:1,g:.77,b:.25,fadeIn:.25});
  }
  draw(g){
    const T=g.time,wind=Math.sin(T*1.1)*.5+Math.sin(T*2.7+1)*.3;
    const wh=Math.sin(this.whip*17)*Math.exp(-this.whip*2.6)*.09;
    const B=M4.trs(this.x,this.y,this.z,-.8,wh*.4,wind*.012+Math.sin(T*31)*this.tug*.012+wh);
    boughM=boughM||boughMesh().build(g.r);
    g.r.draw(boughM,g.mats.plain,B);g.shadow(this.x-.27,this.z-1.18,.9,this.y);
    drawBough(g,this);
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

export { Gate } from './doors.js';

// La sámara: sale recta girando y vuelve a la mano.
export class Samara {
  constructor(g) { const p = g.player; Object.assign(this, { x: p.x + Math.sin(p.yaw) * 0.5, y: p.y + 0.75, z: p.z + Math.cos(p.yaw) * 0.5, yaw: p.yaw, t: 0, back: false, hitSet: new Set(), carry: [] }); this.aimY = p.lock ? null : 0; this.lock = p.lock; }
  update(g, dt) {
    this.t += dt; const p = g.player, w = g.world, hilo = hasTal(g.save, 'hilo'), sp = hilo ? 18 : 15, dur = hilo ? 0.92 : 0.62;
    if (!this.back) {
      let dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), dy = 0;
      if (this.lock && !this.lock.dead) { const tx = this.lock.x - this.x, tz = this.lock.z - this.z, ty = (this.lock.y + (this.lock.hitY || 0.5)) - this.y, d = Math.hypot(tx, tz) || 1; dx = tx / d; dz = tz / d; dy = 0; this.y += Math.sign(ty) * Math.min(Math.abs(ty), 10 * dt); }
      this.x += dx * sp * dt; this.z += dz * sp * dt; this.y += dy * sp * dt;
      if (this.t > dur || w.hAt(this.x, this.z) > this.y + 0.3) { this.back = true; if (w.hAt(this.x, this.z) > this.y + 0.3) { g.sfx('clink'); g.fx.burst('spark', this.x, this.y, this.z, 5, { speed: 2, up: 1, col: [1, 0.9, 0.6], size: 0.12, life: 0.3 }); } }
    } else {
      const tx = p.x - this.x, tz = p.z - this.z, ty = p.y + 0.7 - this.y, d = Math.hypot(tx, tz, ty) || 1, v = (sp + this.t * 6) * dt;
      this.x += tx / d * v; this.z += tz / d * v; this.y += ty / d * v;
      if (d < 0.6 || this.t > 4) {
        for (const c of this.carry) if (!c.dead) { c.x = p.x; c.z = p.z; c.y = p.y + 0.5; c.wait = 0; }
        this.dead = true; g.samaraOut = false; g.sfx('catch'); return;
      }
    }
    const pr = hilo ? 3.2 : 1.5;
    for (const e of g.ents) {
      if (e.dead) continue;
      if (e.kind === 'pickup' && !this.carry.includes(e) && Math.hypot(e.x - this.x, e.z - this.z) < pr && Math.abs(e.y - this.y) < 2.2) {
        this.carry.push(e); e.wait = 0; e.vy = 0;
      }
      if (!e.hittable || this.hitSet.has(e)) continue;
      const ey = e.y + (e.hitY || 0.5);
      if (Math.hypot(e.x - this.x, e.z - this.z) < e.r + 0.3 && Math.abs(ey - this.y) < 1.1) {
        this.hitSet.add(e);
        const prep = e.enemy && (e.st === 'wind' || e.st === 'aim' || e.st === 'curl' || e.st === 'coil');
        if (e.onHit(g, 1, this.x, this.z, 3, 'samara')) this.back = true;
        if (prep && !e.dead && !e.boss) {
          e.stun = Math.max(e.stun || 0, 1.8);
          if (e.st === 'wind' || e.st === 'curl' || e.st === 'coil') { e.st = 'rest'; e.t = 0; }
          else if (e.st === 'aim') { e.st = 'idle'; e.t = 0; e.cool = 1.8; }
        }
      }
    }
    for (const c of this.carry) if (!c.dead) { c.x = damp(c.x, this.x, 18, dt); c.z = damp(c.z, this.z, 18, dt); c.y = damp(c.y, this.y, 18, dt); c.vy = 0; }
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
  onGust(g, yaw, d) {
    if (this.reflected || d >= 8) return;
    this.reflected = true; this.t = 0;
    if (this.owner && !this.owner.dead) {
      const dx = this.owner.x - this.x, dz = this.owner.z - this.z, dy = this.owner.y + (this.owner.hitY || 0.7) - this.y, l = Math.hypot(dx, dy, dz) || 1;
      this.vx = dx / l * 16; this.vy = dy / l * 16; this.vz = dz / l * 16;
    } else {
      this.vx = Math.sin(yaw) * 16; this.vy = 0; this.vz = Math.cos(yaw) * 16;
    }
    g.sfx('parry');
    g.fx.burst('spark', this.x, this.y, this.z, 10, { speed: 4, up: 2, col: [[1, 0.95, 0.6], [1, 1, 1]], size: 0.18, life: 0.35, grav: 4 });
  }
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
  draw(g) { const T = g.time; sap(g, M4.trs(this.x, this.y + Math.sin(T * 2.4) * 0.08, this.z, g.cam.yaw+PI+.46*Math.sin(T*2), 0, Math.sin(T * 1.9) * 0.1, 1.6)); g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.ground - 0.84, this.z, 0, 0, 0, 1.5 + Math.sin(T * 2) * 0.12), { tint: [1, 0.55, 0.3, 0.4] }); g.shadow(this.x, this.z, 0.5); }
}

// El arrendajo: actor de la escena final (y la sombra que cruza el arroyo).
export class Jay {
  constructor(x, y, z) { Object.assign(this, { x, y, z, yaw: 0, pitch: 0, flap: 0, flapAmp: 1, sc: 3.4, head: 0, perch: 0, life: new BirdLife(), beak: 0 }); }
  update(g, dt) { const fly = 1 - this.perch; this.flap += dt * (9 + 3 * fly) * (fly > 0.05 ? 1 : 0); this.life.step(dt, this.perch > 0.5 ? 1 : 0.25); this.beak = Math.max(0, this.beak - dt * 3); }
  draw(g) {
    const fly = clamp(1 - this.perch, 0, 1), L = this.life, glide = fly > 0.9 && this.flapAmp < 0.35;
    drawBird(g, 'jay', M4.trs(this.x, this.y, this.z, this.yaw, this.pitch, 0, this.sc), { fly, flap: this.flap, amp: this.flapAmp, look: L.look * (0.4 + 0.6 * this.perch) + this.head, tilt: L.tilt * this.perch, nod: -this.pitch * 0.6 * fly, blink: L.lid, beak: Math.max(this.beak,diction(g.ui.dialog,this).open), crest: this.perch * (0.3 + 0.7 * Math.max(0, Math.sin(g.time * 0.7))), tail: glide ? 1 : fly * 0.55, tailUp: L.tailUp * this.perch });
    if (this.y < 60) g.shadow(this.x, this.z, 3.2 * (this.sc / 3.4), this.shadowY);
  }
}

export class Sprout {
  constructor(x, y, z, withLeaf = null) { Object.assign(this, { x, y, z, grow: 0, withLeaf }); }
  update() {}
  draw(g) {
    const S = g.G.sprout, k = this.grow, sw = Math.sin(g.time * 1.6) * 0.04, b = M4.trs(this.x, this.y, this.z, 0.6, sw, sw * 0.6, 1.1, 1.1 * smooth(0, 0.7, k), 1.1);
    g.r.draw(g.G.hero.body, g.mats.acorn, M4.trs(this.x, this.y - 0.36, this.z + 0.04, 0.4, 0.3, 0.2, 0.95), { tint: [0.8, 0.66, 0.55, 1] });
    g.r.draw(g.G.hero.cap, g.mats.cap, M4.trs(this.x + 0.62, this.y + 0.2, this.z + 0.3, 0.8, 0.3, -1.9, 1));
    if (this.withLeaf ?? g.epilogue) {
      const lm = M4.trs(this.x - 0.62, this.y + 0.16, this.z + 0.36, 0.95, 1.48, 0.08, 1.05);
      g.r.draw(g.G.hero.blade, g.mats.blade, lm);
      g.r.draw(g.G.hero.hilt, g.mats.plainLit, lm);
    }
    if (k > 0.01) g.r.draw(S.stem, g.mats.plainLit, b);
    const lk = smooth(0.45, 1, k);
    if (lk > 0) for (let q = 0; q < 4; q++) { const big = q < 2, sc = (big ? 0.8 : 0.48) * lk; g.r.draw(S.leaf, g.mats.sprout, M4.mul(b, M4.trs(0, big ? 1.02 : 1.08, 0, q * PI + (big ? 0.2 : PI / 2 + 0.2), 0, (big ? 0.42 : 0.7) - 0.2 * lk, sc))); }
    g.shadow(this.x, this.z, 0.5 * (0.4 + 0.6 * lk));
  }
}

// ================================================================ nuevas entidades de expansión

// Pilar de raíz podrida en la sala de la Balanina: la jefa lo derrumba al embestir contra él.
const pillarMesh = () => {
  const mb = new MB().lathe([
    [0.001, -0.15], [1.05, -0.1], [0.86, 0.5], [0.74, 1.8], [0.8, 3.0], [0.68, 4.1], [0.001, 4.25],
  ], 9, {
    uRep: 3, vRep: 2.4,
    warp: (x, y, z, t, a) => {
      const fl = 1 + 0.16 * Math.sin(a * 4 + y * 0.9) + 0.18 * Math.pow(Math.max(0, 1 - y / 1.4), 2);
      return [x * fl, y, z * fl];
    },
    color: (x, y, z, t, a, nx, ny) => shade(clamp(0.24 + y / 7 + 0.16 * ny, 0.14, 0.72)),
  });
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4 + 0.4, c = Math.cos(a), s = Math.sin(a);
    tube(mb, [[c * 0.65, 1.3, s * 0.65], [c * 0.95, 0.45, s * 0.95], [c * 1.15, -0.15, s * 1.15]], (t) => lerp(0.18, 0.08, t), 5, { color: (t, nx, ny) => shade(0.32 + 0.3 * ny) });
  }
  return mb;
};
export class Pillar {
  constructor(s, g) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, kind: 'pillar', r: 0.85, hittable: true, shake: 0 });
    this.solid = { x: s.x, z: s.z, r: 0.85, ent: this }; g.world.solids.push(this.solid);
  }
  onHit(g) { this.shake = 1; g.sfx('bonk'); return true; }
  smash(g) {
    if (this.dead) return;
    this.dead = true; this.solid.off = true;
    g.sfx('crack'); g.sfx('crash'); g.cam.shake = Math.max(g.cam.shake, 0.45);
    g.fx.burst('chip', this.x, this.y + 1.4, this.z, 24, { speed: 6, up: 6, col: [[0.44, 0.28, 0.16], [0.64, 0.44, 0.24], [0.28, 0.18, 0.1]], size: 0.18, life: 1.0, grav: 12 });
    g.fx.burst('soft', this.x, this.y + 1.0, this.z, 16, { speed: 4, up: 2.5, col: [0.7, 0.58, 0.42], size: 0.42, life: 0.7, grav: 0, drag: 3, extra: { grow: 1.5 } });
    g.loot(this.x, this.y + 0.8, this.z, Math.random() < 0.55 ? { heart: 1 } : { dew: 3 });
  }
  update(g, dt) { this.shake = Math.max(0, this.shake - dt * 4); }
  draw(g) {
    const k = Math.sin(g.time * 42) * this.shake * 0.06;
    g.r.draw(kit(g, 'pillar', pillarMesh), g.mats.bark, M4.trs(this.x + k, this.y, this.z, 0, 0, k * 0.7));
    g.shadow(this.x, this.z, 1.05);
  }
}

// Grieta de luz dorada al norte de la sala de la Balanina tras derrotarla.
export class CimaPortal {
  constructor(x, y, z) {
    if (typeof x === 'object' && x !== null) { z = x.z; y = x.y; x = x.x; }
    Object.assign(this, { x, y, z, lid:'summit', r: 1.35, prompt: 'Subir a la Cima', canInteract: true, t: 0 });
  }
  interact(g) { if (g.story.ascendCima) g.story.ascendCima(g); else g.run(g.story.ending(g)); }
  update(g, dt) {
    this.t += dt;
    if (Math.random() < dt * (g.opts.still ? 4 : 15)) {
      const a = Math.random() * TAU, q = Math.random() * 1.4;
      g.fx.add(Math.random() < 0.55 ? 'spark' : 'soft', {
        x: this.x + Math.cos(a) * q, y: this.y + 0.2, z: this.z + Math.sin(a) * q,
        vx: -Math.sin(a) * 0.8, vy: 3.4 + Math.random() * 2.5, vz: Math.cos(a) * 0.8,
        size: 0.14 + Math.random() * 0.1, life: 1.6, r: 1, g: 0.9, b: 0.5, a: 0.8, fadeIn: 0.2,
      });
    }
  }
  draw(g) {
    const T = g.opts.still ? 0 : g.time;
    summit(g, this);
    g.r.draw(g.G.rays, g.mats.rays, M4.trs(this.x, this.y - .1, this.z, T * .17, 0, 0, 1.48, 14, 1.48), { tint: [1, .77, .39, .49] });
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + .08, this.z, 0, 0, 0, 1.81 + Math.sin(T * 2.4) * .15), { tint: [1, .73, .37, .49] });
  }
}

// Aro dorado flotante para la carrera cuesta abajo de Tío Ovillo.
const ringGateMesh = () => {
  const mb = new MB(), pts = [], N = 16, R = 1.85;
  for (let k = 0; k <= N; k++) { const a = k / N * TAU; pts.push([Math.cos(a) * R, Math.sin(a) * R, 0]); }
  tube(mb, pts, 0.12, 6, { color: () => [0.64, 0.6, 0.5, 1] });
  mb.add(new MB().lathe(sph(0.24, 0.18, 4), 7, { color: () => [0.72, 0.66, 0.45, 1] }), M4.trs(0, R + 0.1, 0));
  return mb;
};
export class RingGate {
  constructor(x, y, z, yaw = 0, idx = 0) {
    Object.assign(this, { x, y, z, yaw, idx, passed: false, t: 0 });
  }
  update(g, dt) {
    this.t += dt;
    if (this.passed || !g.race) return;
    const p = g.player, active = this.idx === g.race.idx;
    if (active && Math.random() < dt * 14) {
      const a = Math.random() * TAU;
      g.fx.add('spark', { x: this.x + Math.cos(this.yaw) * Math.cos(a) * 1.85, y: this.y + 1.9 + Math.sin(a) * 1.85, z: this.z - Math.sin(this.yaw) * Math.cos(a) * 1.85, vy: 0.6, size: 0.15, life: 0.55, r: 1, g: 0.9, b: 0.4, fadeIn: 0.15 });
    }
    if (active && !p.busy && Math.hypot(p.x - this.x, p.z - this.z) < 2.6 && Math.abs(p.y - this.y) < 3) {
      this.passed = true; this.dead = true;
      g.sfx('shine');
      g.ring(this.x, this.y + 0.2, this.z, 5.2, [1, 0.9, 0.4]);
      g.fx.burst('spark', this.x, this.y + 1.7, this.z, 18, { speed: 5, up: 3.5, col: [[1, 0.9, 0.4], [1, 1, 0.85]], size: 0.24, life: 0.6, grav: 4 });
      if (g.race.pass) g.race.pass(g, this);
    }
  }
  draw(g) {
    if (this.passed) return;
    const T = g.time, active = !g.race || this.idx === g.race.idx;
    const bob = Math.sin(T * 2.6 + this.idx) * 0.12, pulse = active ? 1 + Math.sin(T * 6) * 0.05 : 0.88;
    const M = M4.trs(this.x, this.y + 1.9 + bob, this.z, this.yaw, 0, 0, pulse);
    g.r.draw(kit(g, 'ringGate', ringGateMesh), active ? g.mats.gold : g.mats.plainLit, M, active ? { tint: [1.45, 1.18, 0.42, 1] } : { tint: [0.58, 0.5, 0.36, 1] });
    if (active) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.1, this.z, T * 1.8, 0, 0, 2.5 + Math.sin(T * 5) * 0.2), { tint: [1, 0.9, 0.4, 0.7] });
    g.shadow(this.x, this.z, 1.4);
  }
}

// Campanilla afinada (notas 1, 3, 5): la sámara la atraviesa sin frenarse.
const CHIME_TINT = { 1: [1.35, 0.92, 0.62, 1], 3: [0.75, 1.32, 0.98, 1], 5: [1.18, 0.92, 1.5, 1] };
export class MusicalChime extends Bell {
  constructor(s, g, noteIdx = 1) {
    super(s, g, 'mc' + noteIdx);
    this.noteIdx = noteIdx; this.rung = false; this.ring = 0; this.lockable = true; this.kind = 'musicChime';
  }
  onHit(g) {
    this.swing = 1; this.ring = 2.4;
    g.sfx('note' + this.noteIdx);
    const c = CHIME_TINT[this.noteIdx] || [1, 0.9, 0.5];
    g.fx.burst('spark', this.x, this.y + 1.2, this.z, 12, { speed: 2.8, up: 2.2, col: [c[0], c[1], c[2]], size: 0.2, life: 0.65, grav: 2 });
    g.ring(this.x, this.y + 0.12, this.z, 2.8, [c[0], c[1], c[2]]);
    g.event('musicChime', this);
    return false;
  }
  update(g, dt) { super.update(g, dt); this.ring = Math.max(0, this.ring - dt); }
  draw(g) {
    const B = g.G.bell, T = g.time, s = Math.sin(T * 14) * this.swing * 0.5, base = M4.trs(this.x, this.y, this.z, PI, 0, 0, 1.3);
    const tc = CHIME_TINT[this.noteIdx] || [1.2, 1.1, 0.7, 1], litK = this.ring > 0 ? 1.25 : 1;
    g.r.draw(B.stem, g.mats.plainLit, base);
    g.r.draw(B.bell, g.mats.petal, M4.mul(base, M4.trs(0, 1.4, 0.32, 0, s, s * 0.6)), { tint: [tc[0] * litK, tc[1] * litK, tc[2] * litK, 1] });
    if (this.ring > 0) {
      g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 1.4, this.z - 0.4, 0, PI / 2, 0, 1.3), { tint: [tc[0], tc[1], tc[2], clamp(this.ring, 0, 0.55)] });
      g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.1, this.z, T * 2, 0, 0, 1.3 + 0.2 * Math.sin(T * 9)), { tint: [tc[0], tc[1], tc[2], clamp(this.ring, 0, 1)] });
    }
  }
}

// Talismán de corteza flotante brillante en el mundo.
const talBaseMesh = () => {
  const mb = new MB().lathe([[0.001, -0.34], [0.16, -0.3], [0.28, -0.14], [0.3, 0.04], [0.24, 0.24], [0.12, 0.34], [0.001, 0.36]], 8, {
    squashZ: 0.35, color: (x, y, z, t, a, nx, ny) => shade(0.42 + 0.28 * ny + 0.1 * nx),
  });
  const loop = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; loop.push([Math.cos(a) * 0.1, 0.34 + Math.sin(a) * 0.12, 0]); }
  tube(mb, loop, 0.026, 4, { color: () => shade(0.55) });
  return mb;
};
const talGemMesh = () => new MB().lathe(sph(0.14, 0.18, 5), 8, { squashZ: 0.62, color: () => [0.64, 0.64, 0.64, 1] });
export class TalismanPickup {
  constructor(s, g, talId) {
    const def = TALISMANS.find((q) => q.id === talId);
    Object.assign(this, { x: s.x, y: s.y, z: s.z, talId, col: (def && def.col) || [1, 0.82, 0.35], r: 0.9, prompt: 'Coger', canInteract: true, t: Math.random() * 6, taken: false });
    if (g.save.flags['t_' + talId]) this.dead = true;
  }
  collect(g) {
    if (this.taken || this.dead) return;
    this.taken = true; this.canInteract = false; this.dead = true;
    if (g.story.getTalisman) g.story.getTalisman(g, this.talId);
  }
  interact(g) { this.collect(g); }
  update(g, dt) {
    this.t += dt;
    if (g.save.flags['t_' + this.talId]) { this.dead = true; return; }
    const p = g.player, c = this.col;
    if (Math.random() < dt * 5) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 0.7, y: this.y + 0.8 + (Math.random() - 0.4) * 0.6, z: this.z + (Math.random() - 0.5) * 0.7, vy: 0.7, size: 0.13 + Math.random() * 0.08, life: 0.8, r: c[0], g: c[1], b: c[2], fadeIn: 0.2 });
    if (!p.busy && Math.hypot(p.x - this.x, p.z - this.z) < 0.9 && Math.abs(p.y - this.y) < 1.3) this.collect(g);
  }
  draw(g) {
    if (this.dead) return;
    const T = g.time, c = this.col, y = this.y + 0.9 + Math.sin(T * 2.3 + this.t) * 0.12;
    const M = M4.trs(this.x, y, this.z, T * 1.7 + this.t, Math.sin(T * 1.4) * 0.14, 0, 1.15);
    g.r.draw(kit(g, 'talBase', talBaseMesh), g.mats.bark, M);
    g.r.draw(kit(g, 'talGem', talGemMesh), g.mats.gold, M, { tint: [c[0] * 1.35, c[1] * 1.35, c[2] * 1.35, 1] });
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, y, this.z, T, PI / 2, 0, 1.05 + Math.sin(T * 3) * 0.12), { tint: [c[0], c[1], c[2], 0.32] });
    g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.07, this.z, -T * 1.1, 0, 0, 0.95 + Math.sin(T * 3) * 0.08), { tint: [c[0], c[1], c[2], 0.62] });
    g.shadow(this.x, this.z, 0.48);
  }
}

// Flor perenne de cada hermana. El mismo nombre produce la misma flor en el epílogo.
export const flowerOrder=['claro1','claro2','arroyo1','arroyo2','arroyo3','tocon1','tocon2','hondonada1','hondonada2','helechal1','charca1','madriguera1'];
export const flowerIndex=id=>Math.max(0,flowerOrder.indexOf(id));
export function keepsake(g,id,x,y,z,t,size=1){
  const n=flowerIndex(id);
  const k=smooth(0,.64,t)*size,petals=5+n%3, key=n%4;
  if(k<=0)return;
  const mesh=kit(g,'keepsake'+petals+'_'+key,()=>{
    const b=new MB(),stem=()=>[.24,.61,.28,1];
    tube(b,[[0,0,0],[.045,.32,0],[0,.66,0]],.02,6,{color:stem});
    const oval=(x,y,z,rx,ry,rz,a,col)=>b.add(new MB().lathe(sph(1,1,5),9,{color:()=>col}),M4.trs(x,y,z,a,0,0,rx,ry,rz));
    for(const s of [-1,1])oval(.12*s,.23+.06*s,0,.146,.039,.084,.32*s,[.55,.76,.25,1]);
    for(let i=0;i<petals;i++){
      const a=i*TAU/petals;
      oval(.112*Math.sin(a),.68,.112*Math.cos(a),.078,.043,.115,a,[[1,.46,.39,1],[.6,.79,1,1],[1,.93,.62,1],[.99,.68,.94,1]][key]);
    }
    oval(0,.723,0,.089,.057,.089,0,[1,.6,.11,1]);
    return b;
  });
  const a=g.time*1.7+n;
  g.r.draw(mesh,g.mats.plainLit,M4.trs(x,y,z,n,.21+.104*Math.sin(a),.133*Math.cos(a),k,k*(1+.07*Math.sin(t*9)*Math.exp(-t)),k));
}

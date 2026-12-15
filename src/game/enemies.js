import { webFeet,armor,flinch,brood } from './articulation.js';
import { fauna, expression, drawFlower } from './fauna.js';
// Enemigos: el gorgojo que embiste, la avispilla que pica en picado, la agalla que escupe
// y la Gran Balanina, madre de gorgojos.
import { M4, TAU, clamp, lerp, damp, angDamp, angDiff, smooth } from '../engine/math.js';
import { Spit, Debris } from './entities.js';
import { Spring, drawWeevil, drawWasp } from './chars.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { kit } from './things.js';
import { recordBestiary } from './talismans.js';

// Carga diferida para evitar ciclo de evaluación síncrona con enemies2.js (que hereda de Enemy).
let SapBlob = null;
import('./enemies2.js').then((m) => { SapBlob = m.SapBlob; });

const PI = Math.PI;
const hypot2=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z);
const hardK = (g) => (g.save && g.save.flags && g.save.flags.hard ? 1.32 : 1);
const LEGZ = [0.22, 0.02, -0.2], LEGB = [0.55, 0.0, -0.6];

export class Enemy {
  constructor(s) { Object.assign(this, { x: s.x, y: s.y, z: s.z, yaw: Math.random() * TAU, enemy: true, hittable: true, flash: 0, stun: 0, kx: 0, kz: 0, t: 0, st: 'idle', home: { x: s.x, z: s.z } }); }
  base(g, dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 5); this.stun = Math.max(0, this.stun - dt); this.stag = Math.max(0, (this.stag || 0) - dt); this.air = Math.max(0, (this.air || 0) - dt * 3.4);
    if (this.kx || this.kz) { g.world.move(this, this.kx * dt, this.kz * dt, this.r * 0.8, { noDrop: !this.fly, noWater: !this.fly }); const d = Math.exp(-7 * dt); this.kx *= d; this.kz *= d; if (Math.abs(this.kx) + Math.abs(this.kz) < 0.1) this.kx = this.kz = 0; }
    if (this.stun > 0.2 && Math.random() < dt * 9) { const a = g.time * 7 + Math.random(); g.fx.add('spark', { x: this.x + Math.cos(a) * this.r * 0.8, y: this.y + (this.top || (this.hitY || 0.5) + 0.7), z: this.z + Math.sin(a) * this.r * 0.8, vy: 0.4, size: 0.16, life: 0.4, r: 1, g: 0.95, b: 0.5, spin: 6 }); }
    const p = g.player; this.pd = Math.hypot(p.x - this.x, p.z - this.z); this.pa = Math.atan2(p.x - this.x, p.z - this.z);
    if(this.st!=='idle')this.doze=0;
    if (this.bestiaryId && !this.seenBst && this.pd < 14) { this.seenBst = true; recordBestiary(g, this.bestiaryId, false); }
  }
  onHit(g, dmg, fx, fz, kb, src) {
    const side=Math.sign((fz-this.z)*Math.sin(this.yaw)-(fx-this.x)*Math.cos(this.yaw));
    this.wince={side:side||1,time:g.time,force:src?.84:.68};
    const crit = this.stun > 0.3 && src !== 'samara' && src !== 'parry' && src !== 'clash'; if (crit) dmg += 1;
    this.hp -= dmg; this.flash = 1; const a = Math.atan2(this.x - fx, this.z - fz); if (crit) { g.ring(this.x, this.y + (this.hitY || 0.5), this.z, 2.4, [1, 0.9, 0.4]); g.sfx('crit'); } this.kx = Math.sin(a) * kb; this.kz = Math.cos(a) * kb;
    if (src === 'samara') this.stun = Math.max(this.stun, 1.6);
    const kill = this.hp <= 0, hy = this.y + (this.hitY || 0.5); this.stag = 0.3; this.air = 1;
    g.sfx('hit'); g.hitstop(kill ? 0.11 : src ? 0.03 : 0.055); g.cam.punch(Math.sin(a), Math.cos(a), kill ? 0.3 : 0.1);
    // el golpe se lee: destello en el punto de contacto y chispas que salen en la dirección del tajo
    g.fx.add('spark', { x: this.x - Math.sin(a) * this.r * 0.5, y: hy, z: this.z - Math.cos(a) * this.r * 0.5, size: kill ? 1.02 : .61, life: 0.13, r: 1, g: 0.97, b: 0.8, spin: 8, rot: Math.random() * 6 });
    for (let k = 0; k < (kill?7:4); k++) { const b = a + (Math.random() - 0.5) * 1.3, sp = 4 + Math.random() * 6; g.fx.add('spark', { x: this.x, y: hy, z: this.z, vx: Math.sin(b) * sp, vz: Math.cos(b) * sp, vy: 1 + Math.random() * 3.5, grav: 9, drag: 2, size: 0.12 + Math.random() * 0.12, life: 0.22 + Math.random() * 0.18, r: 1, g: 0.92, b: 0.55 }); }
    if (this.hp <= 0) this.die(g); else this.hurtReact && this.hurtReact(g);
    return true;
  }
  die(g) {
    this.dead = true; if (this.bestiaryId) recordBestiary(g, this.bestiaryId, true); g.sfx('poof');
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
export class Corpse {
  constructor(e, fn, o = {}) { Object.assign(this, { x: e.x, y: e.y, z: e.z, yaw: e.yaw, vx: e.kx * 0.6, vz: e.kz * 0.6, vy: o.vy === undefined ? 7 : o.vy, t: 0, d: o.d || 0.5, fn, grav: o.grav === undefined ? 24 : o.grav }); }
  update(g, dt) { this.t += dt; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; this.vy -= this.grav * dt; if (this.t >= this.d) this.dead = true; }
  draw(g) { const k = this.t / this.d; this.fn(g, this, k, { flash: [1, 1, 0.9], flashA: 0.9 * (1 - k) }); }
}
// Reacción elástica al golpe, común a todos.
export function hitSpring(e, dt) { if (!e.sq) { e.sq = new Spring(230, 9); e.pfl = 0; } if (e.flash > e.pfl + 0.3) e.sq.v += 7; e.pfl = e.flash; return clamp(e.sq.step(0, dt), -0.35, 0.35); }

export class Weevil extends Enemy {
  constructor(s, g, small = false) { super(s); this.bestiaryId = 'weevil'; this.small = small; this.sc = small ? 0.72 : 1.15; this.hp = small ? 1 : 3; this.r = 0.5 * this.sc; this.top = 0.9 * this.sc; this.walkT = Math.random() * 9; this.wait = 1 + Math.random() * 2; this.tx = this.x; this.tz = this.z; }
  hurtReact() { if (this.st === 'wind' || this.st === 'charge') { this.st = 'rest'; this.t = 0; } }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, H = hardK(g); this.y = damp(this.y, w.hAt(this.x, this.z), 14, dt);
    if (this.stun > 0 || this.stag > 0) return;
    const go = (ang, sp) => { this.yaw = angDamp(this.yaw, ang, 6 * H, dt); const hit = w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.walkT += sp * dt * 5; return hit; };
    if(this.nursery){
      // La llamada de la Encina es también la de una madre de gorgojos.
      if(g.input.hit('listen')&&!p.busy&&!this.flee&&this.nursery.st!=='dying'){
        this.flee=true;this.st='idle';this.t=0;this.hittable=false;
        if(!this.nursery.sheltering||this.nursery.sheltering<=0){
          g.sfx('call');g.ui.banner=null;g.input.rumble(.16,80);
        }
        this.nursery.sheltering=2.48;this.nursery.savedYoung=true;
        if(p.lock===this)p.lock=null;
        g.ring(this.x,this.y+.04,this.z,2.1,[.95,.87,.45]);
      }
      if(this.flee){
        const b=this.nursery;
        go(Math.atan2(b.x-this.x,b.z-this.z),5.6);
        if(hypot2(this,b)<2.06||this.t>2.42||b.dead){this.dead=true;g.sfx('reply');}
        return;
      }
    }
    if (this.st === 'idle') {
      if(this.pd>8.5){
        const danger=g.ents.find(o=>!o.dead&&o!==this&&
          (o.st==='roll'||o.st==='dash'||o.st==='dive')&&hypot2(this,o)<4.8);
        if(danger){go(Math.atan2(this.x-danger.x,this.z-danger.z),4.8);this.forage=0;return;}
      }
      this.wait -= dt * H;
      if (this.wait < 0) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.5; this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d; this.wait = 2 + Math.random() * 2.5; }
      const t=(g.time+this.home.x)%7;
      if(this.pd>8.5&&t<2.3&&!this.competitor)
        this.competitor=g.ents.find(o=>o!==this&&!o.dead&&o.enemy&&(o.bestiaryId==='weevil'||o.bestiaryId==='wasp')&&hypot2(this,o)<4);
      if(t>=2.3)this.competitor=null;
      this.forage=this.pd>8.5?smooth(.5,.8,t)*(1-smooth(2,2.25,t)):0;
      if (!this.forage&&Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4) go(Math.atan2(this.tx - this.x, this.tz - this.z), 1.2 * H);
      if (this.pd < 8.5 && !p.busy && Math.abs(p.y - this.y) < 2.2) { this.st = 'chase'; this.t = 0; g.sfx('alert'); this.hop = 1; }
    } else if (this.st === 'chase') {
      go(this.pa, 2.9 * H);
      if (this.pd > 14 || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < 4.2 && this.t > 0.5 / H && Math.abs(angDiff(this.yaw, this.pa)) < 0.5) { this.st = 'wind'; this.t = 0; g.sfx('brush'); g.fx.add('spark', { x: this.x + Math.sin(this.yaw) * 0.6 * this.sc, y: this.y + 0.62 * this.sc, z: this.z + Math.cos(this.yaw) * 0.6 * this.sc, size: 0.75, life: 0.28, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'wind') {
      this.yaw = angDamp(this.yaw, this.pa, 5 * H, dt);
      if (this.t > 0.55 / H) { this.st = 'charge'; this.t = 0; this.cyaw = this.yaw; g.sfx('charge'); }
    } else if (this.st === 'charge') {
      const hit = w.move(this, Math.sin(this.cyaw) * 9.5 * H * dt, Math.cos(this.cyaw) * 9.5 * H * dt, this.r, { noDrop: true, noWater: true }); this.walkT += dt * 30 * H;
      if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.5, size: 0.16, grow: 1.4, life: 0.35, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.pd < this.r + p.r + 0.25 && Math.abs(p.y - this.y) < 1) {
        const res = p.hurt(g, 1, this.x, this.z);
        if (res === 'block') { this.stun = 1.7; this.kx = -Math.sin(this.cyaw) * 6; this.kz = -Math.cos(this.cyaw) * 6; this.st = 'rest'; this.t = 0; } else if (res) { this.st = 'rest'; this.t = 0; }
      }
      if (hit || this.t > 0.6 / H) { if(hit){g.sfx('chitin');this.stun=.56;this.air=.38;}
        this.st = 'rest'; this.t = 0; }
    } else if (this.st === 'rest') { if (this.t > 0.8 / H) { this.st = 'chase'; this.t = 0; } }
    this.hop = damp(this.hop || 0, 0, 6, dt);
    if (this.st !== 'charge' && this.pd < this.r + p.r && Math.abs(p.y - this.y) < 0.8 && !p.busy) { const a = this.pa + PI; this.kx = Math.sin(a) * 2; this.kz = Math.cos(a) * 2; }
  }
  die(g) { super.die(g); const sc = this.sc; g.spawn(new Corpse(this, (g, c, k, ov) => drawWeevil(g, M4.trs(c.x, c.y + 0.3, c.z, c.yaw, -k * 9, 0, sc * (1 - smooth(0.55, 1, k))), { walk: g.time * 40, amp: 0.8, snout: 0.6, curl: 0.5 }, ov))); }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), st = this.st;
    const mv = dt > 0 ? Math.hypot(this.x - (this.px ?? this.x), this.z - (this.pz ?? this.z)) / dt : 0; this.px = this.x; this.pz = this.z; this.mvA = damp(this.mvA || 0, mv > 0.3 ? 1 : 0, 10, dt);
    const P = { enemy:this, walk: this.walkT, amp: this.mvA, rx: 0.04, rz: Math.sin(this.walkT) * 0.06 * this.mvA, yb: Math.abs(Math.sin(this.walkT)) * 0.04 * this.mvA, zb: 0, sy: 1, sz: 1, snout: 0.08 + Math.sin(T * 3.1 + this.home.x) * 0.14, snoutY: Math.sin(T * 1.7 + this.home.z) * 0.2, front: 0, shx: 0 };
    if(st==='idle'){
      const t=T+this.home.x, chew=this.forage||0;
      const neighbor=this.competitor;
      const clutch=neighbor&&!neighbor.dead?chew*(1-smooth(1.47,3.8,hypot2(this,neighbor))):0;
      P.snout=.14+.25*chew*Math.sin(t*23);P.snoutY=.43*Math.sin(t*4.1);
      P.rx=.16*chew;P.sy=1-.075*chew* Math.abs(Math.cos(t*11));P.rz=.086*Math.sin(t*3);
      P.snout+=.147*chew+.081*Math.sin(t*8.6);
      if(chew>.01){
        const d=(.97-.38*clutch)*s;
        P.front=.244*chew*Math.max(0,Math.sin(t*13));
        P.snoutY*=1-clutch;P.snoutY+=clutch*.56;
        P.rz+=clutch*.13;P.rx+=clutch*.072;
        g.r.draw(g.G.husk,g.mats.acorn,M4.trs(this.x+Math.sin(this.yaw)*d,this.y+.075*s,this.z+Math.cos(this.yaw)*d,0,0,1.1,.29*s*chew));
      }
    }
    if (st === 'chase') { P.snout = -0.1 + Math.sin(this.walkT * 2) * 0.06; P.snoutY = 0; P.rx = 0.1; }
    else if (st === 'wind') { // anticipación: recula, se agacha, alza la trompa y escarba
      const k = smooth(0, 0.28, this.t), tr = smooth(0.2, 0.55, this.t);
      P.rx = -0.3 * k; P.zb = -0.2 * k; P.sy = 1 - 0.14 * k; P.sz = 1 - 0.06 * k; P.snout = -0.95 * k; P.snoutY = 0; P.walk = T * 30; P.amp = 0.55 * k; P.shx = Math.sin(T * 62) * 0.035 * tr; P.yb = 0;
    } else if (st === 'charge') { const k = smooth(0, 0.08, this.t); P.rx = 0.24; P.sz = 1 + 0.22 * k; P.sy = 1 - 0.1 * k; P.snout = -0.62; P.snoutY = 0; P.amp = 1; P.zb = 0.08; }
    else if (st === 'rest') { P.rx = 0.14; P.sy = 1 + Math.sin(T * 17) * 0.035; P.snout = 0.22+Math.exp(-this.t*5)*(.57+.11*Math.sin(this.t*27)); P.snoutY = 0; P.amp = 0; P.yb = -0.03; }
    if (this.stun > 0) { P.rz = Math.sin(T * 7) * 0.16; P.rx = 0.16; P.snout = 0.55; P.snoutY = Math.sin(T * 7) * 0.3; P.amp = 0.25; P.walk = T * 6; }
    const ar = Math.sin(PI * (this.air || 0)); P.yb += ar * 0.3; P.rx -= ar * 0.45; P.curl = ar * 0.35;
    const hop = (this.hop || 0); P.yb += hop * 0.5 * Math.abs(Math.sin(this.t * 10)); P.snout -= hop * 0.6; P.sy *= 1 + q; P.sz *= 1 - q * 0.5;
    const hit=flinch(this,T);
    P.rz+=hit*.371;P.snoutY-=hit*.497;
    if(st==='wind'){
      const rake=Math.sin(this.t*22);
      P.front+=.327*Math.max(0,rake);P.rz+=.085*rake;
      P.snout+=.181*Math.max(0,-rake);
    }
    const ov = this.ov() || (this.small ? { tint: [1.15, 0.95, 0.8, 1] } : null);
    drawWeevil(g, M4.trs(this.x, this.y, this.z, this.yaw, 0, 0, s), P, ov);
    g.shadow(this.x, this.z, 0.6 * s); this.stars(g);
  }
}

export class Wasp extends Enemy {
  constructor(s) { super(s); this.bestiaryId = 'wasp'; this.hp = 2; this.r = 0.5; this.fly = true; this.alt = 1.7; this.y = s.y + this.alt; this.gy = s.y; this.orb = Math.random() * TAU; this.dir = Math.random() < 0.5 ? 1 : -1; this.cool = 1.5 + Math.random() * 2; this.hitY = 0; this.top = 0.5; }
  hurtReact() { this.st = 'idle'; this.cool = 1.8; }
  onGust(g, yaw, d) {
    if (d >= 8) return;
    this.y = this.gy + 0.45; this.stun = 1.6; this.st = 'idle'; this.t = 0; this.cool = 1.8;
    this.kx = Math.sin(yaw) * 7; this.kz = Math.cos(yaw) * 7;
    g.sfx('bonk'); g.fx.burst('spark', this.x, this.y + 0.3, this.z, 8, { speed: 3, up: 2, col: [1, 0.95, 0.6], size: 0.16, life: 0.35, grav: 5 });
  }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, H = hardK(g); const ground = Math.max(w.hAt(this.x, this.z), w.waterAt(this.x, this.z));
    if (ground < 50) this.gy = damp(this.gy, ground, 4, dt);
    if (this.stun > 0) { this.y = damp(this.y, this.gy + 0.5, 4, dt); return; }
    if (this.stag > 0) return;
    const active = this.pd < 11 && !p.busy;
    if (this.st === 'idle') {
      this.orb += dt * 1.1 * H * this.dir; let tx, tz;
      if (active) { tx = p.x + Math.cos(this.orb) * 3.6; tz = p.z + Math.sin(this.orb) * 3.6; this.cool -= dt * H; } else { tx = this.home.x + Math.cos(this.orb) * 2; tz = this.home.z + Math.sin(this.orb) * 2; }
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(4.2 * H, d * 3 * H);
      w.move(this, dx / d * sp * dt, dz / d * sp * dt, 0.3, { step: 3 });
      this.yaw = angDamp(this.yaw, active ? this.pa : Math.atan2(dx, dz), 6 * H, dt);
      const hover=g.time*3.86+this.orb;
      const bob=.19*Math.sin(hover)+.136*Math.tanh(3*Math.sin(hover*1.83));
      this.y = damp(this.y,this.gy+this.alt+bob,7.6,dt);
      if (active && this.cool < 0) { this.st = 'aim'; this.t = 0; g.sfx('buzz'); g.fx.add('spark', { x: this.x, y: this.y + 0.25, z: this.z, size: 0.75, life: 0.28, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'aim') {
      if(this.t<.31/H){this.yaw=angDamp(this.yaw,this.pa,12*H,dt);this.y=damp(this.y,this.gy+this.alt+.73,10,dt); this.mark=[p.x,p.y+.5,p.z];}
      if (this.t > 0.6 / H) { this.st = 'dive'; this.t = 0; const [mx,my,mz]=this.mark||[p.x,p.y+.5,p.z],dx=mx-this.x,dz=mz-this.z,dy=my-this.y, d = Math.hypot(dx, dy, dz) || 1; this.dvx = dx / d * 12 * H; this.dvy = dy / d * 12 * H; this.dvz = dz / d * 12 * H; g.sfx('dive'); }
    } else if (this.st === 'dive') {
      // La seda detiene también a una avispa que entra en picado.
      const strand=g.ents.find(e=>e.thread&&!e.dead&&this.y>=e.y-.29&&hypot2(this,e)<.57);
      if(strand){
        this.stun=2.3;this.st='idle';this.cool=2.4;strand.sway+=.6;g.sfx('webCut');g.sfx('buzz');
        g.ring(this.x,this.y,this.z,1.8,[.83,.92,1]);return;
      }
      w.move(this, this.dvx * dt, this.dvz * dt, 0.3, { step: 3 }); this.y += this.dvy * dt; if (this.y < ground + 0.35) { this.y = ground + 0.35; this.dvy = 0; }
      if (this.pd < 0.8 && Math.abs(p.y + 0.5 - this.y) < 0.8) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') { this.stun = 1.5; this.kx = -this.dvx * 0.4; this.kz = -this.dvz * 0.4; this.st = 'idle'; this.cool = 2; } }
      if (this.t > 0.75 / H) { this.st = 'idle'; this.cool = 2 + Math.random() * 1.5; }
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
    if(st==='idle'&&this.cool>1.91){
      rx-=.36;curl+=.49;this.bk+=.013*Math.sin(22*T);
    }
    if (st === 'aim') { const k = smooth(0, 0.25, this.t), tr = smooth(0.15, 0.6, this.t); rx = -0.6 * k; curl = -1.3 * k - 0.3; sh = Math.sin(T * 75) * 0.021 * tr*(1-smooth(.22,.31,this.t)); sy = 1 + 0.1 * k; sz = 1 - 0.08 * k; }
    else if (st === 'dive') { rx = 0.75; curl = -1.55; sz = 1.22; sy = 0.88; }
    if (this.stun > 0) { rx = 0.35; curl = 0.25; limp = true; this.bk = Math.sin(T * 6) * 0.3; }
    const recoil=flinch(this,T),tempo=Math.sin(this.orb+T*9.1);
    if(st==='idle'){
      rx+=.113*tempo;curl+=.201*Math.sin(T*9.1+this.orb-.86);
    }
    if(st==='aim'){
      const cock=smooth(.14,.46,this.t*hardK(g));
      curl-=.25*cock;rx+=.21*cock;sh*=1-cock;
    }
    sy *= 1 + q; sz *= 1 - q * 0.5; const sx = 1 / Math.sqrt(sy * sz), legs = this.lg.step(-rx * 0.7 - this.fw, dt);
    drawWasp(g, M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, this.bk+.56*recoil+(st==='idle'?.108*tempo:0), sc * sx, sc * sy, sc * sz), { curl, legs, limp, enemy:this }, this.ov());
    g.shadow(this.x, this.z, 0.4, this.gy); this.stars(g);
  }
}

export class Gall extends Enemy {
  constructor(s) { super(s); this.bestiaryId = 'gall'; this.hp = 3; this.r = 0.6; this.cool = 1.5 + Math.random(); this.swell = 0; this.hitY = 0.7; this.top = 1.3; this.yaw = 0; }
  onHit(g, dmg, fx, fz, kb, src) { const r = super.onHit(g, dmg, fx, fz, 0, src); this.kx = this.kz = 0; return r; }
  update(g, dt) {
    this.base(g, dt); const p = g.player, H = hardK(g);
    if (this.stun > 0) return;
    const active = this.pd < 12 && !p.busy && Math.abs(p.y - this.y) < 3 && !(g.world.waterAt(this.x, this.z) > this.y + 0.6);   // bajo el agua, duerme
    if (active) this.yaw = angDamp(this.yaw, this.pa, 5 * H, dt);
    this.cool -= active ? dt * H : 0;
    if (this.cool < 0.5 && active) this.swell = damp(this.swell, 1, 8, dt); else this.swell = damp(this.swell, 0, 10, dt);
    if (this.cool < 0) {
      this.cool = 2.5; this.swell = -0.4; g.sfx('spit');
      const sx = this.x + Math.sin(this.yaw) * 0.6, sz = this.z + Math.cos(this.yaw) * 0.6, sy = this.y + 0.75, dx = p.x - sx, dz = p.z - sz, dy = p.y + 0.5 - sy, d = Math.hypot(dx, dy, dz) || 1, sp = 7.5 * H;
      g.spawn(new Spit(sx, sy, sz, dx / d * sp, dy / d * sp, dz / d * sp, this));
    }
  }
  die(g) { super.die(g); g.spawn(new Corpse(this, (g, c, k, ov) => { const m = M4.trs(c.x, this.y, c.z, c.yaw, 0, Math.sin(k * 30) * 0.2 * (1 - k), 1.15 * (1 + 0.35 * Math.sin(k * PI)), 1.15 * (1 - k * 0.9), 1.15 * (1 + 0.35 * Math.sin(k * PI))); drawFlower(g,'gall',m,ov); }, { vy: 0, grav: 0, d: 0.4 })); }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), s = 1.15, sw = Math.max(0, this.swell);
    if (!this.kick) { this.kick = new Spring(150, 7); this.wob = new Spring(90, 5); this.psw = 0; this.mp = 0; }
    if (this.swell < -0.2 && this.psw > 0.4) { this.kick.v += 9; this.mp = 1; } this.psw = this.swell;   // el escupitajo: latigazo hacia delante
    if (this.flash > 0.9) this.wob.v += (Math.random() < 0.5 ? -1 : 1) * 1.2;
    this.mp = damp(this.mp, 0, 7, dt);
    const k = sw * 0.2, rx = -0.32 * sw + clamp(this.kick.step(0, dt), -0.6, 0.6), rz = Math.sin(T * 2) * 0.04 + clamp(this.wob.step(0, dt), -0.5, 0.5), sh = sw > 0.75 ? Math.sin(T * 70) * 0.02 : 0;
    const br = Math.sin(T * 3) * 0.02, sy = (1 - k * 0.5 + br) * (1 + q), sxz = (1 + k) * (1 - q * 0.4);
    const m = M4.trs(this.x + sh, this.y, this.z, this.yaw, rx, rz, s * sxz, s * sy, s * sxz), ov = this.ov();
    drawFlower(g,'gall',m,ov,sw,this.mp,this);
    g.shadow(this.x, this.z, 0.65); this.stars(g);
  }
}

// Crestas, cuernos quitinosos, placas dorsales y gotas de ámbar incrustadas para La Gran Balanina.
const bossCrownMesh = () => {
  const mb = new MB();
  const cChitin = (t, nx, ny) => { const s = 0.42 + 0.24 * ny; return [s * 1.85, s * 1.0, s * 0.25, 1]; };
  const cPlate = (x, y, z, t, a, nx, ny) => { const s = 0.44 + 0.22 * ny; return [s * 1.18, s * 0.98, s * 0.82, 1]; };
  // Placas dorsales solapadas sobre el tórax y frente del abdomen
  for (const [py, pz, rx, sx, sz] of [[0.56, 0.24, 0.16, 0.22, 0.12], [0.68, 0.08, 0.08, 0.28, 0.14], [0.73, -0.07, -0.08, 0.25, 0.12]]) {
    mb.add(new MB().lathe(sph(1, 0.34, 4), 8, { color: cPlate }), M4.trs(0, py, pz, 0, rx, 0, sx, 0.22, sz));
  }
  // Cresta sagital central con tres púas
  for (const [py, pz, h] of [[0.62, 0.28, 0.2], [0.74, 0.12, 0.24], [0.78, -0.04, 0.19]]) {
    tube(mb, [[0, py, pz], [0, py + h * 0.6, pz - 0.04], [0, py + h, pz - 0.12]], (t) => lerp(0.055, 0.012, t), 5, { color: cChitin });
  }
  // Cuernos torácicos curvos y colmillos frontales
  for (const sd of [-1, 1]) {
    tube(mb, [
      [sd * 0.13, 0.48, 0.29],
      [sd * 0.28, 0.68, 0.25],
      [sd * 0.36, 0.86, 0.11],
      [sd * 0.29, 0.95, -0.04],
    ], (t) => lerp(0.068, 0.014, t), 6, { color: cChitin });
    tube(mb, [[sd * 0.18, 0.56, 0.1], [sd * 0.32, 0.68, -0.02], [sd * 0.3, 0.72, -0.15]], (t) => lerp(0.045, 0.01, t), 5, { color: cChitin });
    tube(mb, [[sd * 0.09, 0.31, 0.52], [sd * 0.14, 0.28, 0.63], [sd * 0.08, 0.25, 0.7]], (t) => lerp(0.026, 0.008, t), 4, { color: cChitin });
  }
  return mb;
};
const bossAmberMesh = () => {
  const mb = new MB(), c = () => [0.62, 0.56, 0.44, 1];
  for (const [x, y, z, s] of [[-0.24, 0.6, -0.05, 0.075], [0.24, 0.6, -0.05, 0.075], [-0.18, 0.54, 0.19, 0.06], [0.18, 0.54, 0.19, 0.06], [0, 0.76, 0.05, 0.065]]) {
    mb.add(new MB().lathe(sph(s, s * 1.25, 4), 7, { color: c }), M4.trs(x, y, z, 0, 0.2, x * 2));
  }
  return mb;
};
const bossWebMesh = () => {
  const mb = new MB(), W = () => [0.95, 0.97, 1, 1], D = () => [0.82, 0.86, 0.93, 1];
  mb.add(new MB().lathe(sph(0.29, 0.36, 5), 9, { color: (x, y, z, t, a, nx, ny) => { const s = 0.8 + 0.2 * ny; return [0.95 * s, 0.97 * s, 1 * s, 1]; } }), M4.trs(0, 0.02, 0));
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * PI, ca = Math.cos(a), sa = Math.sin(a), pts = [];
    for (let q = 0; q <= 8; q++) {
      const th = q / 8 * TAU, r = 0.31;
      pts.push([Math.cos(th) * r * ca, Math.sin(th) * 0.38, Math.cos(th) * r * sa]);
    }
    tube(mb, pts, 0.026, 4, { color: k % 2 ? W : D });
  }
  return mb;
};

export class Boss extends Enemy {
  constructor(s) {
    super(s);
    this.bestiaryId = 'boss';
    this.hp = this.maxHp = 24; this.r = 1.7; this.sc = 3.3; this.st = 'sleep'; this.yaw = 0; this.boss = true;
    this.hitY = 1.2; this.top = 3; this.walkT = 0; this.dealt = 0; this.spawned = 0; this.name = 'La Gran Balanina';
    this.didP2 = false; this.webbed = false; this.webHint = false; this.stuckDur = 0;
  }
  get phase() { return this.hp <= 8 ? 3 : this.hp <= 16 ? 2 : 1; }
  get phase2() { return this.hp <= 16; }
  checkPhase2(g) {
    if (!this.didP2 && this.hp <= 16 && this.hp > 0) {
      this.didP2 = true;
      this.broodDelay=3.45;
      g.event('bossPhase2', this);
    }
  }
  wake(g) { this.st = 'roar'; this.t = 0; g.sfx('roar'); g.cam.shake = 0.4; }
  stripWeb(g) {
    if (!this.webbed) return;
    this.webbed = false;
    this.stun = Math.max(this.stun, 2.6);
    if (this.st !== 'stuck' && this.st !== 'dying') { this.st = 'stun'; this.t = 0; }
    g.sfx('gust'); g.sfx('shine'); g.hitstop(0.08); g.cam.shake = Math.max(g.cam.shake, 0.3);
    g.ring(this.x, this.y + 1.4, this.z, 6, [1, 1, 1]);
    g.fx.burst('soft', this.x, this.y + 1.6, this.z, 26, { speed: 6, up: 3.5, col: [[1, 1, 1], [0.88, 0.92, 0.98]], size: 0.24, life: 0.75, grav: 2, drag: 2 });
  }
  onGust(g) { if (this.webbed) this.stripWeb(g); }
  onParry(g) {
    if (this.st === 'sleep' || this.st === 'dying') return;
    this.stun = 2.6; this.st = 'stun'; this.t = 0; this.roared = false; this.dealt = 0;
    g.world.move(this, -Math.sin(this.yaw) * 1.1, -Math.cos(this.yaw) * 1.1, this.r, {});
    g.sfx('bonk'); g.cam.shake = Math.max(g.cam.shake, 0.35);
    g.fx.burst('spark', this.x, this.y + 1.4, this.z, 14, { speed: 4, up: 3, col: [[1, 0.95, 0.6], [1, 1, 1]], size: 0.24, life: 0.45, grav: 4 });
  }
  onHit(g, dmg, fx, fz, kb, src) {
    if (this.st === 'sleep' || this.st === 'dying') return false;
    if (this.webbed) {
      if (src === 'samara') { this.stripWeb(g); return true; }
      g.sfx('bonk');
      g.fx.burst('soft', lerp(this.x, fx, 0.5), this.y + 1.4, lerp(this.z, fz, 0.5), 10, { speed: 3, up: 2, col: [0.95, 0.97, 1], size: 0.18, life: 0.45, grav: 2 });
      if (src !== 'shock') { const from = Math.atan2(fx - this.x, fz - this.z); g.player.vx = Math.sin(from) * 5; g.player.vz = Math.cos(from) * 5; }
      if (!this.webHint) { this.webHint = true; g.ui.banner = { title: 'Coraza de seda', sub: 'Vendaval o Sámara para quitar la tela', t: 0, d: 2.6 }; }
      return true;
    }
    const from = Math.atan2(fx - this.x, fz - this.z), behind = Math.abs(angDiff(this.yaw, from)) > 2.0, open = this.st === 'stuck' || this.stun > 0 || src === 'shock';
    if (!open && !behind) {
      g.sfx('clink'); g.fx.burst('spark', lerp(this.x, fx, 0.6), this.y + 1, lerp(this.z, fz, 0.6), 6, { speed: 3, up: 2, col: [1, 0.95, 0.7], size: 0.16, life: 0.25, grav: 5 });
      if (src === 'samara') return true; g.player.vx = Math.sin(from) * 5; g.player.vz = Math.cos(from) * 5; return true;
    }
    if (src === 'samara') dmg = 0.5;
    else if (src === 'shock') {
      dmg += 1; this.stun = Math.max(this.stun, 1.8);
      if (this.st !== 'stuck') { this.st = 'stun'; this.t = 0; }
      g.sfx('crit'); g.sfx('bonk'); g.ring(this.x, this.y + 1.3, this.z, 4.2, [1, 0.9, 0.4]);
    }
    this.hp -= dmg; this.flash = 1; this.dealt += dmg; g.sfx('bosshit'); g.hitstop(0.07); g.cam.shake = Math.max(g.cam.shake, 0.15);
    g.fx.burst('spark', lerp(this.x, fx, 0.5), this.y + 1.2, lerp(this.z, fz, 0.5), 12, { speed: 5, up: 3, col: [[1, 0.8, 0.3], [1, 1, 0.8]], size: 0.24, life: 0.35, grav: 4 });
    if (this.hp <= 0) { this.st = 'dying'; this.t = 0; this.hittable = false; recordBestiary(g, this.bestiaryId, true); g.event('bossDying', this); }
    else {
      this.checkPhase2(g);
      if (this.dealt >= 5 && this.st === 'stuck') { this.st = 'roar'; this.t = 0; g.sfx('roar'); g.cam.shake = 0.35; }
    }
    return true;
  }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, P2 = this.phase2, H = hardK(g);
    if (this.st === 'sleep') return;
    if (this.st === 'dying') { if (Math.random() < dt * 25) g.fx.burst('spark', this.x + (Math.random() - 0.5) * 3, this.y + Math.random() * 2.5, this.z + (Math.random() - 0.5) * 3, 3, { speed: 3, up: 2, col: [[1, 0.8, 0.3], [1, 1, 1]], size: 0.3, life: 0.4 }); return; }
    this.checkPhase2(g);
    // También salen si el jugador lucha sólo a base de desvíos y nunca provoca el rugido.
    if(this.didP2 && !p.busy && !this.webbed && !(this.sheltering>0)){
      this.broodDelay-=dt;
      const need=this.hp<=this.maxHp*.3?2:1;
      if(this.broodDelay<=0 && this.spawned<need && !g.ents.some(e=>e.nursery===this&&!e.dead)){
        this.spawned++;this.broodDelay=6;
        g.event('bossSpawn',this);
      }
    }
    if(this.sheltering>0){
      this.sheltering-=dt;
      if(this.st!=='stuck'&&this.stun<=0){
        this.st='shelter';this.t=0;this.roared=false;
        const child=g.ents.find(o=>o.nursery===this&&o.flee&&!o.dead);
        if(child)this.yaw=angDamp(this.yaw,Math.atan2(child.x-this.x,child.z-this.z),4,dt);
        return;
      }
    }else if(this.st==='shelter'){this.st='stalk';this.t=0;}
    if (this.webbed && Math.random() < dt * 7) g.fx.add('soft', { x: this.x - Math.sin(this.yaw) * 1.1 + (Math.random() - 0.5) * 0.9, y: this.y + 2.1 + (Math.random() - 0.5) * 0.5, z: this.z - Math.cos(this.yaw) * 1.1 + (Math.random() - 0.5) * 0.9, vy: 0.5, size: 0.14, life: 0.55, r: 0.95, g: 0.97, b: 1, a: 0.7 });
    if (this.stun > 0) {
      if (this.st !== 'stuck') this.st = 'stun';
    } else if (this.st === 'stun') {
      this.st = 'stalk'; this.t = 0;
    } else if (this.st === 'stalk') {
      this.yaw = angDamp(this.yaw, this.pa, 2.6 * H, dt); this.walkT += dt * 6 * H;
      if (this.pd > 4) w.move(this, Math.sin(this.yaw) * 1.7 * H * dt, Math.cos(this.yaw) * 1.7 * H * dt, this.r, {});
      if (this.t > (P2 ? 1.1 : 1.8) / H && !p.busy) { this.st = 'wind'; this.t = 0; g.sfx('bosswind'); }
    } else if (this.st === 'wind') {
      if (this.t < 0.65 / H) this.yaw = angDamp(this.yaw, this.pa, 7 * H, dt);
      w.move(this, -Math.sin(this.yaw) * 1.2 * dt, -Math.cos(this.yaw) * 1.2 * dt, this.r, {});
      if (this.t > (P2 ? 0.75 : 0.95) / H) { this.st = 'charge'; this.t = 0; g.sfx('bosscharge'); }
    } else if (this.st === 'charge') {
      const sp = (P2 ? 17 : 13.5) * H, ox = this.x, oz = this.z;
      w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, {}); this.walkT += dt * 40 * H;
      const moved = Math.hypot(this.x - ox, this.z - oz);
      g.cam.shake = Math.max(g.cam.shake, 0.06);
      if (Math.random() < dt * 60) g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * 2, y: this.y + 0.2, z: this.z + (Math.random() - 0.5) * 2, vy: 1, size: 0.35, grow: 1.5, life: 0.5, r: 0.5, g: 0.38, b: 0.25, a: 0.6 });
      if (this.pd < this.r + p.r + 0.3) { const res = p.hurt(g, 2, this.x, this.z); if (this.stun > 0) return; if (res === 'block') { p.vx += Math.sin(this.yaw) * 9; p.vz += Math.cos(this.yaw) * 9; } }
      for (const e of g.ents) {
        if (!e.dead && e.kind === 'pillar' && Math.hypot(e.x - this.x, e.z - this.z) < this.r + (e.r || 0.85) + 0.55) {
          e.smash(g);
          this.hp = Math.max(0, this.hp - 2); this.flash = 1; g.sfx('bosshit'); g.hitstop(0.1); g.cam.shake = 0.65;
          if (this.hp <= 0) { this.st = 'dying'; this.t = 0; this.hittable = false; recordBestiary(g, this.bestiaryId, true); g.event('bossDying', this); return; }
          this.checkPhase2(g);
          this.st = 'stuck'; this.t = 0; this.stuckDur = 4.0; this.dealt = 0;
          const fx = this.x + Math.sin(this.yaw) * 2.6, fz = this.z + Math.cos(this.yaw) * 2.6;
          g.fx.burst('soft', fx, this.y + 1, fz, 18, { speed: 4, up: 3, col: [[0.55, 0.4, 0.26], [0.75, 0.6, 0.4]], size: 0.4, life: 0.7, grav: 3, extra: { grow: 1.2 } });
          g.fx.burst('spark', fx, this.y + 1.2, fz, 14, { speed: 5, up: 3.5, col: [[1, 0.85, 0.3], [1, 1, 0.8]], size: 0.26, life: 0.45, grav: 4 });
          return;
        }
      }
      if (moved < sp * dt * 0.35 && this.t > 0.1) {
        this.st = 'stuck'; this.t = 0; this.stuckDur = 0; this.dealt = 0; g.sfx('crash'); g.cam.shake = 0.55; g.hitstop(0.08);
        const fx = this.x + Math.sin(this.yaw) * 2.6, fz = this.z + Math.cos(this.yaw) * 2.6;
        g.fx.burst('soft', fx, this.y + 1, fz, 18, { speed: 4, up: 3, col: [[0.55, 0.4, 0.26], [0.75, 0.6, 0.4]], size: 0.4, life: 0.7, grav: 3, extra: { grow: 1.2 } });
        g.fx.burst('leaf', fx, this.y + 1.5, fz, 14, { speed: 5, up: 5, col: [[0.5, 0.35, 0.2], [0.7, 0.5, 0.25]], size: 0.13, life: 0.9 });
        const n = P2 ? 5 : 2; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, d = k === 0 ? 0 : 1.5 + Math.random() * 4; const dx = p.x + Math.cos(a) * d, dz = p.z + Math.sin(a) * d; if (w.hAt(dx, dz) < 3) g.spawn(new Debris(dx, dz, w.hAt(dx, dz), k * 0.28)); }
      } else if (this.t > 1.5 / H) { this.st = 'stalk'; this.t = 0; }
    } else if (this.st === 'stuck') {
      const dur = this.stuckDur || (P2 ? 2.5 : 3.1);
      if (this.t > dur / H) { this.stuckDur = 0; this.st = 'stalk'; this.t = 0; w.move(this, -Math.sin(this.yaw) * 1.5, -Math.cos(this.yaw) * 1.5, this.r, {}); g.sfx('gate'); }
    } else if (this.st === 'roar') {
      if (this.t > 0.35 && !this.roared) {
        this.roared = true; g.ring(this.x, this.y + 0.1, this.z, 9, [1, 0.8, 0.5]); g.cam.shake = 0.4;
        if (this.pd < 4.6) { const res = p.hurt(g, 1, this.x, this.z); if (this.stun > 0) return; if (res === 'block') { p.vx += Math.sin(this.pa) * 8; p.vz += Math.cos(this.pa) * 8; } }
        if (this.phase >= 2 && SapBlob) {
          const grav = 16, dist = clamp(this.pd, 4, 10), Tt = clamp(dist / (7.5 * H), 0.58, 1.15);
          for (const off of [-0.45, 0.45]) {
            const a = this.pa + off, sx = this.x + Math.sin(this.yaw) * 1.4, sz = this.z + Math.cos(this.yaw) * 1.4, sy = this.y + 1.6;
            const tx = this.x + Math.sin(a) * dist, tz = this.z + Math.cos(a) * dist;
            g.spawn(new SapBlob(sx, sy, sz, (tx - sx) / Tt, (this.y - sy + 0.5 * grav * Tt * Tt) / Tt, (tz - sz) / Tt, this, 1.8));
          }
          g.sfx('spit');
        }
        if (this.phase === 3 && !this.webbed) {
          this.webbed = true;
          g.ring(this.x, this.y + 1.2, this.z, 5.5, [0.95, 0.97, 1]);
          g.fx.burst('soft', this.x, this.y + 1.6, this.z, 18, { speed: 3, up: 2, col: [[0.95, 0.97, 1], [0.82, 0.88, 0.96]], size: 0.22, life: 0.65, grav: 1 });
        }
      }
      if (this.t > 1.1 / H) { this.st = 'stalk'; this.t = 0; this.roared = false; w.move(this, -Math.sin(this.yaw) * 1.2, -Math.cos(this.yaw) * 1.2, this.r, {}); }
    }
    if (this.st !== 'charge' && this.pd < this.r + p.r && !p.busy) { const push = this.r + p.r - this.pd; w.move(p, Math.sin(this.pa) * push, Math.cos(this.pa) * push, p.r, { step: 0.42 }); }
  }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt) * 0.5, st = this.st, t = this.t;
    const P = { enemy:this, walk: this.walkT, amp: 0, rx: 0, rz: 0, yb: 0, zb: 0, sy: 1, sz: 1, snout: 0, snoutY: 0, front: 0, shx: 0 };
    if(st==='stalk'||st==='sleep')P.snoutY=Math.sin(T*1.97)*.235;
    if (st === 'sleep') { P.sy = 0.9 + Math.sin(T * 1.2) * 0.035; P.rx = 0.14; P.snout = 0.5; P.yb = -0.06; P.curl = -0.25; }
    else if(st==='shelter'){P.amp=0;P.snout=.81;P.rx=.21;P.sy=.86;P.front=.53;P.snoutY=.11*Math.sin(T*3);}
    else if (st === 'stalk') { P.amp = 0.8; P.yb = Math.abs(Math.sin(this.walkT)) * 0.05; P.rz = Math.sin(this.walkT) * 0.05; P.snout = Math.sin(T * 2.4) * 0.18; P.snoutY = Math.sin(T * 1.3) * 0.25; P.rx = 0.05; }
    else if (st === 'wind') { const k = smooth(0, 0.35, t), tr = smooth(0.25, 0.8, t); P.rx = -0.32 * k; P.zb = -0.2 * k; P.sy = 1 - 0.14 * k; P.snout = -1.0 * k; P.walk = T * 26; P.amp = 0.6 * k; P.shx = Math.sin(T * 60) * 0.03 * tr; }
    else if (st === 'charge') { const k = smooth(0, 0.1, t); P.rx = 0.22; P.sz = 1 + 0.2 * k; P.sy = 1 - 0.1 * k; P.snout = -0.62; P.amp = 1; P.zb = 0.08; }
    else if (st === 'stuck') { const im = Math.exp(-t * 5); P.rx = 0.3 + 0.12 * im * Math.cos(t * 26); P.sz = 1 - 0.2 * im * Math.cos(t * 26); P.shx = Math.sin(T * 30) * 0.02 * (1 + this.flash); P.rz = Math.sin(T * 9) * 0.07; P.walk = -T * 22; P.amp = 0.7; P.snout = -0.55; }
    else if (st === 'stun') { const im = Math.exp(-t * 4); P.rx = 0.22 - 0.35 * im; P.rz = Math.sin(T * 8) * 0.2; P.shx = Math.sin(T * 26) * 0.025 * (0.5 + im); P.snout = 0.55 + Math.sin(T * 8) * 0.12; P.snoutY = Math.sin(T * 7) * 0.32; P.walk = T * 8; P.amp = 0.3; P.yb = -0.05; }
    else if (st === 'roar') { const k = Math.sin(clamp(t / 1.1, 0, 1) * PI); P.rx = -0.55 * k; P.front = 1.0 * k; P.snout = -1.1 * k + Math.sin(T * 45) * 0.08 * k; P.sy = 1 + 0.08 * Math.sin(T * 40) * k; P.yb = 0.1 * k; }
    else if (st === 'dying') { const k = smooth(0.8, 2.2, t); P.rz = k * 1.5; P.shx = Math.sin(T * 60) * 0.03 * (1 - k); P.sy = 1 - 0.3 * smooth(2.2, 3, t); P.walk = T * 30 * (1 - k); P.amp = 0.8 * (1 - smooth(2, 2.8, t)); P.snout = 0.6 * k; P.curl = 0.5 * k; }
    brood(g,this,P);
    if(this.storyPose)Object.assign(P,this.storyPose);
    P.sy *= 1 + q; P.sz *= 1 - q * 0.5;
    const Rm = M4.trs(this.x, this.y, this.z, this.yaw, 0, 0, s);
    const ph = this.phase, ov = this.flash > 0 ? { flash: [1, 1, 0.9], flashA: this.flash * 0.85 } : this.stun > 0 ? { tint: [0.85, 0.92, 1.25, 1] } : { tint: ph === 3 ? [1.36, 0.66, 0.56, 1] : ph === 2 ? [1.22, 0.78, 0.64, 1] : [0.92, 0.86, 0.95, 1] };
    // Cuerpo monumental con quitina, crestas/cuernos, placas dorsales y ámbar incrustado
    const W = fauna(g,'boss'), m = g.mats, r = g.r, mBody = m.enamel, sx = 1 / Math.sqrt(P.sy * P.sz);
    const Bm = M4.mul(Rm, M4.mul(M4.trs(P.shx, 0.3 + P.yb, P.zb, 0, P.rx, P.rz, sx, P.sy, P.sz), M4.trs(0, -0.3, 0)));
    r.draw(W.body, mBody, Bm, ov); expression(g,'boss',Bm,ov,this);
    r.draw(kit(g, 'bossCrown', bossCrownMesh), mBody, Bm, ov);
    r.draw(kit(g, 'bossAmber', bossAmberMesh), m.gold, Bm, this.flash > 0 ? ov : { tint: [1.38, 0.88, 0.24, 1] });
    const Sm = M4.mul(Bm, M4.trs(0, .384, .589, P.snoutY, P.snout, 0));
    r.draw(W.nose, mBody, Sm, ov);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
      const phL = P.walk + (((i + (sd > 0 ? 0 : 1)) % 2) ? PI : 0), sw = Math.sin(phL) * 0.5 * P.amp, lift = Math.max(0, Math.cos(phL)) * 0.42 * P.amp + (i === 0 ? P.front : 0) + (P.curl || 0);
      r.draw(W.leg, m.plainLit, M4.mul(Rm, M4.trs(sd * 0.17, 0.26 + P.yb * 0.6, LEGZ[i] + P.zb * 0.5, -(LEGB[i] + sw) * sd, 0, lift * sd, sd, 1, 1)), ov);
    }
    // la gota de resina de la espalda: su punto blando (y envoltura de tela en Fase 3)
    const open = st === 'stuck' || this.stun > 0, pulse = open ? 1 + Math.sin(T * 12) * 0.12 : 1;
    const Dm = M4.mul(Bm, M4.trs(0, 0.66, -0.34, 0, -0.95, 0, 0.58 * pulse));
    r.draw(g.G.drop.heart, m.gold, Dm, open ? { tint: [1.5, 1.3, 0.9, 1] } : { tint: [0.9, 0.6, 0.4, 1] });
    if (this.webbed) r.draw(kit(g, 'bossWeb', bossWebMesh), m.plain, M4.mul(Bm, M4.trs(0, 0.66, -0.34, 0, -0.95, 0, 0.64)), { tint: [0.96, 0.98, 1, 1] });
    g.shadow(this.x, this.z, 2.2); this.stars(g);
  }
}

// ---------------------------------------------------------------- el bicho bola: coraza que la hoja no corta
// Hay que volcarlo: sombrero a tiempo, embestida rodando, caída con la hoja o vendaval.
const bugLegs = (ph) => () => { const mb = new MB(); for (let k = 0; k < 7; k++) if (k % 2 === ph) for (const s of [-1, 1]) tube(mb, [[s * 0.3, 0.1, -0.5 + k * 0.17], [s * 0.5, 0.07, -0.5 + k * 0.17], [s * 0.56, 0, -0.5 + k * 0.17]], 0.022, 4, { color: () => [0.2, 0.2, 0.26, 1] }); return mb; };
export class Pillbug extends Enemy {
  constructor(s, g, big = false) {
    super(s); this.bestiaryId = big ? 'bigbug' : 'pillbug'; this.big = big; this.sc = big ? 2.3 : 1; this.hp = this.maxHp = big ? 12 : 3; this.r = 0.52 * this.sc; this.top = 0.75 * this.sc; this.hitY = 0.35 * this.sc; this.flip = 0; this.wait = 1 + Math.random() * 2;
    this.tx = this.x; this.tz = this.z; this.rollA = 0; this.walkT = 0; this.curl = 0; this.bn = 0; this.jump = 0; this.airY = 0; this.vy = 0; this.p2Spawned = false; this.slamNext = false; this.slamPh = 0;
    if (big) { this.boss = true; this.name = 'Antón, el Bicho Bola'; this.st = 'sleep'; }
  }
  onParry(g) { this.toFlip(g); }
  toFlip(g, dur) { this.flip = dur ?? (this.big ? 3.6 : 3.2); this.stun = this.flip; this.st = 'flip'; this.t = 0; this.jump = 1; g.sfx('bonk'); g.fx.burst('spark', this.x, this.y + this.top, this.z, 8, { speed: 3, up: 3, col: [1, 0.95, 0.6], size: 0.18, life: 0.4, grav: 5 }); }
  onRam(g, p) {
    if (this.st === 'sleep') return false;
    if (this.st === 'roll') {
      // ¡Choque bola contra bola!
      p.inv = Math.max(p.inv, 0.5);
      g.hitstop(0.11); g.cam.shake = Math.max(g.cam.shake, 0.45);
      g.ring(this.x, this.y + 0.5, this.z, 4, [1, 0.9, 0.4]);
      g.sfx('crash'); g.sfx('crit');
      g.fx.burst('spark', (this.x + p.x) * 0.5, this.y + 0.6, (this.z + p.z) * 0.5, 18, { speed: 6, up: 4, col: [[1, 0.9, 0.4], [1, 1, 1]], size: 0.24, life: 0.45, grav: 5 });
      this.toFlip(g);
      const a = Math.atan2(this.x - p.x, this.z - p.z);
      this.kx = Math.sin(a) * 8; this.kz = Math.cos(a) * 8;
      super.onHit(g, this.big ? 3 : this.hp, p.x, p.z, 8, 'clash');
      p.bonk(g, 0.9); p.vy = 6.0; p.ballV = 0;
      return 'pass';
    }
    return this.onHit(g, p.ballV > 11 ? 2 : 1, p.x, p.z, 7 + p.ballV * 0.5, 'ram');
  }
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
  die(g) {
    super.die(g);
    if (this.big) {
      for (const e of g.ents) if (e._miniBig && !e.dead) { e.dead = true; g.fx.burst('soft', e.x, e.y + 0.3, e.z, 8, { speed: 2, up: 2, col: [0.7, 0.7, 0.6], size: 0.25, life: 0.4 }); }
      g.event('bigDead', this);
    }
    const sc = this.sc, isBig = this.big;
    g.spawn(new Corpse(this, (g2, c, k, ov) => g2.r.draw(fauna(g2,isBig?'bigbug':'pillbug').ball,g2.mats.plainLit, M4.trs(c.x, c.y + 0.4 * sc, c.z, c.yaw, k * 14, 0, sc * (1 - smooth(0.5, 1, k))), ov)));
  }
  update(g, dt) {
    this.base(g, dt); const w = g.world, p = g.player, big = this.big, H = hardK(g); this.y = damp(this.y, w.hAt(this.x, this.z), 14, dt);
    this.clang = Math.max(0, (this.clang || 0) - dt * 4); this.jump = Math.max(0, (this.jump || 0) - dt * 2.2);
    const closing=this.st==='curl'||this.st==='roll'||(this.st==='slam'&&this.slamPh===1);
    this.curl=damp(this.curl,closing?1:0,this.st==='curl'?8.4:10.1,dt);
    // Al abrirse, quitar las vueltas completas antes de amortiguar la rotación.
    if(!closing)this.rollA=this.curl<.01?0:Math.atan2(Math.sin(this.rollA),Math.cos(this.rollA));
    if (this.st === 'sleep') return;
    if (this.flip > 0) { this.airY = damp(this.airY, 0, 14, dt); this.flip -= dt; this.stun = Math.max(this.stun, this.flip); if (this.flip <= 0) { this.st = 'rest'; this.t = 0; this.stun = 0; this.jump = 0.6; } return; }
    // Primera entrada en Fase 2 de Antón, el Bicho Bola: suelta 2 bichos bola pequeños
    if (big && !this.p2Spawned && this.hp <= this.maxHp / 2) {
      this.p2Spawned = true; this.slamNext = true;
      g.sfx('roar'); g.cam.shake = Math.max(g.cam.shake, 0.35); g.ring(this.x, this.y + 0.15, this.z, 6, [1, 0.78, 0.3]);
      for (const sd of [-1, 1]) {
        const a = this.yaw + sd * 1.15, tx = this.x + Math.sin(a) * 2.4, tz = this.z + Math.cos(a) * 2.4;
        const ok = !w.isWall(tx, tz) && w.hAt(tx, tz) < this.y + 1;
        const mx = ok ? tx : this.x, mz = ok ? tz : this.z, my = w.hAt(mx, mz);
        const mb = new Pillbug({ x: mx, y: my, z: mz }, g, false);
        mb.sc = 0.68; mb.hp = mb.maxHp = 2; mb.r = 0.52 * 0.68; mb.top = 0.75 * 0.68; mb.hitY = 0.35 * 0.68; mb.st = 'chase'; mb._miniBig = true;
        g.spawn(mb); g.fx.burst('soft', mx, my + 0.3, mz, 8, { speed: 2.5, up: 2.5, col: [0.7, 0.68, 0.6], size: 0.24, life: 0.45 });
      }
    }
    if (this.stag > 0) return;
    const go = (ang, sp) => { this.yaw = angDamp(this.yaw, ang, 5 * H, dt); const hit = w.move(this, Math.sin(this.yaw) * sp * dt, Math.cos(this.yaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.walkT += sp * dt * 7; return hit; };
    if (this.st === 'idle') {
      this.wait -= dt * H; if (this.wait < 0) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.5; this.tx = this.home.x + Math.cos(a) * d; this.tz = this.home.z + Math.sin(a) * d; this.wait = 2 + Math.random() * 3; }
      const t=(g.time+this.home.x)%9;
      this.doze=this.pd>9?smooth(.2,.87,t)*(1-smooth(3.43,4,t)):0;
      if(!this.doze&&Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4)go(Math.atan2(this.tx - this.x, this.tz - this.z), 1 * H);
      if (this.pd < (big ? 30 : 9) && !p.busy && Math.abs(p.y - this.y) < 2.4) { this.st = 'chase'; this.t = 0; g.sfx('alert'); }
    } else if (this.st === 'chase') {
      go(this.pa, (big ? 2.6 : 2.2) * H);
      if (this.pd > (big ? 40 : 15) || p.busy) { this.st = 'idle'; this.t = 0; }
      else if (this.pd < (big ? 13 : 7) && this.t > (big ? 1.1 : 0.6) / H && Math.abs(angDiff(this.yaw, this.pa)) < 0.5) { this.st = 'curl'; this.t = 0; g.sfx('shell'); g.fx.add('spark', { x: this.x, y: this.y + this.top + 0.2, z: this.z, size: 0.8 * this.sc, life: 0.3, r: 1, g: 0.85, b: 0.3, spin: 7 }); }
    } else if (this.st === 'curl') {
      this.yaw = angDamp(this.yaw, this.pa, 6 * H, dt); this.rollA -= dt * 9 * smooth(0.2, 0.6, this.t);
      if (this.t > (big ? 0.8 : 0.6) / H) { this.st = 'roll'; this.t = 0; this.cyaw = this.yaw; this.bn = 0; g.sfx('charge'); }
    } else if (this.st === 'roll') {
      const sp = (big ? 12 : 10) * H, hit = w.move(this, Math.sin(this.cyaw) * sp * dt, Math.cos(this.cyaw) * sp * dt, this.r, { noDrop: true, noWater: true }); this.rollA += sp * dt / (0.5 * this.sc); this.yaw = this.cyaw;
      if (Math.random() < dt * 30) g.fx.add('soft', { x: this.x, y: this.y + 0.1, z: this.z, vy: 0.5, size: 0.18 * this.sc, grow: 1.4, life: 0.4, r: 0.8, g: 0.8, b: 0.65, a: 0.5 });
      if (this.pd < this.r + p.r + 0.25 && Math.abs(p.y - this.y) < 1.2 * this.sc) {
        const res = p.hurt(g, big ? 2 : 1, this.x, this.z);
        if (this.flip <= 0 && res) { this.st = 'rest'; this.t = 0; if (res === 'block') { this.kx = -Math.sin(this.cyaw) * 6; this.kz = -Math.cos(this.cyaw) * 6; p.vx += Math.sin(this.cyaw) * (big ? 9 : 4); p.vz += Math.cos(this.cyaw) * (big ? 9 : 4); } }
      }
      if(this.st==='roll'){
        for(const target of g.ents){
          if(!target.enemy||target.boss||target.dead||target===this||target.air>.1||!target.hittable||Math.abs(this.y-target.y)>1.4)continue;
          if(hypot2(this,target)<this.r+target.r+.25){
            target.onHit(g,big?3:2,this.x,this.z,11,'clash');g.sfx('chitin');
          }
        }
      }
      if (this.st === 'roll' && hit) {
        if(big){
          const marks=g.trail.fractures;
          marks.push({x:this.x,y:this.y,z:this.z,dir:this.cyaw});if(marks.length>12)marks.shift();
          g.sfx('splitWood');g.ring(this.x,this.y+.063,this.z,6,[.92,.54,.25]);
        }
        g.sfx('bonk'); g.cam.shake = Math.max(g.cam.shake, big ? 0.35 : 0.12); g.fx.burst('soft', this.x, this.y + 0.3, this.z, 8, { speed: 3, up: 2, col: [0.8, 0.75, 0.6], size: 0.3 * this.sc, life: 0.5, grav: 0, drag: 3 });
        if (this.bn++ < (big ? 2 : 0)) { this.cyaw = this.pa;
          if(big&&g.save.flags.hard&&this.bn===2)this.cyaw=Math.atan2(p.x+p.vx*.4-this.x,p.z+p.vz*.4-this.z); this.t = 0; }
        else if (big) { this.toFlip(g, 2.6); this.dizzy = 1; g.input.rumble(0.8, 200); }
        else { this.st = 'rest'; this.t = 0; this.dizzy = 1; }
      } else if (this.st === 'roll' && this.t > (big ? 2.2 : 1.2) / H) { this.st = 'rest'; this.t = 0; }
    } else if (this.st === 'slam') {
      if (this.slamPh === 0) {
        this.yaw = angDamp(this.yaw, this.pa, 7 * H, dt);
        if (this.t > 0.48 / H) {
          this.slamPh = 1; this.t = 0; this.airY = 0.06; this.vy = 13.5;
          const dist = clamp(this.pd, 0, 7.5), dur = 1.04;
          this.svx = Math.sin(this.pa) * dist / dur; this.svz = Math.cos(this.pa) * dist / dur;
          g.sfx('hop'); g.sfx('emerge');
        }
      } else {
        w.move(this, this.svx * dt, this.svz * dt, this.r, { noDrop: true, noWater: true });
        this.vy -= 26 * dt; this.airY += this.vy * dt; this.rollA += dt * 15;
        if (this.airY <= 0) {
          this.airY = 0; this.vy = 0; this.slamPh = 0; this.st = 'rest'; this.t = 0;
          g.sfx('crash'); g.cam.shake = Math.max(g.cam.shake, 0.5); g.hitstop(0.05); g.input.rumble(0.9, 200);
          g.ring(this.x, this.y + 0.14, this.z, 11.2, [1, 0.78, 0.32]);
          g.ring(this.x, this.y + 0.16, this.z, 7.2, [1, 0.95, 0.7]);
          g.fx.burst('soft', this.x, this.y + 0.25, this.z, 18, { speed: 5, up: 2, col: [0.75, 0.65, 0.48], size: 0.36, life: 0.6, grav: 2, extra: { grow: 1.4 } });
          if (p.onGround && this.pd < 5.2 && Math.abs(p.y - this.y) < 1.2) p.hurt(g, 1, this.x, this.z, { unblockable: true });
        }
      }
    } else if (this.st === 'rest') {
      if (this.t > (big ? 1.3 : 0.9) / H) {
        if (big && this.hp <= this.maxHp / 2 && this.slamNext) {
          this.slamNext = false; this.st = 'slam'; this.slamPh = 0; this.t = 0; g.sfx('windup');
          g.fx.add('spark', { x: this.x, y: this.y + this.top + 0.3, z: this.z, size: 1.1, life: 0.35, r: 1, g: 0.78, b: 0.28, spin: 8 });
        } else {
          if (big && this.hp <= this.maxHp / 2) this.slamNext = true;
          this.st = 'chase'; this.t = 0;
        }
      }
    }
    if (this.st !== 'roll' && this.st !== 'slam' && this.pd < this.r + p.r && Math.abs(p.y - this.y) < 0.8 && !p.busy && !big) { const a = this.pa + PI; this.kx = Math.sin(a) * 2; this.kz = Math.cos(a) * 2; }
  }
  draw(g) {
    const s = this.sc, T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov(), c = this.curl;
    const m = g.mats.enamel, bug=fauna(g,this.bestiaryId), mPlain=g.mats.plainLit, ay = this.airY || 0;
    const fl=this.flip>0?smooth(0,.25,this.t):0,hop=Math.sin((this.jump||0)*PI)*.7*s;
    const rock=fl*Math.sin(T*9)*.18,bank=fl*PI+rock+.33*flinch(this,T);
    const tuck=smooth(0,.95,c), roll=smooth(.045,.94,c)*this.rollA;
    const tr=this.st==='curl'?Math.sin(T*60)*.03*smooth(.2,.6,this.t):0;
    // Un mismo eje para las placas y la respuesta al golpe, incluso en el aire.
    const pivot=.5*tuck;
    const root=M4.trs(this.x+tr,this.y+ay+hop+s*(fl*.46*(1-tuck)+pivot),this.z,
      this.yaw,roll,bank,s*(1+q));
    if(c>.01)armor(g,bug,M4.mul(root,M4.trs(0,-pivot,0)),ov,c);
    const inner=.775*smooth(.43,.92,c);
    if(inner>.001)g.r.draw(bug.ball,m,M4.mul(root,M4.trs(0,0,0,0,0,0,inner)),ov);
    if(c<=.93){
      const sl = this.doze ? 1-this.doze*(.178+.05*Math.sin(T*3.3)) : this.st === 'sleep' ? 0.86 + Math.sin(T * 1.6) * 0.03 : (this.st === 'slam' && this.slamPh === 0 ? 1 - 0.24 * smooth(0, 0.45, this.t) : 1+.038*Math.sin(T*3.1+this.home.x));
      const M = M4.trs(this.x, this.y + ay + hop + fl * 0.46 * s+.293*s*tuck, this.z, this.yaw,
        tuck*.51, bank, s*(1-.32*tuck)*(1+q), s*(1-tuck*.43)*(1-q*.6)*sl, s*(1-.63*tuck)*(1+q));
      if(c<=.01)armor(g,bug,M,ov,0);
      g.r.draw(bug.body, m, M, ov);
      expression(g,this.bestiaryId,M,ov,this);
      const w = fl ? T * 26 : this.walkT, amp = fl ? 0.09 : 0.05;
      g.r.draw(kit(g, 'bugLegsA', bugLegs(0)), mPlain, M4.mul(M, M4.trs(0, 0, Math.sin(w) * amp)), ov); g.r.draw(kit(g, 'bugLegsB', bugLegs(1)), mPlain, M4.mul(M, M4.trs(0, 0, -Math.sin(w) * amp)), ov);
    }
    g.shadow(this.x, this.z, 0.75 * s * clamp(1 - ay / 10, 0.45, 1)); this.stars(g);
  }
}

// ---------------------------------------------------------------- la araña colgante: fuera del alcance de la hoja
// La sámara le corta el hilo; si no, hay que esperar a que baje a morder.
function sinWeb(t,phase){
  const u=(t+phase*2)%7;
  return TAU*smooth(1.3,3.8,u)+.13*Math.sin(u*TAU/7);
}
export class Spider extends Enemy {
  constructor(s) { super(s); this.bestiaryId = 'spider'; this.hp = 2; this.r = 0.55; this.fly = true; this.gy = s.y; this.hang = 2.9; this.y = s.y + this.hang; this.hitY = 0; this.top = 0.5; this.st = 'hang'; this.thread = 1; this.sway = Math.random() * 6; }
  onGust(g, yaw, d) {
    if (d >= 7 || !this.thread || this.st === 'fall' || this.st === 'back') return;
    this.thread = 0; this.st = 'fall'; this.t = 0; this.vy = 0; this.flash = 0.8;
    this.kx = Math.sin(yaw) * 4; this.kz = Math.cos(yaw) * 4;
    g.sfx('cut'); g.fx.burst('soft', this.x, this.y + 0.8, this.z, 8, { speed: 2, up: 1.2, col: [1, 1, 1], size: 0.12, life: 0.5 });
  }
  onHit(g, dmg, fx, fz, kb, src) {
    if (src === 'samara' && this.thread && this.st !== 'low') { this.thread = 0; this.st = 'fall'; this.t = 0; this.vy = 0; g.sfx('cut'); g.fx.burst('soft', this.x, this.y + 1, this.z, 6, { speed: 1, up: 1, col: [1, 1, 1], size: 0.1, life: 0.5 }); this.flash = 1; return true; }
    return super.onHit(g, dmg, fx, fz, 2, src);
  }
  die(g) { super.die(g); g.spawn(new Corpse(this, (g, c, k, ov) => g.r.draw(fauna(g,'spider').body, g.mats.plain, M4.trs(c.x, c.y, c.z, c.yaw, k * 8, 0, 1 - smooth(0.5, 1, k)), ov))); }
  update(g, dt) {
    this.base(g, dt); const p = g.player, w = g.world, top = this.gy + this.hang, H = hardK(g);
    if (this.st === 'fall') { this.vy -= 26 * dt; this.y += this.vy * dt; if (this.y <= this.gy + 0.3) { this.y = this.gy + 0.3; this.st = 'back'; this.t = 0; this.stun = 3; g.sfx('land'); g.fx.burst('soft', this.x, this.gy + 0.1, this.z, 6, { speed: 2, up: 0.6, col: [0.85, 0.85, 0.7], size: 0.16, life: 0.4, grav: 0 }); } return; }
    if (this.st === 'back') { if (this.t > 3) { this.st = 'climb'; this.t = 0; this.thread = 1; } return; }
    if (this.stag > 0) return;
    if (this.st === 'hang') {
      this.y = damp(this.y, top + Math.sin(g.time * 1.7 + this.sway) * 0.15, 4, dt);
      if (this.pd < 7 && !p.busy) { const d = Math.min(1, 2.4 * H * dt / (this.pd || 1)); const nx = this.x + (p.x - this.x) * d, nz = this.z + (p.z - this.z) * d; if (Math.hypot(nx - this.home.x, nz - this.home.z) < 6 && !w.isWall(nx, nz) && w.hAt(nx, nz) < this.gy + 1) { this.x = nx; this.z = nz; } this.yaw = angDamp(this.yaw, this.pa, 5 * H, dt); }
      if (this.pd < 1.1 && this.t > 1.2 / H && Math.abs(p.y - this.gy) < 1.5) { this.st = 'warn'; this.t = 0; g.sfx('silk'); g.fx.add('spark', { x: this.x, y: this.y - 0.4, z: this.z, size: 0.7, life: 0.3, r: 1, g: 0.4, b: 0.3, spin: 7 }); }
    } else if (this.st === 'warn') { if (this.t > 0.5 / H) { this.st = 'drop'; this.t = 0; g.sfx('dive'); } }
    else if (this.st === 'drop') {
      this.y = Math.max(this.gy + 0.35, this.y - 15 * H * dt);
      if (this.y <= this.gy + 0.36) { this.st = 'low'; this.t = 0; g.sfx('land'); if (this.pd < 1.15 && Math.abs(p.y - this.gy) < 1.2) { const res = p.hurt(g, 1, this.x, this.z); if (res === 'block') this.stun = 1.4; } }
    } else if (this.st === 'low') { if (this.t > 1.3 / H) { this.st = 'climb'; this.t = 0; } }
    else if (this.st === 'climb') { this.y = Math.min(top, this.y + 3.2 * H * dt); if (this.y >= top) { this.st = 'hang'; this.t = 0; } }
  }
  draw(g) {
    const T = g.time, dt = Math.min(g.dt || 0, 0.05), q = hitSpring(this, dt), ov = this.ov(), m = g.mats.plain, back = this.st === 'back' || this.st === 'fall';
    const tr = this.st === 'warn' ? Math.sin(T * 60) * 0.05 : 0, sw = this.st === 'hang' ? Math.sin(T * 1.3 + this.sway) * 0.25 : 0, tuck = this.st === 'warn' ? 0.7 : 1;
    const M = M4.trs(this.x + tr, this.y, this.z, this.yaw+(this.st==='hang'&&this.pd>5?sinWeb(T,this.sway):0), back ? PI : (this.st === 'hang' ? .29 : .08), sw+flinch(this,T)*.31, 1 + q, 1 - q * 0.6, 1 + q);
    g.r.draw(fauna(g,'spider').body,g.mats.plainLit,M,ov); expression(g,'spider',M,ov,this);
    const w = back ? T * 22 : this.st === 'climb' || this.st === 'low' ? T * 14 : T * 2.2, a = back ? 0.16 : 0.07;
    // Las patas toman impulso en oleadas opuestas. El primer nudo queda fijo en el tórax.
    const S=fauna(g,'spider');
    if(!back&&this.y-this.gy<1.04)webFeet(g,this,M,ov);
    else for(let i=0;i<8;i++){
      const side=i<4?-1:1, row=i%4, x=.213*side, z=.1+.23*Math.sin((row-1.6)*.6);
      const phase=w+row*2.39+this.sway+(side<0?PI:0);
      const beat=a*Math.sin(phase),lift=a*Math.max(0,Math.cos(phase));
      const root=M4.trs(x,0,z,side*beat,beat*.45,side*(lift*1.63-(1-tuck)*1.25));
      g.r.draw(S['leg'+i],g.mats.plainLit,M4.mul(M,M4.mul(root,M4.trs(-x,0,-z))),ov);
    }
    if (this.thread && !back) g.r.draw(kit(g, 'thread', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0, 1, 0]], 0.012, 3, { color: () => [1, 1, 1, 1] }); return mb; }), m, M4.trs(this.x + tr, this.y + 0.25, this.z, 0, 0, 0, 1, 14, 1));
    g.shadow(this.x, this.z, 0.5 + 0.3 * clamp(1 - (this.y - this.gy) / 3, 0, 1), this.gy);
  }
}

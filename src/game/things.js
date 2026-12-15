import { drawCone, drawPlate } from './pinecone.js';
import { diction } from './speech.js';
import { teachMark } from './sprout.js';
import { drawNeighbor } from './neighbors.js';
// Cosas del mundo grande: piñas que se empujan, losas, molinillos, campanillas gemelas,
// troncos podridos, soplillos, llaves de agua y los bichos que sólo están de paso.
import { M4, TAU, clamp, lerp, damp, smooth, angDiff, angDamp } from '../engine/math.js';
import { MB, shade } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { Bell, Npc } from './entities.js';
import { CELL } from './world.js';
import { pine as drawPine, sap as drawSap, key as drawKey } from './items.js';
import { drawBird, BirdLife } from './birds.js';
import { recordBestiary } from './talismans.js';

const PI = Math.PI;
export const kit = (g, key, fn) => { const c = g.G.x2 || (g.G.x2 = {}); return c[key] || (c[key] = fn().build(g.r)); };
const flat = (c) => () => c;
const lit = (c, k = 0.45) => (x, y, z, t, a, nx, ny) => { const s = 0.62 + k * ny + 0.1 * nx; return [c[0] * s, c[1] * s, c[2] * s, 1]; };

// ---------------------------------------------------------------- la piña: se empuja de casilla en casilla
export class PushBlock {
  constructor(s, g) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.85, kind: 'block', hittable: true, prompt: 'Empujar', pushT: 0, mv: null, spin: M4.trs(0,0,0,.4), dx: 0, dz: 1, wob: 0, home: { x: s.x, z: s.z } });
    this.solid = { x: s.x, z: s.z, r: 0.85, ent: this }; g.world.solids.push(this.solid);
  }
  free(g, dx, dz) {
    const w = g.world, nx = this.x + dx * CELL, nz = this.z + dz * CELL, h = w.hAt(nx, nz);
    if (w.isWall(nx, nz) || Math.abs(h - this.y) > 0.3 || w.waterAt(nx, nz) > h) return false;
    for (const s of w.solids) if (s !== this.solid && !s.off && Math.hypot(s.x - nx, s.z - nz) < s.r + 0.7) return false;
    return true;
  }
  pushable(g, dx, dz) {
    if (!this.free(g, dx, dz)) return false;
    const w = g.world, bx = this.x - dx * CELL * 0.72, bz = this.z - dz * CELL * 0.72, bh = w.hAt(bx, bz);
    return !w.isWall(bx, bz) && Math.abs(bh - this.y) <= 0.4 && w.waterAt(bx, bz) <= bh;
  }
  reset(g) {
    this.x=this.solid.x=this.home.x;
    this.z=this.solid.z=this.home.z;
    this.y=g.world.hAt(this.x,this.z);
    this.spin=M4.trs(0,0,0,.4);
    this.wob=this.pushT=0;
    this.caught=this.rejected=this.stuck=false;
    this.prompt='Empujar';
  }
  shove(g, dx, dz, source='gust') {
    if (this.mv || (!dx && !dz)) return false;
    this.dx=dx; this.dz=dz; this.pushT=0;
    if (!this.free(g,dx,dz)) {
      if (this.wob<.3) g.sfx('bonk');
      this.wob=1; this.rejected=true;
      return false;
    }
    const p=g.player;
    const gap=Math.max(0,Math.hypot(p.x-this.x,p.z-this.z)-p.r-this.r);
    const delay=source==='action'?.158+gap*.14:0;
    this.mv={x0:this.x,z0:this.z,dx,dz,source,delay,start:this.spin,t:0,marks:0,touched:new Set()};
    this.wob=0;
    return true;
  }
  // Avanza sólo lo que falta para tocar la madera. El jugador puede
  // retirarse, saltar o atacar sin quedar enganchado al movimiento.
  brace(g,dt,force,release,approach,dx,dz) {
    const p=g.player;
    const x=this.x-p.x,z=this.z-p.z,d=Math.hypot(x,z);
    if(!d||p.busy||!p.onGround||p.swim||p.lock||p.state!=='idle'||
      Math.abs(p.y-this.y)>.36||x*p.vx+z*p.vz<-.85*d)return;
    // El collider redondo desvía una entrada ligeramente descentrada.
    // Enderezar los pies sobre el eje del empuje, sin atravesar el suelo
    // ni arrastrar a quien ya ha soltado la piña.
    if(release<.2){
      const cross=x*dz-z*dx,limit=Math.min(.155,dt*5.7);
      const side=clamp(cross,-limit,limit);
      const step=approach?clamp(x*dx+z*dz-p.r-this.r,0,limit):0;
      g.world.move(p,dx*step+dz*side,dz*step-dx*side,p.r,{noDrop:true,noWater:true,step:.36});
    }
    p.yaw=angDamp(p.yaw,Math.atan2(dx,dz),27,dt);
    const dist=Math.hypot(this.x-p.x,this.z-p.z);
    p.pushing=Math.max(p.pushing,smooth(0,.52,force)*(1-smooth(.26,.64,release)));
    p.pushPose={load:force*(1-smooth(0,.3,release)),drive:smooth(0,.22,release),reach:clamp(dist-.824,.39,.612)};
  }
  onHit(g) { if (this.wob < 0.3) g.sfx('clink'); this.wob = 1; return true; }
  get canInteract() { return !this.mv; }
  // K junto a la piña: un empujón hacia donde mira la bellota, o la devuelve si está atascada
  interact(g) {
    if (this.stuck) {
      g.fx.burst('soft', this.x, this.y + 0.6, this.z, 12, { speed: 2.5, up: 1.5, col: [0.85, 0.8, 0.68], size: 0.3, life: 0.55, grav: 0, drag: 3, extra: { grow: 1.4 } });
      this.reset(g);
      g.fx.burst('soft', this.x, this.y + 0.6, this.z, 12, { speed: 2.5, up: 1.5, col: [0.95, 0.9, 0.75], size: 0.3, life: 0.55, grav: 0, drag: 3, extra: { grow: 1.4 } });
      g.sfx('poof'); return;
    }
    const p = g.player, dx = this.x - p.x, dz = this.z - p.z, ax = Math.abs(dx) > Math.abs(dz); this.shove(g, ax ? Math.sign(dx) : 0, ax ? 0 : Math.sign(dz), 'action');
  }
  onGust(g, yaw, d) {
    const p = g.player; if (d > 5.5 || Math.abs(angDiff(yaw, Math.atan2(this.x - p.x, this.z - p.z))) > 0.9) return;
    const sx = Math.sin(yaw), sz = Math.cos(yaw), ax = Math.abs(sx) > Math.abs(sz); this.shove(g, ax ? Math.sign(sx) : 0, ax ? 0 : Math.sign(sz));
  }
  update(g, dt) {
    const p = g.player; this.wob = Math.max(0, this.wob - dt * 3);
    if (this.mv) {
      const m=this.mv;
      m.t+=dt;
      const u=clamp((m.t-m.delay)/(m.source==='gust'?.334:.43),0,1);
      const k=smooth(0,1,u);
      if(m.source!=='gust'&&u<.65)this.brace(g,dt,m.delay?Math.min(1,m.t/m.delay):1,u,m.t<m.delay,m.dx,m.dz);
      if(!u)return;
      if(!m.marks)g.sfx('push');
      this.x=this.solid.x=m.x0+m.dx*CELL*k;
      this.z=this.solid.z=m.z0+m.dz*CELL*k;
      this.y=g.world.hAt(this.x,this.z);
      // El eje está en el mundo. Al doblar una esquina conserva el giro anterior.
      const angle=k*CELL/.821;
      this.spin=M4.mul(M4.trs(0,0,0,0,m.dz*angle,-m.dx*angle),m.start);
      if(k>=m.marks*.24){
        m.marks++;
        if(!g.opts.still)for(const side of [-1,1]){
          g.fx.add('soft',{x:this.x+m.dz*side*.229,y:this.y+.086,z:this.z-m.dx*side*.229,
            vx:m.dz*side*.58-m.dx*.43,vy:.46,vz:-m.dx*side*.58-m.dz*.43,
            size:.105,grow:1.04,life:.36,r:.93,g:.71,b:.4,a:.41});
        }
      }
      for(const e of g.ents){
        if(!e.enemy||e.dead||e.boss||!e.hittable||m.touched.has(e)||Math.abs(this.y-e.y)>1.31)continue;
        if(Math.hypot(e.x-this.x,e.z-this.z)<e.r+1.02){
          m.touched.add(e);e.onHit(g,3,m.x0,m.z0,9,'shock');g.sfx('splitWood');
        }
      }
      if(u>=1){
        this.mv=null;this.wob=.87;
        g.sfx('coneLand');
        if(!g.opts.still)g.cam.shake=Math.max(g.cam.shake,.052);
      }
      return;
    }
    const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < 4.5 && !g.save.flags.lfPine && !p.busy && g.story.leafSays) { g.save.flags.lfPine = 1; g.run(g.story.leafSays(g, [['¡Una piña!| Yo me agarro a tu espalda.| Tú *empuja* con las dos manos.', 'look'], ['¿Ves la resina azul?| Busca una *losa* con esas mismas gotas.', 'think']])); }
    // si se queda atascada y la bellota se aleja, vuelve a su sitio; de cerca, ofrece devolverla
    if (d > 16 && !this.onPlate && (this.x !== this.home.x || this.z !== this.home.z)) { this.reset(g); }
    this.stuck = !this.onPlate && (this.x !== this.home.x || this.z !== this.home.z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.pushable(g, a, b));
    this.prompt = this.stuck ? 'Devolver' : 'Empujar';
    const ax=Math.abs(dx)>Math.abs(dz);
    const sx=ax?Math.sign(dx):0,sz=ax?0:Math.sign(dz);
    const forward=p.vx*sx+p.vz*sz,across=p.vx*sz-p.vz*sx;
    const push=d<this.r+p.r+.16&&p.onGround&&p.state==='idle'&&!p.busy&&!p.swim&&!p.lock&&
      forward>1.6&&forward>Math.abs(across)&&p.vx*dx+p.vz*dz>d*1.6;
    // La losa retiene la piña hasta que se suelta la dirección. K permite
    // moverla de nuevo, también cuando se ha quedado encima.
    // Durante el plano de apertura la velocidad se anula, incluso con
    // el mando pulsado. Esperar a que se suelte de verdad.
    if(this.caught&&(d>3.64||Math.hypot(g.input.x,g.input.y)<.2))this.caught=false;
    if(!push){
      this.pushT=0; this.rejected=false;
      return;
    }
    if(this.caught||this.rejected||this.stuck)return;
    this.pushT+=dt;
    this.brace(g,dt,Math.min(1,this.pushT/.26),0,false,sx,sz);
    if(this.pushT>=.26)this.shove(g,sx,sz,'walk');
  }
  draw(g) { drawCone(g,this); }
}

// ---------------------------------------------------------------- la losa: algo tiene que quedarse encima
export class Plate {
  constructor(s, g, id) { Object.assign(this, { x: s.x, y: s.y, z: s.z, id, on: false, held: false, down: 0, flash: 0 }); }
  update(g, dt) {
    const p=g.player,wasHeld=this.held;
    this.held=false;
    for(const e of g.ents)if(e.kind==='block'){
      e.onPlate=!e.mv&&Math.hypot(e.x-this.x,e.z-this.z)<.8;
      if(e.onPlate){
        this.held=true;
        if(!wasHeld)e.caught=true;
      }
    }
    const on=this.held||(p.onGround&&Math.hypot(p.x-this.x,p.z-this.z)<.95&&Math.abs(p.y-this.y)<.5);
    this.flash=Math.max(0,this.flash-dt*1.7);
    if(this.held&&!wasHeld){
      this.flash=1;g.sfx('coneSeat');
      if(!g.opts.still)g.fx.burst('leaf',this.x,this.y+.27,this.z,6,
        {speed:2.36,up:2.5,size:.107,life:.69,grav:7,drag:1.42});
    }
    if(on!==this.on){
      this.on=on;
      if(!this.held)g.sfx('click');
      g.event('plate',this);
    }
    this.down=damp(this.down,on?1:0,14,dt);
  }
  draw(g) { drawPlate(g,this); }
}

// ---------------------------------------------------------------- el molinillo: sólo gira con el vendaval de la hoja
const pinMesh = () => {
  const mb = new MB();
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4, c = Math.cos(a), s = Math.sin(a), R = (x, y) => [x * c - y * s, x * s + y * c, 0], col = k % 2 ? [0.92, 0.66, 0.26, 1] : [0.8, 0.44, 0.18, 1], dk = [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6, 1];
    mb.quad([R(0.06, 0), R(0.5, -0.1), R(1.0, 0.28), R(0.34, 0.36)], [[0, 0], [1, 0], [1, 1], [0, 1]], [dk, col, col, col], [0, 0, 1]);
    mb.quad([R(0.34, 0.36), R(1.0, 0.28), R(0.5, -0.1), R(0.06, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [dk, dk, dk, dk], [0, 0, -1]);
  }
  return mb.lathe(sph(0.13, 0.13, 4), 6, { color: flat([0.35, 0.22, 0.12, 1]) });
};
export class Spinner {
  constructor(s, g, id) { Object.assign(this, { x: s.x, y: s.y, z: s.z, id, r: 0.4, spin: 0, ang: Math.random() * 6, on: !!g.save.flags['spin_' + id], yaw: 0 }); g.world.solids.push({ x: s.x, z: s.z, r: 0.3, ent: this }); }
  onGust(g, yaw, d) {
    if (d > 6.5) return; this.spin = 1; g.sfx('whirr');
    if (!this.on) { this.on = true; g.save.flags['spin_' + this.id] = 1; g.ring(this.x, this.y + 2, this.z, 3, [1, 0.9, 0.5]); g.event('spin', this); }
  }
  update(g, dt) { this.spin = Math.max(this.on ? 0.12 : 0, this.spin - dt * 0.3); this.ang += (0.5 + this.spin * 30) * dt; }
  draw(g) {
    const stem = kit(g, 'pinStem', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0.04, 1.0, 0], [0, 2.0, 0]], 0.07, 5, { color: () => shade(0.55) }); return mb; });
    g.r.draw(stem, g.mats.twig, M4.trs(this.x, this.y, this.z));
    g.r.draw(kit(g, 'pin', pinMesh), g.mats.plain, M4.trs(this.x, this.y + 2.0, this.z + 0.12, this.yaw, 0, this.ang, 0.95));
    if (this.spin > 0.3) g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 2.0, this.z + 0.2, 0, PI / 2, 0, 1.6), { tint: [1, 0.85, 0.4, 0.3 * this.spin] });
    g.shadow(this.x, this.z, 0.5);
  }
}

// ---------------------------------------------------------------- campanillas gemelas: tienen que sonar a la vez
export class Chime extends Bell {
  constructor(s, g, id) { super(s, g, 'q' + id); this.rung = true; this.ring = 0; this.lockable = true; this.kind = 'chime'; }
  onHit(g) {
    this.swing = 1; this.ring = 3; g.sfx('bell'); g.fx.burst('spark', this.x, this.y + 1.2, this.z, 10, { speed: 2.5, up: 2, col: [1, 0.9, 0.5], size: 0.18, life: 0.6, grav: 2 });
    g.event('chime', this); return false; // la sámara no se frena: puede alcanzar a la otra
  }
  update(g, dt) { super.update(g, dt); this.ring = Math.max(0, this.ring - dt); if (this.ring > 0) this.swing = Math.max(this.swing, 0.35); }
  draw(g) {
    super.draw(g);
    if (this.ring > 0) g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + 0.1, this.z, g.time * 2, 0, 0, 1.4 + 0.2 * Math.sin(g.time * 9)), { tint: [1, 0.85, 0.3, clamp(this.ring, 0, 1)] });
  }
}

// ---------------------------------------------------------------- el tronco podrido: sólo cede a una bola con carrerilla
export class RotLog {
  constructor(s, g, id, turned) {
    Object.assign(this, { x: s.x + (turned ? 0 : 1), y: s.y, z: s.z + (turned ? 1 : 0), id, r: 1.0, hittable: true, shake: 0, turned });
    if (g.save.flags['log_' + id]) { this.dead = true; return; }
    this.solids = [-1.3, 0, 1.3].map((o) => ({ x: this.x + (turned ? 0 : o), z: this.z + (turned ? o : 0), r: 0.85, ent: this })); g.world.solids.push(...this.solids);
  }
  smash(g) {
    this.dead = true; for (const s of this.solids) s.off = true; g.save.flags['log_' + this.id] = 1; g.sfx('crack'); g.sfx('crash'); g.hitstop(0.07); g.cam.shake = Math.max(g.cam.shake, 0.4); g.input.rumble(1, 200);
    g.fx.burst('chip', this.x, this.y + 0.7, this.z, 26, { speed: 6, up: 6, col: [[0.42, 0.28, 0.16], [0.6, 0.42, 0.24], [0.3, 0.2, 0.12]], size: 0.16, life: 1.1, grav: 12 });
    g.fx.burst('soft', this.x, this.y + 0.6, this.z, 16, { speed: 3.5, up: 2, col: [0.7, 0.6, 0.45], size: 0.4, life: 0.7, grav: 0, drag: 3, extra: { grow: 1.6 } });
    g.loot(this.x, this.y + 0.6, this.z, { dew: 3 });
  }
  onHit(g, dmg, fx, fz, kb, src) { if (this.shake < 0.3) g.sfx('bonk'); this.shake = 1; return true; }
  trySmash(g, p, x = p.x, z = p.z) {
    if (this.dead || p.state !== 'ball') return false;
    const ax = this.turned ? z - this.z : x - this.x, ac = this.turned ? x - this.x : z - this.z;
    if (Math.abs(ax) < 2.3 && Math.abs(ac) < 1.45) { if (p.ballV > 7) this.smash(g); else { this.shake = 1; p.bonk(g, 1); } return true; }
    return false;
  }
  update(g, dt) {
    this.shake = Math.max(0, this.shake - dt * 3);
    this.trySmash(g, g.player);
  }
  draw(g) {
    const body = kit(g, 'rotlog', () => new MB().lathe([[0.001, -2.15], [0.62, -2.15], [0.74, -2.0], [0.7, -0.8], [0.78, 0.2], [0.7, 1.2], [0.74, 2.0], [0.62, 2.15], [0.001, 2.15]], 8, { uRep: 2, vRep: 2, color: (x, y, z, t, a, nx, ny, nz) => shade(0.34 + 0.34 * nz + 0.1 * Math.sin(y * 5), 0.5) }));
    const k = Math.sin(g.time * 40) * this.shake * 0.05;
    g.r.draw(body, g.mats.bark, M4.trs(this.x, this.y + 0.68, this.z + k, this.turned ? PI / 2 : 0, 0, PI / 2, 1));
    g.shadow(this.x, this.z, 1.6);
  }
}

export {Updraft, Bellows} from './soplillos.js';

// ---------------------------------------------------------------- la llave de agua: sube y baja el nivel
export class Valve {
  constructor(s, g) {
    const id = g.world.def.id; Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 0.6, prompt: 'Girar', ang: 0, spin: 0, on: !!g.save.flags['valve_' + id], zid: id });
    g.world.solids.push({ x: s.x, z: s.z, r: 0.45, ent: this }); if (this.on) g.world.waterOff = g.world.waterT = g.world.def.waterHi;
  }
  get canInteract() { return this.spin < 0.05; }
  interact(g) {
    this.on = !this.on; this.spin = 1; g.save.flags['valve_' + this.zid] = this.on ? 1 : 0; g.world.waterT = this.on ? g.world.def.waterHi : 0;
    g.sfx('whirr'); g.sfx('gate'); g.sfx('splash'); g.cam.shake = Math.max(g.cam.shake, 0.25); g.input.rumble(0.5, 400); g.event('valve', this); g.saveGame();
  }
  update(g, dt) { this.spin = Math.max(0, this.spin - dt * 0.6); this.ang += this.spin * 9 * dt * (this.on ? 1 : -1); }
  draw(g) {
    const stem = kit(g, 'valveStem', () => { const mb = new MB(); tube(mb, [[0, 0, 0], [0, 0.5, 0.03], [0, 1.0, 0]], (t) => 0.1 - 0.03 * t, 6, { color: () => shade(0.5) }); return mb.lathe([[0.34, 0], [0.3, 0.1], [0.12, 0.16], [0.001, 0.16]], 7, { color: () => shade(0.4) }); });
    const wheel = kit(g, 'valveWheel', () => { const mb = new MB(); for (let k = 0; k < 5; k++) { const a = k * TAU / 5; mb.add(new MB().lathe(sph(0.2, 0.07, 3), 6, { color: lit([0.42, 0.72, 0.9]) }), M4.trs(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, -a, 0, 0, 1.5, 1, 0.8)); } return mb.lathe(sph(0.14, 0.12, 4), 6, { color: lit([1, 0.85, 0.35]) }); });
    g.r.draw(stem, g.mats.twig, M4.trs(this.x, this.y, this.z)); g.r.draw(wheel, g.mats.plain, M4.trs(this.x, this.y + 1.05, this.z, this.ang));
    g.shadow(this.x, this.z, 0.5);
  }
}

// ---------------------------------------------------------------- Don Sapo: el tendero de la charca
// Hoja-mostrador y artículos de la tienda de Don Sapo (pluma, hilo, tarro de cera, botellita).
const toadLeafMesh = () => new MB().disc(1.05, 0.06, 12, {
  edge: (a) => 0.88 + 0.1 * Math.sin(a * 4) + (Math.abs(a - 0.5) < 0.22 ? -0.35 : 0),
  color: (x, z) => { const d = Math.hypot(x, z); return [lerp(0.24, 0.38, d), lerp(0.58, 0.44, d), lerp(0.18, 0.14, d), 1]; },
});
const wareFeather = () => {
  const mb = new MB();
  tube(mb, [[0, 0, -0.25], [0, 0.06, 0], [0, 0.1, 0.28]], 0.015, 4, { color: () => [0.95, 0.96, 1, 1] });
  mb.add(new MB().lathe(sph(0.11, 0.025, 4), 7, { color: (x, y, z) => (z > 0.04 ? [0.24, 0.56, 0.95, 1] : [0.92, 0.95, 1, 1]) }), M4.trs(0, 0.07, 0.04, 0, 0.12, 0, 1, 1, 2.3));
  return mb;
};
const wareSpool = () => {
  const mb = new MB().lathe([[0.001, 0], [0.15, 0], [0.15, 0.05], [0.09, 0.06], [0.09, 0.22], [0.15, 0.23], [0.15, 0.28], [0.001, 0.28]], 8, { color: lit([0.52, 0.36, 0.2], 0.35) });
  mb.add(new MB().lathe([[0.09, 0.06], [0.13, 0.08], [0.13, 0.2], [0.09, 0.22]], 8, { color: lit([0.78, 0.85, 1], 0.3) }));
  return mb;
};
const wareWax = () => {
  const mb = new MB().lathe([[0.001, 0], [0.14, 0.01], [0.18, 0.08], [0.18, 0.2], [0.13, 0.27], [0.15, 0.3], [0.001, 0.3]], 9, { color: lit([0.96, 0.72, 0.2], 0.35) });
  mb.add(new MB().lathe([[0.001, 0.28], [0.11, 0.28], [0.12, 0.36], [0.001, 0.36]], 7, { color: lit([0.48, 0.3, 0.15], 0.35) }));
  return mb;
};
const wareBottle = () => {
  const mb = new MB().lathe([[0.001, 0], [0.13, 0.01], [0.17, 0.1], [0.15, 0.2], [0.07, 0.28], [0.07, 0.35], [0.09, 0.38], [0.001, 0.38]], 9, { color: lit([0.42, 0.94, 0.74], 0.35) });
  mb.add(new MB().lathe([[0.001, 0.36], [0.06, 0.36], [0.065, 0.44], [0.001, 0.44]], 6, { color: lit([0.56, 0.36, 0.18], 0.35) }));
  return mb;
};
export class Toad extends Npc {
  constructor(s, g) { super(s, g, 'toad'); this.r = 1.0; this.hy = 1.35; this.headF = 0.3; this.bl = 2; }
  update(g, dt) { super.update(g, dt); hail(g, this, 'gust'); }
  draw(g) {
    const T=g.time,m=g.mats.plain,f=g.save.flags;
    drawNeighbor(g,this);
    // Hoja-mostrador a su lado con los artículos que aún quedan por comprar
    const cx = this.x + 1.45, cy = this.y + 0.02, cz = this.z + 0.75;
    g.r.draw(kit(g, 'toadLeaf', toadLeafMesh), m, M4.trs(cx, cy, cz, 0.35));
    if (!f.t_hilo) g.r.draw(kit(g, 'wareSpool', wareSpool), m, M4.trs(cx - 0.36, cy + 0.07, cz - 0.24, T * 0.4, 0, 0, 1.2));
    if (!f.wax) g.r.draw(kit(g, 'wareWax', wareWax), m, M4.trs(cx + 0.36, cy + 0.07, cz - 0.2, 0.2, 0, 0, 1.2));
    if (!f.shopHeart2) drawSap(g, M4.trs(cx - 0.28, cy + 0.34 + Math.sin(T * 2.2) * 0.03, cz + 0.26, T * 1.4, 0, 0, 0.72));
    if (!f.bottle) g.r.draw(kit(g, 'wareBottle', wareBottle), m, M4.trs(cx + 0.34, cy + 0.07, cz + 0.28, -0.2, 0, 0, 1.2));
    if (!f.gust && !this.talkT) teachMark(g, this, 'gust', 1.81);
  }
}

// ---------------------------------------------------------------- bichos de paso: no hacen nada, pero están
const bugInk = [0.105, 0.065, 0.105, 1];
function flyMesh() {
  const mb = new MB(), gold = [1, 0.94, 0.72, 1], pearl = [1, 1, 1, 1];
  // Cada celda del ala termina en una nervadura oscura y una mota en el borde.
  const contour = [[0, 0.06], [0.1, 0.149], [0.225, 0.2], [0.288, 0.191],
    [0.287, 0.105], [0.237, 0.02], [0.158, -0.02], [0.206, -0.077],
    [0.188, -0.152], [0.108, -0.19], [0.058, -0.15], [0, -0.055]];
  const v = ([x,z], col, scale = 1) => mb.v(x*scale, x*x*0.24, z*scale, 0, 0, 0, 1, 0, col);
  const root = v([0,0], bugInk);
  for (let i=1; i<contour.length; i++) {
    const a=contour[i-1], b=contour[i], inner = i<7 ? pearl : gold;
    const c = v(a, inner, 0.78), d = v(b, inner, 0.78);
    mb.tri(root, c, d);
    mb.quadI(c, v(a,bugInk), v(b,bugInk), d);
    if (i===6 || i===1 || i===11) continue;
    const mid = [(a[0]+b[0])/2, (a[1]+b[1])/2];
    mb.tri(v(a, pearl, 0.87), v(mid, pearl, 0.97), v(b, pearl, 0.87));
    mb.tri(root, v(a,bugInk,0.78), v([a[0]*0.89+b[0]*0.11, a[1]*0.89+b[1]*0.11],bugInk,0.78));
  }
  tube(mb, [[0,0,-0.103],[0,0.014,0.045],[0,0.013,0.092]], 0.014, 4, { color: flat(bugInk) });
  return mb;
}
function bugMesh() {
  const mb = new MB(), dark = flat(bugInk), light = flat([1,0.96,0.81,1]);
  const oval = (x,y,z,rx,ry,rz,color,tilt=0) =>
    mb.add(new MB().lathe(sph(1,1,4), 8, {color}), M4.trs(x,y,z,0,0,tilt,rx,ry,rz));
  oval(0,0.045,0.106,0.094,0.074,0.098,dark);
  oval(0,0.049,-0.032,0.144,0.117,0.154,lit([1,0.17,0.065]));
  tube(mb, [[0,0.097,-0.163],[0,0.169,-0.036],[0,0.131,0.078]], 0.007, 4, {color:dark});
  for (const sd of [-1,1]) {
    oval(sd*0.04,0.092,0.165,0.021,0.019,0.015,light);
    oval(sd*0.065,0.146,0.004,0.029,0.013,0.029,dark,-sd*0.52);
    oval(sd*0.094,0.119,-0.105,0.024,0.014,0.026,dark,-sd*0.87);
    for(const z of [-0.11,-0.04,0.05]) oval(sd*0.12,0.02,z,0.051,0.023,0.019,dark);
  }
  return mb;
}
const frogMesh = () => { const mb = new MB().lathe(sph(0.2, 0.15, 5), 8, { cy: 0.15, color: (x, y, z, t, a, nx, ny) => (ny < -0.2 ? [0.86, 0.9, 0.62, 1] : [0.3 + 0.1 * ny, 0.62 + 0.15 * ny, 0.22, 1]) }); for (const s of [-1, 1]) { mb.add(new MB().lathe(sph(0.07, 0.07, 3), 6, { color: flat([0.34, 0.66, 0.24, 1]) }), M4.trs(s * 0.1, 0.29, 0.1)); mb.add(new MB().lathe(sph(0.035, 0.04, 3), 5, { color: flat([0.05, 0.05, 0.06, 1]) }), M4.trs(s * 0.11, 0.3, 0.15)); mb.add(new MB().lathe(sph(0.1, 0.05, 3), 6, { color: flat([0.26, 0.54, 0.2, 1]) }), M4.trs(s * 0.2, 0.05, -0.08, 0, 0, 0, 1, 1, 1.6)); } return mb; };
export class Critter {
  constructor(kind, x, y, z) { Object.assign(this, { kind2: kind, x, y, z, hx: x, hz: z, hy: y, t: Math.random() * 20, yaw: Math.random() * TAU, run: 0, vy: 0, air: false, col: [[1, 0.85, 0.3], [0.95, 0.5, 0.25], [0.7, 0.8, 1], [1, 1, 1]][Math.floor(Math.random() * 4)] }); }
  update(g, dt) {
    this.t += dt; const p = g.player, w = g.world, pd = Math.hypot(p.x - this.x, p.z - this.z), k = this.kind2;
    if (k === 'butterfly') {
      const a = this.t * 0.6, flee = pd < 2.2 ? 1 : 0; this.away = damp(this.away || 0, flee, 3, dt);
      const tx = this.hx + Math.sin(a) * 2.6 + Math.sin(a * 2.3) * 1.2, tz = this.hz + Math.cos(a * 0.8) * 2.6, nx = damp(this.x, tx, 1.5, dt), nz = damp(this.z, tz, 1.5, dt);
      this.yaw = Math.atan2(nx - this.x, nz - this.z); this.x = nx; this.z = nz; this.y = this.hy + 1.0 + Math.sin(this.t * 2.2) * 0.35 + this.away * 1.6;
    } else if (k === 'bug') {
      if (pd < 2.2 && this.run <= 0) { this.run = 0.9; this.yaw = Math.atan2(this.x - p.x, this.z - p.z) + (Math.random() - 0.5); }
      if (this.run > 0) { this.run -= dt; w.move(this, Math.sin(this.yaw) * 4 * dt, Math.cos(this.yaw) * 4 * dt, 0.15, { noDrop: true, noWater: true }); this.y = w.hAt(this.x, this.z); }
      else if (Math.sin(this.t * 0.7 + this.hx) > 0.92) { w.move(this, Math.sin(this.yaw) * 0.5 * dt, Math.cos(this.yaw) * 0.5 * dt, 0.15, { noDrop: true, noWater: true }); this.y = w.hAt(this.x, this.z); }
    } else if (k === 'frog') {
      if (!this.air && (pd < 3 || Math.sin(this.t * 0.31 + this.hx) > 0.985)) { this.air = true; this.vy = 5.5; this.yaw = pd < 3 ? Math.atan2(this.x - p.x, this.z - p.z) + (Math.random() - 0.5) * 0.8 : Math.random() * TAU; if (Math.random() < .5 && pd<12 && g.time>(w.nextCroak||0)) { g.sfx('croak'); w.nextCroak=g.time+1.42; } }
      if (this.air) {
        const nx = this.x + Math.sin(this.yaw) * 4 * dt, nz = this.z + Math.cos(this.yaw) * 4 * dt; if (!w.isWall(nx, nz) && w.hAt(nx, nz) < this.y + 0.6) { this.x = nx; this.z = nz; }
        this.vy -= 22 * dt; this.y += this.vy * dt; const gy = Math.max(w.hAt(this.x, this.z), w.waterAt(this.x, this.z) - 0.1);
        if (this.y <= gy && this.vy < 0) { this.y = gy; this.air = false; if (w.waterAt(this.x, this.z) > w.hAt(this.x, this.z)) { g.ripple(this.x, gy, this.z, 1.28, .53); if (pd < 12) g.sfx('paddle'); } }
      } else { const wy = w.waterAt(this.x, this.z) - 0.1; if (wy > w.hAt(this.x, this.z)) this.y = wy + Math.sin(this.t * 2) * 0.02; }
    } else { // luciérnaga
      this.x = this.hx + Math.sin(this.t * 0.4) * 1.8; this.z = this.hz + Math.cos(this.t * 0.33) * 1.8; this.y = this.hy + 1.2 + Math.sin(this.t * 0.9) * 0.5;
    }
  }
  draw(g) {
    const k = this.kind2, T = g.time;
    if (k === 'butterfly') {
      const m = kit(g, 'fly', flyMesh), t = this.t, tint = { tint: [...this.col, 1] };
      const glide = smooth(0.35, 0.85, Math.sin(t*2.7)) * (1-(this.away || 0));
      const f = 0.42 + Math.sin(t*24 + 1.65*Math.sin(t*3.1)) * (0.91 - 0.84*glide);
      const bank = 0.31*Math.sin(t*2.2);
      for (const sd of [-1,1]) g.r.draw(m, g.mats.plain,
        M4.trs(this.x, this.y - 0.028*Math.cos(t*24), this.z, this.yaw, -0.18, bank+sd*f, sd, 1, 1), tint);
    } else if (k === 'bug') {
      const dash = smooth(0, 0.18, this.run);
      g.r.draw(kit(g, 'ladybug', bugMesh), g.mats.plain,
        M4.trs(this.x, this.y + 0.021*dash*Math.abs(Math.sin(this.t*27)), this.z, this.yaw, 0,
          (0.025+0.12*dash)*Math.sin(this.t*27), 1.18));
    }
    else if (k === 'frog') { const s = this.air ? 1.2 : 1 + Math.sin(T * 3 + this.hx) * 0.06; g.r.draw(kit(g, 'frog', frogMesh), g.mats.plain, M4.trs(this.x, this.y, this.z, this.yaw, this.air ? -0.4 : 0, 0, 1.1, 1.1 * s, 1.1 * (this.air ? 1.3 : 1))); if (!this.air) g.shadow(this.x, this.z, 0.3, this.y); }
    else g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.mul(M4.trs(this.x, this.y, this.z, g.cam.yaw, PI / 2, 0, 0.3 + 0.1 * Math.sin(T * 4 + this.hx)), M4.ident()), { tint: [0.9, 1, 0.5, 0.5 + 0.4 * Math.sin(T * 2.3 + this.hz)] });
  }
}
// Reparte los bichos de paso por la zona.
export function populate(g) {
  const w = g.world, def = w.def, want = def.critters || (def.theme === 'forest' ? { butterfly: 7, bug: 7 } : { firefly: 10 });
  for (const kind in want) for (let n = 0, tries = 0; n < want[kind] && tries < 400; tries++) {
    const i = Math.floor(Math.random() * w.W), j = Math.floor(Math.random() * w.H), x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, k = j * w.W + i;
    if (w.wall[k] || w.vd[k]) continue; const wet = w.water[k];
    if (kind === 'frog') { if (wet) continue; let near = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (j + b) * w.W + i + a; if (w.water[q]) near = true; } if (!near) continue; } else if (wet && kind === 'bug') continue;
    g.spawn(new Critter(kind, x, wet ? w.waterAt(x, z) : w.hAt(x, z), z)); n++;
  }
}

// ================================================================ el camino: barreras, piñones, candado y vecinos que enseñan
RotLog.prototype.prompt = 'Mirar'; RotLog.prototype.interact = function (g) { g.story.hint(g, 'log'); };
Object.defineProperty(RotLog.prototype, 'canInteract', { get() { return !this.dead; } });

// ---------------------------------------------------------------- telaraña espesa: la hoja no la corta, el vendaval la arranca
const webMesh = () => {
  const mb = new MB(), W = 2.3, H = 2.9, c = [0.93, 0.95, 0.97, 1], d = [0.7, 0.74, 0.8, 1], P = (a, r) => [Math.cos(a) * r * W, 1.5 + Math.sin(a) * r * H * 0.5, 0];
  const strand = (A, B, w, ca, cb) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; for (const s of [1, -1]) mb.quad(s > 0 ? [[A[0] - nx, A[1] - ny, 0], [B[0] - nx, B[1] - ny, 0], [B[0] + nx, B[1] + ny, 0], [A[0] + nx, A[1] + ny, 0]] : [[A[0] + nx, A[1] + ny, 0], [B[0] + nx, B[1] + ny, 0], [B[0] - nx, B[1] - ny, 0], [A[0] - nx, A[1] - ny, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [ca, cb, cb, ca], [0, 0, s]); };
  const N = 12; for (let k = 0; k < N; k++) { const a = k / N * TAU; strand(P(a, 0.02), P(a, 1.08), 0.03, c, d); for (const r of [0.2, 0.36, 0.52, 0.68, 0.84, 1]) { const b = (k + 1) / N * TAU, A = P(a, r), B = P(b, r), M = [(A[0] + B[0]) / 2 * 0.93, 1.5 + ((A[1] + B[1]) / 2 - 1.5) * 0.93, 0]; strand(A, M, 0.022, c, c); strand(M, B, 0.022, c, c); } }
  for (const [x, y, s] of [[-0.9, 2.1, 0.16], [0.7, 1.0, 0.13], [0.2, 2.3, 0.1], [-0.4, 0.8, 0.12]]) mb.add(new MB().lathe(sph(s, s * 1.3, 4), 6, { color: lit([0.86, 0.88, 0.9, 1], 0.2) }), M4.trs(x, y, 0));
  return mb;
};
export class Web {
  constructor(s, g, id, turned) {
    Object.assign(this, { x: s.x + (turned ? 0 : 1), y: s.y, z: s.z + (turned ? 1 : 0), id, r: 1.3, shake: 0, turned, prompt: 'Mirar' });
    if (g.save.flags['web_' + id]) { this.dead = true; return; }
    this.solids = [-1.3, 0, 1.3].map((o) => ({ x: this.x + (turned ? 0 : o), z: this.z + (turned ? o : 0), r: 0.85, ent: this })); g.world.solids.push(...this.solids);
  }
  get canInteract() { return !this.dead; }
  interact(g) { g.story.hint(g, 'web'); }
  onHit(g) { this.shake = 1; g.sfx('bonk'); return false; }
  onGust(g, yaw, d) {
    if (this.dead || d > 5.5) return; this.dead = true; g.save.flags['web_' + this.id] = 1; for (const s of this.solids) s.off = true; g.sfx('gust'); g.sfx('shine'); g.cam.shake = Math.max(g.cam.shake, 0.25);
    for (let k = 0; k < 34; k++) { const a = yaw + (Math.random() - 0.5) * 1.2, sp = 5 + Math.random() * 9; g.fx.add('soft', { x: this.x + (Math.random() - 0.5) * (this.turned ? 0.3 : 3.6), y: this.y + 0.3 + Math.random() * 2.6, z: this.z + (Math.random() - 0.5) * (this.turned ? 3.6 : 0.3), vx: Math.sin(a) * sp, vy: 1 + Math.random() * 2, vz: Math.cos(a) * sp, drag: 2.4, size: 0.12 + Math.random() * 0.16, life: 0.9, r: 1, g: 1, b: 1, a: 0.8 }); }
    g.ring(this.x, this.y + 0.1, this.z, 5, [1, 1, 1]); g.event('web', this); g.saveGame();
  }
  update(g, dt) { this.shake = damp(this.shake, 0, 4, dt); }
  draw(g) { const T = g.time, sw = Math.sin(T * 1.3) * 0.03 + Math.sin(T * 38) * 0.05 * this.shake; g.r.draw(kit(g, 'web', webMesh), g.mats.plain, M4.trs(this.x, this.y, this.z, this.turned ? PI / 2 : 0, sw, 0, 1, 1, 1)); }
}

// ---------------------------------------------------------------- piñón dorado: lo que colecciona Doña Brillos
export const PINES = 24;
export const gifts = [[4,'scarf1'],[8,'heart1'],[12,'scarf2'],[16,'heart2'],[PINES,'cap']];
export class Pine {
  constructor(s, g, id, up = 0.75) { Object.assign(this, { x: s.x, y: s.y + up, z: s.z, id, t: Math.random() * 9 }); if (g.save.flags['pin_' + id]) this.dead = true; }
  update(g, dt) {
    this.t += dt; const p = g.player, f = g.save.flags;
    if (Math.random() < dt * 2.5) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 0.5, y: this.y + (Math.random() - 0.3) * 0.5, z: this.z + (Math.random() - 0.5) * 0.5, vy: 0.5, size: 0.1 + Math.random() * 0.08, life: 0.7, r: 1, g: 0.86, b: 0.4, fadeIn: 0.2 });
    if (p.busy || Math.hypot(p.x - this.x, p.z - this.z) > 0.95 || Math.abs(p.y + 0.6 - this.y) > 1.3) return;
    this.dead = true; f['pin_' + this.id] = 1; f.pines = (f.pines || 0) + 1; g.sfx(gifts.some(([n])=>n===f.pines)?'nestFull':'pine');
    g.ui.collect(g,this,'pine'); g.input.rumble(0.3, 80);
    g.fx.burst('spark', this.x, this.y, this.z, 18, { speed: 3.5, up: 3, col: [[1, 0.86, 0.4], [1, 1, 0.85]], size: 0.22, life: 0.6, grav: 4 }); g.ring(this.x, p.y + 0.06, this.z, 3, [1, 0.85, 0.4]); g.saveGame();
  }
  draw(g) { const t = this.t; drawPine(g, M4.trs(this.x, this.y + Math.sin(t * 2.2) * 0.12, this.z, g.cam.yaw+PI+.61*Math.sin(t*1.49), Math.sin(t * 1.3) * .18, .16, 1.22)); g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, g.world.hAt(this.x, this.z) + 0.06, this.z, t, 0, 0, 0.75 + Math.sin(t * 3) * 0.06), { tint: [1, 0.85, 0.4, 0.5] }); g.shadow(this.x, this.z, 0.4); }
}

// ---------------------------------------------------------------- candado de resina y su llave
export class Lock {
  constructor(s, g, n) {
    Object.assign(this, { x: s.x + 1, y: s.y, z: s.z, n, r: 1.2, prompt: 'Abrir' });
    this.flag = g.world.def.id + '_g' + n;
    this.dead = !!g.save.flags[this.flag];
  }
  get canInteract() { return !this.dead; }
  interact(g) { g.story.lock(g, this); }
  update(g) { if (g.save.flags[this.flag]) this.dead = true; }
  draw() {} // La bocallave forma parte del batiente.
}
// ---------------------------------------------------------------- emblemas de lo aprendido
const ballIcon = () => new MB().lathe(sph(0.3, 0.3, 6), 10, { color: (x, y, z, t, a, nx, ny) => { const b = Math.floor((y + 0.3) * 9) % 2 ? 0.78 : 1, s = 0.7 + 0.35 * ny; return [0.56 * b * s, 0.52 * b * s, 0.7 * b * s, 1]; } });
const gustIcon = () => { const mb = new MB(); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, c = k % 2 ? [1, 0.62, 0.2, 1] : [1, 0.86, 0.4, 1], P = (r, o) => [Math.cos(a + o) * r, Math.sin(a + o) * r, 0]; for (const s of [1, -1]) mb.quad(s > 0 ? [P(0.02, 0), P(0.38, 0), P(0.3, 0.75), P(0.02, 0.4)] : [P(0.02, 0.4), P(0.3, 0.75), P(0.38, 0), P(0.02, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, c, c, c], [0, 0, s]); } mb.add(new MB().lathe(sph(0.06, 0.06, 3), 6, { color: flat([0.4, 0.26, 0.14, 1]) })); return mb; };
const crownMesh = () => { const mb = new MB(), w = [1, 1, 0.97, 1]; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, up = 0.32 + (k % 2) * 0.12, e = [Math.cos(a) * 0.5, up, Math.sin(a) * 0.5]; tube(mb, [[0, 0, 0], [e[0] * 0.5, e[1] * 0.75, e[2] * 0.5], e], 0.011, 3, { color: () => w }); mb.add(new MB().lathe(sph(0.045, 0.045, 3), 5, { color: lit([1, 1, 0.98, 1], 0.2) }), M4.trs(e[0], e[1], e[2])); } return mb; };
export const ICONS = {
  ball: (g, m) => g.r.draw(kit(g, 'icoBall', ballIcon), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, g.time * 2, 0, 0.3, 1.1))),
  gust: (g, m) => g.r.draw(kit(g, 'icoGust', gustIcon), g.mats.plain, M4.mul(m, M4.trs(0, 0, 0, 0, 0, -g.time * 7, 1.15))),
  glide: (g, m) => g.r.draw(kit(g, 'vilCrown', crownMesh), g.mats.plain, M4.mul(m, M4.trs(0, -0.2, 0, g.time * 2.4, 0, 0, 0.9))),
  key: (g,m)=>drawKey(g,m),
  pine: (g,m)=>drawPine(g,m),
};

function hail(g, n, flag) {
  const p = g.player; if (n.hailed || g.save.flags[flag] || window.__noHail) return;
  if (!p.busy && p.onGround && !p.swim && p.state === 'idle' && !g.cam.cine && !g.ui.dialog && Math.hypot(p.x - n.x, p.z - n.z) < 5.2 && Math.abs(p.y - n.y) < 1.6) { n.hailed = true; g.sfx('shine'); g.story.talk(g, n); }
}

// ---------------------------------------------------------------- Tío Ovillo: cochinilla vieja, de boina y bigote
export class Ovillo extends Npc {
  constructor(s, g) { super(s, g, 'ovillo'); this.r = 1.05; this.hy = 1.5; this.headF = 0.5; }
  update(g, dt) { super.update(g, dt); hail(g, this, 'ball'); }
  draw(g) {
    drawNeighbor(g,this);
    if (!g.save.flags.ball && !this.talkT) teachMark(g, this, 'ball', 1.34);
  }
}
// ---------------------------------------------------------------- Vilano: semilla de diente de león que no acaba de irse
export class Vilano extends Npc {
  constructor(s, g) {
    super(s, g, 'vilano'); this.r = 0.8; this.hy = 2.1; this.headF = 0; this.spin = 0; this.flying = false; this.flyT = 0;
    if (g.save.flags.vilanoFlew && !g.epilogue) {
      this.dead = true;
      const sol = g.world.solids.find((q) => q.ent === this); if (sol) sol.off = true;
    }
  }
  onGust(g, yaw, d) {
    if (this.flying || g.save.flags.vilanoFlew || d >= 6.5) return;
    recordBestiary(g, 'vilano', false);
    if (g.story.vilanoFly) g.story.vilanoFly(g, this);
    else {
      this.flying = true; this.canInteract = false; g.save.flags.vilanoFlew = 1;
      const sol = g.world.solids.find((q) => q.ent === this); if (sol) sol.off = true;
      g.sfx('gust'); g.sfx('shine');
    }
  }
  update(g, dt) {
    if (this.flying) {
      this.flyT = (this.flyT || 0) + dt; this.canInteract = false;
      const sol = g.world.solids.find((q) => q.ent === this); if (sol) sol.off = true;
      const a = this.flyT * 2.8, rad = 0.7 + this.flyT * 0.45;
      this.x += Math.cos(a) * rad * dt * 2.2; this.z += Math.sin(a) * rad * dt * 2.2;
      this.y += (2.4 + this.flyT * 0.7) * dt; this.yaw += dt * 4.5; this.spin += dt * 9;
      if (Math.random() < dt * 16) g.fx.add('spark', { x: this.x + (Math.random() - 0.5) * 0.6, y: this.y + 1.4, z: this.z + (Math.random() - 0.5) * 0.6, vy: 0.6, size: 0.14, life: 0.9, r: 1, g: 0.98, b: 0.85, fadeIn: 0.15 });
      if (this.flyT > 12) this.dead = true;
      return;
    }
    super.update(g, dt); hail(g, this, 'glide');
  }
  draw(g) {
    drawNeighbor(g,this);
    if (!g.save.flags.glide && !this.talkT && !this.flying) teachMark(g, this, 'glide', 3.4);
  }
}
// ---------------------------------------------------------------- Doña Brillos: la urraca que colecciona lo que brilla
const urNest = () => { const mb = new MB(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, b = a + 2.2; tube(mb, [[Math.cos(a) * 0.75, 0.08 + (k % 3) * 0.07, Math.sin(a) * 0.75], [Math.cos((a + b) / 2) * 0.9, 0.2, Math.sin((a + b) / 2) * 0.9], [Math.cos(b) * 0.75, 0.1 + (k % 2) * 0.08, Math.sin(b) * 0.75]], 0.045, 4, { color: (t, nx, ny) => [0.4 + 0.1 * ny, 0.28 + 0.08 * ny, 0.16, 1] }); } for (const [x, z, s, c] of [[0.5, 0.45, 0.1, [1, 0.82, 0.3, 1]], [-0.55, 0.3, 0.08, [0.75, 0.9, 1, 1]], [0.2, 0.7, 0.07, [1, 0.6, 0.5, 1]], [-0.3, 0.62, 0.09, [1, 0.9, 0.5, 1]]]) mb.add(new MB().lathe(sph(s, s, 3), 6, { color: lit(c, 0.3) }), M4.trs(x, 0.22, z)); return mb; };
export class Urraca extends Npc {
  constructor(s, g) { super(s, g, 'urraca'); this.r = 1.0; this.hy = 1.75; this.headF = 0.4; }
  draw(g) {
    const T = g.time, m = g.mats.plain, e = this.emote || (this.listening?'peck':null), et = this.listening||this.emoteT, talk = this.talkT; let hop = 0, lean = 0, tilt = Math.sin(T * 0.8) * 0.08, nod = talk * Math.sin(T * 14) * 0.08;
    if (e === 'tilt') tilt = 0.5 * smooth(0, 0.25, et); else if (e === 'peck') lean = Math.abs(Math.sin(clamp(et / 0.9, 0, 1) * PI * 2)) * 0.55; else if (e === 'flap') hop = Math.abs(Math.sin(et * 9)) * 0.35 * Math.exp(-et * 1.6); else if (e === 'no') tilt = Math.sin(et * 12) * 0.3 * Math.exp(-et * 1.5); else if (e === 'lean') lean = 0.22 * smooth(0, 0.3, et);
    if(!e&&talk<.05){
      const inspect=smooth(0,.41,T%6)*(1-smooth(1.7,2.07,T%6));
      lean+=.52*inspect;tilt+=.281*inspect;
      g.r.draw(g.G.drop.dew,g.mats.gold,M4.trs(this.x+.66*Math.sin(this.yaw),this.y+.36,this.z+.66*Math.cos(this.yaw),T,.39,0,1.14));
    }
    g.r.draw(kit(g, 'urNest', urNest), m, M4.trs(this.x, this.y, this.z, 0.4, 0, 0, 1.25));
    const L = this.life || (this.life = new BirdLife()); L.step(g.dt || 0.016, talk ? 0.3 : 1);
    const flap = e === 'flap' ? Math.exp(-et * 1.3) : 0;
    drawBird(g, 'magpie', M4.trs(this.x, this.y + 0.22 + hop, this.z, this.yaw, lean * 0.8, 0, 0.92), { fly: flap * 0.85, flap: et * 16, amp: 0.8, look: talk ? 0 : L.look, tilt: tilt + (talk ? 0 : L.tilt), nod: nod - lean * 0.5, blink: L.lid, beak: diction(g.ui.dialog,this).open, tail: flap, tailUp: L.tailUp + (e === 'peck' ? lean * 0.6 : 0) });
    g.shadow(this.x, this.z, 1.4);
    if (!g.save.flags.metUrraca && !this.talkT) teachMark(g, this, 'pine', 2.24);
  }
}

// ---------------------------------------------------------------- Tocón del Reto de los Anillos
const trialBarkMesh = () => new MB().lathe([[1.32, -0.2], [1.15, 0.2], [1.02, 0.65], [0.98, 1.02]], 10, {
  uRep: 4, vRep: 0.6,
  warp: (x, y, z, t, a) => { const k = 1 + 0.22 * Math.pow(Math.max(0, 1 - y / 0.7), 2) * (0.5 + 0.5 * Math.sin(a * 5)); return [x * k, y, z * k]; },
  color: (x, y) => shade(clamp(0.18 + y * 0.55, 0.1, 0.8)),
});
const trialTopMesh = () => new MB().disc(0.98, 1.02, 10, { color: (x, z) => shade(0.64 - 0.18 * Math.hypot(x, z)) });
export class TrialStump {
  constructor(s, g) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, r: 1.25, prompt: 'Reto', g, t: 0 });
    g.world.solids.push({ x: s.x, z: s.z, r: 0.95, ent: this });
  }
  get canInteract() { return !(this.g && this.g.trial); }
  interact(g) { if (g.trial) return; if (g.story.trial) g.story.trial(g, this); }
  update(g, dt) {
    this.t += dt;
    if (Math.random() < dt * 4) {
      const a = Math.random() * TAU, q = 0.2 + Math.random() * 0.8;
      g.fx.add('spark', { x: this.x + Math.cos(a) * q, y: this.y + 1.08, z: this.z + Math.sin(a) * q, vy: 0.75 + Math.random() * 0.5, size: 0.13, life: 1.1, r: 1, g: 0.82, b: 0.34, fadeIn: 0.25 });
    }
  }
  draw(g) {
    const T = g.time, M = M4.trs(this.x, this.y, this.z);
    g.r.draw(kit(g, 'trialBark', trialBarkMesh), g.mats.bark, M);
    g.r.draw(kit(g, 'trialTop', trialTopMesh), g.mats.rings, M);
    const k = 0.75 + 0.25 * Math.sin(T * 2.4);
    for (const [q, y, sp, a] of [[1.02, 1.06, 0.7, 0.65], [0.64, 1.08, -1.1, 0.55], [0.34, 1.1, 1.5, 0.5]]) {
      g.r.draw(g.G.quadXZ, g.mats.ringFx, M4.trs(this.x, this.y + y, this.z, T * sp, 0, 0, q), { tint: [1, 0.82, 0.34, a * k] });
    }
    g.r.draw(g.G.quadXZ, g.mats.glowAdd, M4.trs(this.x, this.y + 1.12, this.z, 0, 0, 0, 1.2 + Math.sin(T * 2) * 0.08), { tint: [1, 0.78, 0.3, 0.26 * k] });
    g.shadow(this.x, this.z, 1.3);
  }
}

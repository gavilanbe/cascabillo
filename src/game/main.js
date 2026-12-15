import { homecoming } from './homecoming.js';
import { gesture } from './gesture.js';
import { sunlight } from './pigments.js';
import { titleCamera, ledge } from './frontispiece.js';
import { waterFrame, waterSound, currents, splashDraw } from './pools.js';
import {thresholds} from './threshold.js';
import {cross} from './passage.js';
import {openBook, bookStep, paperFrame} from './folio.js';
import {enterTrail, trailStep, trailDraw} from './trails.js';
import {preferences, optionsStep, optionsDraw} from './options.js';
import { lightZone, traces } from './habitats.js';
import { weatherDraw, weatherEffects } from './landmarks.js';
import { flourishes, accent } from './flourishes.js';
import { company, trace } from './company.js';
import { mood } from './acting.js';
import { practice, lessonOrder, lessons } from './lessons.js';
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
import { BOOT, signature, settleLeaf, rustle } from './studio.js';
import { UI } from './ui.js';
import { Story, tween, fit } from './story.js';
import { SONGS, JINGLES, makeSfx } from './music.js';
import { Tuft, Bramble, Pickup, Chest, Npc, Husk, Lore, LeafPickup, Bell, Gate, Samara, Jay, Pillar, CimaPortal, RingGate, MusicalChime, TalismanPickup } from './entities.js';
import { Weevil, Wasp, Gall, Boss } from './enemies.js';
import { SapGall, Burrower, Centipede, StagBoss } from './enemies2.js';
import { spawnExtra } from './zones2.js';
import { populate, TrialStump } from './things.js';
import { hasTal, toggleTal, TALISMANS, BESTIARY, recordBestiary } from './talismans.js';

const PI = Math.PI, SAVE_KEY = 'cascabillo.save.v1', SLOT_KEY = 'cascabillo.slot.';
const newSave = (hard = false) => (hard
  ? { hp: 4, maxHp: 4, dew: 0, flags: { prog2: 1, hard: 1 }, zone: 'claro', spawn: 'start' }
  : { hp: 6, maxHp: 6, dew: 0, flags: { prog2: 1 }, zone: 'claro', spawn: 'start' });

class Cam {
  constructor() { this.yaw = PI; this.pitch = 0.42; this.dist = 6.4; this.d = 6.4; this.eye = [0, 5, 0]; this.target = [0, 0, 0]; this.shake = 0; this.cine = null; this.manual = 0; this.rec = null; this.fov = 0.9; this.ty = 0; this.kx = 0; this.kz = 0; this.fovK = 0; this.lx = 0; this.lz = 0; }
  punch(dx, dz, a) { this.kx += dx * a; this.kz += dz * a; this.fovK -= a * 0.07; }
  recenter(yaw) { this.rec = yaw; }
  snap(p, zc) { this.pineView=0; this.space=0; this.chase=0; this.dive=0; this.notice=0; this.lx = this.lz = 0; this.ty = p.y + 0.95; this.target = [p.x, this.ty, p.z]; this.d = this.dist = zc.dist; this.pitch = zc.pitch; }
  update(g, dt, aspect) {
    const p = g.player, w = g.world, zc = w.def.cam;
    if (this.cine) {
      this.eye = this.cine.e.slice(); this.target = this.cine.t.slice();
      if(g.conv&&this.cine.portrait&&!g.opts.still){
        // El cambio de plano coincide con la frase. Acercamiento óptico muy
        // lento, con el eje sobre la mirada y sin invertir los interlocutores.
        const u=smooth(.03,2.13,g.ui.dialog?.t||0), two=this.cine.portrait==='two';
        const approach=u*(two?.046:.059);
        this.eye=this.eye.map((v,i)=>lerp(v,this.target[i],approach));
        this.target[1]+=.032*u;
      }
    }
    else {
      const inp = g.input;
      if (inp.cam && !g.passage) { this.yaw -= inp.cam * 2.3 * dt; this.manual = 1.2; this.rec = null; }
      this.manual = Math.max(0, this.manual - dt);
      const steady=g.opts.still, rolling = p.state === 'ball' && !p.revOn;
      if (this.rec !== null) { this.yaw = angDamp(this.yaw, this.rec, 10, dt); if (Math.abs(angDiff(this.yaw, this.rec)) < 0.03) this.rec = null; }
      else if (p.lock) { const ly = Math.atan2(p.lock.x - p.x, p.lock.z - p.z); this.yaw = angDamp(this.yaw, ly, 3.2, dt); }
      else if (!this.manual && p.speed > 1.5 && (p.state === 'idle' || rolling)) { const dd = angDiff(this.yaw, p.yaw); if (Math.abs(dd) < 2.3) this.yaw += dd * (1 - Math.exp(-(steady?.16:rolling ? 2.55 : 0.75) * dt)); }
      // mira un poco por delante de la bellota: se ve a dónde va, no sólo dónde está
      const la = !p.lock && !p.frozen ? (rolling ? clamp(p.speed / 12, 0, 1) * 2.3 : p.state === 'idle' ? clamp(p.speed / 5.5, 0, 1) * 1.5 : 0) : 0; this.lx = damp(this.lx, Math.sin(p.yaw) * la, rolling ? 3.5 : 2.2, dt); this.lz = damp(this.lz, Math.cos(p.yaw) * la, rolling ? 3.5 : 2.2, dt);
      let tx = p.x + this.lx, tz = p.z + this.lz, extra = 0, ty = p.y + 0.95;
      if (p.lock) { const k = p.lock.boss?.355:.29; tx = lerp(p.x, p.lock.x, k); tz = lerp(p.z, p.lock.z, k); extra = clamp(Math.hypot(p.lock.x - p.x, p.lock.z - p.z) * 0.22, 0, 2.5) + (p.lock.boss ? 1.5 : 0); ty = lerp(ty, p.lock.y + 1, 0.2); }
      const rest=steady?0:p.acting?.near||0;
      // Medimos el espacio que hay a ambos lados, también en la boca de un paso.
      const free=!steady&&!p.frozen&&!p.lock&&!this.manual&&!g.passage&&!g.ui.dialog;
      const front=Math.sin(this.yaw),along=Math.cos(this.yaw);
      let openness=0;
      if(free){
        for(const z of [-1.25,2.1])for(const x of [-3.6,3.6]){
          const X=p.x+along*x+front*z,Z=p.z-front*x+along*z;
          if(!w.isWall(X,Z)&&w.hAt(X,Z)<p.y+1)openness+=.25;
        }
      }
      this.space=damp(this.space||0,free?(openness-.58)*1.8:0,2.05,dt);
      // Mirar por encima de un hombro deja ver el destino de la piña y
      // las dos manos. No giramos el eje de movimiento ni la cámara manual.
      let over=0;
      if(free&&p.state==='idle'&&p.onGround&&!p.swim){
        for(const e of g.ents)if(e.kind==='block'&&Math.abs(e.y-p.y)<.64){
          const x=e.x-p.x,z=e.z-p.z,d=Math.hypot(x,z);
          over=Math.max(over,(1-smooth(2.6,5.1,d))*smooth(.43,.88,(front*x+along*z)/(d||1)));
        }
      }
      this.pineView=damp(this.pineView||0,over,over?5:3.7,dt);
      const overArm=this.pineView*(1-rest);
      tx=lerp(tx,p.x+front*1.46,overArm);tz=lerp(tz,p.z+along*1.46,overArm);
      extra-=1.17*overArm;ty-=.33*overArm;
      const airborne=free&&!p.onGround&&!p.swim&&p.state==='idle'&&!p.glide;
      this.dive=damp(this.dive||0,airborne?smooth(5,-3,p.vy):0,8,dt);
      if(airborne||this.dive>.03){
        const aheadX=clamp(p.vx*.48,-2.61,2.61),aheadZ=clamp(p.vz*.48,-2.61,2.61);
        const here=Math.max(w.hAt(p.x+aheadX,p.z+aheadZ),w.waterAt(p.x+aheadX,p.z+aheadZ));
        ty-=this.dive*clamp(p.y-here,0,3.1)*.31;
        tx+=aheadX*.36*this.dive;tz+=aheadZ*.36*this.dive;
      }
      const curious=p.gesture?.curious||0;
      this.notice=damp(this.notice||0,free?curious:0,4.1,dt);
      extra+=.53*this.space*(1-rest)+.56*this.dive-.38*this.notice;
      ty+=.12*this.space*(1-rest)-.16*this.notice;
      const boss=p.lock?.boss?p.lock:g.ents.find(e=>e.boss&&!e.dead&&!['sleep','dying'].includes(e.st)&&Math.hypot(e.x-p.x,e.z-p.z)<15);
      this.duel=damp(this.duel||0,boss?1:0,3.8,dt);
      // Mirar hacia la salida de la curva y al pie del salto.
      if(!p.lock&&!p.frozen&&(rolling||p.glide)){
        const lead=rolling?.098:.34;
        tx+=clamp(p.vx*lead,-1.7,1.7); tz+=clamp(p.vz*lead,-1.7,1.7);
        if(p.glide)ty-=clamp(p.y-w.hAt(tx,tz),0,3)*.18;
      }
      if(boss&&!p.lock&&!this.manual){
        const k=.195*this.duel;
        tx=lerp(tx,boss.x,k);tz=lerp(tz,boss.z,k);
      }
      extra+=this.duel*(p.lock?.boss?.73:1.75);
      ty+=this.duel*.34;
      if(aspect<1.38)extra+=Math.min(2,(1.38-aspect)*3.1);
      ty-=rest*.33;
      this.ty = damp(this.ty, ty, 7, dt);
      this.target[0] = damp(this.target[0], tx, 14, dt); this.target[1] = this.ty; this.target[2] = damp(this.target[2], tz, 14, dt);
      const lift=steady||p.frozen?0:(p.upwind||0);
      extra+=lift*1.16;
      const glide=(p.glide||lift>.035)&&!p.swim, detail=p.lock&&!p.lock.boss?.64:0;
      this.dist = damp(this.dist, lerp(zc.dist,3.06,rest) + extra + (rolling?.69:glide?.85:0)-detail, 3, dt);
      this.pitch = damp(this.pitch, lerp(zc.pitch-.119*this.space+.12*this.dive+.03*this.notice,.148,rest) - lift*.204 + (glide?.168:rolling?-.048:p.lock?-.026:0)+this.duel*.135, 3, dt);
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz * 0.28, rz = fx * 0.28;
      // Pasar bajo el tronco hueco con la cámara a la altura de los ojos.
      // El borde lejano se mide desde la cámara para no salir antes de tiempo.
      let passage = 0;
      for (const a of w.tunnels) {
        const along = (p.x-a.x)*a.sd + (p.z-a.z)*a.cd;
        const across = (p.x-a.x)*a.cd - (p.z-a.z)*a.sd;
        const dir = fx*a.sd + fz*a.cd;
        const far = along - dir*this.dist;
        const end = Math.max(0, Math.min(along,far), -Math.max(along,far)) - a.len*.5;
        const k = (1-smooth(0,3.8,end)) * (1-smooth(a.rad*.48,a.rad,Math.abs(across)))
          * (1-smooth(.6,2.4,Math.abs(p.y-a.y))) * smooth(.65,.94,Math.abs(dir));
        passage = Math.max(passage,k);
      }
      // Con la piña a la espalda, abrir una diagonal sobre las dos trayectorias
      // en cuanto la carrera cruza la cresta. Se mantiene el eje de los mandos.
      const cone=g.trail?.avalanche;
      const chase=w.def.id==='hondonada'&&!g.race&&g.save.flags.ball&&!g.trail?.done&&
        !g.save.flags.hondonada_g1&&fz>.5&&
        Math.abs(p.x-14)<4.4&&!this.manual&&!p.lock&&!p.frozen?
          smooth(74,81,p.z)*(1-smooth(96,102,p.z))*(cone?.broke?0:1):0;
      this.chase=damp(this.chase||0,chase,4.76,dt);
      const shoulder=this.chase*(steady?.52:1);
      const pitch = lerp(this.pitch,.045,passage)+.371*shoulder+.336*overArm;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      // La visibilidad se mide desde Cascabillo. El punto al que mira al
      // correr puede estar dentro de una pared o encima de un tocón.
      const ax = p.x, ay = p.y + 0.94, az = p.z;
      const offset=shoulder*2.39+overArm*3.23;
      const ex = this.target[0] - fx * cp * this.dist - ax+fz*offset;
      const ey = this.target[1] + sp * this.dist - ay+shoulder*2.54;
      const ez = this.target[2] - fz * cp * this.dist - az-fx*offset;
      let want = this.dist;
      for (let k = 1; k <= 24; k++) {
        const f = k / 24, x = ax + ex*f, y = ay + ey*f, z = az + ez*f;
        let hit = w.hAt(x, z) > y - 0.35 || w.hAt(x + rx, z + rz) > y - 0.35 || w.hAt(x - rx, z - rz) > y - 0.35;
        if (!hit && !boss) for (const so of w.solids) {
          if (so.off || (!so.cottage&&so.r <= 1.2) || y > (so.camTop ?? 14) + 0.14 + (so.cottage?w.waterOff:0)) continue;
          if (Math.hypot(so.x-x, so.z-z) < (so.camR || so.r) + 0.26) { hit = true; break; }
        }
        if (hit) { want = Math.max(1.6, this.dist * (k-1)/24); break; }
      }
      this.d = Math.min(want+.25,damp(this.d, want, want < this.d ? 22 : 3, dt));
      const f = this.d / this.dist, near = 1 - smooth(2.1, 4.9, this.d);
      this.eye = [ax+ex*f, ay+ey*f+near*(1.59+this.duel*.744), az+ez*f];
      // Reencuadre óptico en pasillos. Conservar el objetivo amortiguado para el siguiente fotograma.
      this.focus = [lerp(this.target[0],ax,near), lerp(this.target[1],ay-.072,near), lerp(this.target[2],az,near)];
      // Si un decorado empuja la cámara, conservar ambas caras en el encuadre.
      const n=g.near;
      const toward=n?.talkT!==undefined&&!p.lock&&!this.manual?smooth(.13,1.25,fx*(n.x-p.x)+fz*(n.z-p.z)):0;
      this.pair=damp(this.pair||0,toward*near,8,dt);
      this.focus[1]+=.46*this.pair;
      this.focus[2]-=shoulder*1.35;
    }
    let focus = this.cine ? this.target : this.focus;
    const vista=g.passage?.vista;
    if(vista&&!this.cine){
      this.eye=this.eye.map((x,i)=>lerp(x,vista.eye[i],vista.weight));
      focus=focus.map((x,i)=>lerp(x,vista.target[i],vista.weight));
    }
    if(g.opts.still)this.kx=this.kz=this.fovK=this.shake=0;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const s = this.shake * this.shake * 2.2, e = [this.eye[0] + (Math.random() - 0.5) * s, this.eye[1] + (Math.random() - 0.5) * s, this.eye[2] + (Math.random() - 0.5) * s];
    this.kx = damp(this.kx, 0, 9, dt); this.kz = damp(this.kz, 0, 9, dt); this.fovK = damp(this.fovK, 0, 7, dt); e[0] += this.kx; e[2] += this.kz;
    this.view = M4.lookAt(e, [focus[0] + this.kx * 0.7, focus[1], focus[2] + this.kz * 0.7]); this.proj = M4.persp((this.cine?.fov??this.fov) + this.fovK + (this.cine?0:.19*(1-smooth(2,4.2,this.d))), aspect, 0.15, 700); this.eyeS = e;
  }
}

export class Game {
  constructor() {
    const cv = document.getElementById('gl'), uc = document.getElementById('ui');
    this.r = new Renderer(cv); this.input = new Input(); this.audio = new Audio(); this.ui = new UI(uc);preferences(this);
    this.T = makeTextures(this.r); this.mats = makeMaterials(this.T); this.G = makeModels(this.r);
    for (const name of ['bark','woodWall','woodTop','mossFloor','root']) {
      this.mats['hollow_' + name] = {...this.mats[name], hollow:true};
    }
    this.fx = new Fx(this.r, this.mats); this.sfxTable = makeSfx(this.audio); this.story = new Story();
    this.cam = new Cam(); this.player = new Player(this); this.ents = []; this.rings = []; this.co = []; this.race = null; this.trial = null;
    this.ENT = { Pillar, CimaPortal, RingGate, MusicalChime, TalismanPickup, SapGall, Burrower, Centipede, StagBoss, TrialStump };
    this.time = 0; this.dt = 0; this.rawDt = 0; this.stop = 0; this.timeScale = 1; this.slowS = 1; this.slowT = 0; this.samaraOut = false; this.near = null; this.state = 'title'; this.epilogue = false;
    this.q = new URLSearchParams(location.search);
    this.slots = [null, null, null]; this.slot = null; this.stored = null;
    try { for (let k = 0; k < 3; k++) this.slots[k] = JSON.parse(localStorage.getItem(SLOT_KEY + (k + 1)) || 'null');
      const old = localStorage.getItem(SAVE_KEY); if (old && !this.slots[0]) { this.slots[0] = JSON.parse(old); localStorage.setItem(SLOT_KEY + 1, old); } if (old) localStorage.removeItem(SAVE_KEY);   // la partida de antes pasa a la primera ranura
    } catch { /* sin almacenamiento */ }
    this.save = newSave();
    const fit = () => { this.r.resize(innerWidth, innerHeight, 720); if (this.r.iw && this.r.ih) this.ui.resize(this.r.iw, this.r.ih); }; addEventListener('resize', fit); fit();
    const unlock = () => this.audio.unlock();
    addEventListener('keydown', unlock);
    addEventListener('pointerdown', () => {
      // La primera pulsación sobre el papel sólo da paso al audio.
      if(!this.audio.ctx && this.state==='title' && this.ui.titleT<BOOT)this.input.anyKey=false;
      unlock();
    });
    if (this.q.get('zone')) this.debugStart(); else this.toTitle();
    this.last = performance.now(); const loop = (t) => { this.frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  // ------------------------------------------------------------ utilidades de juego
  sfx(n) { const f = this.sfxTable[n]; if (f && this.audio.ctx) f(); }
  run(gen) { this.co.push({ it: gen, wait: 0, cond: null }); }
  spawn(e) { this.ents.push(e); return e; }
  hitstop(t) { this.stop = Math.max(this.stop, t); }
  ripple(x,y,z,size,power=.68,crown=0) {
    const pool=this.world.pool;
    if(!pool||Math.abs(this.world.waterAt(x,z)-y)>.23)return;
    const drift=x<pool.end?pool.speed:0;
    this.rings.push({x,z,size,power,drift,crown,water:true,t:0,d:(.32+.215*size)*(pool.rate<.3?1.38:1)});
  }
  ring(x, y, z, size, col) { this.rings.push({ x, y, z, size, col, t: 0, d: 0.55 }); }
  shadow(x, z, r, y) { const w = this.world; if (y === undefined || y === null) y = Math.max(w.hAt(x, z), w.waterAt(x, z)); if (y > 60) return; this.r.draw(this.G.quadXZ, this.mats.shadow, M4.trs(x, y + 0.05, z, 0, 0, 0, r)); }
  loot(x, y, z, o) { for (let k = 0; k < (o.dew || 0); k++) this.spawn(new Pickup(x, y, z, 'dew')); for (let k = 0; k < (o.heart || 0); k++) this.spawn(new Pickup(x, y, z, 'heart')); }
  event(name, ent) { this.story.event(this, name, ent); }
  recordBestiary(id, killed = false) { recordBestiary(this, id, killed); }
  findTarget() {
    const p = this.player, c = this.cam, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let best = null, bs = 1e9;
    for (const e of this.ents) {
      if (e.dead || e.peace || e.flee || !(e.enemy || e.lockable) || e.st === 'sleep') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > 14 || d < 0.01) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < 0.1) continue; const sc = d * (2 - dot); if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  }
  slash(p, a, combo) {
    const yaw = p.yaw; let n = 0;
    this.grassWave=[p.x,p.y+.13,p.z,.001];
    for (const e of this.ents) {
      if (!e.hittable || e.dead) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
      if (d > a.range + e.r * 0.8) continue;
      if (d > 0.7 && Math.abs(angDiff(yaw, Math.atan2(dx, dz))) > a.arc) continue;
      if (Math.abs(e.y + (e.hitY || 0.5) - (p.y + 0.6)) > 1.7) continue;
      if (e.onHit(this, a.dmg + (this.save.flags.sharp ? 1 : 0), p.x, p.z, a.kb)) {
        if(e.enemy){
          const tone=e.thread!==undefined?'webCut':e.webbed?'webCut':e.flip!==undefined||e.boss?'chitin':'burr';
          this.sfx(tone);
        }else this.sfx(e.solids||e.solid?'splitWood':'brush');
        p.lastContact=this.time;
        if(e.enemy){
          e.wince={time:this.time,side:Math.sign(dz*Math.sin(e.yaw)-dx*Math.cos(e.yaw))||1,force:combo===2?1:.64};
          if(combo===2)this.hitstop(.088);
        }
        if(e.enemy)accent(this,e.x-dx*.156,e.y+(e.hitY||.5),e.z-dz*.156,'hit');
        n++;
      }
    }
    if(combo===2)accent(this,p.x,p.y+.29,p.z,p.gust?'gust':'spin');
    if(n){p.rig.capP.v-=combo===2?2.54:1.3;p.rig.bl.v+=combo===2?3:1.8;}
    if (n) { this.cam.shake = Math.max(this.cam.shake, combo === 2 ? 0.16 : 0.08); this.cam.punch(Math.sin(yaw), Math.cos(yaw), combo === 2 ? 0.34 : 0.2); }
  }
  slowmo(scale, dur) { this.slowS = this.slowT > 0 ? Math.min(this.slowS, scale) : scale; this.slowT = Math.max(this.slowT, dur); }
  // Vendaval de la hoja: empuja lo que tiene delante y hace girar lo que gira.
  gust(x, y, z, yaw) {
    const lag = hasTal(this.save, 'lagrima'), rad = lag ? 10.5 : 7.5;
    for (let k = 0; k < 26; k++) { const a = yaw + (Math.random() - 0.5) * 1.5, sp = (lag ? 9.5 : 7) + Math.random() * 8; this.fx.add(k % 3 ? 'soft' : 'leaf', { x: x + Math.sin(a) * 0.8, y: y + 0.3 + Math.random() * 0.9, z: z + Math.cos(a) * 0.8, vx: Math.sin(a) * sp, vy: 0.4 + Math.random(), vz: Math.cos(a) * sp, drag: 2.2, size: k % 3 ? 0.2 : 0.11, grow: 1.2, life: 0.55, r: k % 3 ? 1 : 0.85, g: k % 3 ? 1 : 0.6, b: k % 3 ? 0.9 : 0.2, a: 0.4, spin: 6 }); }
    this.ring(x, y + 0.1, z, lag ? 9.5 : 6.5, [1, 0.95, 0.7]); this.cam.shake = Math.max(this.cam.shake, 0.2); this.input.rumble(0.5, 160);
    for (const e of this.ents) { if (e.dead) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > rad) continue; if(e.bestiaryId==='burrower'&&['warn','dig'].includes(e.st)&&d<5.3&&Math.abs(angDiff(yaw,Math.atan2(dx,dz)))<.9){
        e.onShock(this);this.sfx('burr');continue;
      }
      if (e.onGust) e.onGust(this, yaw, lag ? d * (7.5 / 10.5) : d); else if (e.enemy && !e.boss && d > 0.1 && e.kx !== undefined) { e.kx += dx / d * (lag ? 12 : 9); e.kz += dz / d * (lag ? 12 : 9); } else if (e.shake !== undefined && d < rad - 1.5) e.shake = 1; }
  }
  // Onda al caer con la hoja por delante.
  shock(x, y, z, rad, dmg) {
    if (hasTal(this.save, 'lagrima')) { rad *= 1.5; dmg += 2; }
    this.sfx('crash'); this.cam.shake = Math.max(this.cam.shake, 0.4); this.hitstop(0.06); this.input.rumble(1, 180); this.ring(x, y + 0.08, z, rad * 2.4, [1, 0.9, 0.5]); this.ring(x, y + 0.08, z, rad * 1.4, [1, 1, 0.8]);
    this.fx.burst('soft', x, y + 0.1, z, 16, { speed: 4.5, up: 1.2, col: [0.85, 0.82, 0.66], size: 0.24, life: 0.5, grav: 0, drag: 3, extra: { grow: 1.5 } }); this.fx.burst('leaf', x, y + 0.2, z, 10, { speed: 4, up: 5, col: [[0.8, 0.5, 0.2], [0.9, 0.7, 0.3]], size: 0.1, life: 0.9 });
    for (const e of this.ents) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (Math.abs(e.y - y) >= 2.2) continue;
      if (e.onShock && d < rad + (e.r || 0) * 0.6 + 1) e.onShock(this);
      if (!e.dead && e.hittable && d < rad + (e.r || 0) * 0.6) e.onHit(this, dmg, x, z, 9, 'shock');
    }
  }
  throwSamara() { this.samaraOut = true; this.spawn(new Samara(this)); this.sfx('throw'); }
  // La bellota cae: el golpe se congela, el sombrero salta, se queda hueca y gris como sus hermanas,
  // la hoja se le escapa, pasa la sombra del arrendajo (que no entierra lo que suena a hueco)
  // y el iris se cierra. Despierta donde entró, y el sombrero le cae encima.
  die() {
    const p = this.player; p.state = 'dead'; p.t = 0; p.lock = null; p.charged = p.gust = p.queued = p.revOn = p.ballJump = false; p.pushing = 0; this.slowT = 0; this.slowS = 1; this.ui.boss = null;
    this.run((function* (g) {
      const cam = g.cam, ir = g.r.iris, env = g.r.env, g0 = env.grade.slice(), T0 = () => [p.x, p.y + 0.45, p.z], leaf = !!g.save.flags.leaf;
      const a0 = Math.atan2(cam.eye[0] - p.x, cam.eye[2] - p.z), eye = (a, r, h) => fit(g, [p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r], T0());
      const e0 = cam.eye.slice(), t0 = cam.target.slice(); cam.cine = { e: e0.slice(), t: t0.slice() }; g.ui.barsT = 1; g.ui.hudT = 0;
      if(g.save.flags.fellOnce || g.opts?.quick){
        g.sfx('crack'); g.input.rumble(.45,130);
        g.r.fadeC=[.038,.029,.041];
        yield* tween(g,.38,k=>{g.r.fade=k;p.capOff=k*.42;});
        g.save.hp=g.save.maxHp;g.loadZone(g.save.zone,g.save.spawn);
        g.audio.play(SONGS[g.world.def.song],.4);
        p.frozen=true; p.hollow=0;p.dropBlade=false; p.capOff=0;p.pose=null;
        cam.cine=null;cam.snap(p,g.world.def.cam);g.ui.barsT=0;g.ui.hudT=1;
        yield* tween(g,.47,k=>{g.r.fade=1-k;});
        g.sfx('hat');p.rig.capP.v=2;p.inv=1.25;p.frozen=false; return;
      }
      g.save.flags.fellOnce=1;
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
  saveGame(force = false) { if ((!force && this.epilogue) || this.slot === null) return; this.slots[this.slot] = this.stored = JSON.parse(JSON.stringify(this.save)); try { localStorage.setItem(SLOT_KEY + (this.slot + 1), JSON.stringify(this.save)); } catch { /* sin almacenamiento */ } }
  eraseSlot(k) { this.slots[k] = null; try { localStorage.removeItem(SLOT_KEY + (k + 1)); } catch { /* sin almacenamiento */ } }
  // ------------------------------------------------------------ zonas
  loadZone(id, spawn, envOverride = null, skyOverride = null) {
    const def = ZONES[id]; if (this.world) this.world.free();
    this.grassWave=null;this.world = new World(this.r, def); this.ents = []; this.rings = []; this.fx.clear(); this.samaraOut = false; this.near = null; this.race = null; this.trial = null;
    const env = envOverride || def.env;
    Object.assign(this.r.env, { glow: 1, vig: 0.5 }, env, { grade: env.grade.slice(), fogC: env.fogC.slice() });
    this.skyMat = this.mats[skyOverride || def.sky]; this.envTint = env.tint || [1,1,1,1];
    if(!envOverride)lightZone(this,id);
    this.ui.zoneT=9;this.ui.aside=null;this.echo=null;this.ui.flights=[];this.ui.found=null;this.opening=null;this.nextComment=0;
    if ((def.theme === 'forest' || def.theme === 'moss' || def.theme === 'canopy') && !envOverride && !this.epilogue) {
      const am = Math.min(3, (this.save.flags && this.save.flags.ambers) || 0);
      if (am > 0) {
        this.r.env.grade[0] += am * 0.025; this.r.env.grade[2] -= am * 0.025;
        this.r.env.fogC[0] += am * 0.03; this.r.env.fogC[2] -= am * 0.02;
      }
    }

    const f = this.save.flags, w = this.world;
    const cnt = {}; if (!this.epilogue) for (const s of w.spawns) {
      let e = null; const c = s.c;
      if (c === 'g') e = new Tuft(s); else if (c === 'b') e = new Bramble(s, this); else if (c === 'd') { const pid = id + '_d' + (cnt.d = (cnt.d || 0) + 1); e = new Pickup(s.x, s.y + 0.35, s.z, 'dew5', false, pid, this); e.keep = true; if (e.dead) e = null; }
      else if (c === 'x') e = new Weevil(s, this); else if (c === 'v') e = new Wasp(s); else if (c === 'a') e = new Gall(s);
      else if (c === 'N') e = new Npc(s, this, 'snail'); else if (c === 'M') e = new Npc(s, this, 'shroom'); else if (c === 'h') { e = new Husk(s, this); e.hid = id + (cnt.h = (cnt.h || 0) + 1); } else if (c === 'o') e = new Lore(s, this, id + (cnt.o = (cnt.o || 0) + 1));
      else if (c === 'L') e = new LeafPickup(s, this);
      else if (c === 'c') e = new Chest(s, this, id + '_c', def.chest || 'heart'); else if (c === 'k') e = new Chest(s, this, id + '_k', 'dew20');
      else if (c === 'B') { e = new Bell(s, this, 1); e.lockable = true; } else if (c >= '1' && c <= '7') { e = new Gate(s, this, +c, !!f[id + '_g' + c]); }
      else if (c === 'Z') { if (!f.bossDead) e = new Boss(s); }
      else e = spawnExtra(this, s, id, cnt, def);
      if (e) this.spawn(e);
    }
    if (!this.epilogue && def.extra) def.extra(this);
    const sp = def.spawns[spawn] || Object.values(def.spawns)[0];
    this.player.place(sp[0], sp[1], sp[2], this); this.cam.yaw = sp[2]; this.cam.cine = null; this.cam.snap(this.player, def.cam);
    populate(this); this.story.onEnter(this, id);enterTrail(this,id);
    if (!this.epilogue && this.state === 'play' && id !== 'cima' && id !== 'epilogo') { this.save.zone = id; this.save.spawn = spawn; }
    if (this.state === 'play') f['v_' + id] = 1;
  }
  goZone(id, spawn) {
    if(this.passage||this.player.busy)return;
    this.player.frozen=true;
    this.run(cross(this,id,spawn));
  }
  // Título: la casa presenta, se monta el logo y la cámara rodea la rodaja de Encina.
  toTitle() {
    this.study=null; this.ui.reminder=null; this.ui.aside=null; this.ui.toast=null; this.ui.zoneT=9;
    this.state = 'title'; this.save = newSave(); this.save.flags.leaf = 1; this.loadZone('claro', 'start'); const p = this.player; p.hidden = false; p.frozen = true; p.place(26.63, 28.2, PI, this);
    this.ui.titleA = 1; this.ui.hudT = 0; this.ui.hud = 0; this.ui.barsT = 0; this.ui.menu = null; this.ui.black = 0; this.r.fade = 0;
    if(this.booted)this.audio.play(SONGS.tema);
    this.ui.titleT = this.booted ? BOOT + 0.55 : 0; this.booted = true; this.shotT = Math.max(0, this.ui.titleT-BOOT); this.ui.logoUp = 0;
    this.signed = this.ui.titleT > 0; titleCamera(this);
  }
  startGame(cont, hard = false) {
    this.state = 'play'; const p = this.player; p.hidden = false; this.ui.menu = null;
    this.run((function* (g) {
      yield* tween(g, 0.7, (k) => { g.ui.titleA = 1 - k; g.r.fadeC = [0, 0, 0]; g.r.fade = k; });
      if (cont && g.stored) {
        g.save = JSON.parse(JSON.stringify(g.stored)); { const o = g.save.flags; if (!o.prog2) { o.prog2 = 1; if (o.leaf) o.ball = o.gust = o.glide = 1; if (o.v_helechal) o.log_claro1 = 1; } } if (g.save.flags.done && g.save.zone === 'cima') g.save.zone = 'claro';
        g.loadZone(g.save.zone, g.save.spawn); g.ui.hudT = 1; g.audio.play(SONGS[g.world.def.song]); g.ui.showZone(g.world.def.name);
        yield* tween(g, 0.6, (k) => { g.r.fade = 1 - k; }); p.frozen = false;
      } else { g.save = newSave(hard); g.r.fade = 0; yield* g.story.intro(g); }
    })(this));
  }
  debugStart() {
    const q = this.q; this.state = 'play'; this.save = newSave(!!q.get('hard')); const f = this.save.flags; f.intro = 1;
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
    if(optionsStep(this)){this.dt=0;return;}
    if (inp.hit('mute')) this.audio.setMuted(!this.audio.muted);
    if (this.state === 'play' && this.cam.view && (inp.hit('start') || inp.hit('cancel')) && !ui.dialog && !this.player.frozen) {
      ui.pause = !ui.pause;
      this.audio.setPaused(ui.pause);openBook(this);
    }
    if (ui.pause) {
      if (inp.hit('title')) { this.saveGame(); ui.pause = false; ui.pauseA=0;ui.motion=null; this.audio.setPaused(false); this.sfx('menu'); this.toTitle(); return; }
      const tx = (inp.hit('camR') ? 1 : 0) - (inp.hit('camL') ? 1 : 0) || inp.menuX();
      if (tx) { ui.turnDirection=tx; ui.pauseTab = ((ui.pauseTab || 0) + tx + 5) % 5; ui.reviewTime=0; ui.pauseSel = 0; }
      const tab = ui.pauseTab || 0, maxSel = tab === 1 ? TALISMANS.length + 1 : tab === 2 ? BESTIARY.length - 1 : tab === 3 ? 11 : tab===4 ? lessonOrder.length-1 : 0;
      const my = inp.menuY();
      if (my && maxSel > 0) { ui.pauseSel = clamp((ui.pauseSel || 0) - my, 0, maxSel); this.sfx('menu'); }
      if(!tab&&(inp.hit('action')||inp.hit('jump'))){ui.localMap=!ui.localMap;ui.turnDirection=ui.localMap?1:-1;}
      bookStep(this,raw);
      if(tab===4&&(my||inp.hit('action')||inp.hit('jump')))ui.reviewTime=0;
      if(tab===4 && (!ui.motion||ui.motion.t>.74)){
        const id=lessonOrder[ui.pauseSel||0];
        const old=ui.reviewTime||0;
        ui.reviewTime=old+raw;
        if(this.save.flags[id])for(const [at,key] of lessons[id].sounds){
          if(old<at&&ui.reviewTime>=at)this.sfx(key);
        }
      }
      if (tab === 1 && (inp.hit('action') || inp.hit('jump'))) {
        const f = this.save.flags, sel = ui.pauseSel || 0;
        if (sel < TALISMANS.length) {
          const tal = TALISMANS[sel];
          if (!f['t_' + tal.id]) this.sfx('clink');
          else {
            const r = toggleTal(this.save, tal.id);
            if (r === 'full') this.sfx('bonk');
            else { this.sfx(r === 'on' ? 'shine' : 'click'); this.saveGame(); }
          }
        } else if (sel === TALISMANS.length) {
          const sc = [0]; if (f.br_scarf1) sc.push(1); if (f.br_scarf2) sc.push(2);
          if (sc.length > 1) { f.scarf = sc[(sc.indexOf(f.scarf | 0) + 1) % sc.length]; this.sfx('next'); this.saveGame(); }
          else this.sfx('clink');
        } else if (sel === TALISMANS.length + 1) {
          if (f.br_cap || f.goldCap) { f.br_cap = 1; f.goldCap = f.goldCap ? 0 : 1; this.sfx('next'); this.saveGame(); }
          else this.sfx('clink');
        }
      }
      this.dt = 0; return;
    }
    if(ui.motion)bookStep(this,raw);
    if (this.slowT > 0) { this.slowT = Math.max(0, this.slowT - raw); if (this.slowT === 0) this.slowS = 1; }
    if (this.stop > 0) { this.stop -= raw; this.dt = 0; } else this.dt = raw * this.timeScale * (this.slowT > 0 ? this.slowS : 1);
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
    if (dt > 0 && this.story.scene) {
      // Los habitantes del Claro y sus encuentros esperan al final del cuento.
      this.fx.update(dt);
    } else if (dt > 0) {
      p.update(this, dt);
      for (const e of this.ents) if (!e.dead&&!e.peace) e.update(this, dt);
      if (this.ents.some((e) => e.dead)) this.ents = this.ents.filter((e) => !e.dead);
      trailStep(this,dt);
      practice(this,dt);
      company(this,dt);
      mood(this,dt);
      gesture(this,dt);
      weatherEffects(this,dt);
      currents(this,dt);
      this.fx.update(dt);
      for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < r.d);
      this.ambient(dt); this.story.update(this, dt);
      if (this.race && !p.busy) this.race.update(this, dt);
      if (this.trial && !p.busy) this.trial.update(this, dt);
      w.waterOff = damp(w.waterOff, w.waterT, 1.1, dt); if (w.def.tick && this.state === 'play' && !this.epilogue) w.def.tick(this, this.story);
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
    const ui=this.ui;
    const prev=ui.titleT;
    ui.titleT+=dt;
    ui.logoUp=this.opts.still ? +!!ui.menu : damp(ui.logoUp||0,ui.menu?1:0,9,dt);
    if (this.audio.ctx && !this.signed && ui.titleT>=0.84 && ui.titleT<1.38) {
      signature(this.audio);
      this.signed=true;
    }
    if (prev<BOOT && ui.titleT>=BOOT) this.audio.play(SONGS.tema);
    if (prev<BOOT-0.34 && ui.titleT>=BOOT-0.34) rustle(this.audio);
    if (prev<BOOT+1.55 && ui.titleT>=BOOT+1.55 && this.audio.ctx) {
      settleLeaf(this.audio);
    }
    const lt=ui.titleT-BOOT;
    this.shotT=Math.max(0,lt);
    this.r.fadeC=[0,0,0];
    this.r.fade=0;
    titleCamera(this);
    if (!this.input.any) this.keyUp = true;
    if (!ui.menu) {
      if (!this.input.any || !this.keyUp) return;
      this.keyUp=false;
      this.audio.unlock();
      if (lt<1.86) {
        if(lt<0)this.audio.play(SONGS.tema);
        this.shotT=lt<0 ? 0.48 : 2.12;
        ui.titleT=BOOT+this.shotT;
      } else {
        const last=this.slot ?? Math.max(0, this.slots.findIndex(Boolean));
        ui.menu={items:[0,1,2], sel:+last, del:false, hard:false, t:0};
        this.sfx('menu');
      }
    } else {
      const m = ui.menu, inp = this.input, full = !!this.slots[m.sel]; m.t += dt;
      if (m.del) { if (this.keyUp && inp.hit('action')) { this.eraseSlot(m.sel); m.del = false; this.sfx('hollow'); } else if (this.keyUp && (inp.hit('guard') || inp.hit('start') || inp.hit('cancel') || inp.hit('attack') || inp.menuY())) { m.del = false; this.sfx('menu'); } }
      else {
        const my = inp.menuY(); if (my) { m.sel = clamp(m.sel - my, 0, 2); this.sfx('menu'); }
        if (this.keyUp && inp.hit('cancel')) { ui.menu = null; this.keyUp = false; this.sfx('menu'); }
        else if (this.keyUp && inp.hit('guard') && full) { m.del = true; this.sfx('alert'); }
        else if (this.keyUp && !full && (inp.hit('attack') || inp.hit('guard'))) { m.hard = !m.hard; this.sfx(m.hard ? 'alert' : 'menu'); }
        else if (this.keyUp && (inp.hit('action') || inp.hit('start') || (full && inp.hit('attack')) || inp.hit('jump'))) { this.sfx('next'); this.r.fade = 0; this.slot = m.sel; this.stored = this.slots[m.sel]; this.startGame(full, !full && !!m.hard); }
      }
    }
  }
  ambient(dt) {
    const c = this.cam, w = this.world, dark = !['forest', 'moss', 'canopy', 'meadow'].includes(w.def.theme) && !w.def.backdrop, T = c.target;
    if(this.roots?.underground||this.audio.silent)return;
    // pelea cerca: la percusión entra; si no, se va sola
    const pl = this.player; let fight = 0; for (const e of this.ents) if (e.enemy && !e.dead && !e.peace && e.st !== 'idle' && e.st !== 'sleep' && e.st !== 'hang' && Math.hypot(e.x - pl.x, e.z - pl.z) < 13) { fight = 1; break; }
    this.audio.combat = damp(this.audio.combat || 0, fight, fight ? 4 : 0.7, dt);
    // el sitio suena: pájaros, agua cerca, madera que cruje
    this.ambT = (this.ambT || 2) - dt; if (this.ambT <= 0 && this.state === 'play') { this.ambT = dark ? 4 + Math.random() * 6 : 1.4 + Math.random() * 3.5; this.sfx(dark ? 'creak' : 'chirp'); }
    this.brT = (this.brT || 0) - dt;
    if(this.brT<=0&&this.state==='play'){this.brT=.67;waterSound(this);}
    // El polen sigue las ráfagas que sacuden las copas. En las galerías
    // sólo suben rescoldos y esporas que emiten su propia luz.
    const place=w.def.id;
    if(Math.random()<dt*(fight?1.5:this.opts.still?2:5.7)){
      const a=Math.random()*TAU,d=2.2+Math.random()*12;
      const ember=place==='tocon'||place==='hondonada';
      const tuft=!dark&&!ember&&Math.random()<(place==='helechal'?.31:.093);
      const col=ember?[1,.57,.17]:dark||place==='musgal'?[.46,.92,1]:[1,.935,.58];
      const drift=dark?.07:.32+.24*Math.cos(this.time*1.27);
      this.fx.add(tuft?'tuft':'mote',{x:T[0]+Math.cos(a)*d,y:T[1]-.3+Math.random()*4,z:T[2]+Math.sin(a)*d,
        vx:drift,vy:tuft?-.26:ember?.84:.19,vz:Math.sin(a)*.144,spin:tuft?.32:0,rot:tuft?-.71:a,
        size:tuft?.113:.05+Math.random()*.056,life:3+Math.random()*2,r:col[0],g:col[1],b:col[2],a:.84,fadeIn:.25,hold:.6});
    }
    // hojas que caen (estación viva: aumenta con cada Lágrima de Ámbar)
    const am = Math.min(3, (this.save.flags && this.save.flags.ambers) || 0);
    if (!dark && Math.random() < dt * (.77 + am * .43)) { const a = Math.random() * TAU, d = 3 + Math.random() * 12, x = T[0] + Math.cos(a) * d, z = T[2] + Math.sin(a) * d, gy = w.hAt(x, z); if (gy < 50) { const col = [[0.85, 0.5, 0.15], [0.9, 0.72, 0.2], [0.6, 0.32, 0.12]][Math.floor(Math.random() * 3)]; this.fx.add('leaf', { x, y: T[1] + 7 + Math.random() * 3, z, vx: 0.5 + Math.random() * 0.6, vy: -1.1, vz: (Math.random() - 0.5) * 0.6, size: 0.13, life: 12, r: col[0], g: col[1], b: col[2], spin: 2 + Math.random() * 3, floor: gy + 0.06, hold: 0.9 }); } }
  }
  draw() {
    optionsDraw(this);
    const r = this.r, m = this.mats, G = this.G, w = this.world, c = this.cam, T = this.time;
    r.draw(w.skyMesh, this.skyMat, M4.trs(c.eye[0], c.eye[1] * 0.2, c.eye[2], T * 0.004, 0, 0));
    r.backstage=!!this.opening;
    const scene=this.story.scene, light=sunlight(this);
    this.leafLight=null;
    const wt = { tint: this.envTint };
    if(!scene?.interior)for (const ms of w.meshes) { const mt = m[ms.mat]; r.draw(ms.mesh, mt, (ms.mat === w.th.water || ms.mat === 'lilies' || ms.mat==='raft' || ms.mat==='raftLight') && w.waterOff ? M4.trs(0, w.waterOff, 0) : undefined, mt.mode === 0 ? (w.colors?.[ms.mat]||wt) : null); }
    scene?.draw();
    if(!scene||scene.rejoin)for (const e of this.ents) {
      if (this.state==='title' && e instanceof Husk) continue;
      if(c.cine?.portrait==='hero'&&e===this.conv?.n)continue;
      r.backstage=!!this.opening&&this.opening!==e || !c.cine&&!!(e.solid||e.solids||e.boss)&&e!==this.near;
      e.draw(this);
    }
    r.backstage=false;
    if(!scene||scene.rejoin){
      splashDraw(this);
      thresholds(this);
      trailDraw(this);
      weatherDraw(this);
      trace(this);
      flourishes(this);
      traces(this);
      homecoming(this);
    }
    if(this.ui.titleA>0)ledge(this);
    if(c.cine?.portrait!=='close')this.player.draw(this);
    if(this.study?.seed){
      r.draw(G.samara.seed,m.twig,this.study.seed);
      r.draw(G.samara.wing,m.plain,this.study.seed);
    }
    if(!scene?.interior)for (const ry of w.def.rays || []) {
      const beam=M4.trs(ry.x,ry.y-0.1,ry.z,0,0,0,ry.r,ry.h,ry.r);
      if(this.skyMat!==m.skyDark){ beam[4]=r.env.ldir[0]*ry.h; beam[6]=r.env.ldir[2]*ry.h; }
      const pulse=0.86+0.14*Math.sin(T*1.34+ry.z);
      r.draw(G.rays,m.sunbeam,beam,{tint:[...(w.beam||[1,.86,.53]),(ry.a??.197)*pulse]});
      r.draw(G.quadXZ,m.glowAdd,M4.trs(ry.x,ry.y+0.08,ry.z,0,0,0,ry.r*1.52),{tint:[...(w.beam||[1,.74,.32]),.16*pulse]});
    }
    for(const q of this.rings){
      if(q.water)continue;
      const k=q.t/q.d, radius=.5*q.size*(.2+.8*k);
      r.draw(G.quadXZ,m.ringFx,M4.trs(q.x,q.y,q.z,0,0,0,radius),{tint:[...q.col,.8*(1-k)]});
    }
    if (this.itemGlow) { const q = this.itemGlow, e = c.eye, yw = Math.atan2(e[0] - q.x, e[2] - q.z), pt = -Math.atan2(e[1] - q.y, Math.hypot(e[0] - q.x, e[2] - q.z)), k = q.k;
      r.draw(G.burst, m.glowAdd, M4.trs(q.x, q.y, q.z, yw, pt, T * 0.5, 2.9 * k), { tint: [1, 0.8, 0.38, 0.42 * k] }); r.draw(G.burst, m.glowAdd, M4.trs(q.x, q.y, q.z, yw, pt, -T * 0.33 + 0.2, 2.0 * k), { tint: [1, 0.92, 0.62, 0.3 * k] }); }
    const L = this.player.lock; if (L && !L.dead) { const s = 0.9 + Math.sin(T * 8) * 0.1, y = L.y + (L.top || (L.hitY || 0.5) + 0.8) + 0.45; r.draw(G.quadXZ, m.ringFx, M4.trs(L.x, y, L.z, T * 2, 0, 0, 0.36 * s), { tint: [1, 0.9, 0.3, 1] }); r.draw(G.drop.dew, m.gold, M4.trs(L.x, y + 0.1 + Math.sin(T * 6) * 0.06, L.z, T * 3, PI, 0, 0.7)); }
    this.fx.draw(c);
    this.ui.draw(this);
    const p = this.player;
    let stage=null;
    const inGrove=w.def.id==='claro'&&Math.hypot(p.x-9,p.z-29)<5.2&&!this.save.flags.leaf;
    const talkingDistance=!c.cine&&this.near instanceof Npc;
    if(this.conv||this.oath||this.opening||inGrove||this.ui.dialog?.name==='La Marcescente'||talkingDistance){
      const d=(c.cine?c.target:c.focus).map((val,i)=>val-c.eyeS[i]),len=Math.max(.001,Math.hypot(...d));
      const margin=this.opening?.45:talkingDistance?-.56:c.cine?.portrait==='close'?.37:c.cine?.portrait==='npc'?.9:inGrove&&!c.cine?1.32:.73;
      stage=[...d.map(k=>k/len),len-margin];
    }
    if(!stage&&!c.cine&&!p.hidden)stage=[0,0,0,-1];
    const portrait=this.conv&&c.cine?.portrait;
    const lens=portrait?[Math.hypot(...c.target.map((x,i)=>x-c.eyeS[i])),r.iw/r.ih,0,
      (portrait==='two'?.56:.78)*(this.opts.still?1:smooth(0,.3,this.ui.dialog?.t||0))]:null;
    r.render({ light,leafLight:this.leafLight, ripple:this.grassWave, tale:scene?.lens||lens, cover:this.ui.titleA>0?this.cover:null, water:waterFrame(this), book:paperFrame(this.ui),stage,paper: this.state === 'title' ? 1 - smooth(-0.15, 0.16, this.ui.titleT-BOOT) : 0, view: c.view, proj: c.proj, eye: c.eyeS, target: c.target,
      aura: this.save.flags.leaf && !p.noBlade && !p.dropBlade ?
        (this.skyMat===m.skyDark ? 0.13 : 0.042) +
        (p.state==='charge' ? (p.charged?0.34:0.14)+0.06*Math.sin(T*23) :
          p.state==='attack' ? (p.gust?0.55:0.33)*(1-smooth(0.1,0.35,p.t)) : 0) : 0,
      day: w.day??(this.skyMat === m.skyDark ? 0 : 1), dapple: this.T.dapple,
      hero: p.hidden ? [0, -999, 0] : [p.x, p.y, p.z] });
  }
}

window.__g = new Game();

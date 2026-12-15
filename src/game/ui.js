import { storyCaption } from './story-caption.js';
import {drawCrossing,placeName} from './canopy.js';
import {survey} from './survey.js';
import { roots } from './roots.js';
import { purse } from './purse.js';
import { neighborStudy } from './neighbors.js';
import { drawBird } from './birds.js';
import { bindings, bookmark, etching } from './folio.js';
import { lessonOrder } from './lessons.js';
import { flowerIndex } from './entities.js';
import { notebook, branchPrompt, margin, lineOfTravel, label, seal, pressed, cartography } from './fieldnotes.js';
import { specimen } from './fauna.js';
// Interfaz en un lienzo 2D por encima del juego: savia, rocío, diálogos, rótulos y menús.
import { clamp, lerp, smooth, damp, M4, TAU } from '../engine/math.js';
import { coverLayout } from './cover-layout.js';
import { leaflet, gleam } from './encina.js';
import { title, endMark } from './title.js';
import { MB, shade } from '../engine/mesh.js';
import { material } from '../engine/gl.js';
import { sph, tube } from './models.js';
import { gifts, PINES } from './things.js';
import { ITEMS } from './items.js';
import { ZONES } from './zones.js';
import { MAX_EQUIP, TALISMANS, BESTIARY } from './talismans.js';
import { SIS, SISTERS, SIS_HINTS } from './story.js';

const PAD_LBL = {
  P:'L3', R: 'R3', K: 'B', J: 'X', L: 'RB', I: 'Y', Espacio: 'A', 'Mayús': 'LB', 'W A S D': 'Stick', 'Q E': 'Cám', Intro: 'Start',
  'K (mantener)': 'Mantén B', 'K (mantén)': 'Mantén B', 'J (mantener)': 'Mantén X', 'J (mantén)': 'Mantén X',
  'Espacio (mantener)': 'Mantén A', 'Espacio (mantén)': 'Mantén A', 'Soltar K': 'Soltar B', 'Aire + J': 'Aire + X',
};
const cleanText = (str) => String(str || '').replace(/[*~^]/g, '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim();
const rgbCss = (col) => `rgb(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)})`;
const SIS_KEYS = Object.keys(SIS);
function zoneStats(id, f) {
  const z = ZONES[id]; if (!z) return { p: 0, pt: 0, h: 0, ht: 0 };
  if (!z._tot) { let pt = 0, ht = 0; for (const row of z.f) for (const ch of row) { if (ch === 'n') pt++; else if (ch === 'h') ht++; } z._tot = { pt, ht }; }
  let p = 0, h = 0;
  for (let k = 1; k <= z._tot.pt; k++) if (f['pin_' + id + k]) p++;
  for (let k = 1; k <= z._tot.ht; k++) if (f['h_' + id + k]) h++;
  return { p, pt: z._tot.pt, h, ht: z._tot.ht };
}

const UI_FONT = '"Avenir Next", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const TITLE_FONT = '"Cochin", "Baskerville", "Palatino", Georgia, serif';
const FAT = '"Arial Rounded MT Bold", "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
const OUT = '#2b1607', SEPIA = '#3b2410';
const INK = '#f7f0da', GOLD = '#ecCB73', GOLD_D = '#8f7030', DARK = '#16221a', SHADOW = 'rgba(8,14,10,0.78)';

// ---------------------------------------------------------------- piezas de interfaz
// La interfaz no se pinta encima: son tablas, papel, rodajas y gotas hechas con las mallas y las
// texturas del juego, dibujadas por el mismo renderizador y a su misma resolución.
const g5 = (v, a = 1) => [v, v, v, a], TILE = 92;
function ring8(hw, hh, ch, ins) { const x = hw - ins, y = hh - ins, c = Math.max(0, ch - ins * 0.42); return [[-x + c, y], [x - c, y], [x, y - c], [x, -y + c], [x - c, -y], [-x + c, -y], [-x, -y + c], [-x, y - c]]; }
function boardMB(w, h, d, bv, ch, tile = TILE) {
  const mb = new MB(), hw = w / 2, hh = h / 2, O = ring8(hw, hh, ch, 0), I = ring8(hw, hh, ch, bv), uv = (q) => [q[0] / tile, -q[1] / tile];
  const c0 = mb.v(0, 0, d, 0, 0, 0, 0, 1, g5(0.53)), fi = I.map((q) => mb.v(q[0], q[1], d, ...uv(q), 0, 0, 1, g5(0.5 + 0.09 * q[1] / hh)));
  for (let k = 0; k < 8; k++) mb.tri(c0, fi[k], fi[(k + 1) % 8]);
  for (let k = 0; k < 8; k++) {
    const a = O[k], b = O[(k + 1) % 8], ia = I[k], ib = I[(k + 1) % 8], mx = (a[0] + b[0]) / 2 / hw, my = (a[1] + b[1]) / 2 / hh, l = Math.hypot(mx, my) || 1, nx = mx / l, ny = my / l, sh = clamp(0.48 + ny * 0.3 - nx * 0.1, 0.12, 0.86);
    mb.quad([[a[0], a[1], d - bv], [b[0], b[1], d - bv], [ib[0], ib[1], d], [ia[0], ia[1], d]], [uv(a), uv(b), uv(ib), uv(ia)], [g5(sh), g5(sh), g5(sh), g5(sh)], [nx * 0.74, ny * 0.74, 0.67]);
    mb.quad([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], d - bv], [a[0], a[1], d - bv]], [[a[0] / tile, 0], [b[0] / tile, 0], [b[0] / tile, 0.2], [a[0] / tile, 0.2]], [g5(0.16), g5(0.16), g5(0.26), g5(0.26)], [nx, ny, 0]);
  }
  return mb;
}
function polyMB(w, h, ch) { const mb = new MB(), O = ring8(w / 2, h / 2, ch, 0), W = [1, 1, 1, 1], c0 = mb.v(0, 0, 0, 0.5, 0.5, 0, 0, 1, W), id = O.map((q) => mb.v(q[0], q[1], 0, 0.5, 0.5, 0, 0, 1, W)); for (let k = 0; k < 8; k++) mb.tri(c0, id[k], id[(k + 1) % 8]); return mb; }
function sheetMB(w, h, tile = 120) {
  const mb = new MB(), hw = w / 2, hh = h / 2, m = Math.min(16, w / 4, h / 4), xs = [-hw, -hw + m, hw - m, hw], ys = [hh, hh - m, -hh + m, -hh], id = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) id.push(mb.v(xs[i], ys[j], 0, xs[i] / tile, -ys[j] / tile, 0, 0, 1, g5(j === 0 ? 0.33 : j === 3 ? 0.44 : i === 0 || i === 3 ? 0.42 : 0.52)));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) mb.quadI(id[j * 4 + i], id[j * 4 + i + 1], id[(j + 1) * 4 + i + 1], id[(j + 1) * 4 + i]);
  return mb;
}
function sliceMB(r, d) {
  const rim = new MB(), face = new MB(), N = 14, ri = r * 0.8, P = (k, q) => { const a = k / N * Math.PI * 2 + 0.2, j = 1 + 0.045 * Math.sin(k * 2.3); return [Math.cos(a) * q * j, Math.sin(a) * q * j]; };
  const c0 = face.v(0, 0, d, 0.5, 0.5, 0, 0, 1, g5(0.56));
  for (let k = 0; k <= N; k++) { const o = P(k, r), i = P(k, ri), ny = Math.sin(k / N * Math.PI * 2 + 0.2), nx = Math.cos(k / N * Math.PI * 2 + 0.2), sh = 0.45 + ny * 0.3;
    rim.v(o[0], o[1], 0, k / N * 3, 0, nx, ny, 0, g5(0.2)); rim.v(o[0], o[1], d * 0.6, k / N * 3, 0.15, nx * 0.8, ny * 0.8, 0.6, g5(sh)); rim.v(i[0], i[1], d, k / N * 3, 0.32, nx * 0.3, ny * 0.3, 0.95, g5(sh * 0.9 + 0.05));
    face.v(i[0], i[1], d, 0.5 + 0.5 * i[0] / ri, 0.5 - 0.5 * i[1] / ri, 0, 0, 1, g5(0.44 + 0.08 * ny));
    if (k) { const a = (k - 1) * 3; rim.quadI(a, a + 3, a + 4, a + 1); rim.quadI(a + 1, a + 4, a + 5, a + 2); face.tri(c0, k, k + 1); } }
  return { rim, face };
}
function quadMB(c) { return new MB().quad([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]], [[0, 1], [1, 1], [1, 0], [0, 0]], [c, c, c, c], [0, 0, 1]); }
function triMB() { const mb = new MB(), c = g5(0.5); const a = mb.v(-1, 0, 0, -0.4, 0, 0, 0, 1, c), b = mb.v(1, 0, 0, 0.4, 0, 0, 0, 1, c), t = mb.v(0, 1, 0, 0, 0.8, 0, 0, 1, g5(0.42)); mb.tri(a, b, t); return mb; }
function leafMB() { const mb = new MB(), A = [0.42, 0.66, 0.16, 1], B = [0.26, 0.46, 0.1, 1], L = [0.62, 0.8, 0.26, 1]; const a = mb.v(0, 0, 0, 0, 0, 0, 0, 1, B), t = mb.v(0.5, 0.3, 0.1, 0, 0, 0, 0.3, 1, L), e = mb.v(1.08, 0.04, 0, 0, 0, 0, 0, 1, A), u = mb.v(0.5, -0.27, 0.1, 0, 0, 0, -0.3, 1, B), m = mb.v(0.5, 0.02, 0.16, 0, 0, 0, 0, 1, A); mb.tri(a, m, t); mb.tri(t, m, e); mb.tri(e, m, u); mb.tri(u, m, a); return mb; }
function twigMB(n, r, x0) { const mb = new MB(), sp = r * 2.65, x1 = (n - 1) * sp + r * 1.9, pts = []; for (let k = 0; k <= 9; k++) { const u = k / 9, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; pts.push([a * x0 + b * (x0 + x1) / 2 + c * x1, a * r * 0.5 - b * r * 0.42 + c * r * 0.15, Math.sin(u * 5) * r * 0.08]); } tube(mb, pts, (t) => lerp(r * 0.44, r * 0.17, t), 6, { vRep: 3 }); return mb; }
const litHud = (c, k = 0.35) => (x, y, z, t, a, nx, ny) => { const s = 0.65 + k * (Number.isFinite(ny) ? ny : 0.2); return [c[0] * s, c[1] * s, c[2] * s, 1]; };
function bottleMB() {
  const mb = new MB().lathe([[0.001, -0.22], [0.14, -0.21], [0.18, -0.11], [0.16, 0.0], [0.075, 0.09], [0.075, 0.16], [0.095, 0.19], [0.001, 0.19]], 9, { color: litHud([0.36, 0.94, 0.74]) });
  mb.add(new MB().lathe([[0.001, 0.17], [0.062, 0.17], [0.068, 0.25], [0.001, 0.25]], 6, { color: litHud([0.56, 0.36, 0.18]) }));
  return mb;
}
function hudTalBaseMB() {
  const mb = new MB().lathe([[0.001, -0.34], [0.16, -0.3], [0.28, -0.14], [0.3, 0.04], [0.24, 0.24], [0.12, 0.34], [0.001, 0.36]], 8, {
    squashZ: 0.35, color: (x, y, z, t, a, nx, ny) => shade(0.42 + 0.28 * ny + 0.1 * nx),
  });
  const loop = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; loop.push([Math.cos(a) * 0.1, 0.34 + Math.sin(a) * 0.12, 0]); }
  tube(mb, loop, 0.026, 4, { color: () => shade(0.55) });
  return mb;
}
function hudTalGemMB() { return new MB().lathe(sph(0.14, 0.18, 5), 8, { squashZ: 0.62, color: () => [0.64, 0.64, 0.64, 1] }); }
export class UI {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.dialog = null; this.prompt = null; this.promptA = 0; this.bars = 0; this.barsT = 0; this.zoneT = 9; this.zoneName = '';
    this.flights=[];this.found=null;
    this.card = null; this.cardA = 0; this.banner = null; this.boss = null; this.bossA = 0; this.bossShow = 0;
    this.heartShake = 0; this.heartPulse = 0; this.dewPulse = 0; this.dewShown = 0; this.hud = 0; this.hudT = 0; this.menu = null; this.pause = false; this.pauseTab = 0; this.pauseSel = 0; this.titleA = 0; this.fin = 0; this.toast = null; this.black = 0; this.bossLag = 1; this.pauseA = 0; this.dlgA = 0;
  }
  collect(g,e,kind){
    const src=this.project(g,e.x,e.y+(kind==='dew20'?.64:.13),e.z)||[this.W*.5,this.H*.5];
    const count=kind==='dew20'?4:1;
    for(let i=0;i<count;i++)this.flights.push({kind,x:src[0]/this.W,y:src[1]/this.H,i,t:-i*.085,d:count===4?.744:.527});
    if(this.flights.length>22)this.flights.splice(0,this.flights.length-22);
    if(kind==='pine'){
      const f=g.save.flags,prize=gifts.some(([n,k])=>f.pines===n&&!f['br_'+k]);
      this.found={t:0,prize,d:prize?4.391:2.611};
    }
  }
  // Marcas en el texto: *énfasis*  ~ondulado~  ^grito^  y | para una pausa.
  say(who, name, text, opts = {}) {
    const chars = []; let st = '', pause = 0;
    for (const ch of text) { if (ch === '*') st = st === 'em' ? '' : 'em'; else if (ch === '~') st = st === 'wave' ? '' : 'wave'; else if (ch === '^') st = st === 'shout' ? '' : 'shout'; else if (ch === '|') pause += 0.38; else { chars.push({ ch, st, pause }); pause = 0; } }
    this.dialog = { who, name, text: chars.map((q) => q.ch).join(''), chars, laid: false, t: 0, end: 1e9, shown: 0, done: false, voice: opts.voice || 'talk', cps: opts.cps || 44, accent: opts.accent || null, choice: opts.choice || null, sel: 0, born: 0 };
  }
  showZone(name,trip) {
    this.zoneName=name; this.zoneT=0;
    this.arrival={first:trip?.first??true,quiet:trip?.quiet??this.g?.opts.still,art:trip?.art,delay:trip?.reveal||.25};
  }

  update(g, dt) {
    const d = this.dialog;
    if (d) {
      d.born += dt;
      if (!d.done && d.laid) {
        d.t += dt;
        while (d.shown < d.chars.length && d.chars[d.shown].at <= d.t) { const q = d.chars[d.shown]; if (d.shown % 3 === 0 && /[\wáéíóúñ]/i.test(q.ch)) g.sfx(d.voice); d.shown++; }
        if (d.t >= d.end) d.done = true;
      }
      if (d.done && d.choice) { const my = g.input.menuY(); if (my) { d.sel = clamp(d.sel - my, 0, d.choice.length - 1); g.sfx('menu'); } }
      if (g.input.hit('action') || g.input.hit('attack') || g.input.hit('jump') || (window.__botSkip && d.born > 1.2)) {
        if (!d.done) { d.t = d.end + 1; d.shown = d.chars.length; d.done = true; } else { d.closed = true; d.result = d.sel; this.dialog = null; g.sfx('next'); }
      }
    }
    this.promptA = damp(this.promptA, this.prompt && !this.dialog ? 1 : 0, 14, dt);
    this.bars = damp(this.bars, this.barsT, 5, dt); this.hud = damp(this.hud, this.hudT, 6, dt);
    this.zoneT += dt; this.heartShake = Math.max(0, this.heartShake - dt * 2.5); this.heartPulse = Math.max(0, this.heartPulse - dt * 2.5); this.dewPulse = Math.max(0, this.dewPulse - dt * 4);
    if(this.flights.length){
      for(const a of this.flights){
        a.t+=dt;
        if(a.t>=a.d){
          if(a.kind==='heart')this.heartPulse=.734;
          else if(a.kind!=='pine')this.dewPulse=.97;
        }
      }
      this.flights=this.flights.filter(a=>a.t<a.d);
    }
    if(this.found&&(this.found.t+=dt)>this.found.d)this.found=null;
    this.dewShown = this.dewShown < g.save.dew ? Math.min(g.save.dew, this.dewShown + Math.max(1, (g.save.dew - this.dewShown) * dt * 8)) : g.save.dew;
    this.cardA = damp(this.cardA, this.card ? 1 : 0, this.card ? 3 : 5, dt);
    this.bossShow = damp(this.bossShow, this.boss && !this.boss.dead && this.boss.st !== 'sleep' ? 1 : 0, 4, dt);
    if (this.boss) { this.bossA = damp(this.bossA, clamp(this.boss.hp / this.boss.maxHp, 0, 1), 9, dt); this.bossLag = Math.max(this.bossA, this.bossLag - dt * 0.22); }
    this.dlgA = damp(this.dlgA, this.dialog ? 1 : 0, 16, dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.d) this.banner = null; }
    if (this.toast && !this.dialog && !g.player.busy && !this.pause && this.dlgA <= 0.15) { this.toast.t += dt; if (this.toast.t > 4.5) this.toast = null; }
  }

  // ------------------------------------------------------------ piezas
  sh(blur = 0, oy = 0, col = 'rgba(0,0,0,0.55)') { const c = this.x; c.shadowColor = col; c.shadowBlur = blur * this.s; c.shadowOffsetY = oy * this.s; c.shadowOffsetX = 0; }
  text(str, x, y, size, o = {}) {
    const c = this.x, s = this.s; c.font = `${o.italic ? 'italic ' : ''}${o.weight || 600} ${Math.round(size * s)}px ${o.font || UI_FONT}`; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
    if (o.spacing !== undefined && 'letterSpacing' in c) c.letterSpacing = `${o.spacing * s}px`;
    c.globalAlpha = o.a ?? 1;
    if (o.outline !== 0) { this.sh(o.blur ?? 7, 2, o.shadow || SHADOW); c.lineJoin = 'round'; c.lineWidth = (o.outline || 3) * s; c.strokeStyle = o.shadow || SHADOW; c.strokeText(str, x, y + 1 * s); this.sh(); }
    c.fillStyle = o.color || INK; c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px'; c.globalAlpha = 1;
  }
  gold(y0, y1) { const g = this.x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff2b8'); g.addColorStop(0.45, GOLD); g.addColorStop(1, '#b9862e'); return g; }
  rr(x, y, w, h, r) { const c = this.x; r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // ---------------------------------------------------------- materiales: todo está hecho de bosque
  // Tres texturas pintadas una vez (madera, corteza, papel de abedul) con las que se rellena cada pieza.
  // Tabla de madera con canto, bisel, contorno grueso y, si se pide, clavos.
  // Hoja de papel de abedul en un marco de corteza: donde se lee.
  // Rodaja de tronco: el hueco donde va cada cosa que se lleva.
  // Rótulo gordo de la casa: relleno en degradado y contorno marrón grueso.
  fat(str, x, y, size, o = {}) {
    const c = this.x, s = this.s; c.save(); c.globalAlpha *= o.a ?? 1; c.font = `${o.bold ? '700 ' : ''}${Math.round(size * s)}px ${o.font || FAT}`; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic'; c.lineJoin = 'round';
    if (o.spacing !== undefined && 'letterSpacing' in c) c.letterSpacing = `${o.spacing * s}px`;
    c.strokeStyle = OUT; c.lineWidth = Math.max(3, size * 0.24) * s; c.strokeText(str, x, y + size * 0.07 * s); c.strokeText(str, x, y);
    const g = c.createLinearGradient(0, y - size * 0.75 * s, 0, y + size * 0.1 * s), f = o.fill || ['#fffbe6', '#ffd978']; g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); c.fillStyle = g; c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px'; c.restore();
  }
  // La savia cuelga de una ramita: cada gota es un péndulo que tiembla cuando duele.
  diamond(x, y, r) { const c = this.x; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); }
  // Filete con rombo y dos hojitas: separa y remata títulos.
  flourish(cx, y, w, a = 1, col = GOLD) {
    const c = this.x, s = this.s; if (w < 2) return; c.save(); c.globalAlpha = a; this.sh(5, 1, SHADOW);
    for (const d of [-1, 1]) { const g = c.createLinearGradient(cx + d * 14 * s, 0, cx + d * w, 0); g.addColorStop(0, col); g.addColorStop(1, 'rgba(236,203,115,0)'); c.strokeStyle = g; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(cx + d * 14 * s, y); c.lineTo(cx + d * w, y); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(cx + d * 24 * s, y - 4 * s, 7 * s, 2.6 * s, -d * 0.5, 0, 7); c.fill(); }
    c.fillStyle = col; this.diamond(cx, y, 5.5 * s); this.sh(); c.restore();
  }
  wrap(text, maxW, font) { const c = this.x; c.font = font; const out = []; for (const para of text.split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }

  // ------------------------------------------------------------ pantalla
  project(g, x, y, z) {
    const v = g.cam.view, pr = g.cam.proj; if (!v || !pr) return null;
    const vx = v[0] * x + v[4] * y + v[8] * z + v[12], vy = v[1] * x + v[5] * y + v[9] * z + v[13], vz = v[2] * x + v[6] * y + v[10] * z + v[14]; if (vz > -0.1) return null;
    return [(pr[0] * vx / -vz * 0.5 + 0.5) * this.W, (1 - (pr[5] * vy / -vz * 0.5 + 0.5)) * this.H];
  }
  // Reparte el texto en líneas y le da a cada letra su sitio y su instante.
  layDialog(d, maxW, font, center) {
    d.source??=d.chars;d.chars=d.source;
    const c = this.x; c.font = font; const words = []; let cur = [];
    for (const q of d.chars) { if (q.ch === ' ') { words.push(cur); cur = []; } else if (q.ch === '\n') { words.push(cur); words.push(null); cur = []; } else cur.push(q); } words.push(cur);
    const lines = [[]]; let lw = 0; const sp = c.measureText(' ').width;
    for (const w of words) { if (w === null) { lines.push([]); lw = 0; continue; } if (!w.length) continue; const ww = c.measureText(w.map((q) => q.ch).join('')).width; if (lw > 0 && lw + sp + ww > maxW) { lines.push([]); lw = 0; } const L = lines[lines.length - 1]; if (L.length) { L.push({ ch: ' ', st: '', pause: 0, sp: true }); lw += sp; } for (const q of w) L.push(q); lw += ww; }
    let t = 0.12; d.lines = lines.length; d.out = [];
    lines.forEach((L, li) => { const str = L.map((q) => q.ch).join(''), tw = c.measureText(str).width; L.forEach((q, i) => { q.x = c.measureText(str.slice(0, i)).width + (center ? (maxW - tw) / 2 : 0); q.line = li; t += (q.pause || 0) + 1 / d.cps; q.at = t; if (',;:'.includes(q.ch)) t += 0.12; else if ('.!?…'.includes(q.ch)) t += 0.26; d.out.push(q); }); });
    d.chars = d.out; d.end = t; d.laid = true;
  }
  glyphs(d, x0, y0, lh, size, font, col, em, T) {
    const c = this.x, s = this.s; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    for (let i = 0; i < d.chars.length; i++) {
      const q = d.chars[i]; if (q.at > d.t || q.sp) continue; const k = clamp((d.t - q.at) / 0.1, 0, 1), e = 1 - (1 - k) * (1 - k); let x = x0 + q.x, y = y0 + q.line * lh + (1 - e) * 7 * s, sz = size;
      if (q.st === 'wave') y += Math.sin(T * 7 + i * 0.55) * 2.6 * s; else if (q.st === 'shout') { sz = size * 1.16; x += Math.sin(T * 43 + i * 7) * 1.3 * s; y += Math.cos(T * 37 + i * 5) * 1.3 * s; } else if (q.st === 'em') y -= Math.sin(Math.min(1, (d.t - q.at) / 0.28) * Math.PI) * 4 * s;
      c.font = font(sz, q.st); c.globalAlpha = this.dlgA * e; c.fillStyle = q.st === 'em' || q.st === 'shout' ? em : col; c.fillText(q.ch, x, y);
    }
  }
  // La voz que cuenta: sin caja, como el pie de una lámina.
  drawCaption(g, d, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, mw = Math.min(W - 160 * s, 820 * s), font = (z, st) => `italic ${st === 'em' || st === 'shout' ? 700 : 500} ${Math.round(z * s)}px ${TITLE_FONT}`;
    const sz=g.opts.large?34:28;if (!d.laid) this.layDialog(d, mw, font(sz, ''), true);
    const lh = (sz+12) * s, th = d.lines * lh, y0 = H - 74 * s - th + lh * 0.75 - H * 0.115 * this.bars * 0.3;
    c.save(); c.globalAlpha = a; const bg = c.createLinearGradient(0, y0 - 110 * s, 0, H); bg.addColorStop(0, 'rgba(6,12,8,0)'); bg.addColorStop(0.45, 'rgba(6,12,8,0.72)'); bg.addColorStop(1, 'rgba(6,12,8,0.9)'); c.fillStyle = bg; c.fillRect(0, y0 - 110 * s, W, H - y0 + 110 * s);
    this.flourish(W / 2, y0 - 44 * s, 150 * s * Math.min(1, d.born * 3), a);
    this.sh(8, 2, 'rgba(0,0,0,0.8)'); this.glyphs(d, W / 2 - mw / 2, y0, lh, sz, font, '#fbf4dc', '#ffe08a', T); this.sh(); c.globalAlpha = a;
    if (d.done) { c.fillStyle = GOLD; this.diamond(W / 2, y0 + th - lh + 30 * s + Math.sin(T * 6) * 3 * s, 5.5 * s); }
    c.restore();
  }
  // Pausa: un tablón que baja colgado de dos cuerdas, con la hoja de ruta clavada encima.

  // ------------------------------------------------------------ montaje
  resize(w, h) {
    if (w <= 0 || h <= 0) return;
    if(this.motion){this.motion=null;this.pauseA=this.pause?1:0;this.settled=null;}
    this.c.width = w; this.c.height = h; this.W = w; this.H = h; this.s = Math.min(h / 720, w / 930);
    if (this.K) {
      const r = this.g && this.g.r;
      if (r) for (const v of this.K.values()) {
        if (v && v.vao) r.freeMesh(v);
        else if (v) for (const m of Object.values(v)) if (m && m.vao) r.freeMesh(m);
      }
      this.K.clear();
    }
  }
  kit(key, fn) { const K = this.K || (this.K = new Map()); let m = K.get(key); if (!m) { m = fn(); K.set(key, m); } return m; }
  // Coloca una malla en la pantalla (píxeles internos, y hacia abajo). o: giro y escala sobre un pivote
  // (px,py · rz,rx,ry · sc), y luego giro, desplazamiento y tamaño propios (lrz,lry,lrx · ox,oy · w,h,d).
  put(mesh, mat, cx, cy, z = 0, o = {}) {
    const G = this.grp, px = o.px ?? cx, py = o.py ?? cy, sc = o.sc ?? 1;
    let M = M4.mul(M4.trs(px, this.H - py, z, o.ry || 0, o.rx || 0, o.rz || 0, sc, sc, sc), M4.trs((cx - px) / sc + (o.ox || 0), (py - cy) / sc + (o.oy || 0), 0, o.lry || 0, o.lrx || 0, o.lrz || 0, o.w ?? 1, o.h ?? 1, o.d ?? 1));
    if (o.m) M = M4.mul(M, o.m); if (G) M = M4.mul(G.m, M);
    this.g.r.hud(mesh, mat, M, o.tint ? { tint: o.tint } : null);
  }
  group(px, py, rz) { this.grp = { px, py, rz, m: M4.mul(M4.trs(px, this.H - py, 0, 0, 0, rz), M4.trs(-px, -(this.H - py), 0)) }; const c = this.x; c.save(); c.translate(px, py); c.rotate(-rz); c.translate(-px, -py); }
  ungroup() { this.grp = null; this.x.restore(); }
  get QW() { return this.kit('qw', () => quadMB([1, 1, 1, 1]).build(this.g.r)); }
  get QG() { return this.kit('qg', () => quadMB(g5(0.5)).build(this.g.r)); }
  flat(cx, cy, w, h, z, tint, o = {}) { this.put(this.QW, this.g.mats.hudFlat, cx, cy, z, Object.assign({ w, h, tint }, o)); }
  // Tabla tallada: sombra dura, canto, bisel y veta. Madera por defecto; corteza para los marcos.
  plank(cx, cy, w, h, z = 0, o = {}) {
    const s = this.s, r = this.g.r, d = (o.d ?? 9) * s, bv = (o.bv ?? 5) * s, ch = (o.ch ?? 8) * s, W = Math.round(w), Hh = Math.round(h);
    const sh = this.kit(`p${W}_${Hh}_${ch | 0}`, () => polyMB(W, Hh, ch).build(r)), bd = this.kit(`b${W}_${Hh}_${d | 0}_${bv | 0}_${ch | 0}`, () => boardMB(W, Hh, d, bv, ch, TILE * s).build(r));
    const q = Object.assign({}, o, { d: 1 });
    this.put(sh, this.g.mats.hudFlat, cx + 3 * s, cy + 5 * s, z - 1, Object.assign({}, q, { tint: [0, 0, 0, 0.42] }));
    this.put(bd, this.g.mats[o.mat || 'plank'], cx, cy, z, q);
  }
  // Marco de corteza con una hoja de papel dentro: donde se lee.
  panel(cx, cy, w, h, z = 0, o = {}) {
    const s = this.s, i = (o.frame ?? 13) * s, W = Math.round(w - i * 2), Hh = Math.round(h - i * 2);
    this.plank(cx, cy, w, h, z, Object.assign({ mat: 'hudBark', d: 13, bv: 8, ch: 13 }, o));
    this.put(this.kit(`s${W}_${Hh}`, () => sheetMB(W, Hh, 120 * s).build(this.g.r)), this.g.mats.paper, cx, cy, z + 14 * s, Object.assign({}, o, { d: 1 }));
  }
  // Rodaja de tronco: corteza por fuera y anillos por dentro.
  slice(cx, cy, R, z = 0, o = {}) {
    const s = this.s, r = this.g.r, m = this.kit(`sl${Math.round(R)}`, () => { const q = sliceMB(Math.round(R), 9 * s); return { rim: q.rim.build(r), face: q.face.build(r), sh: polyMB(R * 2, R * 2, R * 0.6).build(r) }; });
    this.put(m.sh, this.g.mats.hudFlat, cx + 3 * s, cy + 5 * s, z - 1, Object.assign({}, o, { tint: [0, 0, 0, 0.42] }));
    this.put(m.rim, this.g.mats.hudBark, cx, cy, z, o); this.put(m.face, this.g.mats.hudRings, cx, cy, z, o);
  }
  // Los objetos de verdad, girando despacio: la gota de savia, la de rocío, la hoja, la sámara, la bellota.
  // Un objeto del juego en la interfaz: las mismas piezas que en el mundo, por la pasada de interfaz.
  item(kind, cx, cy, S, z = 0, o = {}) {
    const px = o.px ?? cx, py = o.py ?? cy; let M = M4.mul(M4.trs(px, this.H - py, z, 0, 0, o.rz || 0, S, S, S), M4.trs((cx - px) / S + (o.ox || 0), (py - cy) / S + (o.oy || 0), 0, o.lry || 0, o.lrx || 0, o.lrz || 0));
    if (this.grp) M = M4.mul(this.grp.m, M); ITEMS[kind](this.g, M, o, (mesh, mat, m2, ov) => this.g.r.hud(mesh, mat, m2, ov));
  }
  drop3(cx, cy, R, kind, frac, z, o = {}) {
    const T = this.g.time;
    if (kind === 'dew') return this.item('dew', cx, cy, R / 0.165 * (o.sc ?? 1), z, Object.assign({ lry: T * 1.6 }, o));
    this.item('sap', cx, cy, R / 0.25 * (o.sc ?? 1), z, Object.assign({}, o, { lry: .22*Math.sin(T * 1.1 + cx * 0.02), fill: frac >= 1 ? 1 : frac > 0 ? 0.5 : 0, oy: (o.oy || 0) - 0.02 }));
  }
  blade3(cx, cy, L, rz, z, o = {}) { const G = this.g.G.hero, m = this.g.mats, q = Object.assign({ sc: L / 1.3, rz, oy: -0.52, lry: Math.sin(this.g.time * 1.4 + cx) * 0.45 }, o); this.put(G.blade, m.blade, cx, cy, z, q); this.put(G.hilt, m.plainLit, cx, cy, z, q); }
  samara3(cx, cy, S, z, o = {}) { const G = this.g.G.samara, m = this.g.mats, q = Object.assign({ sc: S / 0.82, rx: 1.05, lry: this.g.time * 0.9, ox: 0, oy: 0 }, o); this.put(G.seed, m.twig, cx, cy, z, q); this.put(G.wing, m.plain, cx, cy, z, q); }
  acorn3(cx, cy, S, z, hollow, o = {}) { this.put(this.g.G.husk, this.g.mats.acorn, cx, cy, z, Object.assign({ sc: S / 0.7, oy: -0.35, lry: this.g.time * 1.2, rz: hollow ? 0.5 : 0, tint: hollow ? [0.62, 0.58, 0.55, 1] : [1.1, 1, 0.9, 1] }, o)); }
  bottle3(cx, cy, S, z, o = {}) { const T = this.g.time; this.put(this.kit('hudBottle', () => bottleMB().build(this.g.r)), this.g.mats.plain, cx, cy, z, Object.assign({ sc: S / 0.46, lry: T * 1.5, rz: Math.sin(T * 2.2) * 0.08 }, o)); }
  tal3(cx, cy, S, z, col = [1, 0.82, 0.35], locked = false, o = {}) {
    const T = this.g.time, r = this.g.r, m = this.g.mats;
    const base = this.kit('hudTalBase', () => hudTalBaseMB().build(r)), gem = this.kit('hudTalGem', () => hudTalGemMB().build(r));
    const q = Object.assign({ sc: S / 0.72, lry: T * 1.3, lrx: Math.sin(T * 1.1) * 0.12 }, o);
    this.put(base, m.bark, cx, cy, z, locked ? Object.assign({}, q, { tint: [0.46, 0.42, 0.38, 1] }) : q);
    this.put(gem, locked ? m.plainLit : m.gold, cx, cy, z + 2, Object.assign({}, q, { tint: locked ? [0.35, 0.32, 0.3, 1] : [col[0] * 1.35, col[1] * 1.35, col[2] * 1.35, 1] }));
  }
  bestiary3(g, id, cx, cy, z) {
    const s = this.s, T = g.time+(this.bookTime||0), G = g.G, x2 = G.x2 || {}, m = g.mats, r = g.r, ry = -.4+.47*Math.sin(T*1.1);
    const put = (mesh, mat, sc, oy, o = {}) => { if (mesh && mat) this.put(mesh, mat, cx, cy, z, Object.assign({ sc: sc * s, oy, lry: ry }, o)); };
    if (specimen(g,id,put,T)) return;
    if(neighborStudy(g,id,put,T))return;
    if(id==='urraca'||id==='jay'){
      drawBird(g,id==='jay'?'jay':'magpie',M4.ident(),{look:.16*Math.sin(T*2),tilt:.092*Math.cos(T*3)},
        (mesh,mat,M)=>put(mesh,mat,38,-1.144,{m:M,lry:-.61+.28*Math.sin(T),lrx:.08}));
    }
  }
  // La savia cuelga de una ramita: cada gota es un péndulo que tiembla cuando duele.
  sapTwig(x0, y, n, hp, T, o = {}) {
    const s = this.s, m = this.g.mats, R = Math.round((o.r || 14) * s), sp = R * 2.65, from = Math.round(o.from ?? -R * 2.4), x1 = (n - 1) * sp + R * 1.9, z = o.z ?? 10, shake = o.shake || 0, pulse = o.pulse || 0, low = hp <= 2;
    this.put(this.kit(`tw${n}_${R}_${from}`, () => twigMB(n, R, from).build(this.g.r)), m.twig, x0, y, z);
    const lf = this.kit('leaf', () => leafMB().build(this.g.r));
    this.put(lf, m.plain, x0 + x1 + R * 0.1, y - R * 0.2, z + 3, { lrz: 0.55 + Math.sin(T * 1.7) * 0.08, w: R * 1.2, h: R * 1.2, d: R }); this.put(lf, m.plain, x0 + x1 - R * 0.45, y - R * 0.3, z + 2, { lrz: 1.9 + Math.sin(T * 1.4 + 1) * 0.08, w: R * 1.05, h: R * 1.05, d: R });
    for (let k = 0; k < n; k++) {
      const v = clamp(hp - k * 2, 0, 2) / 2, last = v > 0 && hp - k * 2 <= 2, lx = k * sp, u = (lx - from) / (x1 - from), hy = y - ((1 - u) * (1 - u) * R * 0.5 - 2 * u * (1 - u) * R * 0.42 + u * u * R * 0.15) + R * 0.12, hx = x0 + lx;
      const ang = Math.sin(T * 1.6 + k * 0.9) * 0.06 + shake * Math.sin(T * 34 + k * 2) * 0.45, pul = 1 + (low && v > 0 ? Math.sin(T * 9) * 0.1 : 0) + (last ? Math.sin(T * 3) * 0.04 : 0) + pulse * 0.28 * Math.sin((pulse + k * 0.1) * 9);
      this.flat(hx, hy + R * 0.28, Math.max(2, 2.4 * s), R * 0.62, z + 4, [0.17, 0.09, 0.03, 1], { px: hx, py: hy, rz: ang });
      this.drop3(hx, hy + R * 0.5 + R * 1.39, R, 'sap', v >= 1 ? 1 : v > 0 ? 0.5 : 0, z + 12, { px: hx, py: hy, rz: ang, sc: pul });
    }
  }
  lbl(label) { return this.g && this.g.input.usedPad && PAD_LBL[label] ? PAD_LBL[label] : this.g?.input.translate(label)??label; }
  key(label, x, y, h) { // ficha de hueso con la letra grabada; devuelve el ancho
    const txt = this.lbl(label), c = this.x, s = this.s, w = Math.round(this.keyW(label, h)); this.plank(x + w / 2, y, w, Math.round(h), this.zk ?? 30, { mat: 'paper', d: 5, bv: 2.5, ch: 4, tint: [1.12, 1.08, 1, 1] });
    c.font = `${Math.round(h * 0.6)}px ${FAT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a1608'; c.fillText(txt, x + w / 2, y + 0.5 * s); return w;
  }
  keyW(label, h) { const txt = this.lbl(label), c = this.x; c.font = `${Math.round(h * 0.6)}px ${FAT}`; return Math.max(h, c.measureText(txt).width + h * 0.62); }
  // Listón con teclas y lo que hacen; entra desde abajo.
  hints(items, cx, y, a = 1, size = 21, z = 20) {
    const c = this.x, s = this.s, kh = 30 * s, gap = 28 * s, f = `${Math.round(size * s)}px ${FAT}`; if (a < 0.03) return 0; let tot = 0; const ws = items.map(([k, l]) => { c.font = f; const lw = c.measureText(l).width; const kw = this.keyW(k, kh); tot += kw + 10 * s + lw; return [kw, lw]; }); tot += gap * (items.length - 1);
    const pw = tot + 60 * s, ph = 48 * s; y += (1 - a) * (this.H - y + ph); this.plank(cx, y, Math.ceil(pw / 8) * 8, ph, z, {}); this.zk = z + 12;
    c.save(); c.globalAlpha *= a; let x = cx - tot / 2; items.forEach(([k, l], i) => { this.key(k, x, y, kh); this.fat(l, x + ws[i][0] + 10 * s, y + 1 * s, size, { base: 'middle' }); x += ws[i][0] + 10 * s + ws[i][1] + gap; });
    c.restore(); this.zk = null; return pw;
  }

  // ------------------------------------------------------------ pantalla
  draw(g) {
    this.g = g; const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time; c.clearRect(0, 0, W, H); this.grp = null;
    // El lienzo de tinta se compone por encima de la libreta. Evita superponer
    // el nombre de la zona, los avisos o la barra de la jefa a las páginas.
    if(this.pause||this.pauseA>0)this.drawPause(g);
    else this.drawSceneUI(g);
    // las letras y la tinta van en un lienzo de la misma resolución, compuesto dentro del juego
    const ot = g.r.overlay(this.c); if (!this.ovMat) this.ovMat = material({ t0: ot, mode: 4, blend: 'blend' });
    this.put(this.QW, this.ovMat, W / 2, H / 2, 560, { w: W, h: H });
  }
  drawSceneUI(g) {
    if(g.passage){
      const trip=g.passage;
      if(trip.t<0){
        const hud=this.hud*smooth(-.32,-.95,trip.t/trip.close);
        if(hud>.01)this.drawHud(g,hud);
      }
      drawCrossing(this,trip);
      return;
    }
    const c=this.x, W=this.W, H=this.H, s=this.s, T=g.time;
    if (this.black > 0) { c.fillStyle = `rgba(6,8,5,${this.black})`; c.fillRect(0, 0, W, H); }
    if (this.bars > 0.004) { const bh = H * 0.115 * this.bars; for (const y of [bh / 2, H - bh / 2]) this.flat(W / 2, y, W, bh, -300, [0.024, 0.031, 0.02, 1]); }
    const hud = this.hud * clamp(1 - this.bars * 2.4, 0, 1);
    if (hud > 0.01 && this.black < 0.9) this.drawHud(g, hud);
    margin(this,g);
    branchPrompt(this,g);
    if (!this.toast && this.promptA > 0.02 && this.prompt && hud > 0.5) this.hints([['K', g.near?.style?.name?'Abrir · '+g.near.style.name:g.near?.tug!==undefined&&this.prompt==='Coger'?'Escuchar la rama':this.prompt]], W / 2, H - 104 * s, this.promptA, 22);
    // jefa: raíz de corteza con resina viva dentro
    if (this.bossShow > 0.01 && this.boss) {
      const a = this.bossShow, bw = 520 * s, bx = W / 2 - bw / 2, bh = 16 * s, by = H - 58 * s + (1 - a) * 120 * s, cy = by + bh / 2;
      this.plank(W / 2, cy, bw + 20 * s, bh + 18 * s, 0, { mat: 'hudBark', d: 8, bv: 5, ch: 9 });
      this.flat(W / 2, cy, bw, bh, 10, [0.09, 0.045, 0.02, 1]); this.flat(bx + bw * this.bossLag / 2, cy, bw * this.bossLag, bh, 11, [1, 0.94, 0.78, 1]);
      this.put(this.QG, g.mats.resin, bx + bw * this.bossA / 2, cy, 12, { w: bw * this.bossA, h: bh, tint: [1, 0.3, 0.08, 1] }); this.flat(bx + bw * this.bossA / 2, by + 3 * s, bw * this.bossA, 3 * s, 13, [1, 1, 1, 0.3]);
      for (let k = 1; k < 4; k++) this.flat(bx + bw * k / 4, cy, Math.max(2, 2 * s), bh, 14, [0.09, 0.045, 0.02, 0.8]);
      for (const kx of [bx - 17 * s, bx + bw + 17 * s]) this.slice(kx, cy, 18 * s, 16);
      this.fat(this.boss.name, W / 2, by - 20 * s, 24, { align: 'center', font: TITLE_FONT, a, spacing: 2, bold: true });
    }
    if(this.zoneT<3.3&&!this.dialog&&!this.banner&&!(this.bossShow>.01))placeName(this,this.zoneT);
    // rótulos: presentación de la jefa u objeto conseguido
    if (this.banner) {
      const b = this.banner, k = smooth(0, 0.35, b.t), a = k * smooth(b.d, b.d - 0.4, b.t), item = b.kind === 'item', y = (item ? H * .858 : H * .2) + (1 - k) * 16 * s;
      if(!item)this.flourish(W / 2, y - 46 * s, 190 * s * smooth(0.1, 0.8, b.t), a);
      else {
        const c=this.x;c.save();c.translate(W/2,y-14*s);c.scale(s,s);c.globalAlpha*=a;
        const ribbon=c.createLinearGradient(-281,0,281,0);
        ribbon.addColorStop(0,'#2c121c00');ribbon.addColorStop(.24,'#2c121cf3');ribbon.addColorStop(.76,'#2c121cf3');ribbon.addColorStop(1,'#2c121c00');
        c.fillStyle=ribbon;c.fillRect(-281,-34,562,b.sub?97:67);
        c.strokeStyle='#ffcb6e';c.lineWidth=1.6;
        c.beginPath();c.moveTo(-235,-34);c.quadraticCurveTo(-115,-39,-9,-34);c.lineTo(0,-40);c.lineTo(9,-34);c.quadraticCurveTo(115,-39,235,-34);c.stroke();
        c.restore();
      }
      this.fat(b.title, W / 2, y, item?39:44, { align: 'center', font: TITLE_FONT, bold: true, a, spacing: lerp(8, 1.5, smooth(0, 0.7, b.t)), fill: ['#fff2b8', '#e0a030'] });
      if (b.sub) this.text(b.sub, W / 2, y + 34 * s, 22, { align: 'center', a: a * smooth(0.25, 0.7, b.t), font: TITLE_FONT, italic: true, weight: 500, spacing: 1 });
    }
    if (this.toast && !this.dialog && !g.player.busy && !this.pause && this.dlgA <= 0.15) { const a = smooth(0, 0.3, this.toast.t) * smooth(4.5, 4.0, this.toast.t); this.hints(this.toast.items, W / 2, H * 0.915, a, 20); }
    if (this.dlgA > 0.01 && (this.dialog || this.lastDlg)) this.drawDialog(g, this.dialog || this.lastDlg, this.dlgA);
    if (this.dialog) this.lastDlg = this.dialog;
    if(this.skipHint)storyCaption(this,g);
    roots(this,g);
    // tarjetas de texto
    if (this.cardA > 0.01 && this.cardText) {
      const lines = this.wrap(this.cardText, Math.min(W * 0.8, 900 * s), `500 ${Math.round(32 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => this.text(ln, W / 2, (this.black > 0.5 ? H / 2 : H * 0.76) + (k - (lines.length - 1) / 2) * 46 * s, 32, { align: 'center', font: TITLE_FONT, weight: 500, a: this.cardA, outline: this.black > 0.5 ? 0 : 3, blur: 6 }));
    }
    if (this.card) this.cardText = this.card;
    if (this.titleA > 0.01) this.drawTitle(g, this.titleA);
    if(this.fin>.01){
      const vignette=c.createLinearGradient(0,H*.16,0,H*.76);
      vignette.addColorStop(0,'rgba(9,24,17,0)');vignette.addColorStop(.55,'rgba(9,24,17,.68)');vignette.addColorStop(1,'rgba(9,24,17,0)');
      c.save();c.globalAlpha=this.fin;c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore();
    }
    if (this.fin > 0.01) { endMark(c, W / 2, H * 0.322, Math.min(0.62*s, W/1250), T, this.fin); this.flourish(W / 2, H * 0.364 + 34 * s, 170 * s * this.fin, this.fin); this.text('Fin', W / 2, H * 0.364 + 84 * s, 32, { align: 'center', font: TITLE_FONT, italic: true, weight: 500, a: this.fin * smooth(0.5, 1, this.fin), spacing: 6 }); }
  }
  drawHud(g, hud) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, sv = g.save, m = 30 * s, off = (1 - hud) * 130 * s;
    const next=gifts.find(([need])=>need>(sv.flags.pines||0));
    if(!this.pause&&this.pauseA<.38)purse(this,g,hud,PINES,next?.[0]);
    // tablilla central de carrera o reto
    if ((g.race || g.trial) && hud > 0.3) {
      const ty = 40 * s - off;
      if (g.race) {
        const low = g.race.time < 8, fl = low ? 0.5 + 0.5 * Math.sin(T * 14) : 0;
        const txt = `Aros ${g.race.idx}/${g.race.total}  ·  ${Math.max(0, g.race.time).toFixed(1)} s`;
        c.font = `${Math.round(22 * s)}px ${FAT}`;
        const tw = Math.ceil((c.measureText(txt).width + 62 * s) / 8) * 8;
        this.plank(W / 2, ty, tw, 44 * s, 16, { tint: low ? [1.26 + 0.2 * fl, 0.76 - 0.16 * fl, 0.62 - 0.14 * fl, 1] : [1.14, 1.08, 0.98, 1] });
        this.fat(txt, W / 2, ty + 1 * s, 22, { align: 'center', base: 'middle', fill: low ? ['#fff2c8', '#ff6434'] : ['#fffbe6', '#ffd978'] });
      } else if (g.trial) {
        const txt = `Oleada ${g.trial.wave}/${g.trial.total}  ·  ${g.trial.time.toFixed(1)} s`;
        c.font = `${Math.round(22 * s)}px ${FAT}`;
        const tw = Math.ceil((c.measureText(txt).width + 62 * s) / 8) * 8;
        this.plank(W / 2, ty, tw, 44 * s, 16, { tint: [1.14, 1.06, 0.96, 1] });
        this.fat(txt, W / 2, ty + 1 * s, 22, { align: 'center', base: 'middle' });
      }
    }
    // lo que lleva: hoja y sámara sobre rodajas de tronco
    const R = 34 * s; let bx = W - m - R, by = H - m - R + off;
    if (sv.flags.samara) { this.slice(bx, by, R, 0); if (!g.samaraOut) this.samara3(bx, by, R * 1.2, 40); this.zk = 70; this.key('I', bx + R * 0.3, by + R * 0.84, 27 * s); bx -= R * 2 + 18 * s; }
    if (sv.flags.leaf) { this.slice(bx, by, R, 0); this.blade3(bx, by, R * 1.75, -0.6, 40); this.zk = 70; this.key('J', bx + R * 0.3, by + R * 0.84, 27 * s); }
    this.zk = null;
  }
  drawDialog(g, d, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time;
    if (!d.who && !d.name) return this.drawCaption(g, d, a);
    const bw = Math.round(Math.min(W - 80 * s, 854 * s)), pad = 55 * s, font = (z, st) => `${st === 'em' || st === 'shout' ? 700 : 500} ${Math.round(z * s)}px ${UI_FONT}`;
    const sz=g.opts.large?31:25; if (!d.laid) this.layDialog(d, bw - pad * 2, font(sz, ''), false);
    const pop = 1 + 0.02 * Math.exp(-d.born * 9) * Math.cos(d.born * 22), bh = Math.round(((d.lines>2?175+(d.lines-3)*34:d.lines>1?142:119)+(sz-25)*d.lines) * s), bx = W / 2 - bw / 2, by = H - bh - 30 * s - H * 0.115 * this.bars * 0.25 + (1 - a) * (bh + 60 * s);
    const acc = d.accent || '#b0481a', P = { px: W / 2, py: by + bh, sc: pop }, m = g.mats;
    // rabillo hacia quien habla, de la misma corteza y el mismo papel
    let left = false; const sp = d.who && d.who.x !== undefined ? this.project(g, d.who.x, d.who.y + (d.who.hy || 1.2), d.who.z) : null;
    if (sp && sp[1] < by - 20 * s) { const tx = clamp(sp[0], bx + 120 * s, bx + bw - 120 * s), dx = sp[0] - tx, dy = sp[1] - by, dl = Math.hypot(dx, dy) || 1, L = Math.min(42 * s, dl * 0.5), ang = Math.atan2(-dx, -dy), tri = this.kit('tri', () => triMB().build(g.r)); left = tx > W / 2;
      this.put(tri, m.hudBark, tx, by + 8 * s, -4, { lrz: ang, w: 21 * s, h: L + 8 * s }); this.put(tri, m.paper, tx, by + 16 * s, 16 * s, { lrz: ang, w: 9 * s, h: L * 0.72 + 8 * s, tint: [0.92, 0.9, 0.86, 1] }); }
    this.panel(W / 2, by + bh / 2, bw, bh, 0, P);
    if (d.name) { // tablilla con el nombre, clavada en el lado contrario al rabillo
      c.font = `${Math.round(21 * s)}px ${FAT}`; const nw = Math.ceil((c.measureText(d.name).width + 56 * s) / 8) * 8, nh = 40 * s, k = Math.min(1, d.born * 7), nx = left ? bx + 34 * s + nw / 2 : bx + bw - 34 * s - nw / 2, ny = by - 4 * s + (1 - k) * 8 * s, rz = (left ? 1 : -1) * 0.03;
      label(c,d.name,nx,ny,nw,s,a,T,acc);
    }
    c.save(); this.glyphs(d, bx + pad, by + (d.lines > 2 ? 60 : d.lines > 1 ? 62 : 71) * s, (sz+9) * s, sz, font, SEPIA, acc, T); c.restore(); c.globalAlpha = 1;
    if (d.done && d.choice) d.choice.forEach((ch, k) => {
      c.font = `700 ${Math.round(23 * s)}px ${FAT}`; const tw = Math.max(...d.choice.map((q) => c.measureText(q).width)) + 60 * s, sel = k === d.sel, cw = Math.max(204 * s, tw) + (sel ? 24 * s : 0), chh = 46 * s, cx = bx + bw - 20 * s - cw / 2 - (sel ? 0 : 12 * s), cy = by - 42 * s - (d.choice.length - 1 - k) * 58 * s - (left ? 0 : 34 * s);
      this.plank(cx, cy, cw, chh, 30, { tint: sel ? [1.2, 1.15, 1.05, 1] : [0.62, 0.58, 0.54, 1] });
      if (sel) this.blade3(cx - cw / 2 - 30 * s + Math.sin(T * 6) * 3 * s, cy, 56 * s, -1.57, 50);
      this.fat(ch, cx, cy + 1 * s, sel ? 23 : 21, { align: 'center', base: 'middle', a: sel ? 1 : 0.8 });
    });
    else if (d.done) this.acorn3(bx + bw - 44 * s, by + bh - 40 * s - Math.abs(Math.sin(T * 5)) * 6 * s, 20 * s, 40);
  }
  // ------------------------------------------------------------ la marca
  drawTitle(g, a) {
    const c = this.x, W = this.W, H = this.H, T = g.opts.still ? 0 : g.time, m = this.menu;
    title(this, g, a);
    if (m && a > 0.5) {   // tres tablas, una por partida: dónde va, cuánta savia y qué lleva recogido
      const NAMES = {
        claro: 'El Claro', arroyo: 'El Arroyo', tocon: 'El Tocón', cima: 'La Cima',
        hondonada: 'La Hondonada', helechal: 'El Helechal', charca: 'La Charca', madriguera: 'La Madriguera',
        ramas: 'Las Ramas Bajas', musgal: 'El Musgal', raices: 'Las Raíces',
      };
      const {wide, x:mx, type:s} = coverLayout(W,H,this.logoUp);
      const top = wide ? .608*H : .773*H-64*s;
      m.items.forEach((it, k) => {
        const sv = g.slots[k], sel = k === m.sel, en = g.opts.still ? 1 : smooth(0, 0.35, (m.t || 0) - k * 0.07), yy = top + k * 68 * s + (1 - en) * 60 * s, pw = (sel ? 598 : 550) * s, ph = (sel ? 60 : 52) * s, rz = (k % 2 ? -1 : 1) * 0.008 + (sel ? Math.sin(T * 3) * 0.005 : 0), del = sel && m.del;
        const x0 = mx - pw / 2, al = a * en * (sel ? 1 : 0.8), hardNew = sel && !sv && m.hard;
        // Marcapáginas con remate de hoja y sello de lacre.
        c.save();c.translate(mx,yy);c.rotate(rz);c.globalAlpha=al;
        const L=pw/2,H=ph/2;
        c.beginPath();c.moveTo(-L+26*s,-H);c.lineTo(L,-H);
        c.lineTo(L-14*s,0);c.lineTo(L,H);c.lineTo(-L+28*s,H);
        c.quadraticCurveTo(-L-18*s,H*.43,-L,0);
        c.quadraticCurveTo(-L-6*s,-H*.51,-L+26*s,-H);c.closePath();
        const dye=c.createLinearGradient(-L,0,L,0);
        dye.addColorStop(0,del?'#843230':sel?'#275751':'#17292a');
        dye.addColorStop(1,del?'#511826':sel?'#153b40':'#131e25');
        c.fillStyle=dye;c.shadowColor='#120d09';c.shadowBlur=9*s;c.fill();c.shadowBlur=0;
        c.strokeStyle=sel?'#f5c46b':'#947743';c.lineWidth=(sel?2.45:1.3)*s;c.stroke();
        c.beginPath();c.arc(-L+34*s,0,21*s,0,6.284);c.fillStyle=sel?'#9d3622':'#52362b';c.fill();c.stroke();
        c.fillStyle='#ffedb5';c.textAlign='center';c.textBaseline='middle';c.font='bold '+23*s+'px Georgia';c.fillText(['I','II','III'][k],-L+34*s,1*s);
        if (del || !sv) {
          c.font='bold '+(sel?24:22)*s+'px Georgia, serif';
          c.fillStyle=sel?'#fff0c1':'#edc586';
          if(del)c.fillText(g.input.usedPad?'¿Borrar?   B  Sí   ·   RB  No':g.input.translate('¿Borrar?   K  Sí   ·   L  No'),20*s,1*s,475*s);
          else{
            c.textAlign='left';c.fillText('Partida nueva',-L+74*s,s);
            if(hardNew){
              c.textAlign='right';c.font='italic bold '+21*s+'px Georgia, serif';
              c.fillStyle='#ffab60';c.fillText('Otoño crudo',L-33*s,s);
            }
          }
        }
        c.restore();
        if (sv&&!del) {
          const f=sv.flags||{}, zone=NAMES[sv.zone]||'El Claro';
          // Dos renglones reservados para que incluso «Las Ramas Bajas» quepa al completar Otoño crudo.
          const status=[f.done&&'Fin',f.hard&&'Otoño crudo'].filter(Boolean).join(' · ');
          c.save();c.globalAlpha=al;c.translate(x0,yy);c.scale(s,s);
          c.fillStyle='#ffe9ae';c.textAlign='left';c.textBaseline='middle';
          c.font='bold '+(sel?23:21)+'px Georgia, serif';
          c.fillText(zone,69,status?-8:1,190);
          if(status){c.font='bold 14px Georgia, serif';c.fillStyle='#efb471';c.fillText(status,70,13,185);}
          const stats=[String((sv.maxHp||6)/2),f.ambers>3?'3+1':(f.ambers||0)+'/3',
            (f.husks||0)+'/'+SISTERS,(f.pines||0)+'/'+PINES];
          const origin=pw/s-272;
          c.fillStyle='#deac625c';c.fillRect(origin-12,-15,1,30);
          for(let j=0;j<4;j++){
            c.save();c.translate(origin+[0,48,114,188][j],0);
            c.font='bold 18px '+UI_FONT;c.fillStyle='#fff0c8';c.fillText(stats[j],13,1,[31,43,49,49][j]);
            c.lineWidth=1.6;c.strokeStyle='#fff1b1';c.beginPath();
            if(j===0){
              c.moveTo(0,8);c.bezierCurveTo(-19,-4,-4,-12,0,-5);
              c.bezierCurveTo(4,-12,19,-4,0,8);c.fillStyle='#d44731';
            }else if(j===1){
              c.moveTo(0,-10);c.lineTo(7,1);c.lineTo(0,10);c.lineTo(-7,1);c.closePath();c.fillStyle='#ed8a24';
            }else if(j===2){
              for(let k=0;k<5;k++){c.rotate(Math.PI*.4);c.moveTo(3,-5);c.ellipse(0,-5,2.9,4.4,0,0,6.284);}
              c.fillStyle='#ffd9b1';c.strokeStyle='#f7c482';
            }else{
              c.moveTo(3,-9);c.bezierCurveTo(8,-5,6,9,0,9);
              c.bezierCurveTo(-9,9,-9,-3,3,-9);c.fillStyle='#bd7337';
            }
            c.fill();c.stroke();c.beginPath();c.arc(j===2?0:-1.85,j===2?0:-2,2.18,0,6.284);
            c.fillStyle=j===2?'#b24a1f':'#ffeba1';c.fill();c.restore();
          }
          c.restore();
        }
        if (sel && !del) {
          c.save();c.globalAlpha=al;c.translate(x0-10*s+Math.sin(T*3)*4*s,yy);c.scale(s,s);
          gleam(c,-21,0,38,'#f8b532');leaflet(c,-49,7,1.35+.12*Math.sin(T*2),.43,2);
          c.restore();
        }
      });
      if(!m.del){
        const pad=g.input.usedPad;
        const hints=g.slots[m.sel]?(pad?'A / B  Seguir   ·   RB  Borrar':g.input.translate('K  Seguir   ·   L  Borrar'))
          :(pad?'A / B  Empezar   ·   X  Otoño crudo':g.input.translate('K  Empezar   ·   J  Otoño crudo'));
        c.save();c.globalAlpha=a;c.textAlign='center';c.fillStyle='#ffdfa1';
        c.shadowBlur=5*s;c.shadowColor='#081920';c.font='bold '+Math.min(19*this.s*1.1,W/29)+'px Georgia, serif';
        c.fillText((pad?'L3':'P')+'  Ajustes   ·   '+hints,W/2,H*.96,W*.94);c.restore();
      }
    }
  }
  // Cuaderno de la Marcescente.
  drawPause(g) {
    const c = this.x, W = this.W, H = this.H, s = this.s, sv = g.save, f = sv.flags, T = g.time;
    this.flat(W / 2, H / 2, W, H, -200, [0.03, 0.045, 0.02, 0.62]);
    const bw = Math.round(880 * s), bh = Math.round(468 * s), bx = W / 2 - bw / 2, by = H / 2 - bh / 2 + 22 * s, Z = 100;
    const tab = clamp(this.pauseTab || 0, 0, 4);
    const seam=.5;
    this.panel(W / 2, by + bh / 2, bw, bh, Z + 6, { frame: 19 });
    bindings(this,bx,by,s,seam);
    // Pestañas de madera.
    const TABS = ['Mapa', 'Equipo', 'Bestiario', 'Hermanas', 'Lecciones'], tw = 139 * s, gap = 9 * s, totW = tw * TABS.length + gap * (TABS.length-1);
    for (let i = 0; i < TABS.length; i++) {
      const act=i===tab, tx=W/2-totW/2+i*(tw+gap)+tw/2;
      const t=this.motion?.mode===0?this.motion.t:1;
      const lift=act?6*smooth(0,.41,t)+3*Math.sin(Math.PI*smooth(.17,.61,t)):0;
      const ty=by-(4+lift)*s;
      bookmark(this,tx,ty,act,i,TABS[i]);
    }
    this.zk = Z + 50;
    const kL = g.input.usedPad ? '←' : 'Q', kR = g.input.usedPad ? '→' : 'E', kh = 28 * s;
    this.key(kL, W / 2 - totW / 2 - this.keyW(kL, kh) - 12 * s, by - 2 * s, kh);
    this.key(kR, W / 2 + totW / 2 + 12 * s, by - 2 * s, kh);
    this.zk = null;
    const ink = (str, x, yy, z, o = {}) => { c.font = `${o.it ? 'italic ' : ''}${o.w || 600} ${Math.round(z * s)}px ${o.font || TITLE_FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || SEPIA; c.globalAlpha = o.a ?? 1; c.fillText(str, x, yy); c.globalAlpha = 1; };
    const divider=()=>{}; // La costura sigue la anchura de cada sección.
    if(!tab&&this.localMap)survey(this,g,bx,by,bw,s,ink);
    else if (tab === 0) this.drawPauseMap(g, bx, by, bw, bh, Z, ink, divider);
    else if (tab === 1) this.drawPauseEquip(g, bx, by, bw, bh, Z, ink, divider);
    else if (tab === 2) this.drawPauseBestiary(g, bx, by, bw, bh, Z, ink, divider);
    else if(tab===4) notebook(this,g,bx,by,bw,Z,ink,divider);
    else this.drawPauseSisters(g, bx, by, bw, bh, Z, ink, divider);
    const bot = !tab?[['Intro','Seguir'],['K',this.localMap?'Bosque':'Zona'],['Q E','Pestaña'],['T','Título'],['P','Ajustes']]:tab === 4 && f[lessonOrder[this.pauseSel||0]] ? [['Intro', 'Seguir'], ['Q E', 'Pestaña'], ['K', 'Repetir'], ['P', 'Ajustes']] : tab === 1
      ? [['Intro', 'Seguir'], ['Q E', 'Pestaña'], ['K', 'Equipar'], ['T', 'Título'], ['P', 'Ajustes']]
      : [['Intro', 'Seguir'], ['Q E', 'Pestaña'], ['T', 'Título'], ['P', 'Ajustes']];
    this.hints(bot, W / 2, by + bh + 2 * s, 1, tab<=1 ? 17 : 19, Z + 50);
  }
  drawPauseMap(g, bx, by, bw, bh, Z, ink, divider) {
    const c = this.x, s = this.s, sv = g.save, f = sv.flags, T = g.time, lx = bx + 114 * s;
    const count=sv.maxHp/2,cols=8;
    for(let i=0;i<count;i+=cols)this.sapTwig(lx+10*s,by+(58+59*i/cols)*s,Math.min(cols,count-i),Math.max(0,sv.hp-i*2),T,{r:count>6?11:14,z:Z+30});
    // contadores compactos (2x2)
    const y1 = by + 197 * s, y2 = by + 243 * s;
    this.drop3(lx + 14 * s, y1, 15 * s, 'dew', 1, Z + 50); this.fat(String(sv.dew), lx + 40 * s, y1 + 2 * s, 26, { base: 'middle' });
    this.item('pine', lx + 154 * s, y1, 40 * s, Z + 50, { lry: .44*Math.sin(T * 1.5), rz: 0.15 }); this.fat(`${f.pines || 0}/${PINES}`, lx + 180 * s, y1 + 2 * s, 24, { base: 'middle' });
    this.acorn3(lx + 14 * s, y2, 26 * s, Z + 50, true); this.fat(`${f.husks || 0}/${SISTERS}`, lx + 40 * s, y2 + 2 * s, 24, { base: 'middle' });
    this.tal3(lx + 154 * s, y2, 28 * s, Z + 50, [0.95, 0.76, 0.28], !(f.eq && f.eq.length)); this.fat(`${(f.eq || []).length}/${MAX_EQUIP}`, lx + 180 * s, y2 + 2 * s, 24, { base: 'middle' });
    // hoja y sámara
    const ys = by + 342 * s, R = 41 * s;
    this.slice(lx + R, ys, R, Z + 26, f.leaf ? {} : { tint: [0.7, 0.68, 0.64, 1] }); if (f.leaf) { this.blade3(lx + R, ys, R * 1.55, -0.6, Z + 70); ink('La Marcescente', lx + R, ys + R + 22 * s, 17, { it: true }); }
    this.slice(lx + R * 3 + 38 * s, ys, R, Z + 26, f.samara ? {} : { tint: [0.7, 0.68, 0.64, 1] }); if (f.samara) { this.samara3(lx + R * 3 + 38 * s, ys, R * 1.1, Z + 70); ink('Sámara', lx + R * 3 + 38 * s, ys + R + 22 * s, 17, { it: true }); }
    const dvx = bx + bw / 2; divider(dvx);
    // derecha: mapa a tinta de las 11 zonas jugables
    const Zs = {
      raices: ['Las Raíces', 0.0, 0], cima: ['La Cima', 0.26, 0], tocon: ['El Tocón', 0.52, 0], madriguera: ['La Madriguera', 0.92, 0],
      musgal: ['El Musgal', 0.04, 1], arroyo: ['El Arroyo', 0.48, 1], charca: ['La Charca', 0.84, 1],
      hondonada: ['La Hondonada', 0.04, 2], claro: ['El Claro', 0.42, 2], helechal: ['El Helechal', 0.72, 2], ramas: ['Las Ramas', 1.0, 2],
    };
    const cur = g.world.def.id, x0 = dvx + 56 * s, mw = bx + bw - 70 * s - x0;
    const nx = (id) => x0 + mw * Zs[id][1], ny = (id) => by + (74 + Zs[id][2] * 48) * s, seen = (id) => id === cur || f['v_' + id] || (id === 'claro');
    cartography(c,x0,by+74*s,mw,s);
    const edgeSet = new Set(), edges = [];
    const addEdge = (a2, b2) => {
      if (!Zs[a2] || !Zs[b2] || a2 === b2) return;
      const key = a2 < b2 ? a2 + '|' + b2 : b2 + '|' + a2;
      if (!edgeSet.has(key)) { edgeSet.add(key); edges.push([a2, b2]); }
    };
    for (const id in Zs) { const def = ZONES[id]; if (def && def.exits) for (const ex of def.exits) addEdge(id, ex.to); }
    for (const [a2, b2] of [['claro', 'arroyo'], ['claro', 'hondonada'], ['claro', 'helechal'], ['arroyo', 'charca'], ['charca', 'madriguera'], ['arroyo', 'tocon'], ['tocon', 'cima']]) addEdge(a2, b2);
    if (!edges.some((q) => q.includes('ramas'))) addEdge('helechal', 'ramas');
    if (!edges.some((q) => q.includes('musgal'))) addEdge('arroyo', 'musgal');
    if (!edges.some((q) => q.includes('raices'))) addEdge('musgal', 'raices');
    c.lineCap = 'round'; c.lineWidth = 2.6 * s; c.setLineDash([2 * s, 7 * s]);
    for (const [a2, b2] of edges) { if(!seen(a2)&&!seen(b2))continue; c.strokeStyle = seen(a2) && seen(b2) ? '#b0481a' : 'rgba(90,56,20,0.36)'; c.beginPath(); c.moveTo(nx(a2), ny(a2)); c.lineTo(nx(b2), ny(b2)); c.stroke(); }
    c.setLineDash([]); c.lineCap = 'butt';
    const amb = { hondonada: 'chest_hondonada_c', helechal: 'chest_helechal_c', madriguera: 'chest_madriguera_a', raices: 'chest_raices_a' };
    for (const id in Zs) {
      const x = nx(id), yy = ny(id), on = seen(id), zs = zoneStats(id, f);
      if(!on){c.beginPath();c.arc(x,yy,3.3*s,0,7);c.fillStyle='#885c3a61';c.fill();continue;}
      c.beginPath(); c.arc(x, yy, (id === cur ? 9.5 : 7.5) * s, 0, 7); c.fillStyle = on ? '#b0481a' : '#e8d7a8'; c.fill(); c.lineWidth = 2.2 * s; c.strokeStyle = on ? OUT : 'rgba(90,56,20,0.6)'; c.stroke();
      if (amb[id] && f[amb[id]]) { c.beginPath(); c.arc(x + 11 * s, yy - 9 * s, 4.6 * s, 0, 7); c.fillStyle = '#ffb52e'; c.fill(); c.lineWidth = 1.5 * s; c.strokeStyle = OUT; c.stroke(); }
      if (on && zs.pt + zs.ht > 0 && zs.p >= zs.pt && zs.h >= zs.ht) {
        const sx = x - 12 * s, sy = yy - 9 * s, r1 = 6 * s, r2 = 2.4 * s;
        c.beginPath(); for (let k = 0; k < 10; k++) { const ang = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r2 : r1; if (k) c.lineTo(sx + Math.cos(ang) * rr, sy + Math.sin(ang) * rr); else c.moveTo(sx + Math.cos(ang) * rr, sy + Math.sin(ang) * rr); } c.closePath();
        c.fillStyle = '#ffd652'; c.fill(); c.lineWidth = 1.3 * s; c.strokeStyle = OUT; c.stroke();
      }
      ink(on ? Zs[id][0] : '·', x, yy + 20 * s, 15, { w: id === cur ? 700 : 500, a: on ? 1 : 0.5 });
      if (id === cur) this.acorn3(x - 18 * s, yy - 14 * s - Math.abs(Math.sin(T * 3.2)) * 4 * s, 18 * s, Z + 60);
    }
    if (f.sealHint || f.ambers) ink(f.ambers>3?'Ámbar 3/3  +1':`Ámbar ${f.ambers || 0}/3`, x0 + mw + 22 * s, by + 46 * s, 15, { align: 'right', w: 700 });
    const cs = zoneStats(cur, f), cparts = [];
    if (cs.pt) cparts.push(`Piñones ${cs.p}/${cs.pt}`);
    if (cs.ht) cparts.push(`Hermanas ${cs.h}/${cs.ht}`);
    if (cparts.length) ink(`${(Zs[cur] && Zs[cur][0]) || g.world.def.name}: ${cparts.join(' · ')}`, x0 + mw * 0.5, by + 210 * s, 14, { it: true, col: '#6b421a' });
    // controles en dos columnas (incluyendo Aire + J · Caída)
    const note = lineOfTravel(f,cur);
    c.strokeStyle='rgba(128,70,25,.4)';c.lineWidth=1.1*s;
    for(const dy of [104,164]){c.beginPath();c.moveTo(lx-20*s,by+dy*s);c.quadraticCurveTo(lx+80*s,by+(dy-4)*s,lx+225*s,by+dy*s);c.stroke();}
    const lines = this.wrap(note,258*s,'italic 600 '+Math.round(17*s)+'px '+TITLE_FONT);
    lines.forEach((v,i)=>ink(v,lx+100*s,by+(134+(i-(lines.length-1)/2)*19)*s,17,{it:true,col:'#76351d'}));
    const rows = [
      ['W A S D', 'Mover'], ['J', 'Hoja', 'leaf'], ['L', 'Sombrero'], ['I', 'Sámara', 'samara'],
      [f.ball?'K (mantén)':'K',f.ball?'Bola · Soltar':'Rodar · Hablar'], ['J (mantener)', 'Vendaval', 'gust'],
      ['Espacio', f.glide ? 'Saltar · Planear' : 'Saltar'], ['Aire + J', 'Caída', 'leaf'],
      ...(!g.input.usedPad?[['U','Solo rodar']]:[]),['Mayús', 'Fijar'], ['Q E', 'Cámara'], ['R', 'Llamar a la hoja', 'leaf'],
    ].filter((q) => !q[2] || f[q[2]]), half = Math.ceil(rows.length / 2);
    this.zk = Z + 30;
    rows.forEach((q, k) => {
      const col = k < half ? 0 : 1, x = dvx + (col ? 192 : 17) * s, yy = by + 240 * s + (k - col * half) * (half===6?32:37) * s, kh = 25 * s, kw = Math.round(this.keyW(q[0], kh));
      this.key(q[0], x + (col?78:94) * s - kw, yy, kh);
      ink(q[1], x + (col?85:101) * s, yy + s, 16, { align: 'left', font: UI_FONT, w: 600 });
    });
    this.zk = null;
  }
  drawPauseEquip(g, bx, by, bw, bh, Z, ink, divider) {
    const c = this.x, s = this.s, f = g.save.flags, eq = f.eq || [], T = g.time;
    const sel = clamp(this.pauseSel || 0, 0, TALISMANS.length + 1), dvx = bx + bw / 2, zHi = Z + 6 + 15 * s;
    const lx0 = bx + 42 * s, lw = dvx - lx0 - 18 * s;
    ink(`Talismanes de corteza (${eq.length}/${MAX_EQUIP})`, lx0, by + 58 * s, 19, { align: 'left', w: 700 });
    for (let k = 0; k < MAX_EQUIP; k++) {
      const sx = dvx - 26 * s - (MAX_EQUIP - 1 - k) * 18 * s, sy = by + 58 * s, filled = k < eq.length;
      c.beginPath(); c.arc(sx, sy, 6 * s, 0, 7);
      c.fillStyle = filled ? '#d98a22' : 'rgba(90,56,20,0.16)'; c.fill();
      c.lineWidth = 1.6 * s; c.strokeStyle = OUT; c.stroke();
    }
    const drawRow = (idx, ry, dotCol, leftTxt, rightTxt, unlocked, badge = false) => {
      const isSel = idx === sel;
      if (isSel) {
        this.flat(lx0 + lw / 2, ry, lw + 12 * s, 32 * s, zHi, [0.76, 0.56, 0.24, 0.28]);
        c.strokeStyle = 'rgba(130,68,20,0.75)'; c.lineWidth = 1.8 * s; this.rr(lx0 - 6 * s, ry - 16 * s, lw + 12 * s, 32 * s, 6 * s); c.stroke();
      }
      c.beginPath(); c.arc(lx0 + 12 * s, ry, 6.5 * s, 0, 7);
      c.fillStyle = unlocked ? dotCol : 'rgba(90,72,56,0.22)'; c.fill();
      c.lineWidth = 1.6 * s; c.strokeStyle = unlocked ? OUT : 'rgba(90,56,20,0.45)'; c.stroke();
      ink(leftTxt, lx0 + 28 * s, ry + 1 * s, 17, { align: 'left', font: UI_FONT, w: isSel ? 700 : 600, a: unlocked ? 1 : 0.48 });
      if (rightTxt) {
        if (badge) {
          c.font = `700 ${Math.round(12 * s)}px ${UI_FONT}`; const bw2 = c.measureText(rightTxt).width + 16 * s;
          c.fillStyle = '#9c4016'; this.rr(lx0 + lw - bw2, ry - 10 * s, bw2, 20 * s, 6 * s); c.fill();
          ink(rightTxt, lx0 + lw - bw2 / 2, ry + 0.5 * s, 12, { font: UI_FONT, w: 700, col: '#fff4d4' });
        } else ink(rightTxt, lx0 + lw - 4 * s, ry + 1 * s, 15, { align: 'right', font: UI_FONT, w: 600, col: unlocked ? '#6b421a' : 'rgba(90,56,20,0.45)' });
      }
    };
    TALISMANS.forEach((tal, i) => {
      const has = !!f['t_' + tal.id], isEq = eq.includes(tal.id);
      drawRow(i, by + 94 * s + i * 36 * s, rgbCss(tal.col), has ? tal.name : '???', isEq ? 'Equipado' : '', has, true);
    });
    // separador de atuendo
    c.strokeStyle = 'rgba(90,56,20,0.35)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(lx0, by + 310 * s); c.lineTo(lx0 + lw, by + 310 * s); c.stroke();
    ink('Atuendo', lx0, by + 324 * s, 14, { align: 'left', it: true, col: '#7a4a1e' });
    const scIdx = f.scarf | 0, scNames = ['Azul', 'Amapola', 'Escarcha'], scCols = ['#347ef2', '#d43622', '#dce8f6'];
    const scCount = 1 + (f.br_scarf1 ? 1 : 0) + (f.br_scarf2 ? 1 : 0);
    drawRow(TALISMANS.length, by + 354 * s, scCols[scIdx], 'Bufanda', scNames[scIdx], true);
    const hasCap = !!(f.br_cap || f.goldCap);
    drawRow(TALISMANS.length + 1, by + 392 * s, f.goldCap ? '#e8b83a' : '#8c5a2c', 'Sombrero', f.goldCap ? 'Oro viejo' : 'Clásico', true);
    divider(dvx);
    // derecha: tarjeta de detalle
    const rx0 = dvx + 24 * s, rw = bx + bw - 34 * s - rx0, rcx = rx0 + rw / 2;
    this.flat(rcx, by + 232 * s, rw, 356 * s, zHi, [0.68, 0.52, 0.28, 0.14]);
    c.strokeStyle = 'rgba(90,56,20,0.35)'; c.lineWidth = 1.6 * s; this.rr(rx0, by + 54 * s, rw, 356 * s, 10 * s); c.stroke();
    const py = by + 136 * s;
    if (sel < TALISMANS.length) {
      const tal = TALISMANS[sel], has = !!f['t_' + tal.id], isEq = eq.includes(tal.id);
      this.slice(rcx, py, 50 * s, Z + 26, has ? {} : { tint: [0.7, 0.68, 0.64, 1] });
      if (has) this.put(this.QW, g.mats.glowAdd, rcx, py, Z + 42, { w: 102 * s, h: 102 * s, tint: [tal.col[0], tal.col[1], tal.col[2], 0.28] });
      this.tal3(rcx, py, 56 * s, Z + 66, tal.col, !has);
      ink(has ? tal.name : 'Talismán desconocido', rcx, by + 216 * s, 24, { w: 700 });
      ink(isEq ? 'Equipado · Pulsa K para quitar' : has ? (eq.length >= MAX_EQUIP ? 'Espacios llenos (3/3) · Quita uno primero' : 'Sin equipar · Pulsa K para equipar') : 'Sin descubrir', rcx, by + 246 * s, 15, { it: true, col: isEq ? '#9c4016' : '#6b4a24' });
      c.strokeStyle = 'rgba(90,56,20,0.3)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(rx0 + 44 * s, by + 268 * s); c.lineTo(rx0 + rw - 44 * s, by + 268 * s); c.stroke();
      const body = has ? tal.desc : `Pista: ${tal.hint}`, lines = this.wrap(body, rw - 54 * s, `${has ? '' : 'italic '}500 ${Math.round(17 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => ink(ln, rcx, by + 302 * s + k * 26 * s, 17, { it: !has, w: 500 }));
    } else if (sel === TALISMANS.length) {
      const H = g.G.hero, m = g.mats, sv2 = [null, { tint: [4.5, 0.3, 0.18, 1] }, { tint: [4.6, 1.9, 1.05, 1] }][scIdx];
      this.slice(rcx, py, 50 * s, Z + 26);
      const q = Object.assign({ sc: 120 * s, oy: -0.26, lry: T * 1.15, lrx: 0.25 }, sv2 || {});
      this.put(H.scarf, m.plainLit, rcx, py, Z + 66, q);
      this.put(H.ribbon, m.plainLit, rcx, py, Z + 66, Object.assign({}, q, { m: M4.trs(-0.13, 0.31, -0.27, 0, -2.6, 0, 0.065, 0.26, 0.065) }));
      this.put(H.ribbonTip, m.plainLit, rcx, py, Z + 66, Object.assign({}, q, { m: M4.trs(-0.13, 0.09, -0.4, 0, -2.5, 0, 0.072, 0.22, 0.072) }));
      ink(['Bufanda azul', 'Bufanda de amapola', 'Bufanda de escarcha'][scIdx], rcx, by + 216 * s, 24, { w: 700 });
      ink(scCount > 1 ? `Desbloqueadas: ${scCount}/3 · Pulsa K para cambiar` : 'Trae piñones dorados a Doña Brillos', rcx, by + 246 * s, 15, { it: true, col: '#6b4a24' });
      c.strokeStyle = 'rgba(90,56,20,0.3)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(rx0 + 44 * s, by + 268 * s); c.lineTo(rx0 + rw - 44 * s, by + 268 * s); c.stroke();
      const desc = ['Pluma del arrendajo anudada al cuello. Clásica, ligera y con buen vuelo.', 'Roja como el verano. Regalo repetido de Doña Brillos por cuatro piñones dorados.', 'Blanca como la primera helada. Elegante, dice Doña Brillos.'][scIdx];
      this.wrap(desc, rw - 54 * s, `500 ${Math.round(17 * s)}px ${TITLE_FONT}`).forEach((ln, k) => ink(ln, rcx, by + 302 * s + k * 26 * s, 17, { w: 500 }));
    } else {
      const H = g.G.hero, m = g.mats;
      this.slice(rcx, py, 50 * s, Z + 26);
      this.put(H.cap, m.cap, rcx, py, Z + 66, Object.assign({ sc: 96 * s, oy: -0.18, lry: T * 1.15, lrx: 0.22 }, f.goldCap ? { tint: [1.7, 1.35, 0.5, 1] } : {}));
      ink(f.goldCap ? 'Sombrero de oro viejo' : 'Sombrero de bellota', rcx, by + 216 * s, 24, { w: 700 });
      ink(hasCap ? 'Pulsa K para alternar' : `Consigue los ${PINES} piñones dorados`, rcx, by + 246 * s, 15, { it: true, col: '#6b4a24' });
      c.strokeStyle = 'rgba(90,56,20,0.3)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(rx0 + 44 * s, by + 268 * s); c.lineTo(rx0 + rw - 44 * s, by + 268 * s); c.stroke();
      const desc = f.goldCap ? 'Reliquia de la abuela de Doña Brillos. El bosque entero sabe que encontraste todos los piñones.' : 'Duro, cómodo y fiable. Si lo bajas justo a tiempo, devuelve cualquier golpe.';
      this.wrap(desc, rw - 54 * s, `500 ${Math.round(17 * s)}px ${TITLE_FONT}`).forEach((ln, k) => ink(ln, rcx, by + 302 * s + k * 26 * s, 17, { w: 500 }));
    }
  }
  drawPauseBestiary(g, bx, by, bw, bh, Z, ink, divider) {
    const c = this.x, s = this.s, f = g.save.flags, dvx = bx + bw / 2, zHi = Z + 6 + 15 * s;
    const sel = clamp(this.pauseSel || 0, 0, BESTIARY.length - 1), VIS = 8;
    const seen = BESTIARY.filter((q) => (f['bst_' + q.id] || 0) > 0).length;
    const lx0 = bx + 40 * s, lw = dvx - lx0 - 20 * s;
    ink(`Cuaderno del bosque (${seen}/${BESTIARY.length})`, lx0, by + 58 * s, 19, { align: 'left', w: 700 });
    const start = clamp(sel - 3, 0, Math.max(0, BESTIARY.length - VIS));
    if (start > 0) ink('▲', lx0 + lw / 2, by + 79 * s, 12, { col: '#8a5520' });
    if (start + VIS < BESTIARY.length) ink('▼', lx0 + lw / 2, by + 402 * s, 12, { col: '#8a5520' });
    // barra de desplazamiento
    const trkX = dvx - 10 * s, trkY0 = by + 88 * s, trkH = 304 * s, thH = Math.max(24 * s, trkH * VIS / BESTIARY.length);
    const thY = trkY0 + (trkH - thH) * (BESTIARY.length > VIS ? start / (BESTIARY.length - VIS) : 0);
    c.fillStyle = 'rgba(90,56,20,0.16)'; this.rr(trkX, trkY0, 4 * s, trkH, 2 * s); c.fill();
    c.fillStyle = 'rgba(130,68,20,0.65)'; this.rr(trkX, thY, 4 * s, thH, 2 * s); c.fill();
    const gCol = { Enemigo: '#b54524', Jefe: '#c47b16', Vecino: '#3a7a34' };
    for (let k = 0; k < VIS && start + k < BESTIARY.length; k++) {
      const idx = start + k, entry = BESTIARY[idx], st = f['bst_' + entry.id] || 0, isSel = idx === sel, ry = by + 104 * s + k * 37 * s;
      if (isSel) {
        this.flat(lx0 + lw / 2, ry, lw + 10 * s, 32 * s, zHi, [0.76, 0.56, 0.24, 0.28]);
        c.strokeStyle = 'rgba(130,68,20,0.75)'; c.lineWidth = 1.8 * s; this.rr(lx0 - 5 * s, ry - 16 * s, lw + 10 * s, 32 * s, 6 * s); c.stroke();
      }
      c.beginPath(); c.arc(lx0 + 10 * s, ry, 5 * s, 0, 7);
      c.fillStyle = st ? (gCol[entry.group] || '#8a5520') : 'rgba(90,72,56,0.22)'; c.fill();
      c.lineWidth = 1.4 * s; c.strokeStyle = st ? OUT : 'rgba(90,56,20,0.4)'; c.stroke();
      ink(st ? entry.name : '???', lx0 + 24 * s, ry + 1 * s, 16, { align: 'left', font: UI_FONT, w: isSel ? 700 : 600, a: st ? 1 : 0.45 });
      if (st >= 2) ink('★', lx0 + lw - 6 * s, ry + 1 * s, 15, { align: 'right', col: '#c87e14' });
      else if (st === 1) ink(entry.group, lx0 + lw - 6 * s, ry + 1 * s, 12, { align: 'right', font: UI_FONT, w: 600, col: '#7a5228', a: 0.78 });
    }
    divider(dvx);
    // derecha: ficha del espécimen
    const entry = BESTIARY[sel], st = f['bst_' + entry.id] || 0;
    const rx0 = dvx + 22 * s, rw = bx + bw - 34 * s - rx0, rcx = rx0 + rw / 2;
    if (st > 0) {
      this.slice(rcx, by + 122 * s, 48 * s, Z + 26);
      etching(this,entry,rcx-133*s,by+120*s,1.13*s);
      this.bestiary3(g, entry.id, rcx, by + 122 * s, Z + 66);
      if(entry.group!=='Vecino'){
        ink('Fig. '+String(sel+1).padStart(2,'0'),rcx-134*s,by+176*s,14,{it:true,col:'#76351d'});
        ink('✦',rcx+129*s,by+89*s,22,{col:'#ae6223'});
        const cues=['Escarba','Zumba','Se hincha','Se enrolla','Hila','Gotea','Excava','Se encoge','Arremete','Barre','Escucha'];
        ink(cues[sel],rcx+129*s,by+121*s,19,{it:true,col:'#783a2c'});
        ink('—  ·  —',rcx+129*s,by+152*s,16,{col:'#ae6223'});
      }
      ink(entry.name, rcx, by + 194 * s, 23, { w: 700 });
      ink(entry.title, rcx, by + 220 * s, 15, { it: true, col: '#7a4b20' });
      const badge = entry.group === 'Vecino' ? 'Vecino' : st >= 2 ? 'Derrotado' : 'Avistado';
      const bCol = entry.group === 'Vecino' ? '#3a6e32' : st >= 2 ? '#b0481a' : '#7a5c36';
      c.font = `700 ${Math.round(12 * s)}px ${UI_FONT}`; const bw2 = c.measureText(badge).width + 20 * s;
      c.fillStyle = bCol; this.rr(rcx - bw2 / 2, by + 234 * s, bw2, 20 * s, 6 * s); c.fill();
      ink(badge, rcx, by + 244.5 * s, 12, { font: UI_FONT, w: 700, col: '#fff6dc' });
      // marco de nota de La Marcescente
      this.flat(rcx, by + 336 * s, rw - 12 * s, 144 * s, zHi, [0.68, 0.52, 0.28, 0.14]);
      c.strokeStyle = 'rgba(130,68,20,0.4)'; c.lineWidth = 1.5 * s; this.rr(rx0 + 6 * s, by + 264 * s, rw - 12 * s, 144 * s, 8 * s); c.stroke();
      ink('— Nota de La Marcescente', rx0 + 22 * s, by + 284 * s, 14, { align: 'left', it: true, col: '#a0441a', w: 700 });
      const lines = this.wrap(entry.note, rw - 46 * s, `500 ${Math.round(16 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => ink(ln, rx0 + 22 * s, by + 312 * s + k * 23 * s, 16, { align: 'left', w: 500 }));
    } else {
      this.slice(rcx, by + 150 * s, 48 * s, Z + 26, { tint: [0.68, 0.65, 0.6, 1] });
      ink('?', rcx, by + 154 * s, 42, { w: 700, col: '#5a432b', a: 0.6 });
      ink('???', rcx, by + 232 * s, 26, { w: 700, a: 0.65 });
      ink('Todavía no nos hemos cruzado con esto.', rcx, by + 276 * s, 17, { it: true, col: '#6b4a24', a: 0.85 });
    }
  }
  drawPauseSisters(g, bx, by, bw, bh, Z, ink, divider) {
    const c = this.x, s = this.s, f = g.save.flags, dvx = bx + bw / 2, zHi = Z + 6 + 15 * s;
    const sel = clamp(this.pauseSel || 0, 0, SIS_KEYS.length - 1), VIS = 8;
    const lx0 = bx + 40 * s, lw = dvx - lx0 - 20 * s;
    ink(`Las doce hermanas (${f.husks || 0}/${SISTERS})`, lx0, by + 58 * s, 19, { align: 'left', w: 700 });
    const start = clamp(sel - 3, 0, Math.max(0, SIS_KEYS.length - VIS));
    if (start > 0) ink('▲', lx0 + lw / 2, by + 79 * s, 12, { col: '#8a5520' });
    if (start + VIS < SIS_KEYS.length) ink('▼', lx0 + lw / 2, by + 402 * s, 12, { col: '#8a5520' });
    const trkX = dvx - 10 * s, trkY0 = by + 88 * s, trkH = 304 * s, thH = Math.max(24 * s, trkH * VIS / SIS_KEYS.length);
    const thY = trkY0 + (trkH - thH) * (SIS_KEYS.length > VIS ? start / (SIS_KEYS.length - VIS) : 0);
    c.fillStyle = 'rgba(90,56,20,0.16)'; this.rr(trkX, trkY0, 4 * s, trkH, 2 * s); c.fill();
    c.fillStyle = 'rgba(130,68,20,0.65)'; this.rr(trkX, thY, 4 * s, thH, 2 * s); c.fill();
    for (let k = 0; k < VIS && start + k < SIS_KEYS.length; k++) {
      const idx = start + k, hid = SIS_KEYS[idx], found = !!f['h_' + hid], isSel = idx === sel, ry = by + 104 * s + k * 37 * s;
      if (isSel) {
        this.flat(lx0 + lw / 2, ry, lw + 10 * s, 32 * s, zHi, [0.76, 0.56, 0.24, 0.28]);
        c.strokeStyle = 'rgba(130,68,20,0.75)'; c.lineWidth = 1.8 * s; this.rr(lx0 - 5 * s, ry - 16 * s, lw + 10 * s, 32 * s, 6 * s); c.stroke();
      }
      ink(String(idx + 1).padStart(2, '0'), lx0 + 12 * s, ry + 1 * s, 13, { font: UI_FONT, w: 700, col: '#8a5e32', a: found ? 0.9 : 0.45 });
      c.beginPath(); c.arc(lx0 + 34 * s, ry, 5 * s, 0, 7);
      c.fillStyle = found ? '#d48d24' : 'rgba(90,72,56,0.18)'; c.fill();
      c.lineWidth = 1.4 * s; c.strokeStyle = found ? OUT : 'rgba(90,56,20,0.4)'; c.stroke();
      if(found)pressed(c,lx0+34*s,ry,9*s,flowerIndex(hid));
      ink(found ? SIS[hid][0] : 'Cáscara sin contar', lx0 + 48 * s, ry + 1 * s, 16, { align: 'left', font: found ? UI_FONT : TITLE_FONT, it: !found, w: isSel ? 700 : 600, a: found ? 1 : 0.52 });
    }
    divider(dvx);
    // derecha: detalle de la hermana seleccionada
    const hid = SIS_KEYS[sel], found = !!f['h_' + hid];
    const rx0 = dvx + 22 * s, rw = bx + bw - 34 * s - rx0, rcx = rx0 + rw / 2;
    this.slice(rcx, by + 136 * s, 50 * s, Z + 26, found ? {} : { tint: [0.7, 0.68, 0.64, 1] });
    this.acorn3(rcx, by + 138 * s, 46 * s, Z + 66, true, found ? {} : { tint: [0.42, 0.4, 0.38, 1] });
    if (found) {
      for(const d of [-1,1]){
        c.save();c.translate(rcx,by+140*s);c.scale(d*s,s);
        c.strokeStyle='#6b713b';c.lineWidth=2.3;c.lineCap='round';
        c.beginPath();c.moveTo(48,26);c.quadraticCurveTo(100,30,111,-21);c.stroke();
        for(let i=0;i<4;i++){
          const t=(i+1)/6;
          const x=48+104*t-41*t*t, y=26+8*t-55*t*t;
          for(const j of [1,-1]){
            c.save();c.translate(x,y);c.rotate(-t*1.1+j*.73);
            c.fillStyle=j===1?'#77954b':'#426442';c.beginPath();c.ellipse(9,0,9,3.8,0,0,Math.PI*2);c.fill();c.restore();
          }
        }
        pressed(c,110,-21,23,flowerIndex(hid)); c.restore();
      }
      ink(SIS[hid][0], rcx, by + 216 * s, 28, { w: 700 });
      ink(`Hermana · ${sel + 1} de ${SISTERS}`, rcx, by + 244 * s, 15, { it: true, col: '#9c4a18' });
      this.flat(rcx, by + 336 * s, rw - 16 * s, 132 * s, zHi, [0.68, 0.52, 0.28, 0.14]);
      c.strokeStyle = 'rgba(130,68,20,0.4)'; c.lineWidth = 1.5 * s; this.rr(rx0 + 8 * s, by + 270 * s, rw - 16 * s, 132 * s, 8 * s); c.stroke();
      const quote = `«${cleanText(SIS[hid][1])}»`, lines = this.wrap(quote, rw - 54 * s, `italic 500 ${Math.round(18 * s)}px ${TITLE_FONT}`);
      const baseY = by + 336 * s - (lines.length - 1) * 14 * s;
      lines.forEach((ln, k) => ink(ln, rcx, baseY + k * 28 * s, 18, { it: true, w: 500 }));
    } else {
      ink('Cáscara sin contar', rcx, by + 218 * s, 24, { w: 700, a: 0.72 });
      ink('Todavía suena a hueco en algún rincón del bosque.', rcx, by + 248 * s, 14, { it: true, col: '#7a5228' });
      this.flat(rcx, by + 336 * s, rw - 16 * s, 120 * s, zHi, [0.68, 0.52, 0.28, 0.12]);
      c.strokeStyle = 'rgba(90,56,20,0.32)'; c.lineWidth = 1.4 * s; this.rr(rx0 + 8 * s, by + 276 * s, rw - 16 * s, 120 * s, 8 * s); c.stroke();
      ink('Pista', rcx, by + 300 * s, 14, { font: UI_FONT, w: 700, col: '#9c4a18' });
      const hint = SIS_HINTS[hid] || 'Escucha bien entre las raíces.';
      const lines = this.wrap(hint, rw - 54 * s, `italic 500 ${Math.round(17 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => ink(ln, rcx, by + 332 * s + k * 25 * s, 17, { it: true, w: 500 }));
    }
  }
}

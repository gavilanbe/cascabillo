// Interfaz en un lienzo 2D por encima del juego: savia, rocío, diálogos, rótulos y menús.
import { clamp, lerp, smooth, damp, M4 } from '../engine/math.js';
import { MB } from '../engine/mesh.js';
import { material } from '../engine/gl.js';
import { tube } from './models.js';
import { pineKit, keyKit } from './things.js';
import { ITEMS } from './items.js';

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

export class UI {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.dialog = null; this.prompt = null; this.promptA = 0; this.bars = 0; this.barsT = 0; this.zoneT = 9; this.zoneName = '';
    this.card = null; this.cardA = 0; this.banner = null; this.boss = null; this.bossA = 0; this.bossShow = 0;
    this.heartShake = 0; this.heartPulse = 0; this.dewPulse = 0; this.dewShown = 0; this.hud = 0; this.hudT = 0; this.menu = null; this.pause = false; this.titleA = 0; this.fin = 0; this.toast = null; this.black = 0; this.bossLag = 1; this.pauseA = 0; this.dlgA = 0;
  }
  // Marcas en el texto: *énfasis*  ~ondulado~  ^grito^  y | para una pausa.
  say(who, name, text, opts = {}) {
    const chars = []; let st = '', pause = 0;
    for (const ch of text) { if (ch === '*') st = st === 'em' ? '' : 'em'; else if (ch === '~') st = st === 'wave' ? '' : 'wave'; else if (ch === '^') st = st === 'shout' ? '' : 'shout'; else if (ch === '|') pause += 0.38; else { chars.push({ ch, st, pause }); pause = 0; } }
    this.dialog = { who, name, text: chars.map((q) => q.ch).join(''), chars, laid: false, t: 0, end: 1e9, shown: 0, done: false, voice: opts.voice || 'talk', cps: opts.cps || 44, accent: opts.accent || null, choice: opts.choice || null, sel: 0, born: 0 };
  }
  showZone(name) { this.zoneName = name; this.zoneT = 0; }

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
      if (g.input.hit('action') || g.input.hit('attack') || (window.__botSkip && d.born > 1.2)) {
        if (!d.done) { d.t = d.end + 1; d.shown = d.chars.length; d.done = true; } else { d.closed = true; d.result = d.sel; this.dialog = null; g.sfx('next'); }
      }
    }
    this.promptA = damp(this.promptA, this.prompt && !this.dialog ? 1 : 0, 14, dt);
    this.bars = damp(this.bars, this.barsT, 5, dt); this.hud = damp(this.hud, this.hudT, 6, dt);
    this.zoneT += dt; this.heartShake = Math.max(0, this.heartShake - dt * 2.5); this.heartPulse = Math.max(0, this.heartPulse - dt * 2.5); this.dewPulse = Math.max(0, this.dewPulse - dt * 4);
    this.dewShown = this.dewShown < g.save.dew ? Math.min(g.save.dew, this.dewShown + Math.max(1, (g.save.dew - this.dewShown) * dt * 8)) : g.save.dew;
    this.cardA = damp(this.cardA, this.card ? 1 : 0, this.card ? 3 : 5, dt);
    if (this.plate) { this.plateShown = this.plate; this.plate.t += dt; } this.plateA = damp(this.plateA || 0, this.plate ? 1 : 0, this.plate ? 6 : 9, dt);
    this.bossShow = damp(this.bossShow, this.boss && !this.boss.dead && this.boss.st !== 'sleep' ? 1 : 0, 4, dt);
    if (this.boss) { this.bossA = damp(this.bossA, clamp(this.boss.hp / this.boss.maxHp, 0, 1), 9, dt); this.bossLag = Math.max(this.bossA, this.bossLag - dt * 0.22); }
    this.dlgA = damp(this.dlgA, this.dialog ? 1 : 0, 16, dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.d) this.banner = null; }
    if (this.toast) { this.toast.t += dt; if (this.toast.t > 3.2) this.toast = null; }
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
    if (!d.laid) this.layDialog(d, mw, font(28, ''), true);
    const lh = 40 * s, th = d.lines * lh, y0 = H - 74 * s - th + lh * 0.75 - H * 0.115 * this.bars * 0.3;
    c.save(); c.globalAlpha = a; const bg = c.createLinearGradient(0, y0 - 110 * s, 0, H); bg.addColorStop(0, 'rgba(6,12,8,0)'); bg.addColorStop(0.45, 'rgba(6,12,8,0.72)'); bg.addColorStop(1, 'rgba(6,12,8,0.9)'); c.fillStyle = bg; c.fillRect(0, y0 - 110 * s, W, H - y0 + 110 * s);
    this.flourish(W / 2, y0 - 44 * s, 150 * s * Math.min(1, d.born * 3), a);
    this.sh(8, 2, 'rgba(0,0,0,0.8)'); this.glyphs(d, W / 2 - mw / 2, y0, lh, 28, font, '#fbf4dc', '#ffe08a', T); this.sh(); c.globalAlpha = a;
    if (d.done) { c.fillStyle = GOLD; this.diamond(W / 2, y0 + th - lh + 30 * s + Math.sin(T * 6) * 3 * s, 5.5 * s); }
    c.restore();
  }
  logo(cx, y, size, a) {
    const c = this.x, s = this.s; c.save(); c.globalAlpha = a; c.font = `700 ${Math.round(size * s)}px ${TITLE_FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const k = size / 128;
    this.sh(26 * k, 10 * k, 'rgba(0,0,0,0.6)'); c.strokeStyle = '#1c1206'; c.lineWidth = 20 * k * s; c.strokeText('Cascabillo', cx, y + 4 * k * s); this.sh();
    c.strokeStyle = '#5a3410'; c.lineWidth = 10 * k * s; c.strokeText('Cascabillo', cx, y);
    const gr = c.createLinearGradient(0, y - size * 0.72 * s, 0, y + size * 0.1 * s); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.42, '#ffd25e'); gr.addColorStop(0.5, '#f0a83a'); gr.addColorStop(1, '#b45c16'); c.fillStyle = gr; c.fillText('Cascabillo', cx, y);
    c.strokeStyle = 'rgba(255,252,224,0.5)'; c.lineWidth = 1.5 * k * s; c.strokeText('Cascabillo', cx, y - 1.5 * k * s); c.restore();
  }
  // Pausa: un tablón que baja colgado de dos cuerdas, con la hoja de ruta clavada encima.

  // ------------------------------------------------------------ montaje
  resize(w, h) { this.c.width = w; this.c.height = h; this.W = w; this.H = h; this.s = h / 720; if (this.K) this.K.clear(); }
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
    this.item('sap', cx, cy, R / 0.25 * (o.sc ?? 1), z, Object.assign({}, o, { lry: T * 1.1 + cx * 0.02, fill: frac >= 1 ? 1 : frac > 0 ? 0.5 : 0, oy: (o.oy || 0) - 0.02 }));
  }
  blade3(cx, cy, L, rz, z, o = {}) { const G = this.g.G.hero, m = this.g.mats, q = Object.assign({ sc: L / 1.3, rz, oy: -0.52, lry: Math.sin(this.g.time * 1.4 + cx) * 0.45 }, o); this.put(G.blade, m.blade, cx, cy, z, q); this.put(G.hilt, m.plainLit, cx, cy, z, q); }
  samara3(cx, cy, S, z, o = {}) { const G = this.g.G.samara, m = this.g.mats, q = Object.assign({ sc: S / 0.82, rx: 1.05, lry: this.g.time * 0.9, ox: 0, oy: 0 }, o); this.put(G.seed, m.twig, cx, cy, z, q); this.put(G.wing, m.plain, cx, cy, z, q); }
  acorn3(cx, cy, S, z, hollow, o = {}) { this.put(this.g.G.husk, this.g.mats.acorn, cx, cy, z, Object.assign({ sc: S / 0.7, oy: -0.35, lry: this.g.time * 1.2, rz: hollow ? 0.5 : 0, tint: hollow ? [0.62, 0.58, 0.55, 1] : [1.1, 1, 0.9, 1] }, o)); }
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
  key(label, x, y, h) { // ficha de hueso con la letra grabada; devuelve el ancho
    const c = this.x, s = this.s, w = Math.round(this.keyW(label, h)); this.plank(x + w / 2, y, w, Math.round(h), this.zk ?? 30, { mat: 'paper', d: 5, bv: 2.5, ch: 4, tint: [1.12, 1.08, 1, 1] });
    c.font = `${Math.round(h * 0.6)}px ${FAT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a1608'; c.fillText(label, x + w / 2, y + 0.5 * s); return w;
  }
  keyW(label, h) { const c = this.x; c.font = `${Math.round(h * 0.6)}px ${FAT}`; return Math.max(h, c.measureText(label).width + h * 0.62); }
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
    if (this.black > 0) { c.fillStyle = `rgba(6,8,5,${this.black})`; c.fillRect(0, 0, W, H); }
    if (this.bars > 0.004) { const bh = H * 0.115 * this.bars; for (const y of [bh / 2, H - bh / 2]) this.flat(W / 2, y, W, bh, -300, [0.024, 0.031, 0.02, 1]); }
    const hud = this.hud * clamp(1 - this.bars * 2.4, 0, 1);
    if (hud > 0.01 && this.black < 0.9) this.drawHud(g, hud);
    if (this.promptA > 0.02 && this.prompt && hud > 0.5) this.hints([['K', this.prompt]], W / 2, H - 104 * s, this.promptA, 22);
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
    // nombre de la zona
    if (this.zoneT < 4.2 && this.zoneName) {
      const t = this.zoneT, a = smooth(0.3, 1.1, t) * smooth(4.2, 3.2, t), y = H * 0.27;
      this.fat(this.zoneName, W / 2, y, 50, { align: 'center', font: TITLE_FONT, bold: true, a, spacing: lerp(10, 2, smooth(0.3, 2.5, t)) });
      this.flourish(W / 2, y + 26 * s, 210 * s * smooth(0.5, 1.9, t), a);
    }
    // rótulos: presentación de la jefa u objeto conseguido
    if (this.banner) {
      const b = this.banner, k = smooth(0, 0.35, b.t), a = k * smooth(b.d, b.d - 0.4, b.t), item = b.kind === 'item', y = (item ? H * 0.765 : H * 0.2) + (1 - k) * 16 * s;
      this.flourish(W / 2, y - 46 * s, 190 * s * smooth(0.1, 0.8, b.t), a);
      this.fat(b.title, W / 2, y, 44, { align: 'center', font: TITLE_FONT, bold: true, a, spacing: lerp(8, 1.5, smooth(0, 0.7, b.t)), fill: ['#fff2b8', '#e0a030'] });
      if (b.sub) this.text(b.sub, W / 2, y + 34 * s, 22, { align: 'center', a: a * smooth(0.25, 0.7, b.t), font: TITLE_FONT, italic: true, weight: 500, spacing: 1 });
    }
    if (this.toast) { const a = smooth(0, 0.3, this.toast.t) * smooth(3.2, 2.7, this.toast.t); this.hints(this.toast.items, W / 2, H * 0.915, a, 20); }
    if (this.dlgA > 0.01 && (this.dialog || this.lastDlg)) this.drawDialog(g, this.dialog || this.lastDlg, this.dlgA);
    if (this.dialog) this.lastDlg = this.dialog;
    if (this.plateA > 0.01 && this.plateShown) this.drawPlate(g, this.plateShown, this.plateA);
    if (this.skipHint) this.fat('Intro · Saltar', W - 34 * s, H - 20 * s, 15, { align: 'right', a: 0.55, spacing: 1 });
    // tarjetas de texto
    if (this.cardA > 0.01 && this.cardText) {
      const lines = this.wrap(this.cardText, Math.min(W * 0.8, 900 * s), `500 ${Math.round(32 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => this.text(ln, W / 2, (this.black > 0.5 ? H / 2 : H * 0.76) + (k - (lines.length - 1) / 2) * 46 * s, 32, { align: 'center', font: TITLE_FONT, weight: 500, a: this.cardA, outline: this.black > 0.5 ? 0 : 3, blur: 6 }));
    }
    if (this.card) this.cardText = this.card;
    if (this.titleA > 0.01) this.drawTitle(g, this.titleA);
    if (this.fin > 0.01) { this.drawLogo(W / 2, H * 0.42, 0.72, this.fin, 9, false); this.flourish(W / 2, H * 0.47 + 34 * s, 170 * s * this.fin, this.fin); this.text('Fin', W / 2, H * 0.47 + 84 * s, 32, { align: 'center', font: TITLE_FONT, italic: true, weight: 500, a: this.fin * smooth(0.5, 1, this.fin), spacing: 6 }); }
    this.pauseA = damp(this.pauseA, this.pause ? 1 : 0, 14, g.rawDt || 0.016);
    if (this.pauseA > 0.01) this.drawPause(g, this.pauseA);
    // las letras y la tinta van en un lienzo de la misma resolución, compuesto dentro del juego
    const ot = g.r.overlay(this.c); if (!this.ovMat) this.ovMat = material({ t0: ot, mode: 4, blend: 'blend' });
    this.put(this.QW, this.ovMat, W / 2, H / 2, 560, { w: W, h: H });
  }
  drawHud(g, hud) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, sv = g.save, m = 30 * s, off = (1 - hud) * 130 * s;
    // savia: gotas colgando de una ramita que entra por el borde
    this.sapTwig(m + 22 * s, m + 6 * s - off, sv.maxHp / 2, sv.hp, T, { shake: this.heartShake, pulse: this.heartPulse, from: -(m + 34 * s) });
    // rocío: tablilla colgada de dos cuerdas, que se balancea al sumar
    const num = String(Math.floor(this.dewShown)); c.font = `${Math.round(27 * s)}px ${FAT}`; const pw = Math.ceil((c.measureText(num).width + 78 * s) / 6) * 6, ph = 46 * s, py = 30 * s, cx = W - m - pw / 2;
    this.group(cx, -off, Math.sin(T * 1.3) * 0.014 + this.dewPulse * 0.08 * Math.sin(T * 22));
    for (const rx of [-pw / 2 + 16 * s, pw / 2 - 16 * s]) this.put(this.kit(`rope${Math.round(py)}`, () => boardMB(5 * s, py + 12 * s, 4 * s, 1.5 * s, 1, 30 * s).build(g.r)), g.mats.twig, cx + rx, py / 2 - off, 0);
    this.plank(cx, py + ph / 2 - off, pw, ph, 6); this.drop3(cx - pw / 2 + 25 * s, py + ph / 2 - off, 11 * s * (1 + this.dewPulse * 0.3), 'dew', 1, 30);
    if (this.g.save.flags.tkey) this.put(keyKit(this.g), this.g.mats.plain, cx, py + ph + 34 * s - off, 30, { sc: 44 * s, lry: T * 1.6 });
    this.fat(num, cx + pw / 2 - 17 * s, py + ph / 2 + 1 * s - off, 27, { align: 'right', base: 'middle' });
    this.ungroup();
    // lo que lleva: hoja y sámara sobre rodajas de tronco
    const R = 34 * s; let bx = W - m - R, by = H - m - R + off;
    if (sv.flags.samara) { this.slice(bx, by, R, 0); if (!g.samaraOut) this.samara3(bx, by, R * 1.2, 40); this.zk = 70; this.key('I', bx + R * 0.3, by + R * 0.84, 27 * s); bx -= R * 2 + 18 * s; }
    if (sv.flags.leaf) { this.slice(bx, by, R, 0); this.blade3(bx, by, R * 1.75, -0.6, 40); this.zk = 70; this.key('J', bx + R * 0.3, by + R * 0.84, 27 * s); }
    this.zk = null;
  }
  drawDialog(g, d, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time;
    if (!d.who && !d.name) return this.drawCaption(g, d, a);
    const bw = Math.round(Math.min(W - 80 * s, 880 * s)), pad = 46 * s, font = (z, st) => `${st === 'em' || st === 'shout' ? 700 : 500} ${Math.round(z * s)}px ${UI_FONT}`;
    if (!d.laid) this.layDialog(d, bw - pad * 2, font(25, ''), false);
    const pop = 1 + 0.04 * Math.exp(-d.born * 9) * Math.cos(d.born * 22), bh = Math.round((d.lines > 2 ? 176 : 158) * s), bx = W / 2 - bw / 2, by = H - bh - 30 * s - H * 0.115 * this.bars * 0.25 + (1 - a) * (bh + 60 * s);
    const acc = d.accent || '#b0481a', P = { px: W / 2, py: by + bh, sc: pop }, m = g.mats;
    // rabillo hacia quien habla, de la misma corteza y el mismo papel
    let left = false; const sp = d.who && d.who.x !== undefined ? this.project(g, d.who.x, d.who.y + (d.who.hy || 1.2), d.who.z) : null;
    if (sp && sp[1] < by - 20 * s) { const tx = clamp(sp[0], bx + 120 * s, bx + bw - 120 * s), dx = sp[0] - tx, dy = sp[1] - by, dl = Math.hypot(dx, dy) || 1, L = Math.min(42 * s, dl * 0.5), ang = Math.atan2(-dx, -dy), tri = this.kit('tri', () => triMB().build(g.r)); left = tx > W / 2;
      this.put(tri, m.hudBark, tx, by + 8 * s, -4, { lrz: ang, w: 21 * s, h: L + 8 * s }); this.put(tri, m.paper, tx, by + 16 * s, 16 * s, { lrz: ang, w: 9 * s, h: L * 0.72 + 8 * s, tint: [0.92, 0.9, 0.86, 1] }); }
    this.panel(W / 2, by + bh / 2, bw, bh, 0, P);
    if (d.name) { // tablilla con el nombre, clavada en el lado contrario al rabillo
      c.font = `${Math.round(21 * s)}px ${FAT}`; const nw = Math.ceil((c.measureText(d.name).width + 56 * s) / 8) * 8, nh = 40 * s, k = Math.min(1, d.born * 7), nx = left ? bx + 34 * s + nw / 2 : bx + bw - 34 * s - nw / 2, ny = by - 4 * s + (1 - k) * 8 * s, rz = (left ? 1 : -1) * 0.03;
      this.plank(nx, ny, nw, nh, 30, { rz, tint: [1.12, 1.08, 1, 1] }); c.save(); c.globalAlpha = a; c.translate(nx, ny); c.rotate(-rz); this.fat(d.name, 0, 1 * s, 21, { align: 'center', base: 'middle' }); c.restore();
    }
    c.save(); this.glyphs(d, bx + pad, by + (d.lines > 2 ? 58 : d.lines > 1 ? 70 : 90) * s, 37 * s, 25, font, SEPIA, acc, T); c.restore(); c.globalAlpha = 1;
    if (d.done && d.choice) d.choice.forEach((ch, k) => {
      c.font = `700 ${Math.round(23 * s)}px ${FAT}`; const tw = Math.max(...d.choice.map((q) => c.measureText(q).width)) + 60 * s, sel = k === d.sel, cw = Math.max(204 * s, tw) + (sel ? 24 * s : 0), chh = 46 * s, cx = bx + bw - 20 * s - cw / 2 - (sel ? 0 : 12 * s), cy = by - 42 * s - (d.choice.length - 1 - k) * 58 * s - (left ? 0 : 34 * s);
      this.plank(cx, cy, cw, chh, 30, { tint: sel ? [1.2, 1.15, 1.05, 1] : [0.62, 0.58, 0.54, 1] });
      if (sel) this.blade3(cx - cw / 2 - 30 * s + Math.sin(T * 6) * 3 * s, cy, 56 * s, -1.57, 50);
      this.fat(ch, cx, cy + 1 * s, sel ? 23 : 21, { align: 'center', base: 'middle', a: sel ? 1 : 0.8 });
    });
    else if (d.done) this.acorn3(bx + bw - 44 * s, by + bh - 40 * s - Math.abs(Math.sin(T * 5)) * 6 * s, 20 * s, 40);
  }
  // Lámina del prólogo: tabla con papel, dos hojas a los lados, capitular y tinta que se va escribiendo.
  drawPlate(g, P, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, fs = Math.round(29 * s), font = `500 ${fs}px ${TITLE_FONT}`, raw = P.text, plain = raw.replace(/\*/g, '');
    const em = []; { let on = false; for (const ch of raw) { if (ch === '*') on = !on; else em.push(on); } }
    const lines = this.wrap(plain, 650 * s, font), lh = 40 * s, pw = 790 * s, ph = lines.length * lh + 44 * s, cy = H * 0.85 - (lines.length - 1) * lh * 0.25 + (1 - a) * 170 * s;
    this.group(W / 2, cy, (1 - a) * 0.06 + Math.sin(T * 0.8) * 0.004);
    this.plank(W / 2, cy, pw, ph, 30, { tint: [0.82, 0.72, 0.6, 1] });
    this.flat(W / 2, cy, pw - 22 * s, ph - 20 * s, 70, [0.26, 0.15, 0.07, 1]); this.flat(W / 2, cy, pw - 28 * s, ph - 26 * s, 72, [0.96, 0.9, 0.74, 1]); this.flat(W / 2, cy + ph / 2 - 19 * s, pw - 28 * s, 12 * s, 74, [0.89, 0.81, 0.62, 1]); this.flat(W / 2, cy - ph / 2 + 16 * s, pw - 28 * s, 6 * s, 74, [1, 0.96, 0.84, 1]);
    for (const sd of [-1, 1]) this.blade3(W / 2 + sd * (pw / 2 + 6 * s), cy + 4 * s, 84 * s, sd * -1.32 + Math.sin(T * 1.3 + sd) * 0.05, 90, { lry: 0, d: 0.05 });
    let n = Math.floor(P.t * 36), ptr = 0; c.save(); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    lines.forEach((ln, k) => {
      c.font = font; const cap = k === 0, capF = `700 ${Math.round(fs * 1.9)}px ${TITLE_FONT}`; let lw = c.measureText(ln).width; if (cap) { c.font = capF; lw += c.measureText(ln[0]).width - 0; c.font = font; lw -= c.measureText(ln[0]).width; }
      let x = W / 2 - lw / 2; const y = cy - (lines.length - 1) * lh / 2 + k * lh + fs * 0.34;
      for (let i = 0; i < ln.length; i++) {
        const ch = ln[i]; while (ptr < plain.length && plain[ptr] !== ch) ptr++; const e = em[ptr]; ptr++;
        const big = cap && i === 0; c.font = big ? capF : e ? `italic 600 ${fs}px ${TITLE_FONT}` : font; const cw = c.measureText(ch).width, k2 = clamp(n - (ptr - 1) + 1, 0, 1);
        if (k2 > 0) { c.globalAlpha = a * k2; if (big) { c.fillStyle = '#5a2c0a'; c.fillText(ch, x + 2 * s, y + 6 * s + 2 * s); c.fillStyle = '#c8741c'; c.fillText(ch, x, y + 6 * s); } else { c.fillStyle = e ? '#a23c14' : '#33200e'; c.fillText(ch, x, y); } }
        x += cw + (big ? 3 * s : 0);
      }
    });
    c.restore(); this.ungroup();
  }
  // ------------------------------------------------------------ la marca
  // Cada letra es una pieza: canto extruido, contorno, cara de oro en dos tonos y brillo.
  // Se pintan una vez, se guardan como textura y entran en pantalla por el renderizador.
  brand() {
    if (this.B) return this.B; const r = this.g.r, word = 'Cascabill', F = 150, pad = 36, L = []; let pen = 0;
    for (let k = 0; k < word.length; k++) {
      const ch = word[k], fs = k === 0 ? F * 1.34 : F, font = `700 ${fs}px ${TITLE_FONT}`, cv = document.createElement('canvas'), c = cv.getContext('2d'); c.font = font;
      const mw = Math.ceil(c.measureText(ch).width), w = mw + pad * 2, h = Math.ceil(fs * 1.2) + pad * 2, x = pad, y = pad + fs * 0.9; cv.width = w; cv.height = h;
      c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      for (let d = 15; d >= 1; d--) { c.strokeStyle = d > 11 ? '#120a03' : `rgb(${104 - d * 5},${54 - d * 3},${16 - d})`; c.lineWidth = 17; c.strokeText(ch, x + d * 0.25, y + d); }
      c.strokeStyle = '#170d04'; c.lineWidth = 21; c.strokeText(ch, x, y); c.strokeStyle = '#8a4a14'; c.lineWidth = 12; c.strokeText(ch, x, y);
      const fc = document.createElement('canvas'); fc.width = w; fc.height = h; const q = fc.getContext('2d'); q.font = font; q.textBaseline = 'alphabetic'; q.lineJoin = 'round';
      const gr = q.createLinearGradient(0, y - fs * 0.74, 0, y + fs * 0.06); gr.addColorStop(0, '#fff8d2'); gr.addColorStop(0.4, '#ffd65e'); gr.addColorStop(0.5, '#f5a630'); gr.addColorStop(0.86, '#c96c1a'); gr.addColorStop(1, '#e08a2a');
      q.fillStyle = gr; q.strokeStyle = gr; q.lineWidth = 5; q.strokeText(ch, x, y); q.fillText(ch, x, y);
      q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,238,0.5)'; q.beginPath(); q.ellipse(x + mw * 0.36, y - fs * 0.66, mw * 0.75, fs * 0.17, -0.12, 0, 7); q.fill();
      q.strokeStyle = 'rgba(120,56,10,0.55)'; q.lineWidth = 7; q.strokeText(ch, x + 2.4, y + 3); q.strokeStyle = 'rgba(255,253,228,0.9)'; q.lineWidth = 3.2; q.strokeText(ch, x - 1.6, y - 2);
      c.drawImage(fc, 0, 0);
      const d = c.getImageData(0, 0, w, h), tex = r.texture(new Uint8Array(d.data.buffer), w, h, { smooth: true, repeat: false });
      L.push({ mat: material({ t0: tex, mode: 4, blend: 'blend' }), w, h, pen, cx: w / 2 - pad, cy: h / 2 - (pad + fs * 0.9), mw }); pen += mw - (k === 0 ? 10 : 7);
    }
    return (this.B = { L, width: pen + 92, F });
  }
  // lt: segundos desde que empieza a montarse; k: tamaño (1 = 150 px de letra a 720p)
  drawLogo(cx, cy, k, a, lt, sub = true) {
    const B = this.brand(), s = this.s * k, T = this.g.time, H = this.g.G.hero, m = this.g.mats, ob = (t) => { t = clamp(t, 0, 1); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); }, x0 = cx - B.width * s / 2, n = B.L.length;
    const arch = (u) => -26 * s * (1 - (2 * u - 1) ** 2), gp = ((T + 2) % 6.5) * 9 - 3;
    // la Marcescente entra girando y se queda cruzada detrás
    { const e = clamp(lt / 0.55, 0, 1), o = ob(e); if (e > 0 && a > 0.5) this.blade3(cx + 30 * s + (1 - o) * 520 * s, cy - 58 * s - (1 - o) * 300 * s, 640 * s, -1.2 - (1 - e) * 7 + Math.sin(T * 0.9) * 0.012, 6, { lry: 0, d: 0.03 }); }
    for (let i = 0; i < n; i++) {
      const Lt = B.L[i], e = clamp((lt - 0.45 - i * 0.075) / 0.34, 0, 1); if (e <= 0 || a < 0.02) continue;
      const u = (Lt.pen + Lt.mw / 2) / B.width, sc = ob(e), bob = Math.sin(T * 1.5 + i * 0.7) * 2.2 * s, gl = Math.exp(-((i - gp) ** 2) / 1.4), rz = (0.5 - u) * 0.1 + Math.sin(T * 1.1 + i) * 0.008;
      const x = x0 + (Lt.pen + Lt.cx) * s, y = cy + arch(u) + Lt.cy * s + bob - (1 - e) * 46 * s - gl * 5 * s;
      this.put(this.QW, Lt.mat, x + 7 * s, y + 10 * s, 18, { w: Lt.w * s * sc, h: Lt.h * s * sc, rz, tint: [0, 0, 0, 0.36 * a] });
      this.put(this.QW, Lt.mat, x, y, 20 + i, { w: Lt.w * s * sc, h: Lt.h * s * sc, rz, tint: [1 + gl * 0.5, 1 + gl * 0.5, 1 + gl * 0.42, a] });
    }
    // la «o» es ella
    { const e = clamp((lt - 0.45 - n * 0.075 - 0.1) / 0.5, 0, 1); if (e > 0 && a > 0.5) {
      const bn = Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 70 * s, ax = x0 + (B.width - 38) * s, ay = cy + arch(0.96) - 34 * s - bn - (1 - Math.min(1, e * 3)) * 260 * s + Math.sin(T * 1.5 + 6) * 2.2 * s, S = 138 * s, sq = 1 + Math.sin(T * 2.2) * 0.015 - Math.max(0, 0.5 - bn / (20 * s)) * (1 - e) * 0.3;
      const bl = (T % 3.7) < 0.12 ? 0.1 : 1, o = { sc: S, oy: -0.42, lry: Math.sin(T * 0.7) * 0.3, rz: -0.07 + Math.sin(T * 1.3) * 0.03, h: sq, w: 1 / sq, d: 0.5 }, P = (mesh, mat, mm) => this.put(mesh, mat, ax, ay, 90, mm ? Object.assign({}, o, { m: mm }) : o);
      P(H.body, m.acorn); P(H.face, m.plain); P(H.scarf, m.plainLit); P(H.cap, m.cap, M4.trs(0, 0.8, 0, 0, Math.sin(T * 1.3 + 1) * 0.03, 0));
      for (const sd of [-1, 1]) { P(H.eye, m.plain, M4.trs(sd * 0.125, 0.56, 0.322, sd * 0.36, 0, 0, 1, bl, 1)); P(H.brow, m.plain, M4.trs(sd * 0.125, 0.695, 0.33, sd * 0.36, 0, 0)); } P(H.smile, m.plain, M4.trs(0, 0.395, 0.322));
    } }
    // destello que recorre las letras
    if (lt > 1.6 && a > 0.5 && gp > -1 && gp < n + 1) { const u = clamp(gp / n, 0, 1), gx = x0 + u * (B.width - 90) * s + 30 * s, gy = cy + arch(u) - 88 * s, z = 0.6 + 0.4 * Math.sin(gp * 2); for (const [w, h, r] of [[46, 5, 0], [5, 46, 0], [22, 4, 0.785], [4, 22, 0.785]]) this.flat(gx, gy, w * s * z, h * s * z, 70, [1, 1, 0.9, 0.9], { rz: r + gp * 0.3 }); }
    if (sub) { const e = clamp((lt - 1.5) / 0.5, 0, 1); if (e > 0 && a > 0.5) {
      const o = ob(e), py = cy + 20 * s, yy = py + 44 * s * o, pw = 398 * s, ph = 50 * s;
      this.group(cx, py - 30 * s, Math.sin(T * 1.1) * 0.012 + (1 - e) * 0.12);
      for (const sx of [-1, 1]) this.flat(cx + sx * pw * 0.36, yy - ph * 0.62, 3 * s, 26 * s, 11, [0.3, 0.2, 0.1, 1]);
      this.plank(cx, yy, pw, ph, 12, { tint: [0.92, 0.86, 0.78, 1] });
      this.text('y la hoja que no cae', cx, yy + 10 * s, 31 * k, { align: 'center', font: TITLE_FONT, italic: true, weight: 600, a: a * e, spacing: 2.2, blur: 4 });
      this.ungroup();
    } }
  }
  drawTitle(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, t = this.titleT ?? 99, BOOT = 2.6, lt = t - BOOT, m = this.menu;
    this.logoUp = damp(this.logoUp || 0, m ? 1 : 0, 6, g.rawDt || 0.016);
    this.drawLogo(W / 2 - 10 * s, H * (0.335 - 0.085 * this.logoUp), 1 - 0.26 * this.logoUp, a, lt);
    if (m && a > 0.5) {   // tres tablas, una por partida: dónde va, cuánta savia y qué lleva recogido
      const NAMES = { claro: 'El Claro', arroyo: 'El Arroyo', tocon: 'El Tocón', cima: 'La Cima', hondonada: 'La Hondonada', helechal: 'El Helechal', charca: 'La Charca', madriguera: 'La Madriguera' };
      m.items.forEach((it, k) => {
        const sv = g.slots[k], sel = k === m.sel, en = smooth(0, 0.35, (m.t || 0) - k * 0.07), yy = H * 0.625 + k * 68 * s + (1 - en) * 60 * s, pw = (sel ? 640 : 590) * s, ph = (sel ? 60 : 52) * s, rz = (k % 2 ? -1 : 1) * 0.008 + (sel ? Math.sin(T * 3) * 0.005 : 0), del = sel && m.del;
        const x0 = W / 2 - pw / 2, al = a * en * (sel ? 1 : 0.8);
        this.plank(W / 2, yy, pw, ph, sel ? 12 : 0, { rz, tint: del ? [1.3, 0.7, 0.6, 1] : sel ? [1.2, 1.15, 1.05, 1] : [0.6, 0.56, 0.52, 1] });
        this.plank(x0 + 34 * s, yy, 44 * s, ph - 14 * s, sel ? 20 : 8, { rz: -0.05, tint: sv ? [1.15, 0.95, 0.6, 1] : [0.75, 0.72, 0.68, 1] }); this.fat(String(k + 1), x0 + 34 * s, yy + 1 * s, 26, { align: 'center', base: 'middle', a: al });
        if (del) this.fat('¿Borrar?   K  Sí   ·   L  No', W / 2 + 20 * s, yy + 1 * s, 23, { align: 'center', base: 'middle', a: al });
        else if (!sv) this.fat('Partida nueva', x0 + 74 * s, yy + 1 * s, sel ? 24 : 22, { base: 'middle', a: al * 0.75 });
        else {
          const f = sv.flags || {}; this.fat(f.done ? 'Fin · ' + NAMES[sv.zone] : NAMES[sv.zone] || '', x0 + 74 * s, yy + 1 * s, sel ? 24 : 22, { base: 'middle', a: al });
          let x = x0 + pw - 22 * s; const stat = (txt, icon) => { c.font = `${Math.round(19 * s)}px ${FAT}`; this.fat(txt, x, yy + 2 * s, 19, { align: 'right', base: 'middle', a: al }); x -= c.measureText(txt).width + 22 * s; icon(x + 4 * s); x -= 30 * s; };
          stat(`${f.pines || 0}/20`, (ix) => this.item('pine', ix, yy, 34 * s, 40, { lry: T * 1.3, rz: 0.3 }));
          stat(`${f.husks || 0}/12`, (ix) => this.acorn3(ix, yy, 20 * s, 40, true));
          stat(`${f.ambers || 0}/3`, (ix) => this.item('amber', ix, yy - 1 * s, 30 * s, 40, { lry: T * 1.1, still: true }));
          stat(String((sv.maxHp || 6) / 2), (ix) => this.drop3(ix, yy, 11 * s, 'heart', 1, 40));
        }
        if (sel && !del) { const o = pw / 2 + 26 * s + Math.sin(T * 4) * 3 * s; this.blade3(W / 2 - o - 8 * s, yy, 60 * s, -1.57, 40); this.blade3(W / 2 + o + 8 * s, yy, 60 * s, 1.57, 40); }
      });
      if (!m.del) this.fat(g.slots[m.sel] ? 'K  Seguir   ·   L  Borrar' : 'K  Empezar', W / 2, H * 0.965, 15, { align: 'center', a: a * 0.8, spacing: 1 });
    }
    else if (!m && lt > 2.4) this.fat('Pulsa una tecla', W / 2, H * 0.865, 27, { align: 'center', a: a * (Math.sin(T * 3.2) > -0.35 ? 1 : 0.25), spacing: 2 });
    if (lt > 2 && !m) this.fat('© 2026 GavilanBe', W / 2, H * 0.955, 15, { align: 'center', a: a * 0.85, spacing: 1.5 });
    // el arranque: la casa presenta
    if (t < BOOT + 0.9) {
      const k = 1 - smooth(BOOT, BOOT + 0.9, t), ta = smooth(0.3, 0.9, t) * (1 - smooth(1.9, 2.4, t));
      c.save(); c.globalAlpha = k; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
      if (ta > 0.01) { this.fat('GAVILANBE', W / 2, H * 0.5, 44, { align: 'center', a: ta, spacing: lerp(18, 9, smooth(0.3, 2, t)) }); this.fat('presenta', W / 2, H * 0.5 + 40 * s, 20, { align: 'center', a: ta * 0.8, spacing: 4 }); }
    }
  }
  // Pausa: un tablón que baja colgado de dos cuerdas, con la hoja de ruta clavada encima.
  drawPause(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, sv = g.save, f = sv.flags, T = g.time, e = 1 - a;
    this.flat(W / 2, H / 2, W, H, -200, [0.03, 0.045, 0.02, 0.62 * Math.min(1, a * 1.5)]);
    const bw = Math.round(880 * s), bh = Math.round(468 * s), bx = W / 2 - bw / 2, by = H / 2 - bh / 2 + 22 * s - e * e * H * 1.1, Z = 100;
    this.group(W / 2, -200 * s, Math.sin(T * 0.9) * 0.004 + e * 0.06);
    for (const rx of [-bw / 2 + 110 * s, bw / 2 - 110 * s]) this.put(this.kit('ropeP', () => boardMB(7 * s, H, 5 * s, 2 * s, 1, 34 * s).build(g.r)), g.mats.twig, W / 2 + rx, by - H / 2 + 12 * s, Z);
    this.panel(W / 2, by + bh / 2, bw, bh, Z + 6, { frame: 19 });
    this.plank(W / 2, by - 2 * s, 250 * s, 58 * s, Z + 40, { tint: [1.12, 1.08, 1, 1] }); this.fat('Pausa', W / 2, by - 1 * s, 33, { align: 'center', base: 'middle', spacing: 1.5 });
    // izquierda: cómo va la bellota y qué lleva
    const lx = bx + 78 * s, ink = (str, x, yy, z, o = {}) => { c.font = `${o.it ? 'italic ' : ''}${o.w || 600} ${Math.round(z * s)}px ${o.font || TITLE_FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || SEPIA; c.globalAlpha = o.a ?? 1; c.fillText(str, x, yy); c.globalAlpha = 1; };
    this.sapTwig(lx + 12 * s, by + 86 * s, sv.maxHp / 2, sv.hp, T, { r: 15, z: Z + 30 });
    let y = by + 212 * s; this.drop3(lx + 14 * s, y, 16 * s, 'dew', 1, Z + 50); this.fat(String(sv.dew), lx + 42 * s, y + 3 * s, 30, { base: 'middle' });
    if (f.husks) { this.acorn3(lx + 172 * s, y, 30 * s, Z + 50, true); this.fat(`${f.husks}/12`, lx + 198 * s, y + 3 * s, 30, { base: 'middle' }); }
    if (f.pines) { this.item('pine', lx + 176 * s, y - 58 * s, 46 * s, Z + 50, { lry: this.g.time * 1.5, rz: 0.25 }); this.fat(`${f.pines}/20`, lx + 198 * s, y - 55 * s, 30, { base: 'middle' }); }
    y = by + 316 * s; const R = 46 * s;
    this.slice(lx + R, y, R, Z + 26, f.leaf ? {} : { tint: [0.7, 0.68, 0.64, 1] }); if (f.leaf) { this.blade3(lx + R, y, R * 1.55, -0.6, Z + 70); ink('La Marcescente', lx + R, y + R + 24 * s, 18, { it: true }); }
    this.slice(lx + R * 3 + 44 * s, y, R, Z + 26, f.samara ? {} : { tint: [0.7, 0.68, 0.64, 1] }); if (f.samara) { this.samara3(lx + R * 3 + 44 * s, y, R * 1.1, Z + 70); ink('Sámara', lx + R * 3 + 44 * s, y + R + 24 * s, 18, { it: true }); }
    const dvx = bx + bw * 0.385; c.strokeStyle = 'rgba(90,56,20,0.5)'; c.lineWidth = 2 * s; c.setLineDash([3 * s, 7 * s]); c.lineCap = 'round'; c.beginPath(); c.moveTo(dvx, by + 62 * s); c.lineTo(dvx, by + bh - 62 * s); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    // derecha: la ruta, dibujada a tinta
    const Zs = { cima: ['La Cima', 0.02, 0], tocon: ['El Tocón', 0.34, 0], madriguera: ['La Madriguera', 0.9, 0], arroyo: ['El Arroyo', 0.34, 1], charca: ['La Charca', 0.72, 1], hondonada: ['La Hondonada', 0.02, 2], claro: ['El Claro', 0.34, 2], helechal: ['El Helechal', 0.72, 2] };
    const cur = g.world.def.id, x0 = dvx + 70 * s, mw = bx + bw - 96 * s - x0, nx = (id) => x0 + mw * Zs[id][1], ny = (id) => by + (70 + Zs[id][2] * 50) * s, seen = (id) => id === cur || f['v_' + id] || (id === 'claro');
    c.lineCap = 'round'; c.lineWidth = 3 * s; c.setLineDash([2 * s, 8 * s]);
    for (const [a2, b2] of [['claro', 'arroyo'], ['claro', 'hondonada'], ['claro', 'helechal'], ['arroyo', 'charca'], ['charca', 'madriguera'], ['arroyo', 'tocon'], ['tocon', 'cima']]) { c.strokeStyle = seen(a2) && seen(b2) ? '#b0481a' : 'rgba(90,56,20,0.4)'; c.beginPath(); c.moveTo(nx(a2), ny(a2)); c.lineTo(nx(b2), ny(b2)); c.stroke(); }
    c.setLineDash([]); c.lineCap = 'butt';
    const amb = { hondonada: 'chest_hondonada_c', helechal: 'chest_helechal_c', madriguera: 'chest_madriguera_a' };
    for (const id in Zs) { const x = nx(id), yy = ny(id), on = seen(id); c.beginPath(); c.arc(x, yy, (id === cur ? 10 : 8) * s, 0, 7); c.fillStyle = on ? '#b0481a' : '#e8d7a8'; c.fill(); c.lineWidth = 2.4 * s; c.strokeStyle = on ? OUT : 'rgba(90,56,20,0.6)'; c.stroke(); if (amb[id] && f[amb[id]]) { c.beginPath(); c.arc(x + 12 * s, yy - 10 * s, 5 * s, 0, 7); c.fillStyle = '#ffb52e'; c.fill(); c.lineWidth = 1.6 * s; c.strokeStyle = OUT; c.stroke(); } ink(on ? Zs[id][0] : '?', x, yy + 23 * s, 15, { w: id === cur ? 700 : 500, a: on ? 1 : 0.5 }); if (id === cur) this.acorn3(x, yy - 30 * s - Math.abs(Math.sin(T * 3.2)) * 6 * s, 22 * s, Z + 60); }
    if (f.sealHint || f.ambers) ink(`Ámbar ${f.ambers || 0}/3`, x0 + mw + 30 * s, by + 46 * s, 16, { align: 'right', w: 700 });
    // y las teclas, en fichas
    const rows = [['W A S D', 'Mover'], ['J', 'Hoja', 'leaf'], ['L', 'Sombrero'], ['I', 'Sámara', 'samara'], ['K', f.ball ? 'Rodar · Bola' : 'Rodar · Hablar'], ['J (mantener)', 'Vendaval', 'gust'], ['Espacio', f.glide ? 'Saltar · Planear' : 'Saltar'], ['Mayús', 'Fijar'], ['Q E', 'Cámara']].filter((q) => !q[2] || f[q[2]]), half = Math.ceil(rows.length / 2);
    this.zk = Z + 30; rows.forEach((q, k) => { const col = k < half ? 0 : 1, x = x0 - 26 * s + col * 222 * s, yy = by + 236 * s + (k - col * half) * 46 * s, kh = 29 * s, kw = Math.round(this.keyW(q[0], kh)); this.key(q[0], x + 88 * s - kw, yy, kh); ink(q[1], x + 100 * s, yy + 1 * s, 19, { align: 'left', font: UI_FONT, w: 600 }); });
    this.zk = null; this.hints([['Intro', 'Seguir'], ['M', 'Sonido']], W / 2, by + bh + 2 * s, 1, 19, Z + 50);
    this.ungroup();
  }
}

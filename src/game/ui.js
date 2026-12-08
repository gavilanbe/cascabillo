// Interfaz en un lienzo 2D por encima del juego: savia, rocío, diálogos, rótulos y menús.
import { clamp, lerp, smooth, damp } from '../engine/math.js';

const UI_FONT = '"Avenir Next", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const TITLE_FONT = '"Cochin", "Baskerville", "Palatino", Georgia, serif';
const FAT = '"Arial Rounded MT Bold", "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
const OUT = '#2b1607', SEPIA = '#3b2410';
const INK = '#f7f0da', GOLD = '#ecCB73', GOLD_D = '#8f7030', DARK = '#16221a', SHADOW = 'rgba(8,14,10,0.78)';

export class UI {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.dialog = null; this.prompt = null; this.promptA = 0; this.bars = 0; this.barsT = 0; this.zoneT = 9; this.zoneName = '';
    this.card = null; this.cardA = 0; this.banner = null; this.boss = null; this.bossA = 0; this.bossShow = 0;
    this.heartShake = 0; this.heartPulse = 0; this.dewPulse = 0; this.dewShown = 0; this.hud = 0; this.hudT = 0; this.menu = null; this.pause = false; this.titleA = 0; this.fin = 0; this.toast = null; this.black = 0; this.bossLag = 1; this.pauseA = 0; this.dlgA = 0;
  }
  resize(w, h) { const d = Math.min(devicePixelRatio || 1, 2); this.c.width = w * d; this.c.height = h * d; this.W = w * d; this.H = h * d; this.s = this.H / 720; }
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
      if (g.input.hit('action') || g.input.hit('attack')) {
        if (!d.done) { d.t = d.end + 1; d.shown = d.chars.length; d.done = true; } else { d.closed = true; d.result = d.sel; this.dialog = null; g.sfx('next'); }
      }
    }
    this.promptA = damp(this.promptA, this.prompt && !this.dialog ? 1 : 0, 14, dt);
    this.bars = damp(this.bars, this.barsT, 5, dt); this.hud = damp(this.hud, this.hudT, 6, dt);
    this.zoneT += dt; this.heartShake = Math.max(0, this.heartShake - dt * 2.5); this.heartPulse = Math.max(0, this.heartPulse - dt * 2.5); this.dewPulse = Math.max(0, this.dewPulse - dt * 4);
    this.dewShown = this.dewShown < g.save.dew ? Math.min(g.save.dew, this.dewShown + Math.max(1, (g.save.dew - this.dewShown) * dt * 8)) : g.save.dew;
    this.cardA = damp(this.cardA, this.card ? 1 : 0, this.card ? 3 : 5, dt);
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
  mat(name) {
    const M = this.mats || (this.mats = {}); if (M[name]) return M[name];
    const cv = document.createElement('canvas'), N = 256; cv.width = cv.height = N; const q = cv.getContext('2d'); let sd = name.length * 7919 + 13; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const wavy = (y0, amp, k, ph, col, lw, vert) => { q.strokeStyle = col; q.lineWidth = lw; for (const off of [-N, 0, N]) { q.beginPath(); for (let x = 0; x <= N; x += 8) { const y = y0 + off + Math.sin(x / N * Math.PI * 2 * k + ph) * amp; if (vert) { if (x) q.lineTo(y, x); else q.moveTo(y, x); } else if (x) q.lineTo(x, y); else q.moveTo(x, y); } q.stroke(); } };
    if (name === 'wood') { q.fillStyle = '#a9713a'; q.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) wavy(R() * N, 1.5 + R() * 4, 1 + Math.floor(R() * 2), R() * 7, R() < 0.55 ? `rgba(66,34,10,${0.07 + R() * 0.2})` : `rgba(255,214,150,${0.06 + R() * 0.16})`, 1 + R() * 3); for (let i = 0; i < 2; i++) { const x = R() * N, y = R() * N; for (let k = 5; k > 0; k--) { q.strokeStyle = `rgba(66,34,10,${0.3 - k * 0.04})`; q.lineWidth = 1.5; q.beginPath(); q.ellipse(x, y, k * 5, k * 2.4, 0, 0, 7); q.stroke(); } } }
    else if (name === 'bark') { q.fillStyle = '#4d2f15'; q.fillRect(0, 0, N, N); for (let i = 0; i < 46; i++) wavy(R() * N, 2 + R() * 5, 1 + Math.floor(R() * 3), R() * 7, R() < 0.6 ? `rgba(26,12,3,${0.3 + R() * 0.4})` : `rgba(164,112,62,${0.12 + R() * 0.22})`, 1.5 + R() * 5, true); }
    else { q.fillStyle = '#f2e4bd'; q.fillRect(0, 0, N, N); for (let i = 0; i < 12; i++) { const x = R() * N, y = R() * N, rad = 30 + R() * 40, lt = R() < 0.5, col = lt ? '255,250,228' : '196,160,96'; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const g = q.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, rad); g.addColorStop(0, `rgba(${col},${lt ? 0.45 : 0.16})`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.beginPath(); q.arc(x + ox, y + oy, rad, 0, 7); q.fill(); } } for (let i = 0; i < 1100; i++) { q.fillStyle = `rgba(120,84,40,${0.04 + R() * 0.1})`; q.fillRect(R() * N, R() * N, 1 + R() * 1.6, 1 + R() * 1.6); } for (let i = 0; i < 60; i++) { const x = R() * N, y = R() * N, an = R() * 7; q.strokeStyle = `rgba(120,84,40,${0.08 + R() * 0.1})`; q.lineWidth = 0.8; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(an) * 12, y + Math.sin(an) * 12); q.stroke(); } }
    return (M[name] = cv);
  }
  fillMat(name, x, y, k = 0.62) { const c = this.x, p = c.createPattern(this.mat(name), 'repeat'); p.setTransform(new DOMMatrix([k * this.s, 0, 0, k * this.s, x, y])); c.fillStyle = p; }
  // Tabla de madera con canto, bisel, contorno grueso y, si se pide, clavos.
  plank(x, y, w, h, r = 10, o = {}) {
    const c = this.x, s = this.s; r *= s; const th = (o.thick ?? 4) * s;
    this.sh(o.blur ?? 12, 5, 'rgba(0,0,0,0.5)'); c.fillStyle = '#3a200b'; this.rr(x, y + th, w, h, r); c.fill(); this.sh(); c.lineWidth = 3 * s; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
    this.fillMat(o.mat || 'wood', x, y); this.rr(x, y, w, h, r); c.fill();
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.tone === 'light' ? 'rgba(255,238,190,0.42)' : 'rgba(255,230,170,0.2)'); g.addColorStop(0.5, o.tone === 'light' ? 'rgba(255,226,160,0.2)' : 'rgba(0,0,0,0)'); g.addColorStop(1, o.tone === 'dark' ? 'rgba(30,12,2,0.55)' : 'rgba(40,18,4,0.3)'); c.fillStyle = g; c.fill();
    if (o.tone === 'dark') { c.fillStyle = 'rgba(30,14,4,0.3)'; c.fill(); }
    c.save(); this.rr(x, y, w, h, r); c.clip(); c.lineWidth = 2 * s; c.strokeStyle = 'rgba(255,236,190,0.4)'; this.rr(x + 2.5 * s, y + 2.5 * s, w - 5 * s, h + 20 * s, r); c.stroke(); c.restore();
    c.lineWidth = 3 * s; c.strokeStyle = OUT; this.rr(x, y, w, h, r); c.stroke();
    if (o.nails) for (const nx of [x + 13 * s, x + w - 13 * s]) { c.fillStyle = OUT; c.beginPath(); c.arc(nx, y + h / 2, 3.4 * s, 0, 7); c.fill(); c.fillStyle = 'rgba(255,230,180,0.6)'; c.beginPath(); c.arc(nx - 1 * s, y + h / 2 - 1 * s, 1.1 * s, 0, 7); c.fill(); }
  }
  // Hoja de papel de abedul en un marco de corteza: donde se lee.
  panel(x, y, w, h, r = 16, o = {}) {
    const c = this.x, s = this.s, i = (o.frame ?? 11) * s; this.plank(x, y, w, h, r, { mat: 'bark', thick: 5, blur: 20 });
    const ix = x + i, iy = y + i, iw = w - i * 2, ih = h - i * 2, ir = Math.max(3, r - 5) * s;
    this.fillMat('paper', ix, iy, 0.8); this.rr(ix, iy, iw, ih, ir); c.fill();
    c.save(); this.rr(ix, iy, iw, ih, ir); c.clip(); const g = c.createLinearGradient(0, iy, 0, iy + 16 * s); g.addColorStop(0, 'rgba(70,40,10,0.35)'); g.addColorStop(1, 'rgba(70,40,10,0)'); c.fillStyle = g; c.fillRect(ix, iy, iw, 16 * s);
    const g2 = c.createLinearGradient(0, iy + ih - 30 * s, 0, iy + ih); g2.addColorStop(0, 'rgba(150,104,48,0)'); g2.addColorStop(1, 'rgba(150,104,48,0.22)'); c.fillStyle = g2; c.fillRect(ix, iy + ih - 30 * s, iw, 30 * s); c.restore();
    c.lineWidth = 2 * s; c.strokeStyle = OUT; this.rr(ix, iy, iw, ih, ir); c.stroke();
  }
  // Rodaja de tronco: el hueco donde va cada cosa que se lleva.
  slot(x, y, r, a = 1) {
    const c = this.x, s = this.s; c.save(); c.globalAlpha *= a; this.sh(12, 5, 'rgba(0,0,0,0.5)'); c.fillStyle = '#3a200b'; c.beginPath(); c.arc(x, y + 3.5 * s, r, 0, 7); c.fill(); this.sh();
    this.fillMat('bark', x - r, y - r, 0.5); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 3 * s; c.strokeStyle = OUT; c.stroke();
    const ri = r * 0.8, g = c.createRadialGradient(x - ri * 0.2, y - ri * 0.3, ri * 0.1, x, y, ri); g.addColorStop(0, '#f6e2ae'); g.addColorStop(1, '#cfa767'); c.fillStyle = g; c.beginPath(); c.arc(x, y, ri, 0, 7); c.fill(); c.lineWidth = 1.6 * s; c.strokeStyle = '#5a3414'; c.stroke();
    c.strokeStyle = 'rgba(140,92,40,0.42)'; c.lineWidth = 1.3 * s; for (const [q, ox, oy] of [[0.78, 0.02, 0.01], [0.56, 0.05, 0.03], [0.34, 0.07, 0.05], [0.14, 0.08, 0.06]]) { c.beginPath(); c.ellipse(x + ox * ri, y + oy * ri, ri * q, ri * q * 0.95, 0.3, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(x + ri * 0.1, y + ri * 0.08); c.lineTo(x + ri * 0.86, y - ri * 0.38); c.stroke(); c.restore();
  }
  // Rótulo gordo de la casa: relleno en degradado y contorno marrón grueso.
  fat(str, x, y, size, o = {}) {
    const c = this.x, s = this.s; c.save(); c.globalAlpha *= o.a ?? 1; c.font = `${Math.round(size * s)}px ${o.font || FAT}`; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic'; c.lineJoin = 'round';
    if (o.spacing !== undefined && 'letterSpacing' in c) c.letterSpacing = `${o.spacing * s}px`;
    c.strokeStyle = OUT; c.lineWidth = Math.max(3, size * 0.24) * s; c.strokeText(str, x, y + size * 0.07 * s); c.strokeText(str, x, y);
    const g = c.createLinearGradient(0, y - size * 0.75 * s, 0, y + size * 0.1 * s), f = o.fill || ['#fffbe6', '#ffd978']; g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); c.fillStyle = g; c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px'; c.restore();
  }
  acornIcon(x, y, r, hollow) {
    const c = this.x, s = this.s; c.save(); c.translate(x, y); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-r * 0.78, -r * 0.1); c.bezierCurveTo(-r * 0.8, r * 0.7, -r * 0.3, r * 1.15, 0, r * 1.25); c.bezierCurveTo(r * 0.3, r * 1.15, r * 0.8, r * 0.7, r * 0.78, -r * 0.1); c.closePath();
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, hollow ? '#d9c79a' : '#ffc65a'); g.addColorStop(1, hollow ? '#a08a5c' : '#d98422'); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.5, r * 0.2); c.strokeStyle = OUT; c.stroke();
    if (hollow) { c.fillStyle = OUT; c.beginPath(); c.arc(r * 0.15, r * 0.45, r * 0.2, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(-r, -r * 0.05); c.bezierCurveTo(-r * 0.95, -r * 0.95, r * 0.95, -r * 0.95, r, -r * 0.05); c.closePath(); c.fillStyle = '#8a5a2a'; c.fill(); c.stroke();
    c.lineWidth = Math.max(1.5, r * 0.22); c.beginPath(); c.moveTo(0, -r * 0.75); c.quadraticCurveTo(r * 0.1, -r * 1.15, r * 0.35, -r * 1.25); c.stroke(); c.restore();
  }
  // La savia cuelga de una ramita: cada gota es un péndulo que tiembla cuando duele.
  sapTwig(x0, y, n, hp, T, o = {}) {
    const c = this.x, s = this.s, r = (o.r || 14) * s, sp = r * 2.65, x1 = x0 + (n - 1) * sp + r * 1.9, shake = o.shake || 0, pulse = o.pulse || 0, low = hp <= 2;
    const path = () => { c.beginPath(); c.moveTo(o.from ?? x0 - r * 2.4, y - r * 0.5); c.quadraticCurveTo((x0 + x1) / 2, y + r * 0.42, x1, y - r * 0.15); };
    c.lineCap = 'round'; this.sh(6, 3, 'rgba(0,0,0,0.45)'); path(); c.lineWidth = r * 0.72; c.strokeStyle = OUT; c.stroke(); this.sh(); path(); c.lineWidth = r * 0.42; c.strokeStyle = '#8a5526'; c.stroke();
    c.save(); c.translate(0, -r * 0.09); path(); c.lineWidth = r * 0.1; c.strokeStyle = 'rgba(255,214,150,0.55)'; c.stroke(); c.restore();
    for (const [lx, rot, col] of [[x1 + r * 0.25, -0.5, '#8fbf3a'], [x1 - r * 0.5, -1.9, '#6fa32c']]) { c.save(); c.translate(lx, y - r * 0.2); c.rotate(rot + Math.sin(T * 1.7 + lx) * 0.08); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.55, r * 1.15, 0); c.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0); c.fillStyle = col; c.fill(); c.lineWidth = 1.8 * s; c.strokeStyle = '#1e3a0e'; c.lineJoin = 'round'; c.stroke(); c.restore(); }
    for (let k = 0; k < n; k++) {
      const v = clamp(hp - k * 2, 0, 2) / 2, last = v > 0 && hp - k * 2 <= 2, hx = x0 + k * sp, u = (hx - (x0 - r * 2.4)) / (x1 - (x0 - r * 2.4)), hy = y - r * 0.5 * (1 - u) * (1 - u) + 2 * u * (1 - u) * r * 0.42 - r * 0.15 * u * u + r * 0.12;
      const ang = Math.sin(T * 1.6 + k * 0.9) * 0.05 + shake * Math.sin(T * 34 + k * 2) * 0.4, pul = 1 + (low && v > 0 ? Math.sin(T * 9) * 0.1 : 0) + (last ? Math.sin(T * 3) * 0.04 : 0) + pulse * 0.28 * Math.sin((pulse + k * 0.1) * 9);
      c.save(); c.translate(hx, hy); c.rotate(ang); c.lineWidth = 2.6 * s; c.strokeStyle = OUT; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * 0.55); c.stroke(); this.drop(0, r * 0.45 + r * 1.3 * pul, r * pul, 'sap', v >= 1 ? 1 : v > 0 ? 0.5 : 0); c.restore();
    }
    c.lineCap = 'butt';
  }
  diamond(x, y, r) { const c = this.x; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); }
  // Filete con rombo y dos hojitas: separa y remata títulos.
  flourish(cx, y, w, a = 1, col = GOLD) {
    const c = this.x, s = this.s; if (w < 2) return; c.save(); c.globalAlpha = a; this.sh(5, 1, SHADOW);
    for (const d of [-1, 1]) { const g = c.createLinearGradient(cx + d * 14 * s, 0, cx + d * w, 0); g.addColorStop(0, col); g.addColorStop(1, 'rgba(236,203,115,0)'); c.strokeStyle = g; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(cx + d * 14 * s, y); c.lineTo(cx + d * w, y); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(cx + d * 24 * s, y - 4 * s, 7 * s, 2.6 * s, -d * 0.5, 0, 7); c.fill(); }
    c.fillStyle = col; this.diamond(cx, y, 5.5 * s); this.sh(); c.restore();
  }
  dropPath(x, y, r) { const c = this.x; c.beginPath(); c.moveTo(x, y - r * 1.3); c.bezierCurveTo(x + r * 0.3, y - r * 0.6, x + r, y - r * 0.1, x + r, y + r * 0.4); c.arc(x, y + r * 0.4, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.1, x - r * 0.3, y - r * 0.6, x, y - r * 1.3); c.closePath(); }
  // Gota de cristal: savia (ámbar) o rocío (agua). frac: 0, 0.5 o 1.
  drop(x, y, r, kind = 'sap', frac = 1) {
    const c = this.x, A = kind === 'sap' ? ['#fff4c8', '#ffc44d', '#e67a12', '#9c4308', 'rgba(74,28,4,0.95)'] : ['#ffffff', '#b9f3f2', '#47bccb', '#1c7286', 'rgba(8,48,62,0.95)'];
    this.sh(6, 2.5, 'rgba(0,0,0,0.5)'); this.dropPath(x, y, r); c.fillStyle = 'rgba(40,24,10,0.7)'; c.fill(); this.sh();
    if (frac > 0) {
      c.save(); this.dropPath(x, y, r); c.clip(); if (frac < 1) { c.beginPath(); c.rect(x - r * 1.2, y - r * 1.5, r * 1.2, r * 3.2); c.clip(); }
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.05, r * 0.08, x, y + r * 0.35, r * 1.5); g.addColorStop(0, A[0]); g.addColorStop(0.3, A[1]); g.addColorStop(0.75, A[2]); g.addColorStop(1, A[3]); c.fillStyle = g; c.fillRect(x - r * 1.3, y - r * 1.5, r * 2.6, r * 3.2);
      c.strokeStyle = 'rgba(255,236,170,0.55)'; c.lineWidth = r * 0.13; c.beginPath(); c.arc(x, y + r * 0.38, r * 0.7, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x - r * 0.38, y + r * 0.05, r * 0.15, r * 0.3, 0.5, 0, 7); c.fill(); c.beginPath(); c.arc(x - r * 0.2, y - r * 0.42, r * 0.08, 0, 7); c.fill();
      c.restore();
    }
    this.dropPath(x, y, r); c.lineJoin = 'round'; c.lineWidth = Math.max(1.6, r * 0.19); c.strokeStyle = frac > 0 ? (kind === 'sap' ? OUT : '#0a3442') : 'rgba(43,22,7,0.9)'; c.stroke();
  }
  leafIcon(x, y, L, rot = 0) { // la Marcescente
    const c = this.x, s = this.s, N = 16, w = (t) => L * 0.21 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.02)), 0.7) * (0.66 + 0.34 * Math.abs(Math.cos(t * Math.PI * 4.5)));
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, L / 2); for (let k = 0; k <= N; k++) c.lineTo(w(k / N), L / 2 - (k / N) * L); for (let k = N; k >= 0; k--) c.lineTo(-w(k / N), L / 2 - (k / N) * L); c.closePath();
    const g = c.createLinearGradient(0, L / 2, 0, -L / 2); g.addColorStop(0, '#b4601c'); g.addColorStop(1, '#f6cc58'); this.sh(5, 2, 'rgba(0,0,0,0.5)'); c.fillStyle = g; c.fill(); this.sh();
    c.lineWidth = 1.3 * s; c.strokeStyle = '#5e2e0c'; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = 'rgba(255,244,196,0.9)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(0, L / 2 + L * 0.13); c.lineTo(0, -L / 2 + L * 0.08); c.stroke(); c.restore();
  }
  samaraIcon(x, y, z, rot = -0.55) {
    const c = this.x, s = this.s; c.save(); c.translate(x, y); c.rotate(rot); this.sh(5, 2, 'rgba(0,0,0,0.5)');
    c.beginPath(); c.moveTo(-z * 0.25, -z * 0.12); c.bezierCurveTo(z * 0.2, -z * 0.5, z * 0.95, -z * 0.42, z * 1.0, 0); c.bezierCurveTo(z * 0.9, z * 0.3, z * 0.2, z * 0.2, -z * 0.25, z * 0.14); c.closePath();
    const g = c.createLinearGradient(0, -z * 0.4, 0, z * 0.3); g.addColorStop(0, '#f4e2ae'); g.addColorStop(1, '#c99f58'); c.fillStyle = g; c.fill(); this.sh(); c.lineWidth = 1.2 * s; c.strokeStyle = '#6e5022'; c.stroke();
    c.lineWidth = 0.9 * s; c.strokeStyle = 'rgba(110,80,34,0.7)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-z * 0.1 + k * z * 0.2, -z * 0.02); c.lineTo(z * 0.25 + k * z * 0.2, -z * 0.3 + k * z * 0.04); c.stroke(); }
    const sg = c.createRadialGradient(-z * 0.42, -z * 0.06, 1, -z * 0.36, 0, z * 0.3); sg.addColorStop(0, '#b98548'); sg.addColorStop(1, '#5c3a18'); c.fillStyle = sg; c.beginPath(); c.ellipse(-z * 0.36, 0, z * 0.3, z * 0.24, 0, 0, 7); c.fill(); c.strokeStyle = '#3a220c'; c.stroke(); c.restore();
  }
  key(label, x, y, h) { // ficha de abedul con la letra grabada; devuelve el ancho
    const c = this.x, s = this.s; c.font = `${Math.round(h * 0.56)}px ${FAT}`; const w = Math.max(h, c.measureText(label).width + h * 0.62), r = h * 0.28, t = y - h / 2;
    this.sh(4, 2, 'rgba(0,0,0,0.4)'); c.fillStyle = '#7a5a30'; this.rr(x, t + 2.5 * s, w, h, r); c.fill(); this.sh(); c.lineJoin = 'round'; c.lineWidth = 2.4 * s; c.strokeStyle = OUT; c.stroke();
    const g = c.createLinearGradient(0, t, 0, t + h); g.addColorStop(0, '#fff8de'); g.addColorStop(1, '#e8d3a0'); c.fillStyle = g; this.rr(x, t - 1 * s, w, h, r); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillText(label, x + w / 2, y + 1.2 * s); c.fillStyle = SEPIA; c.fillText(label, x + w / 2, y);
    return w;
  }
  keyW(label, h) { const c = this.x; c.font = `${Math.round(h * 0.56)}px ${FAT}`; return Math.max(h, c.measureText(label).width + h * 0.62); }
  // Fila de teclas con su rótulo dentro de una pastilla; devuelve el ancho total.
  hints(items, cx, y, a = 1, size = 21) {
    const c = this.x, s = this.s, kh = 30 * s, gap = 28 * s, f = `${Math.round(size * s)}px ${FAT}`; let tot = 0; const ws = items.map(([k, l]) => { c.font = f; const lw = c.measureText(l).width; const kw = this.keyW(k, kh); tot += kw + 10 * s + lw; return [kw, lw]; }); tot += gap * (items.length - 1);
    const pw = tot + 64 * s, ph = 50 * s; c.save(); c.globalAlpha = a; this.plank(cx - pw / 2, y - ph / 2, pw, ph, 12, { nails: true });
    let x = cx - tot / 2; items.forEach(([k, l], i) => { this.key(k, x, y, kh); this.fat(l, x + ws[i][0] + 10 * s, y + 1 * s, size, { base: 'middle' }); x += ws[i][0] + 10 * s + ws[i][1] + gap; });
    c.restore(); return pw;
  }
  wrap(text, maxW, font) { const c = this.x; c.font = font; const out = []; for (const para of text.split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }

  // ------------------------------------------------------------ pantalla
  draw(g) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time; c.clearRect(0, 0, W, H);
    if (this.black > 0) { c.fillStyle = `rgba(6,8,5,${this.black})`; c.fillRect(0, 0, W, H); }
    if (this.bars > 0.004) { const bh = H * 0.115 * this.bars; c.fillStyle = '#060805'; c.fillRect(0, 0, W, bh); c.fillRect(0, H - bh, W, bh); }
    const hud = this.hud * (1 - this.bars);
    if (hud > 0.01) this.drawHud(g, hud);
    // indicación de acción
    if (this.promptA > 0.02 && this.prompt && hud > 0.5) this.hints([['K', this.prompt]], W / 2, H - 104 * s + (1 - this.promptA) * 12 * s, this.promptA, 22);
    // jefa
    if (this.bossShow > 0.01 && this.boss) {
      const bw = 520 * s, bx = W / 2 - bw / 2, by = H - 58 * s, bh = 14 * s, a = this.bossShow; c.save(); c.globalAlpha = a;
      this.text(this.boss.name, W / 2, by - 16 * s, 23, { align: 'center', font: TITLE_FONT, weight: 700, spacing: 2.5, a, color: '#ffe9b0' });
      c.font = `700 ${Math.round(23 * s)}px ${TITLE_FONT}`; const nw = c.measureText(this.boss.name).width / 2 + 40 * s; c.globalAlpha = a; c.fillStyle = GOLD; this.diamond(W / 2 - nw, by - 23 * s, 4 * s); this.diamond(W / 2 + nw, by - 23 * s, 4 * s);
      this.plank(bx - 9 * s, by - 8 * s, bw + 18 * s, bh + 16 * s, 14, { mat: 'bark', thick: 4 });
      c.save(); this.rr(bx, by, bw, bh, 7 * s); c.clip(); c.fillStyle = '#1c0e05'; c.fillRect(bx, by, bw, bh);
      c.fillStyle = 'rgba(255,240,200,0.85)'; c.fillRect(bx, by, bw * this.bossLag, bh);
      const gr = c.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ffb35a'); gr.addColorStop(0.5, '#e8562a'); gr.addColorStop(1, '#a32612'); c.fillStyle = gr; c.fillRect(bx, by, bw * this.bossA, bh);
      c.fillStyle = 'rgba(255,255,255,0.38)'; c.fillRect(bx, by + 2 * s, bw * this.bossA, 3 * s);
      c.fillStyle = 'rgba(28,14,5,0.7)'; for (let k = 1; k < 4; k++) c.fillRect(bx + bw * k / 4 - 1 * s, by, 2 * s, bh);
      c.restore(); c.lineWidth = 2 * s; c.strokeStyle = OUT; this.rr(bx, by, bw, bh, 7 * s); c.stroke();
      for (const kx of [bx - 16 * s, bx + bw + 16 * s]) this.slot(kx, by + bh / 2, 17 * s); c.restore();
    }
    // nombre de la zona
    if (this.zoneT < 4.2 && this.zoneName) {
      const t = this.zoneT, a = smooth(0.3, 1.1, t) * smooth(4.2, 3.2, t), y = H * 0.27;
      this.text(this.zoneName, W / 2, y, 54, { align: 'center', font: TITLE_FONT, weight: 700, a, spacing: lerp(12, 2, smooth(0.3, 2.5, t)), outline: 4, blur: 14 });
      this.flourish(W / 2, y + 26 * s, 210 * s * smooth(0.5, 1.9, t), a);
    }
    // rótulos: presentación de la jefa u objeto conseguido
    if (this.banner) {
      const b = this.banner, k = smooth(0, 0.35, b.t), a = k * smooth(b.d, b.d - 0.4, b.t), item = b.kind === 'item', y = (item ? H * 0.765 : H * 0.2) + (1 - k) * 16 * s;
      this.flourish(W / 2, y - 46 * s, 190 * s * smooth(0.1, 0.8, b.t), a);
      c.save(); c.font = `700 ${Math.round(44 * s)}px ${TITLE_FONT}`; c.textAlign = 'center'; c.globalAlpha = a; this.sh(14, 3, 'rgba(0,0,0,0.75)'); c.lineJoin = 'round'; c.lineWidth = 5 * s; c.strokeStyle = 'rgba(40,20,4,0.85)'; if ('letterSpacing' in c) c.letterSpacing = `${lerp(8, 1.5, smooth(0, 0.7, b.t)) * s}px`; c.strokeText(b.title, W / 2, y); this.sh(); c.fillStyle = this.gold(y - 36 * s, y + 6 * s); c.fillText(b.title, W / 2, y); if ('letterSpacing' in c) c.letterSpacing = '0px'; c.restore();
      if (b.sub) this.text(b.sub, W / 2, y + 34 * s, 22, { align: 'center', a: a * smooth(0.25, 0.7, b.t), font: TITLE_FONT, italic: true, weight: 500, spacing: 1 });
    }
    if (this.toast) { const a = smooth(0, 0.3, this.toast.t) * smooth(3.2, 2.7, this.toast.t); this.hints(this.toast.items, W / 2, H * 0.915 + (1 - smooth(0, 0.3, this.toast.t)) * 10 * s, a, 20); }
    if (this.dlgA > 0.01 && (this.dialog || this.lastDlg)) this.drawDialog(g, this.dialog || this.lastDlg, this.dlgA);
    if (this.dialog) this.lastDlg = this.dialog;
    // tarjetas de texto
    if (this.cardA > 0.01 && this.cardText) {
      const lines = this.wrap(this.cardText, Math.min(W * 0.8, 900 * s), `500 ${Math.round(32 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => this.text(ln, W / 2, (this.black > 0.5 ? H / 2 : H * 0.76) + (k - (lines.length - 1) / 2) * 46 * s, 32, { align: 'center', font: TITLE_FONT, weight: 500, a: this.cardA, outline: this.black > 0.5 ? 0 : 3, blur: 12 }));
    }
    if (this.card) this.cardText = this.card;
    if (this.titleA > 0.01) this.drawTitle(g, this.titleA);
    if (this.fin > 0.01) { this.logo(W / 2, H * 0.47, 96, this.fin); this.flourish(W / 2, H * 0.47 + 34 * s, 170 * s * this.fin, this.fin); this.text('Fin', W / 2, H * 0.47 + 84 * s, 32, { align: 'center', font: TITLE_FONT, italic: true, weight: 500, a: this.fin * smooth(0.5, 1, this.fin), spacing: 6 }); }
    this.pauseA = damp(this.pauseA, this.pause ? 1 : 0, 18, g.rawDt || 0.016);
    if (this.pauseA > 0.01) this.drawPause(g, this.pauseA);
  }
  drawHud(g, hud) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, sv = g.save, m = 30 * s; c.save(); c.globalAlpha = hud;
    // savia: gotas colgando de una ramita que entra por el borde
    this.sapTwig(m + 22 * s, m + 4 * s, sv.maxHp / 2, sv.hp, T, { shake: this.heartShake, pulse: this.heartPulse, from: -12 * s });
    // rocío: tablilla colgada de dos cuerdas, que se balancea al sumar
    const num = String(Math.floor(this.dewShown)); c.font = `${Math.round(27 * s)}px ${FAT}`; const tw = c.measureText(num).width, ph = 44 * s, pw = tw + 74 * s, py = 26 * s;
    c.save(); c.translate(W - m - pw / 2, 0); c.rotate(Math.sin(T * 1.3) * 0.012 + this.dewPulse * 0.07 * Math.sin(T * 22));
    for (const rx of [-pw / 2 + 16 * s, pw / 2 - 16 * s]) { c.lineCap = 'butt'; c.strokeStyle = OUT; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(rx, -4 * s); c.lineTo(rx, py + 4 * s); c.stroke(); c.strokeStyle = '#d2b074'; c.lineWidth = 2.2 * s; c.setLineDash([4 * s, 3 * s]); c.stroke(); c.setLineDash([]); }
    this.plank(-pw / 2, py, pw, ph, 11, { nails: false }); this.drop(-pw / 2 + 25 * s, py + ph / 2 - 1 * s, 10.5 * s * (1 + this.dewPulse * 0.3), 'dew'); this.fat(num, pw / 2 - 17 * s, py + ph / 2 + 1 * s, 27, { align: 'right', base: 'middle' });
    c.restore();
    // lo que lleva: hoja y sámara sobre rodajas de tronco
    const R = 33 * s; let bx = W - m - R, by = H - m - R;
    if (sv.flags.samara) { const a = g.samaraOut ? 0.45 : 1; this.slot(bx, by, R, a); c.globalAlpha = hud * a; this.samaraIcon(bx - 4 * s, by + 3 * s, 26 * s); c.globalAlpha = hud; this.key('I', bx + R * 0.35, by + R * 0.88, 23 * s); bx -= R * 2 + 16 * s; }
    if (sv.flags.leaf) { this.slot(bx, by, R); this.leafIcon(bx, by - 1 * s, 44 * s, 0.6); this.key('J', bx + R * 0.35, by + R * 0.88, 23 * s); }
    c.restore();
  }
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
  drawDialog(g, d, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time;
    if (!d.who && !d.name) return this.drawCaption(g, d, a);
    const bw = Math.min(W - 80 * s, 880 * s), pad = 44 * s, font = (z, st) => `${st === 'em' || st === 'shout' ? 700 : 500} ${Math.round(z * s)}px ${UI_FONT}`;
    if (!d.laid) this.layDialog(d, bw - pad * 2, font(25, ''), false);
    const pop = 1 + 0.035 * Math.exp(-d.born * 9) * Math.cos(d.born * 22), bh = (d.lines > 2 ? 172 : 156) * s, bx = W / 2 - bw / 2, by = H - bh - 34 * s - H * 0.115 * this.bars * 0.25 + (1 - a) * 18 * s;
    const acc = d.accent || '#b0481a'; c.save(); c.globalAlpha = a; c.translate(W / 2, by + bh); c.scale(pop, pop); c.translate(-W / 2, -(by + bh));
    // rabillo hacia quien habla, del mismo papel: la caja sabe de quién es la frase
    let left = false, tail = null; const sp = d.who && d.who.x !== undefined ? this.project(g, d.who.x, d.who.y + (d.who.hy || 1.2), d.who.z) : null;
    if (sp && sp[1] < by - 20 * s) { const tx = clamp(sp[0], bx + 120 * s, bx + bw - 120 * s), dx = sp[0] - tx, dy = sp[1] - by, dl = Math.hypot(dx, dy) || 1, L = Math.min(40 * s, dl * 0.5); left = tx > W / 2; tail = [tx, tx + dx / dl * L, by + dy / dl * L]; }
    if (tail) { c.beginPath(); c.moveTo(tail[0] - 19 * s, by + 4 * s); c.lineTo(tail[1], tail[2]); c.lineTo(tail[0] + 19 * s, by + 4 * s); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6 * s; c.strokeStyle = OUT; c.stroke(); c.fillStyle = '#5a3819'; c.fill(); }
    this.panel(bx, by, bw, bh, 20);
    if (tail) { c.beginPath(); c.moveTo(tail[0] - 9 * s, by + 14 * s); c.lineTo(tail[1] + (tail[0] - tail[1]) * 0.3, tail[2] + (by - tail[2]) * 0.3); c.lineTo(tail[0] + 9 * s, by + 14 * s); c.closePath(); c.fillStyle = '#f2e4bd'; c.fill(); }
    if (d.name) { // tablilla con el nombre, clavada en el lado contrario al rabillo
      c.font = `${Math.round(21 * s)}px ${FAT}`; const nw = c.measureText(d.name).width + 60 * s, nh = 40 * s, k = Math.min(1, d.born * 7), nx = left ? bx + 34 * s : bx + bw - nw - 34 * s, ny = by - nh * 0.62 + (1 - k) * 8 * s;
      c.save(); c.translate(nx + nw / 2, ny + nh / 2); c.rotate((left ? -1 : 1) * 0.025); this.plank(-nw / 2, -nh / 2, nw, nh, 9, { nails: true, tone: 'light', thick: 3 }); this.fat(d.name, 0, 1 * s, 21, { align: 'center', base: 'middle' }); c.restore();
    }
    this.glyphs(d, bx + pad, by + (d.lines > 2 ? 56 : d.lines > 1 ? 68 : 88) * s, 37 * s, 25, font, SEPIA, acc, T); c.globalAlpha = a;
    if (d.done && d.choice) d.choice.forEach((ch, k) => {
      const sel = k === d.sel, cw = (sel ? 226 : 206) * s, chh = 46 * s, cx = bx + bw - 232 * s + (226 * s - cw) / 2, cy = by - 40 * s - (d.choice.length - 1 - k) * 58 * s - (left ? 0 : 34 * s);
      this.plank(cx, cy - chh / 2, cw, chh, 10, { tone: sel ? 'light' : 'dark', nails: true, thick: 3 });
      if (sel) this.leafIcon(cx - 14 * s + Math.sin(T * 6) * 3 * s, cy - 1 * s, 30 * s, 1.25);
      this.fat(ch, cx + cw / 2, cy + 1 * s, sel ? 23 : 21, { align: 'center', base: 'middle', a: sel ? 1 : 0.78 });
    });
    else if (d.done) this.acornIcon(bx + bw - 44 * s, by + bh - 44 * s + Math.abs(Math.sin(T * 5)) * -5 * s, 8.5 * s);
    c.restore();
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
  drawTitle(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, y = H * 0.36;
    const bg = c.createRadialGradient(W / 2, y - 20 * s, 40 * s, W / 2, y - 20 * s, 560 * s); bg.addColorStop(0, `rgba(6,12,8,${0.5 * a})`); bg.addColorStop(1, 'rgba(6,12,8,0)'); c.fillStyle = bg; c.fillRect(0, 0, W, H * 0.7);
    const vg = c.createLinearGradient(0, H * 0.6, 0, H); vg.addColorStop(0, 'rgba(6,12,8,0)'); vg.addColorStop(1, `rgba(6,12,8,${0.6 * a})`); c.fillStyle = vg; c.fillRect(0, H * 0.6, W, H * 0.4);
    c.globalAlpha = a; this.leafIcon(W / 2 + 318 * s, y - 92 * s + Math.sin(T * 1.4) * 3 * s, 86 * s, 0.75 + Math.sin(T * 1.1) * 0.05); c.globalAlpha = 1;
    this.logo(W / 2, y, 128, a);
    this.text('y la hoja que no cae', W / 2, y + 54 * s, 33, { align: 'center', font: TITLE_FONT, italic: true, weight: 500, a, spacing: 2.5, blur: 12 });
    this.flourish(W / 2, y + 84 * s, 200 * s, a);
    const m = this.menu;
    if (m) m.items.forEach((it, k) => { // tablillas de poste: la elegida se adelanta
      const sel = k === m.sel, yy = H * 0.735 + k * 62 * s, pw = (sel ? 330 : 290) * s, ph = (sel ? 52 : 46) * s; c.save(); c.globalAlpha = a; c.translate(W / 2, yy); c.rotate((k % 2 ? 1 : -1) * 0.012 + (sel ? Math.sin(T * 3) * 0.008 : 0));
      this.plank(-pw / 2, -ph / 2, pw, ph, 11, { tone: sel ? 'light' : 'dark', nails: true }); this.fat(it, 0, 1 * s, sel ? 28 : 24, { align: 'center', base: 'middle', a: sel ? 1 : 0.75 });
      if (sel) { const o = pw / 2 + 26 * s + Math.sin(T * 4) * 3 * s; this.leafIcon(-o, -2 * s, 34 * s, 1.25); this.leafIcon(o, -2 * s, 34 * s, -1.25); } c.restore();
    });
    else this.fat('Pulsa una tecla', W / 2, H * 0.84, 25, { align: 'center', a: a * (0.72 + 0.28 * Math.sin(T * 3)), spacing: 1.5 });
  }
  // Pausa: un tablón que baja colgado de dos cuerdas, con la hoja de ruta clavada encima.
  drawPause(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, sv = g.save, f = sv.flags, T = g.time; c.save(); c.globalAlpha = Math.min(1, a * 1.4); c.fillStyle = 'rgba(8,12,6,0.6)'; c.fillRect(0, 0, W, H);
    const bw = 880 * s, bh = 468 * s, e = 1 - a, bx = -bw / 2, by = H / 2 - bh / 2 + 22 * s - e * e * H * 0.5;
    c.translate(W / 2, 0); c.rotate(Math.sin(T * 0.9) * 0.004 + e * 0.05);
    for (const rx of [-bw / 2 + 110 * s, bw / 2 - 110 * s]) { c.strokeStyle = OUT; c.lineWidth = 8 * s; c.beginPath(); c.moveTo(rx, -30 * s); c.lineTo(rx, by + 8 * s); c.stroke(); c.strokeStyle = '#d2b074'; c.lineWidth = 4 * s; c.setLineDash([6 * s, 4 * s]); c.stroke(); c.setLineDash([]); }
    this.panel(bx, by, bw, bh, 24, { frame: 15 });
    const tw = 250 * s, th = 58 * s; this.plank(-tw / 2, by - th * 0.55, tw, th, 12, { nails: true, tone: 'light' }); this.fat('Pausa', 0, by - th * 0.55 + th / 2 + 1 * s, 33, { align: 'center', base: 'middle', spacing: 1.5 });
    // izquierda: cómo va la bellota y qué lleva
    const lx = bx + 74 * s; this.sapTwig(lx + 12 * s, by + 84 * s, sv.maxHp / 2, sv.hp, T, { r: 15 });
    let y = by + 208 * s; this.drop(lx + 14 * s, y, 15 * s, 'dew'); this.fat(String(sv.dew), lx + 42 * s, y + 3 * s, 30, { base: 'middle' });
    if (f.husks) { this.acornIcon(lx + 170 * s, y - 5 * s, 13 * s, true); this.fat(String(f.husks), lx + 196 * s, y + 3 * s, 30, { base: 'middle' }); }
    y = by + 312 * s; const R = 44 * s, ink = (str, x, yy, z, o = {}) => { c.font = `${o.it ? 'italic ' : ''}${o.w || 600} ${Math.round(z * s)}px ${o.font || TITLE_FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || SEPIA; c.globalAlpha = a * (o.a ?? 1); c.fillText(str, x, yy); c.globalAlpha = Math.min(1, a * 1.4); };
    this.slot(lx + R, y, R, f.leaf ? 1 : 0.5); if (f.leaf) { this.leafIcon(lx + R, y - 1 * s, 58 * s, 0.6); ink('La Marcescente', lx + R, y + R + 24 * s, 18, { it: true }); }
    this.slot(lx + R * 3 + 44 * s, y, R, f.samara ? 1 : 0.5); if (f.samara) { this.samaraIcon(lx + R * 3 + 39 * s, y + 4 * s, 36 * s); ink('Sámara', lx + R * 3 + 44 * s, y + R + 24 * s, 18, { it: true }); }
    const dvx = bx + bw * 0.385; c.strokeStyle = 'rgba(90,56,20,0.45)'; c.lineWidth = 2 * s; c.setLineDash([3 * s, 7 * s]); c.lineCap = 'round'; c.beginPath(); c.moveTo(dvx, by + 62 * s); c.lineTo(dvx, by + bh - 62 * s); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    // derecha: la ruta, dibujada a tinta
    const Z = [['claro', 'El Claro'], ['arroyo', 'El Arroyo'], ['tocon', 'El Tocón'], ['cima', 'La Cima']], cur = Math.max(0, Z.findIndex((q) => q[0] === g.world.def.id)), reach = Math.max(cur, f.bossDead ? 3 : f.gate1 || f.samara ? 2 : 0), x0 = dvx + 70 * s, mw = bx + bw - 86 * s - x0, my = by + 118 * s, nx = (k) => x0 + mw * k / 3, ny = (k) => my + Math.sin(k * 2.1 + 0.5) * 12 * s;
    c.lineCap = 'round'; c.lineWidth = 3.4 * s; c.setLineDash([2 * s, 9 * s]); for (let k = 0; k < 3; k++) { c.strokeStyle = k < reach ? '#b0481a' : 'rgba(90,56,20,0.4)'; c.beginPath(); c.moveTo(nx(k), ny(k)); c.bezierCurveTo(nx(k) + mw / 9, ny(k) - 22 * s, nx(k + 1) - mw / 9, ny(k + 1) + 22 * s, nx(k + 1), ny(k + 1)); c.stroke(); } c.setLineDash([]); c.lineCap = 'butt';
    Z.forEach((q, k) => { const x = nx(k), yy = ny(k), on = k <= reach; c.beginPath(); c.arc(x, yy, (k === cur ? 11 : 9) * s, 0, 7); c.fillStyle = on ? '#b0481a' : '#f2e4bd'; c.fill(); c.lineWidth = 2.6 * s; c.strokeStyle = on ? OUT : 'rgba(90,56,20,0.6)'; c.stroke(); ink(q[1], x, yy + 30 * s, 17, { w: k === cur ? 700 : 500, a: on ? 1 : 0.5 }); if (k === cur) this.acornIcon(x, yy - 30 * s - Math.abs(Math.sin(T * 3.2)) * 6 * s, 10 * s); });
    // y las teclas, en fichas
    const rows = [['W A S D', 'Mover'], ['J', 'Hoja', 'leaf'], ['L', 'Sombrero'], ['I', 'Sámara', 'samara'], ['K', 'Rodar · Hablar'], ['Mayús', 'Fijar'], ['Q E', 'Cámara']].filter((q) => !q[2] || f[q[2]]), half = Math.ceil(rows.length / 2);
    rows.forEach((q, k) => { const col = k < half ? 0 : 1, x = x0 - 26 * s + col * 222 * s, yy = by + 236 * s + (k - col * half) * 46 * s, kh = 29 * s, kw = this.keyW(q[0], kh); this.key(q[0], x + 88 * s - kw, yy, kh); ink(q[1], x + 100 * s, yy + 1 * s, 19, { align: 'left', font: UI_FONT, w: 600 }); });
    this.hints([['Intro', 'Seguir'], ['M', 'Sonido']], 0, by + bh + 2 * s, 1, 19);
    c.restore();
  }
}

// Interfaz en un lienzo 2D por encima del juego: savia, rocío, diálogos, rótulos y menús.
import { clamp, lerp, smooth, damp } from '../engine/math.js';

const UI_FONT = '"Avenir Next", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const TITLE_FONT = '"Cochin", "Baskerville", "Palatino", Georgia, serif';
const INK = '#fff8e4', SHADOW = 'rgba(14,24,14,0.9)';

export class UI {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.dialog = null; this.prompt = null; this.promptA = 0; this.bars = 0; this.barsT = 0; this.zoneT = 9; this.zoneName = '';
    this.card = null; this.cardA = 0; this.banner = null; this.boss = null; this.bossA = 0; this.bossShow = 0;
    this.heartShake = 0; this.heartPulse = 0; this.dewPulse = 0; this.dewShown = 0; this.hud = 0; this.hudT = 0; this.menu = null; this.pause = false; this.titleA = 0; this.fin = 0; this.toast = null; this.black = 0;
  }
  resize(w, h) { const d = Math.min(devicePixelRatio || 1, 2); this.c.width = w * d; this.c.height = h * d; this.W = w * d; this.H = h * d; this.s = this.H / 720; }
  say(who, name, text, opts = {}) { this.dialog = { who, name, text, n: 0, lines: null, done: false, voice: opts.voice || 'talk', choice: opts.choice || null, sel: 0, tick: 0 }; }
  showZone(name) { this.zoneName = name; this.zoneT = 0; }

  update(g, dt) {
    const d = this.dialog;
    if (d) {
      if (!d.done) {
        const before = Math.floor(d.n); d.n += dt * 46;
        if (Math.floor(d.n) > before && before % 3 === 0 && /[\wáéíóúñ]/i.test(d.text[before] || '')) g.sfx(d.voice);
        if (d.n >= d.text.length) { d.n = d.text.length; d.done = true; }
      }
      if (d.done && d.choice) { const my = g.input.menuY(); if (my) { d.sel = clamp(d.sel - my, 0, d.choice.length - 1); g.sfx('menu'); } }
      if (g.input.hit('action') || g.input.hit('attack')) {
        if (!d.done) { d.n = d.text.length; d.done = true; } else { d.closed = true; d.result = d.sel; this.dialog = null; g.sfx('next'); }
      }
    }
    this.promptA = damp(this.promptA, this.prompt && !this.dialog ? 1 : 0, 14, dt);
    this.bars = damp(this.bars, this.barsT, 5, dt); this.hud = damp(this.hud, this.hudT, 6, dt);
    this.zoneT += dt; this.heartShake = Math.max(0, this.heartShake - dt * 2.5); this.heartPulse = Math.max(0, this.heartPulse - dt * 2.5); this.dewPulse = Math.max(0, this.dewPulse - dt * 4);
    this.dewShown = this.dewShown < g.save.dew ? Math.min(g.save.dew, this.dewShown + Math.max(1, (g.save.dew - this.dewShown) * dt * 8)) : g.save.dew;
    this.cardA = damp(this.cardA, this.card ? 1 : 0, this.card ? 3 : 5, dt);
    this.bossShow = damp(this.bossShow, this.boss && !this.boss.dead && this.boss.st !== 'sleep' ? 1 : 0, 4, dt);
    if (this.boss) this.bossA = damp(this.bossA, clamp(this.boss.hp / this.boss.maxHp, 0, 1), 6, dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.d) this.banner = null; }
    if (this.toast) { this.toast.t += dt; if (this.toast.t > 3.2) this.toast = null; }
  }

  text(str, x, y, size, o = {}) {
    const c = this.x, s = this.s; c.font = `${o.weight || 600} ${Math.round(size * s)}px ${o.font || UI_FONT}`; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
    if (o.spacing !== undefined && 'letterSpacing' in c) c.letterSpacing = `${o.spacing * s}px`;
    c.globalAlpha = o.a ?? 1;
    if (o.outline !== 0) { c.lineJoin = 'round'; c.lineWidth = (o.outline || 4) * s; c.strokeStyle = o.shadow || SHADOW; c.strokeText(str, x, y + 1.5 * s); }
    c.fillStyle = o.color || INK; c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px'; c.globalAlpha = 1;
  }
  drop(x, y, r, fill, frac = 1, empty = 'rgba(70,58,40,0.72)') { // gota de savia
    const c = this.x, path = () => { c.beginPath(); c.moveTo(x, y - r * 1.25); c.bezierCurveTo(x + r * 0.3, y - r * 0.55, x + r, y - r * 0.1, x + r, y + r * 0.4); c.arc(x, y + r * 0.4, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.1, x - r * 0.3, y - r * 0.55, x, y - r * 1.25); c.closePath(); };
    path(); c.fillStyle = empty; c.fill();
    if (frac > 0) { c.save(); path(); c.clip(); const g = c.createLinearGradient(x, y - r, x, y + r * 1.4); g.addColorStop(0, fill[0]); g.addColorStop(1, fill[1]); c.fillStyle = g; c.fillRect(x - r, y - r * 1.3, r * 2 * frac, r * 2.8); c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - r * 0.36, y + r * 0.1, r * 0.16, r * 0.3, 0.5, 0, 7); c.fill(); c.restore(); }
    path(); c.lineWidth = Math.max(1.5, r * 0.18); c.strokeStyle = 'rgba(24,18,8,0.9)'; c.stroke();
  }
  key(label, x, y, h) { // tecla dibujada; devuelve el ancho
    const c = this.x, s = this.s; c.font = `700 ${Math.round(h * 0.56)}px ${UI_FONT}`; const w = Math.max(h, c.measureText(label).width + h * 0.6);
    c.fillStyle = 'rgba(16,26,16,0.92)'; this.rr(x, y - h / 2 + 2 * s, w, h, h * 0.28); c.fill();
    c.fillStyle = '#fff8e4'; this.rr(x, y - h / 2 - 1 * s, w, h, h * 0.28); c.fill();
    c.fillStyle = '#26301c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y - 0.5 * s);
    return w;
  }
  rr(x, y, w, h, r) { const c = this.x; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  wrap(text, maxW, font) { const c = this.x; c.font = font; const out = []; for (const para of text.split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }

  draw(g) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time; c.clearRect(0, 0, W, H);
    if (this.black > 0) { c.fillStyle = `rgba(6,8,5,${this.black})`; c.fillRect(0, 0, W, H); }
    // bandas de cine
    if (this.bars > 0.004) { const bh = H * 0.115 * this.bars; c.fillStyle = '#060805'; c.fillRect(0, 0, W, bh); c.fillRect(0, H - bh, W, bh); }
    const hud = this.hud * (1 - this.bars);
    if (hud > 0.01) {
      c.save(); c.globalAlpha = hud; const sv = g.save, m = 34 * s;
      // savia
      const n = sv.maxHp / 2, r = 13 * s;
      for (let k = 0; k < n; k++) {
        const v = clamp(sv.hp - k * 2, 0, 2) / 2, low = sv.hp <= 2 && v > 0;
        const jx = this.heartShake * Math.sin(T * 60 + k) * 4 * s, pul = 1 + (low ? Math.sin(T * 9) * 0.1 : 0) + this.heartPulse * 0.25 * Math.sin((this.heartPulse + k * 0.1) * 9);
        this.drop(m + r + k * r * 2.6 + jx, m + r * 0.9, r * pul, ['#ffd76a', '#e07a14'], v);
      }
      // rocío
      const dx = W - m, dy = m + r * 0.9, dp = 1 + this.dewPulse * 0.3;
      this.text(String(Math.floor(this.dewShown)), dx, dy + 9 * s, 27, { align: 'right', weight: 700 });
      c.font = `700 ${Math.round(27 * s)}px ${UI_FONT}`; const tw = c.measureText(String(Math.floor(this.dewShown))).width;
      this.drop(dx - tw - 20 * s, dy, r * 0.86 * dp, ['#e8fffa', '#3fb8c8']);
      // objeto
      if (sv.flags.samara) {
        const bx = W - m - 34 * s, by = H - m - 34 * s; c.globalAlpha = hud * (g.samaraOut ? 0.45 : 1);
        c.fillStyle = 'rgba(16,26,16,0.6)'; c.beginPath(); c.arc(bx, by, 34 * s, 0, 7); c.fill(); c.lineWidth = 3 * s; c.strokeStyle = 'rgba(255,248,228,0.85)'; c.stroke();
        c.save(); c.translate(bx, by); c.rotate(-0.5); c.fillStyle = '#d9b877'; c.beginPath(); c.ellipse(13 * s, 0, 17 * s, 7.5 * s, 0, 0, 7); c.fill(); c.strokeStyle = '#7a5a2a'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(-2 * s, 0); c.lineTo(28 * s, 0); c.stroke(); c.fillStyle = '#8a5a2a'; c.beginPath(); c.arc(-9 * s, 0, 8 * s, 0, 7); c.fill(); c.restore();
        this.key('I', bx + 14 * s, by + 30 * s, 24 * s); c.globalAlpha = hud;
      }
      c.restore();
    }
    // indicación de acción
    if (this.promptA > 0.02 && this.prompt && hud > 0.5) {
      const y = H - 96 * s - (1 - this.promptA) * 10 * s; c.globalAlpha = this.promptA;
      c.font = `600 ${Math.round(22 * s)}px ${UI_FONT}`; const tw = c.measureText(this.prompt).width, kw = 30 * s, tot = kw + 12 * s + tw;
      this.key('K', W / 2 - tot / 2, y, 30 * s); c.globalAlpha = 1;
      this.text(this.prompt, W / 2 - tot / 2 + kw + 12 * s, y + 8 * s, 22, { a: this.promptA });
    }
    // jefa
    if (this.bossShow > 0.01 && this.boss) {
      const bw = 420 * s, bx = W / 2 - bw / 2, by = H - 62 * s; c.globalAlpha = this.bossShow;
      this.text(this.boss.name, W / 2, by - 12 * s, 21, { align: 'center', font: TITLE_FONT, weight: 700, spacing: 1.5, a: this.bossShow });
      c.globalAlpha = this.bossShow; c.fillStyle = 'rgba(12,18,10,0.85)'; this.rr(bx - 4 * s, by - 4 * s, bw + 8 * s, 20 * s, 10 * s); c.fill();
      const gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#c8421e'); gr.addColorStop(1, '#f0a030'); c.fillStyle = gr; this.rr(bx, by, Math.max(12 * s, bw * this.bossA), 12 * s, 6 * s); c.fill(); c.globalAlpha = 1;
    }
    // nombre de la zona
    if (this.zoneT < 4.2 && this.zoneName) {
      const t = this.zoneT, a = smooth(0.3, 1.1, t) * smooth(4.2, 3.2, t), y = H * 0.27;
      this.text(this.zoneName, W / 2, y, 50, { align: 'center', font: TITLE_FONT, weight: 700, a, spacing: lerp(10, 2, smooth(0.3, 2.5, t)), outline: 6 });
      c.globalAlpha = a * 0.9; c.fillStyle = INK; const lw = 150 * s * smooth(0.5, 1.8, t); c.fillRect(W / 2 - lw, y + 20 * s, lw * 2, 2 * s);
      c.beginPath(); c.moveTo(W / 2, y + 14 * s); c.lineTo(W / 2 + 7 * s, y + 21 * s); c.lineTo(W / 2, y + 28 * s); c.lineTo(W / 2 - 7 * s, y + 21 * s); c.fill(); c.globalAlpha = 1;
    }
    // objeto conseguido
    if (this.banner) {
      const b = this.banner, a = smooth(0, 0.3, b.t) * smooth(b.d, b.d - 0.4, b.t), y = H * 0.2 - (1 - smooth(0, 0.4, b.t)) * 20 * s;
      this.text(b.title, W / 2, y, 40, { align: 'center', font: TITLE_FONT, weight: 700, a, color: '#ffe08a', outline: 6 });
      if (b.sub) this.text(b.sub, W / 2, y + 36 * s, 22, { align: 'center', a });
    }
    if (this.toast) { const a = smooth(0, 0.3, this.toast.t) * smooth(3.2, 2.7, this.toast.t); let x = W / 2 - this.toast.w * s / 2; const y = H * 0.93; c.globalAlpha = a; for (const [k, l] of this.toast.items) { const kw = this.key(k, x, y, 28 * s); c.globalAlpha = 1; this.text(l, x + kw + 8 * s, y + 7 * s, 20, { a }); c.globalAlpha = a; c.font = `600 ${Math.round(20 * s)}px ${UI_FONT}`; x += kw + 8 * s + c.measureText(l).width + 28 * s; } c.globalAlpha = 1; }
    // diálogo
    const d = this.dialog;
    if (d) {
      const bw = Math.min(W - 80 * s, 860 * s), bh = 148 * s, bx = W / 2 - bw / 2, by = H - bh - 44 * s - H * 0.115 * this.bars * 0.2, pad = 30 * s;
      c.fillStyle = 'rgba(14,26,16,0.9)'; this.rr(bx, by, bw, bh, 22 * s); c.fill(); c.lineWidth = 3 * s; c.strokeStyle = 'rgba(232,222,170,0.9)'; this.rr(bx + 5 * s, by + 5 * s, bw - 10 * s, bh - 10 * s, 18 * s); c.stroke();
      const font = `500 ${Math.round(25 * s)}px ${UI_FONT}`;
      if (!d.lines) d.lines = this.wrap(d.text, bw - pad * 2, font);
      if (d.name) { c.font = `700 ${Math.round(20 * s)}px ${UI_FONT}`; const nw = c.measureText(d.name).width + 32 * s; c.fillStyle = '#e8dea0'; this.rr(bx + 26 * s, by - 17 * s, nw, 34 * s, 17 * s); c.fill(); c.fillStyle = '#22301a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(d.name, bx + 42 * s, by + 1 * s); }
      c.font = font; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let left = Math.floor(d.n);
      d.lines.forEach((ln, k) => { if (left <= 0) return; c.fillText(ln.slice(0, left), bx + pad, by + 52 * s + k * 34 * s); left -= ln.length + 1; });
      if (d.done && d.choice) d.choice.forEach((ch, k) => { const cx = bx + bw - 210 * s, cy = by - 20 * s - (d.choice.length - 1 - k) * 46 * s, sel = k === d.sel; c.fillStyle = sel ? '#e8dea0' : 'rgba(14,26,16,0.9)'; this.rr(cx, cy - 20 * s, 180 * s, 40 * s, 20 * s); c.fill(); c.fillStyle = sel ? '#22301a' : INK; c.font = `600 ${Math.round(22 * s)}px ${UI_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, cx + 90 * s, cy); });
      else if (d.done) { const ay = by + bh - 24 * s + Math.sin(T * 6) * 3 * s; c.fillStyle = '#e8dea0'; c.beginPath(); c.moveTo(bx + bw - 44 * s, ay - 6 * s); c.lineTo(bx + bw - 28 * s, ay - 6 * s); c.lineTo(bx + bw - 36 * s, ay + 5 * s); c.fill(); }
    }
    // tarjetas de texto sobre negro
    if (this.cardA > 0.01 && this.cardText) {
      const lines = this.wrap(this.cardText, Math.min(W * 0.8, 900 * s), `500 ${Math.round(32 * s)}px ${TITLE_FONT}`);
      lines.forEach((ln, k) => this.text(ln, W / 2, (this.black > 0.5 ? H / 2 : H * 0.76) + (k - (lines.length - 1) / 2) * 46 * s, 32, { align: 'center', font: TITLE_FONT, weight: 500, a: this.cardA, outline: this.black > 0.5 ? 0 : 6 }));
    }
    if (this.card) this.cardText = this.card;
    // título
    if (this.titleA > 0.01) this.drawTitle(g, this.titleA);
    if (this.fin > 0.01) {
      this.text('Cascabillo', W / 2, H * 0.44, 96, { align: 'center', font: TITLE_FONT, weight: 700, a: this.fin, color: '#ffe9b0', outline: 8, shadow: 'rgba(60,30,8,0.9)' });
      this.text('Fin', W / 2, H * 0.44 + 70 * s, 34, { align: 'center', font: TITLE_FONT, weight: 500, a: this.fin * smooth(0.5, 1, this.fin), spacing: 8 });
    }
    if (this.pause) this.drawPause(g);
  }
  drawTitle(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time, y = H * 0.36;
    const gr = c.createLinearGradient(0, y - 90 * s, 0, y + 20 * s); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(0.55, '#f0b040'); gr.addColorStop(1, '#b8601a');
    c.globalAlpha = a; c.font = `700 ${Math.round(128 * s)}px ${TITLE_FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(30,18,6,0.95)'; c.lineWidth = 22 * s; c.strokeText('Cascabillo', W / 2, y + 6 * s);
    c.strokeStyle = '#4a2a0c'; c.lineWidth = 10 * s; c.strokeText('Cascabillo', W / 2, y);
    c.fillStyle = gr; c.fillText('Cascabillo', W / 2, y);
    c.globalAlpha = 1;
    this.text('y la hoja que no cae', W / 2, y + 52 * s, 34, { align: 'center', font: TITLE_FONT, weight: 500, a, spacing: 3, outline: 6 });
    const m = this.menu;
    if (m) m.items.forEach((it, k) => { const sel = k === m.sel, yy = H * 0.76 + k * 50 * s; this.text(it, W / 2, yy, sel ? 30 : 26, { align: 'center', a: a * (sel ? 1 : 0.7), color: sel ? '#ffe08a' : INK, weight: sel ? 700 : 500 }); if (sel) { c.globalAlpha = a; this.drop(W / 2 - 130 * s + Math.sin(T * 5) * 4 * s, yy - 9 * s, 8 * s, ['#ffd76a', '#e07a14']); c.globalAlpha = 1; } });
    else this.text('Pulsa una tecla', W / 2, H * 0.84, 28, { align: 'center', a: a * (0.75 + 0.25 * Math.sin(T * 3)), outline: 6 });
  }
  drawPause(g) {
    const c = this.x, W = this.W, H = this.H, s = this.s; c.fillStyle = 'rgba(8,16,10,0.72)'; c.fillRect(0, 0, W, H);
    this.text('Pausa', W / 2, H * 0.2, 60, { align: 'center', font: TITLE_FONT, weight: 700 });
    const rows = [['W A S D', 'Mover'], ['J', 'Hoja'], ['K', 'Rodar · Hablar'], ['L', 'Sombrero'], ['I', 'Sámara'], ['Mayús', 'Fijar'], ['Q E', 'Cámara'], ['M', 'Sonido']];
    const vis = rows.filter((r) => (r[1] !== 'Hoja' || g.save.flags.leaf) && (r[1] !== 'Sámara' || g.save.flags.samara));
    vis.forEach((r, k) => { const col = k % 2, row = Math.floor(k / 2), x = W / 2 + (col ? 40 : -300) * s, y = H * 0.36 + row * 58 * s; const kw = this.key(r[0], x, y, 34 * s); this.text(r[1], x + kw + 14 * s, y + 8 * s, 23); });
    this.text('Intro para seguir', W / 2, H * 0.84, 22, { align: 'center', a: 0.8 });
  }
}

// Interfaz en un lienzo 2D por encima del juego: savia, rocío, diálogos, rótulos y menús.
import { clamp, lerp, smooth, damp } from '../engine/math.js';

const UI_FONT = '"Avenir Next", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const TITLE_FONT = '"Cochin", "Baskerville", "Palatino", Georgia, serif';
const INK = '#f7f0da', GOLD = '#ecCB73', GOLD_D = '#8f7030', DARK = '#16221a', SHADOW = 'rgba(8,14,10,0.78)';

export class UI {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.dialog = null; this.prompt = null; this.promptA = 0; this.bars = 0; this.barsT = 0; this.zoneT = 9; this.zoneName = '';
    this.card = null; this.cardA = 0; this.banner = null; this.boss = null; this.bossA = 0; this.bossShow = 0;
    this.heartShake = 0; this.heartPulse = 0; this.dewPulse = 0; this.dewShown = 0; this.hud = 0; this.hudT = 0; this.menu = null; this.pause = false; this.titleA = 0; this.fin = 0; this.toast = null; this.black = 0; this.bossLag = 1; this.pauseA = 0; this.dlgA = 0;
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
  // Panel de la casa: musgo oscuro, filete dorado, línea fina interior y esquinas con rombo.
  panel(x, y, w, h, r = 16, o = {}) {
    const c = this.x, s = this.s; r *= s;
    this.sh(22, 8, 'rgba(0,0,0,0.5)'); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(30,46,34,0.95)'); g.addColorStop(1, 'rgba(11,19,14,0.96)'); c.fillStyle = g; this.rr(x, y, w, h, r); c.fill(); this.sh();
    const hl = c.createLinearGradient(0, y, 0, y + h * 0.5); hl.addColorStop(0, 'rgba(255,255,255,0.07)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hl; this.rr(x, y, w, h, r); c.fill();
    c.lineWidth = 2 * s; c.strokeStyle = this.gold(y, y + h); this.rr(x, y, w, h, r); c.stroke();
    if (!o.plain) { const i = 6 * s; c.lineWidth = 1 * s; c.strokeStyle = 'rgba(236,203,115,0.28)'; this.rr(x + i, y + i, w - i * 2, h - i * 2, Math.max(2, r - i)); c.stroke(); c.fillStyle = GOLD; for (const [px, py] of [[x + w / 2, y], [x + w / 2, y + h]]) this.diamond(px, py, 5 * s); }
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
    this.sh(6, 2.5, 'rgba(0,0,0,0.5)'); this.dropPath(x, y, r); c.fillStyle = 'rgba(16,13,10,0.62)'; c.fill(); this.sh();
    if (frac > 0) {
      c.save(); this.dropPath(x, y, r); c.clip(); if (frac < 1) { c.beginPath(); c.rect(x - r * 1.2, y - r * 1.5, r * 1.2, r * 3.2); c.clip(); }
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.05, r * 0.08, x, y + r * 0.35, r * 1.5); g.addColorStop(0, A[0]); g.addColorStop(0.3, A[1]); g.addColorStop(0.75, A[2]); g.addColorStop(1, A[3]); c.fillStyle = g; c.fillRect(x - r * 1.3, y - r * 1.5, r * 2.6, r * 3.2);
      c.strokeStyle = 'rgba(255,236,170,0.55)'; c.lineWidth = r * 0.13; c.beginPath(); c.arc(x, y + r * 0.38, r * 0.7, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x - r * 0.38, y + r * 0.05, r * 0.15, r * 0.3, 0.5, 0, 7); c.fill(); c.beginPath(); c.arc(x - r * 0.2, y - r * 0.42, r * 0.08, 0, 7); c.fill();
      c.restore();
    }
    this.dropPath(x, y, r); c.lineWidth = Math.max(1.2, r * 0.13); c.strokeStyle = frac > 0 ? A[4] : 'rgba(240,225,180,0.38)'; c.stroke();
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
  key(label, x, y, h) { // tecla con canto; devuelve el ancho
    const c = this.x, s = this.s; c.font = `700 ${Math.round(h * 0.54)}px ${UI_FONT}`; const w = Math.max(h, c.measureText(label).width + h * 0.62), r = h * 0.26, t = y - h / 2;
    this.sh(5, 2, 'rgba(0,0,0,0.45)'); c.fillStyle = '#8f8563'; this.rr(x, t + 2.5 * s, w, h, r); c.fill(); this.sh();
    const g = c.createLinearGradient(0, t, 0, t + h); g.addColorStop(0, '#fffbea'); g.addColorStop(1, '#e6dcb8'); c.fillStyle = g; this.rr(x, t - 1 * s, w, h, r); c.fill();
    c.lineWidth = 1 * s; c.strokeStyle = 'rgba(60,50,24,0.55)'; this.rr(x, t - 1 * s, w, h, r); c.stroke();
    c.fillStyle = '#2a3220'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y - 0.5 * s);
    return w;
  }
  keyW(label, h) { const c = this.x; c.font = `700 ${Math.round(h * 0.54)}px ${UI_FONT}`; return Math.max(h, c.measureText(label).width + h * 0.62); }
  // Fila de teclas con su rótulo dentro de una pastilla; devuelve el ancho total.
  hints(items, cx, y, a = 1, size = 21) {
    const c = this.x, s = this.s, kh = 30 * s, gap = 26 * s, f = `600 ${Math.round(size * s)}px ${UI_FONT}`; let tot = 0; const ws = items.map(([k, l]) => { c.font = f; const lw = c.measureText(l).width; const kw = this.keyW(k, kh); tot += kw + 10 * s + lw; return [kw, lw]; }); tot += gap * (items.length - 1);
    const pw = tot + 44 * s, ph = 50 * s; c.save(); c.globalAlpha = a; this.sh(14, 5, 'rgba(0,0,0,0.45)'); c.fillStyle = 'rgba(14,23,17,0.82)'; this.rr(cx - pw / 2, y - ph / 2, pw, ph, ph / 2); c.fill(); this.sh(); c.lineWidth = 1.4 * s; c.strokeStyle = 'rgba(236,203,115,0.6)'; c.stroke();
    let x = cx - tot / 2; items.forEach(([k, l], i) => { this.key(k, x, y, kh); c.font = f; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(l, x + ws[i][0] + 10 * s, y + 1 * s); x += ws[i][0] + 10 * s + ws[i][1] + gap; });
    c.restore(); return pw;
  }
  slot(x, y, r, a = 1) { const c = this.x, s = this.s; c.save(); c.globalAlpha *= a; this.sh(12, 4, 'rgba(0,0,0,0.5)'); const g = c.createRadialGradient(x, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, 'rgba(44,64,46,0.92)'); g.addColorStop(1, 'rgba(10,18,13,0.94)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); this.sh(); c.lineWidth = 2.4 * s; c.strokeStyle = this.gold(y - r, y + r); c.stroke(); c.lineWidth = 1 * s; c.strokeStyle = 'rgba(236,203,115,0.3)'; c.beginPath(); c.arc(x, y, r - 5 * s, 0, 7); c.stroke(); c.restore(); }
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
      this.sh(10, 3, 'rgba(0,0,0,0.6)'); c.fillStyle = 'rgba(12,16,10,0.92)'; this.rr(bx - 4 * s, by - 4 * s, bw + 8 * s, bh + 8 * s, 11 * s); c.fill(); this.sh();
      c.save(); this.rr(bx, by, bw, bh, 7 * s); c.clip();
      c.fillStyle = 'rgba(255,240,200,0.85)'; c.fillRect(bx, by, bw * this.bossLag, bh);
      const gr = c.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ff9a52'); gr.addColorStop(0.5, '#e2502a'); gr.addColorStop(1, '#a82a16'); c.fillStyle = gr; c.fillRect(bx, by, bw * this.bossA, bh);
      c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(bx, by + 2 * s, bw * this.bossA, 3 * s);
      c.fillStyle = 'rgba(12,16,10,0.6)'; for (let k = 1; k < 4; k++) c.fillRect(bx + bw * k / 4 - 1 * s, by, 2 * s, bh);
      c.restore(); c.lineWidth = 2 * s; c.strokeStyle = this.gold(by - 4 * s, by + bh + 4 * s); this.rr(bx - 4 * s, by - 4 * s, bw + 8 * s, bh + 8 * s, 11 * s); c.stroke();
      c.fillStyle = GOLD; this.diamond(bx - 4 * s, by + bh / 2, 7 * s); this.diamond(bx + bw + 4 * s, by + bh / 2, 7 * s); c.restore();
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
    // savia
    const n = sv.maxHp / 2, r = 14 * s, low = sv.hp <= 2;
    for (let k = 0; k < n; k++) {
      const v = clamp(sv.hp - k * 2, 0, 2) / 2, last = v > 0 && sv.hp - k * 2 <= 2;
      const jx = this.heartShake * Math.sin(T * 60 + k) * 4 * s, pul = 1 + (low && v > 0 ? Math.sin(T * 9) * 0.1 : 0) + (last ? Math.sin(T * 3) * 0.035 : 0) + this.heartPulse * 0.25 * Math.sin((this.heartPulse + k * 0.1) * 9);
      this.drop(m + r + (k % 10) * r * 2.5 + jx, m + r * 1.2 + Math.floor(k / 10) * r * 3, r * pul, 'sap', v >= 1 ? 1 : v > 0 ? 0.5 : 0);
    }
    // rocío: pastilla con gota y cifra
    const num = String(Math.floor(this.dewShown)); c.font = `700 ${Math.round(25 * s)}px ${UI_FONT}`; const tw = c.measureText(num).width, ph = 40 * s, pw = tw + 62 * s, px = W - m - pw, py = m - 2 * s, dp = 1 + this.dewPulse * 0.3;
    this.sh(12, 4, 'rgba(0,0,0,0.45)'); c.fillStyle = 'rgba(14,23,17,0.72)'; this.rr(px, py, pw, ph, ph / 2); c.fill(); this.sh(); c.lineWidth = 1.4 * s; c.strokeStyle = 'rgba(236,203,115,0.6)'; c.stroke();
    this.drop(px + 22 * s, py + ph / 2 - 1 * s, 9.5 * s * dp, 'dew'); c.font = `700 ${Math.round(25 * s)}px ${UI_FONT}`; c.fillStyle = INK; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(num, px + pw - 18 * s, py + ph / 2 + 1 * s);
    // lo que lleva: hoja y sámara
    const R = 31 * s; let bx = W - m - R, by = H - m - R;
    if (sv.flags.samara) { const a = g.samaraOut ? 0.45 : 1; this.slot(bx, by, R, a); c.globalAlpha = hud * a; this.samaraIcon(bx - 4 * s, by + 3 * s, 26 * s); c.globalAlpha = hud; this.key('I', bx + R * 0.35, by + R * 0.88, 22 * s); bx -= R * 2 + 16 * s; }
    if (sv.flags.leaf) { this.slot(bx, by, R); this.leafIcon(bx, by - 1 * s, 42 * s, 0.6); this.key('J', bx + R * 0.35, by + R * 0.88, 22 * s); }
    c.restore();
  }
  drawDialog(g, d, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, T = g.time;
    const bw = Math.min(W - 80 * s, 880 * s), bh = 152 * s, bx = W / 2 - bw / 2, by = H - bh - 40 * s - H * 0.115 * this.bars * 0.2 + (1 - a) * 18 * s, pad = 34 * s;
    c.save(); c.globalAlpha = a; this.panel(bx, by, bw, bh, 18);
    const font = `500 ${Math.round(25 * s)}px ${UI_FONT}`;
    if (!d.lines) d.lines = this.wrap(d.text, bw - pad * 2, font);
    if (d.name) { // placa del nombre
      c.font = `700 ${Math.round(21 * s)}px ${TITLE_FONT}`; const nw = c.measureText(d.name).width + 44 * s, nh = 36 * s, nx = bx + 30 * s, ny = by - nh / 2;
      this.sh(8, 3, 'rgba(0,0,0,0.5)'); const pg = c.createLinearGradient(0, ny, 0, ny + nh); pg.addColorStop(0, '#fff6cf'); pg.addColorStop(1, '#dcc07a'); c.fillStyle = pg; this.rr(nx, ny, nw, nh, 9 * s); c.fill(); this.sh();
      c.lineWidth = 1.4 * s; c.strokeStyle = '#7a5c22'; c.stroke(); c.fillStyle = '#7a5c22'; this.diamond(nx + 13 * s, ny + nh / 2, 3.2 * s); this.diamond(nx + nw - 13 * s, ny + nh / 2, 3.2 * s);
      c.fillStyle = '#2a2410'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.name, nx + nw / 2, ny + nh / 2 + 1 * s);
    }
    c.font = font; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let left = Math.floor(d.n);
    const y0 = by + (d.lines.length > 2 ? 50 : 58) * s; d.lines.forEach((ln, k) => { if (left <= 0) return; c.fillText(ln.slice(0, left), bx + pad, y0 + k * 35 * s); left -= ln.length + 1; });
    if (d.done && d.choice) d.choice.forEach((ch, k) => {
      const cw = 210 * s, chh = 44 * s, cx = bx + bw - cw - 22 * s, cy = by - 30 * s - (d.choice.length - 1 - k) * 52 * s, sel = k === d.sel;
      if (sel) { this.sh(10, 3, 'rgba(0,0,0,0.5)'); const pg = c.createLinearGradient(0, cy - chh / 2, 0, cy + chh / 2); pg.addColorStop(0, '#fff6cf'); pg.addColorStop(1, '#dcc07a'); c.fillStyle = pg; this.rr(cx, cy - chh / 2, cw, chh, chh / 2); c.fill(); this.sh(); c.lineWidth = 1.4 * s; c.strokeStyle = '#7a5c22'; c.stroke(); this.drop(cx + 24 * s + Math.sin(T * 6) * 2 * s, cy - 1 * s, 7.5 * s, 'sap'); }
      else { c.fillStyle = 'rgba(14,23,17,0.9)'; this.rr(cx, cy - chh / 2, cw, chh, chh / 2); c.fill(); c.lineWidth = 1.2 * s; c.strokeStyle = 'rgba(236,203,115,0.5)'; c.stroke(); }
      c.fillStyle = sel ? '#2a2410' : INK; c.font = `${sel ? 700 : 500} ${Math.round(22 * s)}px ${UI_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, cx + cw / 2 + (sel ? 8 * s : 0), cy + 1 * s);
    });
    else if (d.done) { c.fillStyle = GOLD; this.diamond(bx + bw - 36 * s, by + bh - 28 * s + Math.sin(T * 6) * 3 * s, 6 * s); }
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
    if (m) m.items.forEach((it, k) => {
      const sel = k === m.sel, yy = H * 0.74 + k * 54 * s; c.font = `${sel ? 700 : 500} ${Math.round(30 * s)}px ${TITLE_FONT}`; const tw = c.measureText(it).width;
      this.text(it, W / 2, yy, 30, { align: 'center', font: TITLE_FONT, a: a * (sel ? 1 : 0.62), color: sel ? '#ffe08a' : INK, weight: sel ? 700 : 500, spacing: 1 });
      if (sel) { c.globalAlpha = a; const o = tw / 2 + 34 * s + Math.sin(T * 4) * 3 * s; this.leafIcon(W / 2 - o, yy - 10 * s, 30 * s, -1.2); this.leafIcon(W / 2 + o, yy - 10 * s, 30 * s, 1.2); c.globalAlpha = 1; }
    });
    else this.text('PULSA UNA TECLA', W / 2, H * 0.84, 19, { align: 'center', a: a * (0.8 + 0.2 * Math.sin(T * 3)), spacing: 6, weight: 700 });
  }
  drawPause(g, a) {
    const c = this.x, W = this.W, H = this.H, s = this.s, sv = g.save; c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(6,12,8,0.62)'; c.fillRect(0, 0, W, H);
    const pw = 800 * s, ph = 470 * s, px = W / 2 - pw / 2, py = H / 2 - ph / 2 + (1 - a) * 20 * s; this.panel(px, py, pw, ph, 20);
    this.text('Pausa', W / 2, py + 66 * s, 44, { align: 'center', font: TITLE_FONT, weight: 700, color: '#ffe9b0', a, spacing: 2 }); this.flourish(W / 2, py + 88 * s, 170 * s, a);
    // izquierda: estado
    const lx = px + 62 * s; let y = py + 150 * s; const n = sv.maxHp / 2, r = 13 * s;
    for (let k = 0; k < n; k++) { const v = clamp(sv.hp - k * 2, 0, 2) / 2; this.drop(lx + r + k * r * 2.5, y, r, 'sap', v >= 1 ? 1 : v > 0 ? 0.5 : 0); }
    y += 62 * s; this.drop(lx + r, y, r, 'dew'); this.text(String(sv.dew), lx + r * 2 + 14 * s, y + 10 * s, 27, { weight: 700, a, outline: 0 });
    y += 84 * s; const R = 34 * s; this.slot(lx + R, y, R); if (sv.flags.leaf) this.leafIcon(lx + R, y - 1 * s, 46 * s, 0.6); this.slot(lx + R * 3 + 18 * s, y, R); if (sv.flags.samara) this.samaraIcon(lx + R * 3 + 14 * s, y + 3 * s, 28 * s);
    c.fillStyle = 'rgba(236,203,115,0.25)'; c.fillRect(px + pw * 0.42, py + 122 * s, 1.5 * s, ph - 210 * s);
    // derecha: teclas
    const rows = [['W A S D', 'Mover'], ['J', 'Hoja', 'leaf'], ['K', 'Rodar · Hablar'], ['L', 'Sombrero'], ['I', 'Sámara', 'samara'], ['Mayús', 'Fijar'], ['Q E', 'Cámara']].filter((q) => !q[2] || sv.flags[q[2]]);
    rows.forEach((q, k) => { const x = px + pw * 0.42 + 46 * s, yy = py + 140 * s + k * 42 * s, kw = this.key(q[0], x, yy, 30 * s); c.font = `500 ${Math.round(21 * s)}px ${UI_FONT}`; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(q[1], Math.max(x + kw + 14 * s, x + 110 * s), yy + 1 * s); });
    this.hints([['Intro', 'Seguir'], ['M', 'Sonido']], W / 2, py + ph - 6 * s, a, 19);
    c.restore();
  }
}

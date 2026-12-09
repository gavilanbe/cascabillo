// Sonido sintetizado (WebAudio): instrumentos, secuenciador de varias voces y efectos.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function freq(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name); if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
// "C4:1 E4+G4:0.5 -:1" -> [{f:[..], d, t}]
function parse(str) {
  const out = []; let t = 0;
  for (const tok of str.trim().split(/\s+/)) {
    const [n, d] = tok.split(':'); const dur = parseFloat(d);
    if (n !== '-') out.push({ f: n.split('+').map(freq), d: dur, t });
    t += dur;
  }
  return { notes: out, len: t };
}

export class Audio {
  constructor() { this.ctx = null; this.song = null; this.muted = false; this.vol = 0.9; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    // Reverberación de sala: respuesta al impulso generada con ruido que decae.
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.master); this.music.connect(this.rev);
    this.fx = c.createGain(); this.fx.gain.value = 0.8; this.fx.connect(this.master);
    const fr = c.createGain(); fr.gain.value = 0.35; this.fx.connect(fr); fr.connect(this.rev);
    const nb = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this._tick = setInterval(() => this.schedule(), 60);
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.vol, this.ctx.currentTime, 0.05); }

  // ---- instrumentos ----
  note(inst, f, t, d, vol, dest) {
    const c = this.ctx; if (!c || !f) return;
    const g = c.createGain(); g.connect(dest || this.music);
    const osc = (type, fr, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; o.detune.value = det; return o; };
    const end = (nodes, tt) => nodes.forEach((n) => { n.start(t); n.stop(tt); });
    if (inst === 'flute') {
      const o = osc('sine', f), o2 = osc('triangle', f * 2), g2 = c.createGain(); g2.gain.value = 0.12;
      const lfo = osc('sine', 5.2), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.35, d));
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.045); g.gain.setValueAtTime(vol, t + Math.max(0.05, d - 0.06)); g.gain.linearRampToValueAtTime(0, t + d + 0.08);
      end([o, o2, lfo], t + d + 0.1);
    } else if (inst === 'mallet') {
      const o = osc('sine', f), o2 = osc('sine', f * 4), g2 = c.createGain();
      g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.35, d * 1.2));
      end([o, o2], t + Math.max(0.4, d * 1.25));
    } else if (inst === 'pluck') {
      const o = osc('triangle', f), o2 = osc('sawtooth', f, 4), g2 = c.createGain(); g2.gain.value = 0.25;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.3, d));
      end([o, o2], t + Math.max(0.35, d + 0.05));
    } else if (inst === 'pad') {
      const o = osc('sawtooth', f, -7), o2 = osc('sawtooth', f, 7);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(1400, f * 3.5); lp.Q.value = 0.3;
      o.connect(lp); o2.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.5, t + Math.min(0.5, d * 0.4)); g.gain.setValueAtTime(vol * 0.5, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d + 0.4);
      end([o, o2], t + d + 0.45);
    } else if (inst === 'bass') {
      const o = osc('triangle', f), o2 = osc('sine', f / 2);
      o.connect(g); o2.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + d * 0.8 + 0.02); g.gain.linearRampToValueAtTime(0, t + d + 0.05);
      end([o, o2], t + d + 0.08);
    } else if (inst === 'kick') {
      const o = osc('sine', 120); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      o.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); end([o], t + 0.25);
    } else if (inst === 'shaker' || inst === 'snare') {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const bp = c.createBiquadFilter(); bp.type = inst === 'snare' ? 'bandpass' : 'highpass'; bp.frequency.value = inst === 'snare' ? 1800 : 6000;
      s.connect(bp); bp.connect(g); const dd = inst === 'snare' ? 0.16 : 0.05;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dd); s.start(t, Math.random()); s.stop(t + dd + 0.02);
    }
  }
  // ---- música ----
  play(song, fade = 0.8) {
    if (!this.ctx) { this.pending = song; return; }
    if (this.song && this.song.def === song) return;
    const c = this.ctx, now = c.currentTime;
    if (this.song) { const old = this.song; old.gain.gain.setTargetAtTime(0, now, fade / 3); setTimeout(() => old.gain.disconnect(), fade * 1500 + 300); }
    this.song = null; if (!song) return;
    const gain = c.createGain(); gain.gain.value = 1; gain.connect(this.music); gain.connect(this.rev);
    const spb = 60 / song.bpm;
    this.song = { def: song, gain, spb, start: now + 0.15 + (this.songWas ? fade * 0.6 : 0), tracks: song.tracks.map((tr) => Object.assign({ next: 0, loop: 0 }, parse(tr.notes), { inst: tr.inst, vol: tr.vol })) };
    this.songWas = true;
  }
  schedule() {
    const c = this.ctx; if (!c) return;
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
    const s = this.song; if (!s) return;
    const horizon = c.currentTime + 0.25;
    // percusión que entra cuando hay pelea, sobre el mismo pulso de la canción
    if (!s.def.noCombat) { const st = s.spb / 2; if (s.cb === undefined) s.cb = 0; for (;;) { const t = s.start + s.cb * st; if (t > horizon) break; const l = this.combat || 0; if (t > c.currentTime - 0.02 && l > 0.05) { const q = s.cb % 8; this.note('shaker', 400, t, 0.05, 0.05 * l, s.gain); if (q === 0 || q === 5) this.note('kick', 55, t, 0.2, 0.2 * l, s.gain); if (q === 2 || q === 6) this.note('snare', 200, t, 0.15, 0.1 * l, s.gain); } s.cb++; } }
    for (const tr of s.tracks) {
      if (!tr.notes.length) continue;
      for (;;) {
        const n = tr.notes[tr.next], t = s.start + (tr.loop * tr.len + n.t) * s.spb;
        if (t > horizon) break;
        if (s.def.once && tr.loop > 0) break;
        if (t > c.currentTime - 0.05) for (const f of n.f) this.note(tr.inst, f, Math.max(t, c.currentTime), n.d * s.spb * 0.96, tr.vol, s.gain);
        tr.next++; if (tr.next >= tr.notes.length) { tr.next = 0; tr.loop++; }
      }
    }
  }
  // Frase corta por encima de la música (fanfarrias).
  jingle(def) {
    const c = this.ctx; if (!c) return 0; const spb = 60 / def.bpm, t0 = c.currentTime + 0.05; let len = 0;
    for (const tr of def.tracks) { const p = parse(tr.notes); len = Math.max(len, p.len); for (const n of p.notes) for (const f of n.f) this.note(tr.inst, f, t0 + n.t * spb, n.d * spb, tr.vol, this.fx); }
    if (this.song) { const g = this.song.gain.gain; g.setTargetAtTime(0.15, t0, 0.05); g.setTargetAtTime(1, t0 + len * spb, 0.4); }
    return len * spb;
  }
  // ---- efectos ----
  tone({ f = 440, f2 = f, d = 0.15, type = 'sine', vol = 0.3, at = 0, attack = 0.005 }) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + d + 0.02);
  }
  noise({ d = 0.15, f = 2000, f2 = f, q = 1, type = 'bandpass', vol = 0.3, at = 0, attack = 0.005 }) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const bp = c.createBiquadFilter(); bp.type = type; bp.Q.value = q; bp.frequency.setValueAtTime(f, t); bp.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(bp); bp.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + d + 0.02);
  }
}

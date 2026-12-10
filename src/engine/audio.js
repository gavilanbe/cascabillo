// Sonido sintetizado (WebAudio): instrumentos, secuenciador de varias voces y efectos.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function freq(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name); if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
// "C4:1 E4+G4:0.5 -:1". Además: "(B4)C5:1" apoyatura, "^" acento, "_" suave, "." picado, "~" ligado, "@0.8" intensidad, "1/3" tresillos.
const PERC = { kick: 1, snare: 1, shaker: 1, wood: 1, timp: 1, cym: 1 };
export function parse(str) {
  const out = []; let t = 0;
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|' || !tok) continue;
    const m = /^(?:\(([^)]+)\))?([^:]+):(\d*\.?\d+)(?:\/(\d+))?([\^_.~]*)(?:@(\d*\.?\d+))?$/.exec(tok); if (!m) throw new Error('nota: ' + tok);
    const dur = parseFloat(m[3]) / (m[4] ? +m[4] : 1), fl = m[5];
    if (m[2] !== '-') out.push({ f: m[2].split('+').map(freq), d: dur, t, g: m[1] ? freq(m[1]) : 0, v: (m[6] ? +m[6] : 1) * (fl.includes('^') ? 1.3 : fl.includes('_') ? 0.7 : 1), art: fl.includes('.') ? 0.5 : fl.includes('~') ? 1.04 : 0.94 });
    t += dur;
  }
  return { notes: out, len: t };
}

export class Audio {
  constructor() { this.ctx = null; this.song = null; this.muted = false; this.vol = 0.9; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.init(new AC()); this._tick = setInterval(() => this.schedule(), 60);
  }
  init(c) {
    this.ctx = c;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    // Reverberación de sala: respuesta al impulso generada con ruido que decae.
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.3; this.rev.connect(rg); rg.connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.master);
    this.fx = c.createGain(); this.fx.gain.value = 0.8; this.fx.connect(this.master);
    const fr = c.createGain(); fr.gain.value = 0.35; this.fx.connect(fr); fr.connect(this.rev);
    // las fanfarrias van por su propio canal, con su sala
    this.jing = c.createGain(); this.jing.gain.value = 0.62; this.jing.connect(this.master); const jr = c.createGain(); jr.gain.value = 0.7; this.jing.connect(jr); jr.connect(this.rev);
    const nb = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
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
    } else if (inst === 'ocarina') {   // dulce, con un soplido al atacar y vibrato que llega tarde
      const o = osc('sine', f), o2 = osc('sine', f * 2), o3 = osc('triangle', f * 3), g2 = c.createGain(), g3 = c.createGain(); g2.gain.value = 0.17; g3.gain.value = 0.04;
      const lfo = osc('sine', 5.4), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + Math.min(0.2, d * 0.5)); lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.55, d));
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); o.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 1.4; const ng = c.createGain();
      ng.gain.setValueAtTime(vol * 0.45, t); ng.gain.exponentialRampToValueAtTime(vol * 0.03, t + 0.09); ng.gain.setValueAtTime(vol * 0.03, t + d); ng.gain.linearRampToValueAtTime(0, t + d + 0.06); s.connect(bp); bp.connect(ng); ng.connect(dest || this.music); s.start(t, Math.random()); s.stop(t + d + 0.08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.035); g.gain.setValueAtTime(vol, t + Math.max(0.04, d - 0.05)); g.gain.linearRampToValueAtTime(0, t + d + 0.07);
      end([o, o2, o3, lfo], t + d + 0.1);
    } else if (inst === 'harp') {
      const o = osc('triangle', f), o2 = osc('sine', f * 2), g2 = c.createGain(); g2.gain.setValueAtTime(0.4, t); g2.gain.exponentialRampToValueAtTime(0.02, t + 0.35);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 2), t + 0.45);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); const tail = Math.max(1.1, d * 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + tail); end([o, o2], t + tail + 0.05);
    } else if (inst === 'strings') {   // cuerda en grupo: tres sierras desafinadas, arco lento
      const o = osc('sawtooth', f, -9), o2 = osc('sawtooth', f, 8), o3 = osc('sawtooth', f * 2, 3), g3 = c.createGain(); g3.gain.value = 0.22;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(3000, f * 4); lp.Q.value = 0.4;
      const lfo = osc('sine', 5.6), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.6, d)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); const at = Math.min(0.16, d * 0.3), v = vol * 0.4;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, t + Math.max(at, d - 0.02)); g.gain.linearRampToValueAtTime(0, t + d + 0.32); end([o, o2, o3, lfo], t + d + 0.36);
    } else if (inst === 'horn') {      // trompa: se abre al atacar y se redondea
      const o = osc('sawtooth', f), o2 = osc('triangle', f), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 3.4, t + 0.07); lp.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.4);
      o.connect(lp); o2.connect(lp); lp.connect(g); const v = vol * 0.62;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.05); g.gain.linearRampToValueAtTime(v * 0.8, t + Math.min(d, 0.3)); g.gain.setValueAtTime(v * 0.8, t + Math.max(0.06, d - 0.03)); g.gain.linearRampToValueAtTime(0, t + d + 0.12); end([o, o2], t + d + 0.15);
    } else if (inst === 'reed') {      // caña: nasal y cantarina, para las frases tristes
      const o = osc('square', f), o2 = osc('sawtooth', f, 5), g2 = c.createGain(); g2.gain.value = 0.45;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, f * 5.5); const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1250; pk.Q.value = 1.6; pk.gain.value = 9;
      const lfo = osc('sine', 5.9), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + Math.min(0.15, d * 0.4)); lg.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(0.5, d)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(pk); pk.connect(g); const v = vol * 0.3;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + Math.max(0.04, d - 0.04)); g.gain.linearRampToValueAtTime(0, t + d + 0.08); end([o, o2, lfo], t + d + 0.1);
    } else if (inst === 'celesta') {
      const o = osc('sine', f), o2 = osc('sine', f * 2), o3 = osc('sine', f * 4.01), g2 = c.createGain(), g3 = c.createGain();
      g2.gain.setValueAtTime(0.32, t); g2.gain.exponentialRampToValueAtTime(0.01, t + 0.5); g3.gain.setValueAtTime(0.28, t); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g); const tail = Math.max(0.9, d * 1.5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + tail); end([o, o2, o3], t + tail + 0.05);
    } else if (inst === 'pizz') {
      const o = osc('triangle', f), o2 = osc('sawtooth', f), g2 = c.createGain(); g2.gain.value = 0.3; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 5, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.1);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); end([o, o2], t + 0.3);
    } else if (inst === 'timp') {
      const o = osc('sine', f); o.frequency.setValueAtTime(f * 1.45, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); const o2 = osc('triangle', f * 1.5), g2 = c.createGain(); g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); o2.connect(g2); g2.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75); end([o, o2], t + 0.8);
    } else if (inst === 'wood') {      // caja china: madera contra madera
      const o = osc('sine', f), o2 = osc('sine', f * 1.51), g2 = c.createGain(); g2.gain.value = 0.5; o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); end([o, o2], t + 0.09);
    } else if (inst === 'clar') {      // clarinete: hueco y redondo
      const o = osc('square', f), o2 = osc('sine', f), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4200, f * 3.2); lp.Q.value = 0.5;
      const lfo = osc('sine', 5.1), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + Math.min(0.25, d * 0.5)); lg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.6, d)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o.connect(lp); o2.connect(lp); lp.connect(g); const v = vol * 0.34;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + Math.max(0.05, d - 0.04)); g.gain.linearRampToValueAtTime(0, t + d + 0.09); end([o, o2, lfo], t + d + 0.12);
    } else if (inst === 'cym') {       // platillo suspendido: crece y se abre
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(2500, t); hp.frequency.linearRampToValueAtTime(5200, t + d);
      s.connect(hp); hp.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.5, t + Math.min(0.5, d * 0.3)); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.8); s.start(t, Math.random()); s.stop(t + d + 0.85);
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
    this.song = { def: song, gain, spb, start: now + 0.15 + (this.songWas ? fade * 0.6 : 0), tracks: song.tracks.map((tr) => { const p = parse(tr.notes), lf = song.loopFrom || 0; let first = p.notes.findIndex((n) => n.t >= lf - 1e-6); if (first < 0) first = 0; let out = gain; if (tr.pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = tr.pan; out.connect(gain); } return Object.assign({ next: 0, loop: 0, first: lf ? first : 0 }, p, { inst: tr.inst, vol: tr.vol, out }); }) };
    this.songWas = true;
  }
  schedule() {
    const c = this.ctx; if (!c) return;
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
    const s = this.song; if (!s) { this.holdLast = c.currentTime; return; }
    if (this.holdUntil) {   // fanfarria sonando: la canción no avanza; al acabar, retoma donde iba
      const now = c.currentTime;
      if (now < this.holdUntil) { s.start += now - (this.holdLast ?? now); this.holdLast = now; s.gain.gain.cancelScheduledValues(now); s.gain.gain.setTargetAtTime(0, now, 0.02); return; }
      s.start += now - (this.holdLast ?? now) + 0.12; this.holdUntil = 0; s.gain.gain.cancelScheduledValues(now); s.gain.gain.setTargetAtTime(1, now + 0.1, 0.22);
    }
    this.holdLast = c.currentTime;
    const horizon = c.currentTime + 0.25;
    // percusión que entra cuando hay pelea, sobre el mismo pulso de la canción
    if (!s.def.noCombat) { const st = s.spb / 2; if (s.cb === undefined) s.cb = 0; for (;;) { const t = s.start + s.cb * st; if (t > horizon) break; const l = this.combat || 0; if (t > c.currentTime - 0.02 && l > 0.05) { const q = s.cb % 8; this.note('shaker', 400, t, 0.05, 0.05 * l, s.gain); if (q === 0 || q === 5) this.note('kick', 55, t, 0.2, 0.2 * l, s.gain); if (q === 2 || q === 6) this.note('snare', 200, t, 0.15, 0.1 * l, s.gain); } s.cb++; } }
    for (const tr of s.tracks) {
      if (!tr.notes.length) continue;
      for (;;) {
        const n = tr.notes[tr.next], lf = s.def.loopFrom || 0, t = s.start + (tr.loop ? tr.len + (tr.loop - 1) * (tr.len - lf) + n.t - lf : n.t) * s.spb;
        if (t > horizon) break;
        if (s.def.once && tr.loop > 0) break;
        if (t > c.currentTime - 0.05) {
          const now = c.currentTime, bt = n.t % (s.def.meter || 4), acc = bt < 1e-3 ? 1.1 : (bt % 1 < 1e-3 ? 1 : 0.93), v = tr.vol * n.v * acc * (0.94 + Math.random() * 0.1), hz = PERC[tr.inst] ? 0 : (Math.random() - 0.5) * 0.014;
          if (n.g && t - 0.075 > now) this.note(tr.inst, n.g, t - 0.075, 0.07, v * 0.8, tr.out);
          for (const f of n.f) this.note(tr.inst, f, Math.max(t + hz, now), n.d * s.spb * n.art, v, tr.out);
        }
        tr.next++; if (tr.next >= tr.notes.length) { tr.next = tr.first || 0; tr.loop++; }
      }
    }
  }
  // Fanfarria: la música se calla del todo, suena la frase entera y la música vuelve por donde iba.
  jingle(def, o = {}) {
    const c = this.ctx; if (!c) return 0; const spb = 60 / def.bpm, t0 = c.currentTime + (o.over ? 0.03 : 0.09); let len = 0;
    for (const tr of def.tracks) { const p = parse(tr.notes); len = Math.max(len, p.len); for (const n of p.notes) { const v = tr.vol * n.v * (o.vol ?? 1); if (n.g) this.note(tr.inst, n.g, t0 + n.t * spb - 0.07, 0.07, v * 0.8, this.jing); for (const f of n.f) this.note(tr.inst, f, t0 + n.t * spb, n.d * spb * (n.art < 0.9 ? n.art : 1), v, this.jing); } }
    if (!o.over) { if (this.song) { const g = this.song.gain.gain; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(0, c.currentTime, 0.025); } this.holdUntil = Math.max(this.holdUntil || 0, t0 + len * spb + (def.tail ?? 0.35)); this.holdLast = c.currentTime; }
    return len * spb;
  }
  // Cita breve por encima de la música, sin pararla (un motivo que asoma).
  sting(def, vol = 1) { return this.jingle(def, { over: true, vol }); }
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

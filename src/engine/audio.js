import { workshop, percussion } from './instruments.js';
// Sonido sintetizado (WebAudio): instrumentos, secuenciador de varias voces y efectos.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function freq(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name); if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
// "C4:1 E4+G4:0.5 -:1". Además: "(B4)C5:1" apoyatura, "^" acento, "_" suave, "." picado, "~" ligado, "@0.8" intensidad, "1/3" tresillos.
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
  constructor() { this.ctx = null; this.song = null; this.muted = false; this.paused = false; this.vol = 0.9; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.init(new AC()); this._tick = setInterval(() => this.schedule(), 60);
    document.addEventListener('visibilitychange', () => {
      const c = this.ctx; if (!c) return;
      if (document.hidden) {
        this._hideAt = c.currentTime;
        if (c.state === 'running') c.suspend();
      } else {
        c.resume().then(() => {
          const now = c.currentTime, dt = this._hideAt !== undefined ? Math.max(0, now - this._hideAt) : 0;
          if (this.song && dt > 0) this.song.start += dt;
          this._hideAt = undefined;
        });
      }
    });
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
    this.music = c.createGain(); this.music.gain.value = this.paused ? 0.25 : 0.55; this.music.connect(this.master);
    // La música y su envío de sala bajan juntos, incluso si cambia la zona.
    this.bed = c.createGain(); this.bed.connect(this.music); this.music.connect(this.rev);
    this.fx = c.createGain(); this.fx.gain.value = 0.8; this.fx.connect(this.master);
    const fr = c.createGain(); fr.gain.value = 0.35; this.fx.connect(fr); fr.connect(this.rev);
    // las fanfarrias van por su propio canal, con su sala
    this.jing = c.createGain(); this.jing.gain.value = 0.62; this.jing.connect(this.master); const jr = c.createGain(); jr.gain.value = 0.7; this.jing.connect(jr); jr.connect(this.rev);
    const nb = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.sound = workshop(c, this.noiseBuf); this.mix(this.musicLevel,this.fxLevel,true);
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.vol, this.ctx.currentTime, 0.05); }
  mix(music=1,fx=1,init=false){
    this.musicLevel=music;this.fxLevel=fx;
    if(!this.ctx)return;
    const set=(node,v)=>{if(init)node.gain.value=v;else node.gain.setTargetAtTime(v,this.ctx.currentTime,.065);};
    set(this.music,music*(this.silent?0:this.paused?.26:.59));set(this.fx,fx*.8);set(this.jing,music*.49);
  }
  hush(h){this.silent=h;this.mix(this.musicLevel,this.fxLevel);}
  setPaused(p){this.paused=p;this.mix(this.musicLevel,this.fxLevel);}

  // ---- instrumentos ----
  note(inst, f, t, d, vol, dest) {
    if (this.sound) this.sound(inst, f, t, d, vol, dest || this.music);
  }
  stereo(dest, pan) {
    if (!pan || !this.ctx.createStereoPanner) return dest;
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan; p.connect(dest);
    return p;
  }
  // ---- música ----
  play(song, fade = 0.8, overlap = false) {
    if (!this.ctx) { this.pending = song; return; }
    this.pending = null;
    if (this.song && this.song.def === song) return;
    const c = this.ctx, now = c.currentTime;
    if (this.song) {
      const old = this.song, volume=old.gain.gain;
      const level=volume.value;
      volume.cancelScheduledValues(now);
      volume.setValueAtTime(level,now);
      volume.setTargetAtTime(0, now, Math.max(.005, fade / 3));
      setTimeout(() => old.gain.disconnect(), fade * 1500 + 300);
    }
    this.song = null; if (!song) return;
    const gain = c.createGain(); gain.gain.value = 1; gain.connect(this.bed);
    if(overlap){
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(1,now+fade);
    }
    const spb = 60 / song.bpm;
    this.song = { def: song, gain, spb, start: now + (overlap ? .04 : .15 + (this.songWas ? fade * .6 : 0)), tracks: song.tracks.map((tr) => { const p = parse(tr.notes), lf = song.loopFrom || 0; let first = p.notes.findIndex((n) => n.t >= lf - 1e-6); if (first < 0) first = 0; const out = this.stereo(gain, tr.pan); return Object.assign({ next: 0, loop: 0, first: lf ? first : 0 }, p, { inst: tr.inst, vol: tr.vol, out }); }) };
    this.songWas = true;
  }
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.pending) this.play(this.pending);
    const s = this.song; if (!s) return;
    const horizon = c.currentTime + 0.25;
    // El parche sigue la métrica de cada región, incluida la cojera del Tocón.
    if (!s.def.noCombat) {
      const dt = s.spb / 2, ticks = (s.def.meter || 4) * 2;
      if (s.cb === undefined) s.cb = 0;
      while (s.start + s.cb * dt <= horizon) {
        const t = s.start + s.cb * dt, q = s.cb++ % ticks, l = this.combat || 0;
        if (t < c.currentTime - .02 || l <= .05) continue;
        if (!q || q === ticks - 2) this.note('skin', q ? 93 : 73, t, .2, .218*l, s.gain);
        if (q === 3 || (ticks === 10 && q === 6)) this.note('rim', 221, t, .1, .123*l, s.gain);
        if (q % 2 && l > .35) this.note('brush', 400, t, .1, .072*l, s.gain);
      }
    }
    for (const tr of s.tracks) {
      if (!tr.notes.length) continue;
      for (;;) {
        const n = tr.notes[tr.next], lf = s.def.loopFrom || 0, t = s.start + (tr.loop ? tr.len + (tr.loop - 1) * (tr.len - lf) + n.t - lf : n.t) * s.spb;
        if (t > horizon) break;
        if (s.def.once && tr.loop > 0) break;
        if (t > c.currentTime - 0.05) {
          const now = c.currentTime, bt = n.t % (s.def.meter || 4), acc = bt < 1e-3 ? 1.1 : (bt % 1 < 1e-3 ? 1 : 0.93), v = tr.vol * n.v * acc * (0.94 + Math.random() * 0.1), hz = percussion.has(tr.inst) ? 0 : (Math.random() - 0.5) * 0.014;
          if (n.g && t - 0.075 > now) this.note(tr.inst, n.g, t - 0.075, 0.07, v * 0.8, tr.out);
          for (const f of n.f) this.note(tr.inst, f, Math.max(t + hz, now), n.d * s.spb * n.art, v, tr.out);
        }
        tr.next++; if (tr.next >= tr.notes.length) { tr.next = tr.first || 0; tr.loop++; }
      }
    }
  }
  // Hacer sitio sin perder el pulso ni interrumpir una nota larga.
  jingle(def, o = {}) {
    const spb = 60 / def.bpm;
    const tracks = def.tracks.map(tr => ({...tr, ...parse(tr.notes)}));
    const duration = Math.max(...tracks.map(tr => tr.len)) * spb;
    const c = this.ctx;
    if (!c) return duration;
    const now = c.currentTime, t0 = now + (o.over ? .03 : .075);
    for (const tr of tracks) {
      const out = this.stereo(this.jing, tr.pan);
      for (const n of tr.notes) {
        const v = tr.vol * n.v * (o.vol ?? 1);
        for (const f of n.f) this.note(tr.inst, f, t0+n.t*spb, n.d*spb*n.art, v, out);
      }
    }
    if (!o.over) {
      const g = this.bed.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(def.duck ?? .15, now, .034);
      this.releaseAt = Math.max(this.releaseAt || 0, t0 + duration * .87);
      g.setTargetAtTime(1, this.releaseAt, .24);
    }
    return duration;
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

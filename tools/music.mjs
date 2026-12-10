// Comprueba la música sin oírla: compases que cuadran, voces de la misma longitud y niveles medidos fuera de línea.
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const cache = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().pop();
let executablePath = `${cache}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`; try { readdirSync(`${cache}/${dir}/chrome-mac-arm64`); } catch { executablePath = `${cache}/${dir}/chrome-mac/Chromium.app/Contents/MacOS/Chromium`; }
const b = await chromium.launch({ executablePath }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', String(e)));
await p.goto(`http://127.0.0.1:${process.env.PORT || 4477}/?zone=claro&quiet=1`); await p.waitForTimeout(500);
const out = await p.evaluate(async () => {
  const { SONGS, JINGLES } = await import('/src/game/music.js'), { Audio } = await import('/src/engine/audio.js'), log = [];
  const len = (str) => str.trim().split(/\s+/).filter((t) => t !== '|').reduce((a, t) => a + parseFloat(t.split(':')[1]), 0);
  for (const [name, def] of Object.entries(SONGS)) {
    const Ls = def.tracks.map((t) => len(t.notes)), L = Math.max(...Ls); let bad = [];
    def.tracks.forEach((t, i) => { if (Math.abs(L / Ls[i] - Math.round(L / Ls[i])) > 1e-6) bad.push(`${t.inst}: ${Ls[i]} no divide ${L}`); if (def.loopFrom && Math.abs(Ls[i] - L) > 1e-6) bad.push(`${t.inst}: con entrada, ${Ls[i]} ≠ ${L}`);
      if (def.meter && t.notes.includes('|')) t.notes.split('|').forEach((bar, k) => { const l = len(bar); if (Math.abs(l / def.meter - Math.round(l / def.meter)) > 1e-6 || l === 0) bad.push(`${t.inst} compás ${k + 1}: ${l}`); });
      for (const tok of t.notes.trim().split(/\s+/)) { if (tok === '|') continue; const [n, d] = tok.split(':'); if (!(parseFloat(d) > 0) || (n !== '-' && !n.split('+').every((x) => /^[A-G][#b]?-?\d$/.test(x)))) bad.push(`${t.inst}: «${tok}»`); } });
    // nivel: una vuelta entera fuera de línea
    const secs = Math.min(60, L * 60 / def.bpm), sr = 22050, ctx = new OfflineAudioContext(2, Math.ceil(sr * (secs + 1)), sr), a = new Audio(); a.init(ctx);
    const g = ctx.createGain(); g.connect(a.music); g.connect(a.rev); const spb = 60 / def.bpm; const tr = [];
    for (const t of def.tracks) { let tt = 0, n = 0; const toks = t.notes.trim().split(/\s+/).filter((x) => x !== '|'); for (let loop = 0; tt * spb < secs && loop < 400; loop++) for (const tok of toks) { const [nn, d] = tok.split(':'), dur = parseFloat(d); if (nn !== '-' && tt * spb < secs) for (const x of nn.split('+')) { const m = /^([A-G])([#b]?)(-?\d)$/.exec(x), semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12; a.note(t.inst, 440 * Math.pow(2, (semi - 69) / 12), 0.05 + tt * spb, dur * spb * 0.96, t.vol, g); n++; } tt += dur; } tr.push(n); }
    const buf = await ctx.startRendering(), d = buf.getChannelData(0); let pk = 0, sq = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; sq += v * v; }
    log.push(`${bad.length ? 'MAL ' : 'ok  '} ${name.padEnd(11)} ${String(L).padStart(4)} tiempos · ${(L * 60 / def.bpm).toFixed(0).padStart(3)} s · pico ${pk.toFixed(2)} · rms ${Math.sqrt(sq / d.length).toFixed(3)}${bad.length ? '\n      ' + bad.slice(0, 6).join('\n      ') : ''}`);
  }
  for (const [name, def] of Object.entries(JINGLES)) { const Ls = def.tracks.map((t) => len(t.notes)), L = Math.max(...Ls), bad = Ls.some((l) => Math.abs(l - L) > 1e-6); log.push(`${bad ? 'MAL ' : 'ok  '} ♪ ${name.padEnd(9)} ${L} tiempos · ${(L * 60 / def.bpm).toFixed(1)} s${bad ? ' · voces: ' + Ls.join(', ') : ''}`); }
  return log;
});
console.log(out.join('\n')); await b.close();

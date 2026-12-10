// Comprueba la música sin oírla: compases que cuadran, voces de la misma longitud, notas válidas y niveles medidos fuera de línea.
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const cache = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().pop();
let executablePath = `${cache}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`; try { readdirSync(`${cache}/${dir}/chrome-mac-arm64`); } catch { executablePath = `${cache}/${dir}/chrome-mac/Chromium.app/Contents/MacOS/Chromium`; }
const b = await chromium.launch({ executablePath }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', String(e)));
await p.goto(`http://127.0.0.1:${process.env.PORT || 4477}/?zone=claro&quiet=1`); await p.waitForTimeout(500);
const out = await p.evaluate(async () => {
  let M; try { M = await import('/src/game/music.js'); } catch (e) { return ['NO CARGA: ' + e.message]; }
  const { SONGS, JINGLES } = M, { Audio, parse } = await import('/src/engine/audio.js'), log = [];
  for (const [name, def] of Object.entries(SONGS)) {
    const bad = [], P = def.tracks.map((t) => { try { return parse(t.notes); } catch (e) { bad.push(`${t.name || t.inst}: ${e.message}`); return { notes: [], len: 0 }; } }), L = Math.max(...P.map((x) => x.len));
    def.tracks.forEach((t, i) => { if (Math.abs(P[i].len - L) > 1e-3) bad.push(`${t.name || t.inst}: ${P[i].len} ≠ ${L}`); if (P[i].notes.some((n) => n.f.some((f) => !(f > 20 && f < 5000)))) bad.push(`${t.name || t.inst}: nota fuera de rango`);
      t.notes.split('|').forEach((bar, k) => { if (!bar.trim()) return; const l = parse(bar).len; if (Math.abs(l / def.meter - Math.round(l / def.meter)) > 1e-3 || l === 0) bad.push(`${t.name || t.inst} tramo ${k + 1}: ${l}`); }); });
    const spb = 60 / def.bpm, secs = Math.min(100, L * spb), sr = 22050, ctx = new OfflineAudioContext(2, Math.ceil(sr * (secs + 1)), sr), a = new Audio(); a.init(ctx); const g = ctx.createGain(); g.connect(a.music); g.connect(a.rev);
    def.tracks.forEach((t, i) => { for (const n of P[i].notes) if (n.t * spb < secs) for (const f of n.f) a.note(t.inst, f, 0.05 + n.t * spb, n.d * spb * n.art, t.vol * n.v, g); });
    const buf = await ctx.startRendering(), d = buf.getChannelData(0); let pk = 0, sq = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; sq += v * v; }
    log.push(`${bad.length ? 'MAL ' : 'ok  '} ${name.padEnd(11)} ${String(L / def.meter).padStart(3)} compases · ${(L * spb).toFixed(0).padStart(3)} s (vuelta ${((L - (def.loopFrom || 0)) * spb).toFixed(0)} s) · ${def.tracks.length} voces · pico ${pk.toFixed(2)} · rms ${Math.sqrt(sq / d.length).toFixed(3)}${bad.length ? '\n      ' + bad.slice(0, 8).join('\n      ') : ''}`);
  }
  for (const [name, def] of Object.entries(JINGLES)) { let Ls; try { Ls = def.tracks.map((t) => parse(t.notes).len); } catch (e) { log.push(`MAL  ♪ ${name}: ${e.message}`); continue; } const L = Math.max(...Ls), bad = Ls.some((l) => Math.abs(l - L) > 1e-3); log.push(`${bad ? 'MAL ' : 'ok  '} ♪ ${name.padEnd(9)} ${L} tiempos · ${(L * 60 / def.bpm).toFixed(1)} s${bad ? ' · voces: ' + Ls.join(', ') : ''}`); }
  return log;
});
console.log(out.join('\n')); await b.close();

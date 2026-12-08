// Comprobaciones sin navegador: longitudes de mapas y de pistas de música.
import { ZONES } from '../src/game/zones.js';
import { SONGS } from '../src/game/music.js';
for (const z of Object.values(ZONES)) { const w = z.h[0].length; z.h.forEach((r, i) => { if (r.length !== w) console.log(z.id, 'h', i, r.length); }); z.f.forEach((r, i) => { if (r.length !== w) console.log(z.id, 'f', i, r.length, JSON.stringify(r)); }); if (z.h.length !== z.f.length) console.log(z.id, 'altos', z.h.length, z.f.length); console.log(z.id, w, 'x', z.h.length); }
for (const [n, s] of Object.entries(SONGS)) console.log(n, s.tracks.map((t) => t.notes.trim().split(/\s+/).reduce((a, k) => a + parseFloat(k.split(':')[1]), 0)).join(' '));

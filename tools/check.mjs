// Comprobaciones sin navegador. Usa exactamente el lector de partituras del juego.
import assert from 'node:assert/strict';
import { ZONES } from '../src/game/zones.js';
import { SONGS, JINGLES } from '../src/game/music.js';
import { parse } from '../src/engine/audio.js';

for (const zone of Object.values(ZONES)) {
  const width = zone.h[0].length;
  assert.equal(zone.h.length, zone.f.length, zone.id + ' · altura');
  for (const layer of ['h', 'f']) {
    zone[layer].forEach((row, i) => assert.equal(row.length, width, [zone.id, layer, i].join(' · ')));
  }
  for (const exit of zone.exits) assert.ok(ZONES[exit.to], zone.id + ' → ' + exit.to);
  console.log(zone.id, width, '×', zone.h.length);
}

for (const group of [SONGS, JINGLES]) {
  for (const [name, def] of Object.entries(group)) {
    assert.ok(def.bpm > 0 && def.tracks.length, name);
    const tracks = def.tracks.map(t => parse(t.notes));
    for (const { notes, len } of tracks) {
      assert.ok(Number.isFinite(len) && len > 0, name);
      for (const n of notes) {
        assert.ok(n.d > 0 && n.f.every(hz => Number.isFinite(hz) && hz > 0), name);
      }
      if (group === SONGS) {
        assert.ok(Math.abs(len - tracks[0].len) < 1e-6, 'Pista fuera de compás en ' + name);
        const bars = len / def.meter;
        assert.ok(Math.abs(bars - Math.round(bars)) < 1e-6, 'Compás incompleto en ' + name);
      }
    }
    const seconds = Math.max(...tracks.map(t => t.len)) * 60 / def.bpm;
    console.log(name, tracks.length, 'pistas ·', seconds.toFixed(2), 's');
  }
}

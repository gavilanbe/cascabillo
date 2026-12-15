// Pruebas a paso fijo de las rutas opcionales y de los gestos de los jefes.
// Uso con el juego abierto en el servidor local: node tools/paths.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';

const base = process.env.URL || 'http://127.0.0.1:' + (process.env.PORT || 4477) + '/';
const cache = homedir() + '/Library/Caches/ms-playwright';
const mac = existsSync(cache) && readdirSync(cache).filter(d => d.startsWith('chromium-'))
  .sort().reverse().map(d => cache + '/' + d + '/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing').find(existsSync);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || mac || chromium.executablePath(),
  args: process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : []
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    let seed = 4;
    Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  });
  async function visit(query) {
    await page.goto(base + '?quiet=1&flags=leaf,lfHon,lfHel,lfTired&zone=' + query);
    await page.evaluate(() => {
      const g = window.__g;
      window.frame = (buttons = {}) => {
        g.input.kb = buttons;
        g.step(1 / 60);
        if (Math.round(g.time * 60) % 8 === 0) g.draw();
      };
    });
  }
  for (const [zone, at] of [['hondonada', '14,75,.00001'], ['helechal', '59,43,3.14159265']]) {
    await visit(zone + '&at=' + at);
    const result = await page.evaluate(zone => {
      const g = __g, fly = zone === 'helechal', total = () => g.ents.filter(e => e.enemy && !e.dead).length;
      const before = total();
      let high = false;
      for (let i = 0; i < 354; i++) {
        if (g.player.y >= 11.68) high = true;
        frame(fly ? { jump: true, up: high } : { up: true, roll: i < 54, attack: i === 40 || i === 48 });
        if (g.save.flags['trail_' + zone]) break;
      }
      const calm = () => g.ents.filter(e => e.peace && !e.hittable).length;
      const opened = () => !!g.ents.find(e => e.id === 1 && e.set && e.target === 1);
      const passed = before === total() && g.trail.k === 3 && calm() === 3 && opened();
      g.loadZone(zone, '');
      frame();
      g.draw();
      return passed && calm() === 3 && opened() && !g.r.gl.getError();
    }, zone);
    assert.ok(result, zone);
    console.log(zone + ' · paso sin bajas y verja abierta al regresar');
  }
  await visit('raices');
  assert.ok(await page.evaluate(() => {
    const g = __g, b = g.story.stag;
    g.player.place(b.x, b.z + 7, Math.PI, g);
    g.ui.boss = b;
    b.st = 'stalk';
    for (let i = 0; i < 48; i++) frame({ guard: true });
    return b.saluted && b.bowTime > 0;
  }), 'Saludo del Ciervo');
  console.log('El Ciervo Volante devuelve el saludo');
  await visit('tocon');
  assert.ok(await page.evaluate(() => {
    const g = __g, b = g.story.boss;
    g.player.place(b.x, b.z + 9, Math.PI, g);
    g.ui.boss = b;
    Object.assign(b, { hp: 16, st: 'stun', stun: 4.18 });
    for (let i = 0; i < 265; i++) frame();
    if (g.ents.filter(e => e.nursery === b).length !== 2) return false;
    frame({ listen: true });
    for (let i = 0; i < 180; i++) frame();
    return b.savedYoung && !g.ents.some(e => e.nursery === b);
  }), 'Llamada de las crías');
  console.log('Balanina reúne a las dos crías sin rugir');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

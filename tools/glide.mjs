// Comprueba que los saltos planeados del Helechal salen de verdad, con las teclas.
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const cache = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().pop();
const b = await chromium.launch({ executablePath: `${cache}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e)));
await p.addInitScript(() => { window.__botSkip = true; });
const ev = (f, a) => p.evaluate(f, a), sleep = (ms) => p.waitForTimeout(ms);
const pos = () => ev(() => [__g.player.x, __g.player.y, __g.player.z].map((v) => +v.toFixed(1)));
await p.goto('http://127.0.0.1:4477/?zone=helechal&quiet=1&flags=leaf,lfHel'); await sleep(700);
await ev(() => { for (const e of __g.ents) if (e.enemy) e.dead = true; }); await sleep(1500); for (let k = 0; k < 100 && await ev(() => __g.player.frozen || !!__g.cam.cine); k++) await sleep(100);
const hop = async (name, x, z, yaw, edge, axis, sign, wantY, ms = 4500) => {
  await ev(([x, z, yaw]) => { const g = __g; g.player.place(x, z, yaw, g); g.cam.yaw = yaw; g.cam.snap(g.player, g.world.def.cam); g.input.kb.up = true; }, [x, z, yaw]);
  for (let k = 0; k < 100; k++) { const q = await pos(); if (sign * (q[axis] - edge) > 0) break; await ev((yaw) => { __g.cam.yaw = yaw; }, yaw); await sleep(16); }
  await p.keyboard.down('Space'); const t0 = Date.now(); let q;
  while (Date.now() - t0 < ms) { await ev((yaw) => { __g.cam.yaw = yaw; }, yaw); await sleep(50); q = await pos(); if (await ev(() => __g.player.onGround) && Date.now() - t0 > 500) break; }
  await p.keyboard.up('Space'); await ev(() => { __g.input.kb.up = false; }); await sleep(200); q = await pos();
  console.log(Math.abs(q[1] - wantY) < 0.4 ? 'ok ' : 'FALLO', name, q, 'quería y≈' + wantY);
};
await hop('mesa A → mesa B', 22, 38, Math.PI / 2, 25.3, 0, 1, 5.25);
await hop('mesa B → mesa C', 42, 40, Math.PI / 2, 45.3, 0, 1, 3.75);
// desde C: soplillo arriba y planeo hasta la mesa del ámbar
await ev(() => { const g = __g; g.player.place(59, 43, Math.PI, g); g.cam.yaw = Math.PI; g.cam.snap(g.player, g.world.def.cam); }); await sleep(200);
await p.keyboard.down('Space'); for (let k = 0; k < 80; k++) { if ((await pos())[1] > 11.5) break; await sleep(50); }
await ev(() => { __g.cam.yaw = Math.PI; __g.input.kb.up = true; }); for (let k = 0; k < 90; k++) { await ev(() => { __g.cam.yaw = Math.PI; }); await sleep(50); if (await ev(() => __g.player.onGround)) break; }
await p.keyboard.up('Space'); await ev(() => { __g.input.kb.up = false; }); await sleep(300); const q = await pos(); console.log(Math.abs(q[1] - 7.5) < 0.4 ? 'ok ' : 'FALLO', 'mesa C → soplillo → mesa del ámbar', q); await p.screenshot({ path: 'shots/x-mesaD.png' });
console.log(errs.length ? errs.join('\n') : 'sin errores'); await b.close();

import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const cache = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().pop();
const b = await chromium.launch({ executablePath: `${cache}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
await p.addInitScript(() => { window.__botSkip = true; });
const ev = (f, a) => p.evaluate(f, a), sleep = (ms) => p.waitForTimeout(ms), log = console.log;
const go = async (q) => { await p.goto(`http://127.0.0.1:4477/?${q}`); await sleep(700); };
const key = (k, v) => ev(([k, v]) => { __g.input.kb[k] = v; }, [k, v]);
const st = () => ev(() => { const q = __g.player; return [q.state, +q.x.toFixed(1), +q.y.toFixed(2), +q.z.toFixed(1), q.onGround, q.glide, +(q.ballV || 0).toFixed(1)]; });
// 1 salto y planeo
await go('zone=claro&quiet=1&flags=leaf&at=24,30,3.14'); await key('jump', true); await sleep(250); log('salto', await st()); await sleep(250); log('planeo', await st()); await p.screenshot({ path: 'shots/t-glide.png' }); await key('jump', false); await sleep(500);
// 2 golpe en caída
await key('jump', true); await sleep(60); await key('jump', false); await sleep(260); await key('attack', true); await sleep(50); await key('attack', false); await sleep(60); log('caída', await st()); await sleep(500); log('tras caer', await st());
// 3 carga
await key('attack', true); await sleep(1100); log('carga', await st(), await ev(() => __g.player.charged)); await p.screenshot({ path: 'shots/t-charge.png' }); await key('attack', false); await sleep(150); log('vendaval', await st(), await ev(() => __g.player.gust)); await sleep(600);
// 4 hondonada: bola cuesta abajo y tronco
await go('zone=hondonada&quiet=1&flags=leaf,lfHon&at=13,17,0'); await key('action', true); await key('down', true); await sleep(1500); log('bola', await st()); await p.screenshot({ path: 'shots/t-ball.png' }); await sleep(2600); log('bola abajo', await st(), 'tronco roto', await ev(() => !!__g.save.flags.log_hondonada1));
await key('action', false); await key('down', false); await sleep(300);
// 5 bicho bola: rebote de la hoja y vuelco con embestida
await ev(() => { const g = __g, e = g.ents.find((q) => q.hp === 3 && q.flip !== undefined); g.player.place(e.x, e.z + 1.5, Math.PI, g); window.__e = e; e.st = 'idle'; }); await sleep(100); await key('attack', true); await sleep(60); await key('attack', false); await sleep(300); log('bicho tras tajo hp', await ev(() => [__e.hp, __e.flip]));
await ev(() => { __e.onHit(__g, 1, __e.x, __e.z + 1, 3, 'ram'); }); await sleep(200); await p.screenshot({ path: 'shots/t-bug.png' }); await key('attack', true); await sleep(60); await key('attack', false); await sleep(300); log('bicho volcado tras tajo hp', await ev(() => [__e.hp, +__e.flip.toFixed(1)]));
// 6 parada justa
await ev(() => { const g = __g; __e.flip = 0; __e.stun = 0; __e.hp = 3; g.player.inv = 0; g.player.state = 'guard'; g.player.t = 0; g.player.yaw = Math.PI; __e.x = g.player.x; __e.z = g.player.z - 1; window.__r = g.player.hurt(g, 1, __e.x, __e.z); }); log('parada', await ev(() => [__r, __e.flip > 0]));
// 7 helechal: soplillo
await go('zone=helechal&quiet=1&flags=leaf,lfHel&at=11,47,0'); await key('jump', true); await sleep(1700); log('soplillo', await st()); await p.screenshot({ path: 'shots/t-updraft.png' }); await key('right', true); await sleep(900); await key('jump', false); await key('right', false); await sleep(700); log('mesa A', await st());
await ev(() => { const g = __g; g.player.place(66, 18, Math.PI, g); g.cam.snap(g.player, g.world.def.cam); }); await sleep(900); await p.screenshot({ path: 'shots/t-spider.png' });
await ev(() => { for (const e of __g.ents) if (e.enemy && e.home.x > 60 && e.home.z < 28) e.dead = true; }); await sleep(4500); log('verja helechal', await ev(() => [__g.save.flags.helechal_g1, __g.player.frozen]));
// 8 charca: tabla, llave, sapo
await go('zone=charca&quiet=1&flags=leaf,lfCha'); await sleep(300); log('charca nada', await st(), await ev(() => __g.player.swim)); await p.screenshot({ path: 'shots/t-charca.png' });
await ev(() => { const g = __g, v = g.ents.find((q) => q.prompt === 'Girar'); g.player.place(v.x, v.z + 1.1, Math.PI, g); g.cam.snap(g.player, g.world.def.cam); }); await sleep(300); log('llave a mano', await ev(() => __g.near && __g.near.prompt)); await key('action', true); await sleep(80); await key('action', false); await sleep(2500); log('agua', await ev(() => +__g.world.waterOff.toFixed(2))); await p.screenshot({ path: 'shots/t-valve.png' });
await ev(() => { const g = __g, v = g.ents.find((q) => q.type === 'toad'); g.player.place(v.x + 0.3, v.z + 1.6, Math.PI, g); g.cam.snap(g.player, g.world.def.cam); g.save.dew = 99; }); await sleep(300); await key('action', true); await sleep(80); await key('action', false); await sleep(1500); await p.screenshot({ path: 'shots/t-toad.png' });
for (let k = 0; k < 40 && await ev(() => __g.player.frozen); k++) { await key('action', true); await sleep(70); await key('action', false); await sleep(250); if (k === 14) await p.screenshot({ path: 'shots/t-shop.png' }); } log('sapo', await ev(() => [__g.save.flags.metToad, __g.save.flags.feather, __g.save.dew]));
// 9 madriguera
await go('zone=madriguera&quiet=1&flags=leaf,samara,lfMad&at=39.6,107,-1.57'); await ev(() => { __g.cam.yaw = -Math.PI / 2; __g.input.kb.up = true; }); await sleep(2600); await key('up', false); log('piña', await ev(() => { const e = __g.ents.find((q) => q.kind === 'block'); return [e.x, e.z]; }));
await ev(() => { const g = __g, e = g.ents.find((q) => q.kind === 'block'), pl = g.ents.find((q) => q.down !== undefined); e.x = e.solid.x = pl.x; e.z = e.solid.z = pl.z; }); await sleep(600); await p.screenshot({ path: 'shots/t-plate.png' }); await sleep(5000); log('verja 1', await ev(() => [__g.save.flags.madriguera_g1, __g.player.frozen]));
await ev(() => { const g = __g; g.player.place(23, 75, Math.PI / 4, g); g.cam.yaw = Math.PI / 4; g.cam.snap(g.player, g.world.def.cam); }); await sleep(400); await p.screenshot({ path: 'shots/t-chimes.png' }); await key('item', true); await sleep(80); await key('item', false); await sleep(900); log('campanillas', await ev(() => __g.ents.filter((q) => q.kind === 'chime').map((q) => +q.ring.toFixed(1)))); await sleep(5200); log('verja 2', await ev(() => [__g.save.flags.madriguera_g2, __g.player.frozen]));
await ev(() => { const g = __g; g.player.place(17, 60, Math.PI, g); g.cam.snap(g.player, g.world.def.cam); }); await sleep(400); log('llave mad', await ev(() => __g.near && __g.near.prompt)); await key('action', true); await sleep(80); await key('action', false); await sleep(3000); await p.screenshot({ path: 'shots/t-moat.png' });
await ev(() => { __g.cam.yaw = Math.PI; __g.input.kb.up = true; }); await sleep(4200); await key('up', false); log('cruza el foso', await st());
await ev(() => { const g = __g, e = g.ents.find((q) => q.spin !== undefined && q.ang !== undefined && q.onGust); g.player.place(e.x, e.z + 2.5, Math.PI, g); g.gust(g.player.x, g.player.y, g.player.z, Math.PI); }); await sleep(600); await p.screenshot({ path: 'shots/t-spinner.png' }); await sleep(5200); log('verja 3', await ev(() => [__g.save.flags.madriguera_g3, __g.player.frozen]));
await ev(() => { const g = __g; g.player.place(30, 25, Math.PI, g); g.cam.snap(g.player, g.world.def.cam); }); await sleep(600); await p.screenshot({ path: 'shots/t-big0.png' }); for (let k = 0; k < 60 && await ev(() => __g.player.frozen); k++) await sleep(200); await sleep(1500); await p.screenshot({ path: 'shots/t-big.png' }); log('jefe', await ev(() => [__g.story.big.st, !!__g.ui.boss]));
await ev(() => { const b = __g.story.big; b.flip = 3; b.stun = 3; for (let k = 0; k < 8; k++) b.onHit(__g, 2, b.x, b.z + 1, 3); }); await sleep(6000); log('muerto', await ev(() => [__g.save.flags.bigDead, __g.ents.some((q) => q.content === 'amber'), __g.player.frozen])); await p.screenshot({ path: 'shots/t-amber.png' });
if (errs.length) log('ERRORES:\n' + errs.slice(0, 10).join('\n')); else log('sin errores');
await b.close();

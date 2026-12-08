// Capturas sin ventana. Uso: node tools/shot.mjs <salida.png> "<query>" [segundos] [js a evaluar antes]
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const [out, query = '', secs = '2', js = ''] = process.argv.slice(2);
const cache = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().pop();
const exe = `${cache}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let executablePath = exe; try { readdirSync(`${cache}/${dir}/chrome-mac-arm64`); } catch { executablePath = `${cache}/${dir}/chrome-mac/Chromium.app/Contents/MacOS/Chromium`; }
const b = await chromium.launch({ executablePath, args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${process.env.PORT || 4477}/?${query}`);
await p.waitForTimeout(600);
if (js) { try { const r = await p.evaluate(js); if (r !== undefined) console.log('eval:', JSON.stringify(r)); } catch (e) { errs.push('eval: ' + e.message); } }
await p.waitForTimeout(+secs * 1000);
await p.screenshot({ path: out });
if (errs.length) { console.log('ERRORES:\n' + errs.slice(0, 8).join('\n')); }
await b.close();

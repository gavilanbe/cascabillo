// Portada, animación y selección de partida. Ejecutar con node tools/title.mjs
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
  const step = n => page.evaluate(count=>{
    const g=__g;
    for(let i=0;i<count;i++){
      g.step(1/60);
      if(i===count-1 || !(i%23))g.draw();
    }
    const {menu,titleT,titleA,logoUp}=g.ui;
    if(g.r.gl.getError())throw Error('Error WebGL en la portada');
    return {state:g.state,time:titleT,sel:menu?.sel??-1,hard:menu?.hard,del:menu?.del,
      audio:!!g.audio.ctx,fade:g.r.fade,alpha:titleA,up:logoUp,cover:g.cover};
  },n);
  async function tap(code){
    await page.keyboard.press(code);
    return step(24);
  }
  await page.goto(base);
  await step(12);
  await page.mouse.click(480,500);
  const studio=await step(50);
  assert(studio.audio && studio.time<1.1,'Clic para oír la firma sin saltarla');
  assert((await tap('KeyK')).time>3.28,'Saltar la firma');
  await tap('KeyK');
  assert.equal((await tap('Enter')).sel,0);
  assert.equal((await tap('ArrowDown')).sel,1);
  assert.equal((await tap('KeyJ')).hard,true);
  assert.equal((await tap('Escape')).sel,-1);
  await tap('Enter');
  assert.equal((await tap('KeyK')).state,'play');
  assert.equal((await step(90)).alpha,0);
  await page.goto(base);
  await page.evaluate(()=>{__g.slots=[structuredClone(__g.save),null,null];});
  await step(335);
  for(const [width,height] of [[1280,720],[930,720],[1600,680],[800,720],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h])=>Math.abs(__g.ui.W/__g.ui.H-w/h)<.005,[width,height],{polling:25});
    const frame=await step(165);
    assert.equal(frame.fade,0);
    assert.equal(frame.cover[3],+(width/height>=1.15));
    assert.equal((await tap('Enter')).sel,0);
    assert((await step(31)).up>.99);
    assert.equal((await tap('KeyL')).del,true);
    assert.equal((await tap('Escape')).del,false);
    assert.equal((await tap('Escape')).sel,-1);
  }
  await page.evaluate(()=>{__g.opts.still=true;});
  const still=await step(120);
  assert.deepEqual((await step(810)).cover,still.cover);
  assert.equal((await tap('Enter')).sel,0);
  assert.equal((await tap('KeyK')).state,'play');
  await step(110);
  await page.evaluate(()=>{
    const g=__g;
    if(!g.slots[0]||g.player.frozen)throw Error('No se pudo continuar');
    g.ui.fin=1;
    g.draw();
    if(g.r.gl.getError())throw Error('Colofón');
  });
  assert.deepEqual(errors,[]);
  console.log('Portada OK · firma con audio, salto, cinco formatos, menú, movimiento reducido, nueva partida, continuar y colofón.');
} finally { await browser.close(); }

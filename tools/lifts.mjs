// Prueba de vuelo a paso fijo en un perfil temporal. Se aíslan los
// impulsores para poder probar también los que están en mitad de un combate.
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
  await page.goto(base+'?zone=helechal&quiet=1&flags=leaf,glide,lfHel,lfHon,lfFoso,lfTocon,lfCha,lfRamas');
  const results=await page.evaluate(()=>{
    const g=window.__g,p=g.player;
    g.slot=null;
    const checks=[];
    const frame=(jump,draw)=>{
      g.input.kb={jump};g.step(1/60);
      if(draw){
        g.draw();
        if(g.r.gl.getError())throw Error('Error de WebGL');
      }
    };
    for(const id of ['helechal','hondonada','charca','tocon','ramas']){
      g.co=[];g.loadZone(id,'');p.frozen=false;
      if(id==='tocon')g.story.bossIntro=true; // El combate se prueba en bot.mjs
      const lifts=g.ents.filter(e=>e.puff!==undefined);
      g.ents=g.ents.filter(e=>lifts.includes(e)||e.kind==='block'||e.held!==undefined);
      const put=e=>{
        p.place(e.x,e.z,Math.PI,g);
        g.cam.yaw=p.yaw;g.cam.snap(p,g.world.def.cam);
        for(let i=0;i<5;i++)frame(false,i===4);
      };
      for(const e of lifts.filter(e=>e.off)){
        put(e);
        for(let i=0;i<60;i++)frame(true,i%20===0);
        if(p.upwind||e.puff||e.open)throw Error('Soplillo cerrado activo');
      }
      if(id==='tocon'){
        g.event('bossPhase2');
        const cone=g.ents.find(e=>e.kind==='block'),plate=g.ents.find(e=>e.held!==undefined);
        cone.x=cone.solid.x=plate.x;cone.z=cone.solid.z=plate.z;
        frame(false,false);frame(false,true);
        if(!g.save.flags.fan_tocon)throw Error('Fuelle sin presión');
      }
      for(const e of lifts){
        const test=still=>{
          g.opts.still=still;put(e);
          let highest=p.y;
          for(let i=0;i<283;i++){
            frame(true,i%25===0);
            highest=Math.max(highest,p.y);
          }
          if(!Number.isFinite(highest)||highest<e.y+e.h-.18||highest>e.y+e.h+1)
            throw Error('Altura en '+[id,e.x,e.z,highest,e.y+e.h]);
          for(let i=0;i<73;i++)frame(false,i%35===0);
          if(p.upwind||e.puff||!p.onGround)throw Error('No aterriza en '+[id,e.x,e.z]);
          return highest;
        };
        const normal=test(false),steady=test(true);
        if(Math.abs(normal-steady)>.02)throw Error('El ajuste de cámara afectó al salto');
        checks.push([id,e.x,e.z]);
      }
    }
    const e=g.ents.find(e=>e.puff!==undefined);
    p.place(e.x,e.z,0,g);
    g.save.flags.glide=0;
    for(let i=0;i<64;i++)frame(i>3,i%18===0);
    if(p.upwind||e.puff)throw Error('Impulso sin planear');
    g.loadZone('claro','start');
    if(Object.values(g.fx.pools).some(pool=>pool.list.some(q=>q.flow)))throw Error('Partículas heredadas');
    return checks;
  });
  assert.equal(results.length,15);
  assert.deepEqual(errors,[]);
  console.log(results.length+' impulsores con cámara normal y tranquila. Activación, vuelo y aterrizaje correctos.');
} finally { await browser.close(); }

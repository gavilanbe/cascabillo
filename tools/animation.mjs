// Movimiento, estados del bosque y articulaciones con reloj fijo. Requiere el servidor local.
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
    await page.goto(base+'?quiet=1&flags=leaf,lfHon,lfHel,lfTired&zone='+query);
    await page.evaluate(()=>{
      const g=window.__g;
      const draw=g.r.draw.bind(g.r);
      window.check=(ok,what)=>{if(!ok)throw Error(g.world.def.id+' · '+what);};
      g.r.draw=(m,mat,M,ov)=>{
        if(M)check(M.every(Number.isFinite),'transformación no finita');
        if(ov?.curl)check(ov.curl.every(Number.isFinite),'flexión no finita');
        draw(m,mat,M,ov);
      };
      window.step=(n,buttons={},fps=60)=>{
        for(let i=0;i<n;i++){
          g.input.kb=buttons;
          g.step(1/fps);
          if(i===n-1||i%5===0)g.draw();
        }
        check(g.cam.view.every(Number.isFinite)&&g.cam.proj.every(Number.isFinite),'cámara');
        check(g.r.gl.getError()===0,'WebGL');
      };
    });
  }
  for(const fps of [30,60]){
    await visit('ramas&at=22.65,38,1.57079633');
    await page.evaluate(fps=>{
      const g=__g,p=g.player;
      step(Math.round(.67*fps),{up:true},fps);
      check(p.onGround&&p.gesture.balance>.66,'equilibrio '+p.gesture?.balance);
      step(1,{jump:true,up:true},fps);step(Math.round(fps*.32),{up:true},fps);
      check(!p.onGround,'salto');
      step(fps,{},fps);
      check(p.onGround&&g.leafLight?.every(Number.isFinite),'vuelta al suelo');
      check(!g.grassWave,'onda de aterrizaje');
    },fps);
    console.log('Tronco, equilibrio y aterrizaje a '+fps+' Hz');
  }
  await visit('hondonada&at=14,75,.00001');
  await page.evaluate(()=>{
    const g=__g;
    step(44,{up:true,roll:true});
    step(32,{up:true});
    check(g.trail.avalanche&&!g.trail.avalanche.broke&&g.cam.chase>.74,'piña en plano');
    step(170,{up:true});
    check(g.cam.chase<.1,'fin de la persecución');
  });
  console.log('Encuadre de la bajada de Jara');
  await visit('musgal');
  await page.evaluate(()=>{
    const g=__g;
    step(78,{up:true});
    check(g.world.pools.every(Number.isFinite),'luces del Musgal');
    check(g.world.lightWeights.some(w=>w>0)&&g.world.lightWeights.every(w=>w>=0&&w<=1),'intensidad de los focos');
  });
  console.log('Iluminación del Musgal');
  await visit('claro');
  await page.evaluate(()=>{
    const g=__g,p=g.player;
    step(10);
    check(!g.G.garden,'jardín inicial');
    g.save.hp=2;
    Object.assign(g.save.flags,{h_claro1:1,h_claro2:1,husks:2});
    step(40);
    check(g.G.garden?.snail&&g.G.garden.ant&&g.G.garden.lamp,'flores y visitantes');
    check(p.gesture.scarce>.93,'poca savia');
    step(1,{listen:true});step(22);
    check(g.echo?.t>.3,'respuesta');
    step(17,{attack:true});
    check(g.grassWave,'barrido');
    step(52);check(!g.grassWave,'fin del barrido');
    g.loadZone('claro','start');step(4);
    check(!g.grassWave&&g.save.flags.h_claro1,'regreso');
  });
  console.log('Jardín, hoja, llamada y barrido');
  await visit('helechal');
  await page.evaluate(()=>{
    const g=__g,bug=g.ents.find(e=>e.bestiaryId==='pillbug');
    const spider=g.ents.find(e=>e.bestiaryId==='spider');
    step(2);
    spider.st='low';spider.t=.5;spider.y=spider.gy+.35;
    for(let i=0;i<=12;i++){bug.curl=i/12;g.draw();}
    Object.assign(bug,{st:'rest',t:0,rollA:22*Math.PI+.4});
    step(1);
    check(Math.abs(bug.rollA-.4)<.001,'vueltas acumuladas');
    bug.toFlip(g,1);
    step(31);
    check(!bug.rollA&&bug.curl<.01,'apertura tras el vuelco');
    check(spider.anchors?.some(Boolean),'patas de la araña');
    check(g.G.fauna.pillbug.rib6,'siete placas');
  });
  await visit('raices');
  await page.evaluate(()=>{
    const g=__g,b=g.story.stag;
    step(2);
    for(const st of ['stalk','chargeWind','jumpAir','jumpLand']){
      b.st=st;b.t=.27;b.airY=st==='jumpAir'?1:0;g.draw();
    }
    check(b.anchors?.filter(Boolean).length===6,'apoyos del ciervo');
  });
  console.log('Articulaciones de araña, cochinilla y Ciervo');
  for(const [width,height] of [[393,852],[1280,720]]){
    await page.setViewportSize({width,height});
    await visit('claro');
    await page.evaluate(()=>{
      const g=__g;g.opts.still=g.r.iw<g.r.ih;
      step(73,{up:true});step(1,{action:true});step(120);
      check(g.conv?.n.type==='snail'&&g.cam.cine?.portrait,'conversación');
      for(let j=0;j<20&&g.conv;j++){step(1,{action:true});step(11);}
      step(60);
      check(!g.conv&&!g.cam.cine&&!g.player.frozen,'fin de conversación');
    });
    console.log('Conversación y control a '+width+'×'+height);
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close();}

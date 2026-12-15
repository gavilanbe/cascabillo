// Prólogo completo, guardado y saltos. Uso: node tools/prologue.mjs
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
  await page.goto(base);
  const runs=[
    [1280,720,60,null],[390,844,30,null],[930,720,24,null],
    [960,540,60,0],[960,540,30,3],[930,720,30,10.9],
    [1280,720,24,17.1],[930,720,30,26.8],[960,540,60,31.2],[1280,720,30,36.4]
  ];
  for(const [width,height,hz,skip] of runs){
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h])=>Math.abs(__g.ui.W/__g.ui.H-w/h)<.005,[width,height],{polling:25});
    const result=await page.evaluate(({hz,skip})=>{
      const g=__g,ui=g.ui,dt=1/hz;
      const check=(v,m)=>{if(!v)throw Error(m+' en '+g.story.scene?.t);};
      const step=draw=>{
        g.step(dt);
        if(draw){
          g.draw();
          check(g.r.gl.getError()===0,'WebGL');
          check([...g.cam.view,...g.cam.proj].every(Number.isFinite),'Cámara');
        }
      };
      g.opts.still=hz===24;g.opts.large=hz===30;
      g.toTitle();g.slot=null;g.slots=[null,null,null];
      ui.titleT=7;g.keyUp=true;window.__botSkip=skip===0;
      g.input.anyKey=true;step(true);
      for(let n=0;n<.6*hz;n++)step(false);
      check(ui.menu?.sel===0,'Selección de partida');
      g.input.pressed.action=true;g.input.anyKey=true;step(false);
      const log=[],cards=new Map();
      const sound=g.sfx;
      g.sfx=k=>log.push([k,g.story.scene?.t]);
      let sent=false,elapsed=0;
      for(let n=0;n<43*hz;n++){
        const s=g.story.scene;
        if(skip>0&&!sent&&s?.t>=skip){
          g.input.pressed[skip>20?'cancel':'start']=true;sent=true;
        }
        step(n%Math.floor(hz*.32)===0||n<10);
        if(g.story.scene){
          const t=g.story.scene.t;
          check(g.player.frozen,'Control prematuro');
          check(!g.settings,'Se abrieron los ajustes al saltar');
          if(ui.plate?.alpha>.95)cards.set(ui.plate.text,(cards.get(ui.plate.text)||0)+dt);
          elapsed=t;
        }
        if(g.save.flags.intro&&!g.player.frozen)break;
      }
      g.sfx=sound;
      check(g.state==='play'&&!g.player.frozen&&!g.player.hidden&&!g.player.pose,'Despertar');
      check(g.save.zone==='claro'&&!g.save.flags.v_tocon&&!g.save.flags.leaf,'Estado del Claro');
      check(!g.story.proOn&&!g.story.scene&&!g.cam.cine&&!ui.skipHint&&!ui.plate&&ui.black===0,'Limpieza');
      check(Math.abs(g.player.z-30.5)<.001&&g.player.x===24,'Punto de inicio');
      check(g.slots[0]?.flags.intro===1&&!!g.slots[0].flags.sawPrologue===(skip===null),'Guardado');
      if(skip===null){
        check(cards.size===8&&Math.min(...cards.values())>2.48,'Lectura de los textos');
        check(log.filter(([k])=>k==='reply').length===6,'Respuesta de las bellotas');
        check(log.filter(([k])=>k==='firstAnswer').length===1,'Respuesta de Cascabillo');
        check(elapsed>37&&elapsed<38,'Duración');
      }else check(skip===0||sent&&elapsed<=skip+.1,'Salto');
      g.input.kb.up=true;
      for(let j=0;j<hz*.48;j++)step(j===0);
      g.input.kb.up=false;
      check(g.player.z<30,'Movimiento');
      return {elapsed,cards:cards.size};
    },{hz,skip});
    console.log(width+'×'+height,hz+' Hz',skip===null?result.cards+' rótulos completos':'salto en '+skip+' s','OK');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

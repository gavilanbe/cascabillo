// Cruces y cuaderno a paso fijo. Usa un perfil de navegador efímero.
import { ZONES } from '../src/game/zones.js';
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
  await page.goto(base+'?zone=claro&quiet=1&flags=leaf,ball,glide,gust,samara,sealOpen,log_claro1,lfTired,valve_charca,charca_g1');
  const routes=Object.entries(ZONES).flatMap(([from,z])=>z.exits.map(exit=>({from,exit})));
  await page.evaluate(()=>{
    const g=window.__g;
    g.slot=0;
    window.advance=(key,draw)=>{
      g.input.kb=key?{[key]:true}:{};
      g.step(1/60);
      if(draw){
        g.draw();
        if(g.r.gl.getError())throw Error('WebGL');
      }
    };
  });
  for(const {from,exit} of routes){
    const times=await page.evaluate(({from,exit})=>{
      const g=window.__g,p=g.player,id=exit.to,out=[];
      for(const mode of ['first','return','skip','still']){
        g.co=[];g.loadZone(from,'');p.frozen=false;
        g.opts.still=mode==='still';
        if(mode!=='return')delete g.save.flags['v_'+id];
        const at=(a,b)=>a<0?.91:b-a<4?a+.6:(a+b)/2;
        p.place(at(exit.x0,exit.x1),at(exit.z0,exit.z1),0,g);
        g.cam.snap(p,g.world.def.cam);
        advance('',true);
        if(!p.frozen)throw Error('Salida inactiva '+from+' → '+id);
        let covered=false,i=0;
        while(p.frozen&&i<155){
          advance(mode==='skip'&&i===16?'action':'',i%12===0);
          if(g.passage?.t===0)covered=true;
          if(g.passage?.vista&&mode!=='first'&&mode!=='skip')throw Error('Plano largo inesperado');
          i++;
        }
        const saved=JSON.parse(localStorage.getItem('cascabillo.slot.1'));
        if(!covered||p.frozen||g.passage||g.cam.cine||g.world.def.id!==id||
          saved.zone!==id||saved.spawn!==exit.spawn||!saved.flags['v_'+id])throw Error('Cruce incompleto '+id+' '+mode);
        const sp=g.world.def.spawns[exit.spawn];
        if(Math.hypot(p.x-sp[0],p.z-sp[1])>.1)throw Error('Posición al entrar en '+id);
        out.push(i);
      }
      return out;
    },{from,exit});
    const [first,back,skip,still]=times;
    assert.ok(first>back&&first>skip&&still<first,from+' → '+exit.to);
  }
  console.log(routes.length+' salidas con descubrimiento, regreso, avance rápido y cámara tranquila');
  await page.evaluate(()=>{
    const g=window.__g,u=g.ui;
    g.co=[];g.loadZone('claro','start');g.player.frozen=false;
    const run=(n,key)=>{for(let i=0;i<n;i++)advance(i===0?key:'',true);};
    for(const still of [false,true]){
      g.opts.still=still;
      const start=g.time;
      run(42,'start');
      run(5,'camR');run(34,'camL');
      if(!u.pause||u.motion||u.pauseTab!==0)throw Error('Cambio de dirección');
      for(let k=0;k<7;k++)run(4,'camR');
      run(55);
      if(u.motion||u.pauseTab!==2||g.time!==start)throw Error('Hojear rápido');
      run(6,'camL');run(4,'start');run(45,'start');
      if(!u.pause||u.pauseA!==1||u.motion)throw Error('Reapertura');
      run(33,'camL');run(33,'action');run(33,'action');
      if(u.pauseTab!==0||u.localMap)throw Error('Mapa');
      run(21,'start');
      if(u.pause||u.motion||u.pauseA||g.time<=start)throw Error('Cierre');
    }
  });
  assert.deepEqual(errors,[]);
  console.log('Cuaderno, mapa, cambios rápidos y vuelta al juego sin errores');
} finally { await browser.close(); }

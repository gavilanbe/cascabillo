// Cruces del Arroyo y niveles de agua. Uso: node tools/water.mjs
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
  await page.goto(base+'?zone=claro&quiet=1&flags=leaf,lfTired');
  const tested=await page.evaluate(()=>{
    const g=__g, p=g.player, seen=[];
    g.slot=null;
    const sounds=[];
    g.sfx=k=>sounds.push(k);
    const check=(ok,message)=>{if(!ok)throw new Error(g.world.def.id+' · '+message);};
    const frame=(kb={})=>{g.input.kb=kb;g.step(1/60)};
    function place(id,x,z,yaw,leaf=true){
      g.co=[];g.save.flags={leaf,lfTired:1,tocon_g1:1,lfArroyo:1,lfCha:1};
      g.loadZone(id,'');g.co=[];g.ents=g.ents.filter(e=>!e.enemy);
      p.place(x,z,yaw,g);p.frozen=true;sounds.length=0;
      g.cam.yaw=p.yaw;g.cam.snap(p,g.world.def.cam);g.cam.cine=null;g.fx.clear();
    }
    function draw(){
      g.draw();
      const r=g.r;
      check(!r.gl.isContextLost() && r.gl.getError()===r.gl.NO_ERROR,'error de WebGL');
      if(!g.world.pool)return;
      check(r.water.mirror.w===(r.iw>>1)&&r.water.floor.h===r.ih,'resolución de los reflejos');
      check(Math.abs(g.world.pool.level-g.world.waterAt(p.x,p.z))<.001,'cota visual del agua');
    }
    for(const [id,x,z] of [['claro',37,19],['arroyo',25,39],['charca',53,48],['musgal',35,49],
                            ['madriguera',30,52],['tocon',43,149],['raices',36,121]]){
      place(id,x,z,Math.PI);
      const w=g.world;
      frame();draw();
      check(p.swim && g.rings.some(q=>q.water&&q.crown),'entrada en el agua');
      check(w.pool.sap===(id==='tocon'),'material de la superficie');
      check(sounds.includes(w.pool.sap?'syrup':'splash'),'sonido de entrada suave');
      if(id==='claro'){g.r.resize(717,413,360);draw();}
      if(w.def.waterHi){
        for(const target of [w.def.waterHi,0]){
          w.waterT=target;g.opts.still=!!target;
          for(let j=0;j<220;j++){frame();if(j%50===0)draw();}
          draw();
          check(Math.abs(w.waterOff-target)<.05,'válvula');
          check(p.swim&&Math.abs(p.y+.2-w.pool.level)<.1,'flotación durante la crecida');
        }
      }
      seen.push(id+(w.def.waterHi?' con subida y bajada':''));
    }
    for(const leaf of [true,false])for(const dir of [-1,1]){
      place('arroyo',21.3,dir<0?45.25:33,dir<0?Math.PI:0,leaf);
      p.frozen=false;
      let effort=0,entries=0,exits=0;
      for(let i=0;i<320;i++){
        const was=p.swim;
        frame({up:true,jump:i===16});
        if(!was&&p.swim)entries++;
        if(was&&!p.swim)exits++;
        if(p.swim)effort=Math.max(effort,p.effort);
        check(p.y>=g.world.hAt(p.x,p.z)-.01,'bajo la orilla en el paso '+i);
        if(dir*(p.z-39)>6.9)break;
      }
      check(entries===1&&exits===1&&dir*(p.z-39)>6.9&&p.onGround,'cruce completo');
      check(sounds.includes('deepSplash')&&sounds.includes('paddle'),'sonidos de zambullida y nado');
      check(effort>.8&&p.effort===0&&p.wet>0,'impulso y salida');
      seen.push('cruce hacia el '+(dir<0?'norte':'sur')+(leaf?' con hoja':' sin hoja'));
    }
    place('hondonada',20,20,0);
    frame();draw();
    check(!g.world.pool&&!g.rings.some(q=>q.water),'agua residual al salir');
    return seen;
  });
  assert.deepEqual(errors,[]);
  console.log('Agua verificada en '+tested.join(', ')+'.');
} finally { await browser.close(); }

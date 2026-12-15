// Pruebas aisladas de portones y colisiones, con paso fijo. Uso: node tools/gates.mjs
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
    const g=__g, p=g.player, sounds=[], seen=[];
    g.slot=null;
    g.sfx=k=>sounds.push(k);
    const check=(ok,message)=>{if(!ok)throw new Error(g.world.def.id+' · '+message);};
    const gates=()=>g.ents.filter(e=>e.solids&&e.set);
    for(const id of ['hondonada','helechal','ramas','charca','madriguera','musgal','raices','tocon','arroyo']){
      g.co=[];
      g.loadZone(id,'');
      p.frozen=true;
      for(const e of gates()){
        const {x,y,z,side}=e;
        // La misma aproximación en ambos estados, con el radio de Cascabillo.
        const crosses=()=>{
          const body={x,y,z:z+side*1.45};
          for(let i=0;i<24;i++)g.world.move(body,0,-.09*side,p.r);
          return (body.z-z)*side<-.32;
        };
        check(!crosses(),'se atraviesa la puerta cerrada '+e.id);
        sounds.length=0;
        e.set(g,true);
        check(!crosses(),'el pestillo aún no se ha movido');
        let freed=0;
        for(let i=0;i<156;i++){
          e.update(g,1/60);
          if(!freed&&e.solids[1].off)freed=e.open;
        }
        check(freed>.28&&freed<.95&&e.open===1&&crosses(),'no se puede pasar por '+e.id);
        check(sounds.includes('gateBolt')&&sounds.includes('gateRest')&&sounds.every(k=>g.sfxTable[k]),'sonido de apertura');
        if(e.type==='home')check(sounds.filter(k=>k.startsWith('tear')).length===3,'faltan lágrimas');
        e.set(g,false);
        for(let i=0;i<17;i++)e.update(g,.05);
        check(!crosses()&&e.open===0&&sounds.includes('gateSlam'),'cierre de '+e.id);
        g.save.flags[e.id===9?'sealOpen':id+'_g'+e.id]=1;
        seen.push(id+e.id);
      }
      sounds.length=0;
      g.loadZone(id,'');
      check(gates().every(e=>e.open===1&&e.solids.every(s=>s.off)),'carga de partida');
      check(!sounds.some(k=>k.startsWith('gate')),'suena el portón al volver');
    }
    return seen;
  });
  assert.equal(new Set(tested).size,17);
  console.log(tested.length+' portones · bloqueo, paso, cierre y regreso');
  for(const [still,button] of [[false,null],[true,'action'],[false,'jump']]){
    await page.goto(base+'?zone=tocon&at=44,122.7,3.14159&quiet=1&flags=leaf,tkey,lfTired,tocon_g1,tocon_g3');
    const result=await page.evaluate(({still,button})=>{
      const g=__g,e=g.ents.find(q=>q.id===4&&q.solids),p=g.player;
      g.opts.still=still;
      const frame=kb=>{g.input.kb=kb;g.step(1/60);g.draw();};
      frame({});frame({action:true});
      const cameras=new Set();
      for(let i=0;i<149;i++){
        frame(i===28&&button?{[button]:true}:{});
        if(g.cam.cine)cameras.add(g.cam.cine.e.join(','));
        if(!p.busy&&e.open===1){
          return {elapsed:i,poses:cameras.size,valid:!g.cam.cine&&!p.hidden&&!g.ui.barsT&&!g.save.flags.tkey&&
            g.save.flags.tocon_g4===1&&p.state==='idle'&&e.solids.every(s=>s.off)&&!g.r.gl.getError()};
        }
      }
    },{still,button});
    assert.ok(result?.valid,JSON.stringify(result));
    assert.ok(button?result.elapsed<34:result.elapsed>108);
    assert.ok(still?result.poses===1:result.poses>1);
    console.log('Llave de resina · '+(button?'interrupción con '+button:'animación completa'));
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

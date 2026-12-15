// Maestros, bocas y puzles de piñas en el juego real, con reloj fijo.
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
    await page.goto(base+'?quiet=1&flags=leaf,lfHon,lfHel,lfTired,lfPine&zone='+query);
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
  for(const [zone,npc,x,z,yaw,kind] of [
    ['hondonada','ovillo',67,15,-Math.PI/2,'ball'],
    ['helechal','vilano',9,40.5,Math.PI/2,'glide'],
    ['charca','toad',43,39,Math.PI,'gust'],
    ['claro','urraca',33,33,Math.PI/2,'pine']
  ]){
    await visit(zone+'&raw=1&at='+[x,z,yaw].join(','));
    await page.evaluate(({npc,kind})=>{
      const g=__g,n=g.ents.find(o=>o.type===npc),draw=g.r.draw;
      let marked=false;
      g.r.draw=(m,mat,M,opt)=>{
        if(mat&&mat===g.G.sprouts?.[kind])marked=true;
        draw(m,mat,M,opt);
      };
      step(65);
      check(marked,'falta el brote de '+npc);
      marked=false;
      if(kind==='pine'){
        g.save.flags.metUrraca=1;step(1);
        check(!marked,'señal de Doña Brillos tras conocerla');
        return;
      }
      g.player.place(n.x+.24,n.z+1.6,Math.PI,g);
      g.cam.snap(g.player,g.world.def.cam);
      step(42);
      check(g.conv,'saludo de '+npc);
      marked=false;
      step(54);
      check(!marked,'brote en conversación');
      for(let j=0;j<90&&g.conv;j++){step(1,{action:true});step(12);}
      check(!g.conv&&g.save.flags[kind],'aprender '+kind);
      step(60);
      check(!marked,'brote después de la lección');
    },{npc,kind});
    console.log(zone,npc,'brote y progreso');
  }
  for(const [zone,npc] of [['claro','snail'],['arroyo','shroom'],['charca','toad'],['hondonada','ovillo'],['helechal','vilano']]){
    await visit(zone+'&raw=1');
    await page.evaluate(npc=>{
      const g=__g,n=g.ents.find(o=>o.type===npc);
      step(2);
      g.ui.say(n,npc,'Amapola, lluvia. | Oigo pasos.',{cps:24});
      const line=g.ui.dialog;
      g.ui.layDialog(line,900,'22px Georgia',false);
      const points=(t,done=false)=>{
        line.t=t;line.done=done;
        n.draw(g);
        const data=g.G.faces[npc].data.p;
        check(data.every(Number.isFinite),'boca no finita');
        return Array.from(data);
      };
      const rest=points(-1),talking=points(.25);
      check(talking.some((v,i)=>Math.abs(v-rest[i])>.006),'boca inmóvil de '+npc);
      check(points(.25,true).every((v,i)=>v===rest[i]),'al adelantar');
      check(points(line.end).every((v,i)=>v===rest[i]),'final del diálogo');
      check(g.r.gl.getError()===0,'boca WebGL');
    },npc);
    console.log(npc,'apertura y cierre de boca');
  }
  for(const fps of [30,60]){
    await visit('madriguera&at=39,107,-1.57079633');
    await page.evaluate(fps=>{
      const g=__g,p=g.player,e=g.ents.find(q=>q.kind==='block');
      const origin=e.x,spin=e.spin;
      step(fps,{},fps);
      check(g.near===e||p.x-e.x>1.8,'proximidad');
      p.place(e.x+1.72,e.z,-Math.PI/2,g);step(2,{},fps);
      step(1,{action:true},fps);step(Math.round(fps*.16),{},fps);
      check(e.mv&&p.pushing>.84&&p.x-e.x<1.32,'contacto de las manos');
      step(fps,{},fps);
      check(!e.mv&&e.x===origin-2&&e.solid.x===e.x&&p.pushing<.01,'un paso con K');
      check(e.spin.some((v,i)=>Math.abs(spin[i]-v)>.2),'giro conservado');
      const px=p.x,pz=p.z;
      e.onGust(g,-Math.PI/2,px-e.x);step(fps,{},fps);
      check(e.x===origin-4&&Math.hypot(p.x-px,p.z-pz)<.05&&p.pushing<.01,'vendaval sin arrastrar a Cascabillo');
      const old=e.x,wood={x:e.x-2,z:e.z,r:.46};
      g.world.solids.push(wood);
      check(!e.shove(g,-1,0)&&!e.mv&&old===e.x,'choque contra obstáculo');
      for(const [dx,dz] of [[0,2],[0,-2],[2,0]])g.world.solids.push({x:e.x+dx,z:e.z+dz,r:.46});
      step(1,{},fps);
      check(e.stuck&&e.prompt==='Devolver','atrapada');
      e.interact(g);
      check(e.x===origin&&e.solid.x===origin&&!e.stuck&&e.spin.every((v,i)=>spin[i]===v),'devolución');
    },fps);
    await visit('madriguera&at=39,107.52,-1.57079633');
    await page.evaluate(fps=>{
      const g=__g,p=g.player,e=g.ents.find(o=>o.kind==='block');
      const x=e.x,z=e.z;
      step(5,{},fps);step(Math.round(fps*1.65),{up:true},fps);
      check(e.x<=x-3.98&&e.z===z&&Math.abs(p.z-z)<.03,'dos pasos con entrada descentrada');
    },fps);
    console.log(fps+' Hz','K, rodadura, vendaval, bloqueo, devolución y alineación');
  }
  for(const zone of ['madriguera','tocon','musgal','raices']){
    await visit(zone);
    await page.evaluate(zone=>{
      const g=__g,p=g.player,e=g.ents.find(o=>o.kind==='block'),slab=g.ents.find(o=>o.held!==undefined);
      check(e&&slab,'pareja piña y losa');
      g.ents=g.ents.filter(o=>!o.enemy);
      let count=0;
      const sfx=g.sfx.bind(g);g.sfx=id=>{if(id==='coneSeat')count++;sfx(id);};
      const pair=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>{
        e.x=e.solid.x=slab.x+dx*2;e.z=e.solid.z=slab.z+dz*2;
        e.y=g.world.hAt(e.x,e.z);return e.pushable(g,-dx,-dz);
      });
      check(pair,'casilla junto a la losa');
      const [dx,dz]=pair,yaw=Math.atan2(-dx,-dz);
      p.place(e.x+dx*1.52,e.z+dz*1.52,yaw,g);
      g.cam.snap(p,g.world.def.cam);g.cam.yaw=yaw;
      g.opts.still=zone==='musgal';
      step(12);step(275,{up:true});
      check(slab.held&&e.onPlate&&slab.down>.95&&count===1,'encaje único al mantener la dirección');
      check(e.x===slab.x&&e.z===slab.z,'centrado');
      if(g.opts.still)check(!g.cam.pineView,'cámara tranquila');
    },zone);
    console.log(zone,'empuje hasta la losa');
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close();}

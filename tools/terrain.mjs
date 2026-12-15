// Geometría y respuesta de la pisada en todos los mapas. Uso: node tools/terrain.mjs
import assert from 'node:assert/strict';
import { World, CELL } from '../src/game/world.js';
import { ZONES } from '../src/game/zones.js';
import { footfall, drawPrints } from '../src/game/footfalls.js';
import { makeSfx } from '../src/game/music.js';

const sounds = makeSfx({tone(){},noise(){}});
const steps = new Set();
let cells=0, slopes=0, rocks=0;
for(const def of Object.values(ZONES)){
  const renderer={
    mesh(data){ return data; }
  };
  const w=new World(renderer,def);
  for(const {mat,mesh} of w.meshes){
    if(!['grass','path','burrowFloor','burrowPath','rock','gravel','woodFloor','woodPath',
      'boulder','mossFloor','mossPath','herb'].includes(mat))continue;
    const err=def.id+' · '+mat;
    const {p,n,u,i}=mesh;
    assert.equal(p.length,n.length,err);
    assert.equal(p.length/3,u.length/2,err);
    assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite),err);
    assert.ok(i.every(k=>k<p.length/3),err);
    if(mat==='rock'||mat==='boulder'){
      for(let j=0;j<n.length;j+=3){
        assert.ok(Math.hypot(n[j],n[j+1],n[j+2])>.99,err+' · normal de cara');
      }
    }
  }
  let draws=0;
  const g={world:w,player:{yaw:.27,wet:0,vx:1,vz:3},opts:{},time:0,
    fx:{add(type,o){assert.ok(Object.values(o).every(Number.isFinite),def.id+' · '+type);}},
    sfx(key){sounds[key]();steps.add(key);},
    r:{draw(){draws++;}},G:{},mats:{}};
  for(let k=0;k<w.fch.length;k++){
    cells++;
    const x=(k%w.W+.5)*CELL,z=(Math.floor(k/w.W)+.5)*CELL;
    if('rR'.includes(w.fch[k])){
      rocks++;
      assert.ok(w.solids.some(s=>s.x===x&&s.z===z&&s.r>0),def.id+' · roca sin colisión');
      assert.ok(w.meshes.some(s=>s.mat==='boulder'));
    }
    const tile=w.tiles[k];
    if(!tile)continue;
    assert.ok(!w.water[k]&&!w.wall[k],def.id+' · huella fuera del suelo');
    if(tile.ramp)slopes++;
    g.player.y=w.hAt(x,z);
    for(const wet of [0,1]){
      g.player.wet=wet;g.time+=.01;
      footfall(g,x,z,.13);
      if(!wet||w.waterAt(x,z)>g.player.y)continue;
      const mark=w.tracks?.at(-1);
      assert.equal(mark?.time,g.time,def.id+' · no se imprimió la pisada '+x+','+z);
      assert.ok(mark.matrix.every(Number.isFinite));
      assert.ok(Math.abs(g.player.y-mark.matrix[13])<.251);
      assert.ok(w.tracks.length<=16);
    }
  }
  g.time+=5;
  drawPrints(g);
  assert.equal(draws,0,def.id+' · la pisada no desaparece');
}
assert.deepEqual(steps,new Set(['squelch','stepWood','stepStone','stepCave','stepGrass','stepTrail','stepMoss']));
console.log(Object.keys(ZONES).length,'escenarios ·',cells,'celdas ·',slopes,'tramos de rampa ·',rocks,'grupos de rocas ·',steps.size,'sonidos de pisada');

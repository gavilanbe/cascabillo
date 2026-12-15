// Dos pigmentos para la luz rasante y la penumbra, y la dirección que comparten
// la proyección de las sombras, los haces entre las ramas y las hojas al trasluz.
import {smooth} from '../engine/math.js';
const pigments={
  claro:      [[1.13,1.018,.85],[.79,.93,1.03],[-.91,1,-.54], [1,.62,.22]],
  arroyo:     [[1,1.086,.99],[.65,1.09,1.05],[-.45,1,.28], [.25,1,.86]],
  helechal:   [[1.01,1.097,.846],[.69,1.08,.97],[.48,1,-.61],[.66,.97,.45]],
  hondonada:  [[1.23,.91,.67],[1.16,.83,.97],[-1.67,1,-.58],[1,.39,.09]],
  charca:     [[1.04,1.056,.94],[.73,1.02,1.12],[-.31,1,.74],[.52,.87,1]],
  ramas:      [[1.18,.928,.74],[1.12,.84,1.08],[-1.19,1,-.82],[1,.55,.16]],
  musgal:     [[.69,.975,1.25],[.665,.82,1.19],[.59,1,-.44],[.12,.85,1]],
  raices:     [[.927,.883,1.25],[.97,.691,1.21],[-.23,1,.19],[.27,.84,1]],
  madriguera: [[.79,1.06,1.04],[.72,.94,1.16],[-.17,1,.18],[.32,1,.79]],
  tocon:      [[1.21,.942,.73],[.98,.725,.91],[.27,1,-.33],[1,.457,.09]]
};
const neutral=[[1,1,1],[1,1,1],[-.62,1,-.38],[1,.68,.21]];
export function sunlight(g){
  const w=g.world, profile=g.state==='play'&&!g.story.scene?pigments[w.def.id]:null;
  const [sun,shade,dir,amber]=profile||neutral;
  g.r.env.ldir=dir;
  // Los focos se eligen por proximidad una vez por fotograma. Desaparecen
  // gradualmente al alejarse del área de juego. El radio viaja en w.
  const pools=w.pools||(w.pools=new Float32Array(16));
  const weights=w.lightWeights||(w.lightWeights=new Float32Array(4));
  pools.fill(0);weights.fill(0);
  if(profile){
    const p=g.player,rays=w.def.rays||[];
    const nearest=[];
    const offer=(x,y,z,r)=>{
      const d=(x-p.x)**2+(z-p.z)**2+(y-p.y)**2;
      if(d>324||nearest.length===5&&nearest[4].d<=d)return;
      const item={x,y,z,r,d};
      let k=nearest.length;
      while(k>0&&nearest[k-1].d>d)k--;
      nearest.splice(k,0,item); if(nearest.length>5)nearest.pop();
    };
    for(const a of w.spores)offer(...a,3.8);
    for(const a of w.lamps||[])offer(...a);
    for(const a of rays)offer(a.x,a.y+.9,a.z,a.r*1.52);
    // El quinto foco marca dónde se cruzan dos luces al caminar. Las que
    // vayan a intercambiarse se atenúan hasta cero antes de cambiar de sitio.
    const edge=nearest[4]?.d??324;
    for(let i=0;i<Math.min(4,nearest.length);i++){
      const {x,y,z,r,d}=nearest[i];
      weights[i]=smooth(0,Math.max(.01,1.3*Math.sqrt(edge)),edge-d);
      pools.set([x,y,z,r*(1+.036*Math.sin(x+z+g.time*2.35))],4*i);
    }
  }
  return {sun,shade,amber,pools,weights,weather:!profile||g.opts.still?0:.5+.3*Math.sin(g.time*.321)+.2*Math.sin(g.time*.137)};
}

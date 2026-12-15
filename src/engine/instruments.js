// Taller de instrumentos. Espectros en fase de seno, normalizados una sola vez
// por contexto. La caja, el ataque de aire o de arco y el vibrato son independientes.
const timbres = {
  vielle: [1,.41,.83,.49,.28,.21,.05,.22,.11,.08,.04,.05,.06,.021],
  lute:  [1,.63,.36,.15,-.04,-.2,-.18,-.12,-.05,.03,.072,.077,.05,.011],
  gut:   [1,.5,.13,-.08,-.13,-.04,.04,.05,.03],
  viol:  [.89,1,.46,.39,.2,.26,.31,.16,.18,.09,.16,.12,.08,.092,.03,.05],
  bow:   [1,.64,.37,.31,.15,.13,.14,.13,.07,.07,.04,.02],
  cane:  [1,.12,.41,.13,.18,.044,.086,.029,.052,.027,.02],
  brass: [1,.72,.44,.3,.2,.13,.089,.059,.046,.032,.02],
  skin:  [1,.21,.068,.024]
};
export const percussion = new Set(['skin','rim','brush']);
export function workshop(c, noise) {
  const waves = {};
  for(const [id,partials] of Object.entries(timbres))
    waves[id]=c.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.of(0,...partials));

  return (id,f,t,d,v,dest)=>{
    if(!f || v<=0) return;
    const gain=(to,amp=1)=>{
      const g=c.createGain();g.gain.value=amp;g.connect(to);return g;
    };
    const osc=(to,hz,wave,detune=0)=>{
      const o=c.createOscillator();o.frequency.value=hz;o.detune.value=detune;
      if(wave)o.setPeriodicWave(wave);
      o.connect(to);o.start(t);return o;
    };
    // Rasgueo, crin, roce de la piel. La muestra es distinta en cada golpe.
    function rub(hz,len,amp,q,attack=.002){
      const s=c.createBufferSource(),bp=c.createBiquadFilter(),g=gain(dest,0);
      s.buffer=noise;s.loop=true;bp.type='bandpass';bp.Q.value=q;bp.frequency.value=hz;
      s.connect(bp);bp.connect(g);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*v,t+attack);
      g.gain.exponentialRampToValueAtTime(.00001,t+len);
      s.start(t,Math.random());s.stop(t+len+.01);
    }
    // Láminas de corteza y piedras sumergidas. Modos inarmónicos con
    // decaimientos distintos, excitados por una baqueta de semilla.
    if(id==='bark'||id==='stone'){
      const wet=id==='stone', modes=wet?[1,2.019,3.17,5.08]:[1,2.71,4.23,6.17];
      const decay=Math.min(wet?3.5:1.04,d*(wet?1.31:.56)+.24);
      modes.forEach((ratio,i)=>{
        const bus=gain(dest,0),end=t+decay/(1+i*(wet?.34:.95));
        const o=osc(bus,f*ratio,null,Math.random()*5-2.5);
        bus.gain.linearRampToValueAtTime(v*[.93,.26,.13,.048][i],t+.004+i*.001);
        bus.gain.exponentialRampToValueAtTime(.00001,end);
        o.stop(end+.02);
      });
      rub(wet?907:1527,.067,wet?.28:.68,1.14);return;
    }
    if(id==='vielle'){
      // La cuerda grave roza la rueda y tarda un instante en afinarse.
      const bus=gain(dest,0),lp=c.createBiquadFilter();lp.connect(bus);lp.Q.value=.49;
      const wheel=osc(lp,f,waves.vielle),mate=osc(gain(lp,.51),f,waves.bow,-6);
      const stop=t+d+.284, onset=Math.min(.155,d*.326);
      wheel.detune.setValueAtTime(-16,t);wheel.detune.linearRampToValueAtTime(2.4,t+onset);
      const wobble=osc(gain(wheel.detune,4),2.79+Math.random()*.37);
      lp.frequency.setValueAtTime(f*1.6,t);lp.frequency.linearRampToValueAtTime(688+f*2.7,t+onset);
      lp.frequency.exponentialRampToValueAtTime(f*2.15+138,t+d);
      bus.gain.linearRampToValueAtTime(v,t+onset);
      bus.gain.linearRampToValueAtTime(v*.71,t+d);
      bus.gain.exponentialRampToValueAtTime(.00001,stop);
      rub(822,Math.min(.5,d+.1),.29,1.76,onset*.43);
      for(const src of [wheel,mate,wobble])src.stop(stop+.02);return;
    }
    if(id==='brush') {rub(4080,.17,1.22,.72,.017);return;}
    if(id==='skin'||id==='rim'){
      const low=id==='skin', len=low?.63:.156;
      // Dos modos inarmónicos del parche y golpe de la mano.
      for(const [r,level,life] of [[1,1,len],[low?1.54:1.72,.39,len*.62],[low?2.46:3.47,.29,len*.32]]){
        const g=gain(dest,0),o=osc(g,f*r,low?waves.skin:null);
        o.frequency.setValueAtTime(f*r*(low?1.45:1.1),t);
        o.frequency.exponentialRampToValueAtTime(f*r,t+(low?.045:.012));
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*level,t+.002);
        g.gain.exponentialRampToValueAtTime(.00001,t+life);
        o.stop(t+life+.01);
      }
      rub(low?1212:1832,low?.128:.093,low?1.32:1.78,1.34);
      return;
    }
    if(!waves[id])return;
    const g=gain(dest,0),amp=g.gain,lp=c.createBiquadFilter(),cut=lp.frequency;
    lp.Q.value=.28;lp.connect(g);
    const o=osc(lp,f,waves[id]);
    amp.setValueAtTime(0,t);
    if(id==='lute'||id==='gut'){
      const lute=id==='lute', ring=lute?Math.min(2.4,.95+d*.72):Math.min(1.43,.57+d*.87);
      // Orden doble con un pequeño desfase. El pulgar apaga antes el bajo.
      if(lute){
        const mate=osc(gain(lp,.46),f,waves.lute,5.6);
        mate.stop(t+ring+.03);
      }
      o.detune.setValueAtTime(8,t);o.detune.exponentialRampToValueAtTime(.2,t+.077);
      cut.setValueAtTime(Math.min(7500,f*(lute?14:9)+721),t);
      cut.exponentialRampToValueAtTime(f*2.7+119,t+.121);
      cut.exponentialRampToValueAtTime(f*1.1,t+ring);
      amp.linearRampToValueAtTime(v,t+.004);
      amp.exponentialRampToValueAtTime(v*.43,t+.146);
      amp.exponentialRampToValueAtTime(v*.121,t+ring*.5);
      amp.exponentialRampToValueAtTime(.00001,t+ring);
      rub(lute?2400:932,.073,.38,1.52);
      o.stop(t+ring+.03);return;
    }
    const ensemble=id==='bow',horn=id==='brass',wind=id==='cane';
    const attack=Math.min(.35*d,ensemble?.32:horn?.103:wind?.058:.112);
    const rel=ensemble?.42:wind?.107:.203, stop=t+d+rel+.025;
    const amount=gain(o.detune,0),vib=osc(amount,4.58+Math.random()*.82);
    amount.gain.setValueAtTime(0,t+Math.min(.113,d*.35));
    amount.gain.linearRampToValueAtTime(horn?3:ensemble?6:wind?5:7,t+Math.min(.493,d));
    o.detune.setValueAtTime(horn?-24:wind?-11:-8,t);
    o.detune.linearRampToValueAtTime(0,t+attack);
    if(ensemble)osc(gain(lp,.64),f,waves.bow,7).stop(stop);
    cut.setValueAtTime(1.32*f,t);
    cut.linearRampToValueAtTime(Math.min(horn?1900:3550,f*(ensemble?3.5:horn?6.2:7)+170),t+attack*1.23);
    cut.exponentialRampToValueAtTime(f*(ensemble?1.89:horn?2.15:3.5)+98,t+d);
    amp.linearRampToValueAtTime(v,t+attack);
    amp.linearRampToValueAtTime(v*(horn?.68:.84),t+d*.53);
    amp.linearRampToValueAtTime(v*(ensemble?.57:.79),t+d);
    amp.linearRampToValueAtTime(0,t+d+rel);
    if(!ensemble)rub(wind?1480:horn?616:1660,Math.min(.42,d+.031),wind?.24:.174,1.1,attack*.47);
    vib.stop(stop);o.stop(stop);
  };
}

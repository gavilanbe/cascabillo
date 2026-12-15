// «Dos golpes en la madera». El re repetido y la quinta abierta son de Cascabillo.
// La hoja contesta la–sol–fa–mi y queda en el aire hasta el último compás de la cima.
import { chart, m2n, score, tr } from './compose.js';
import { parse } from '../engine/audio.js';

const seats = {
  bark:[.174,-.36],stone:[.119,.32],vielle:[.163,-.12],
  viol:[.172,-.19], cane:[.15,.21], brass:[.176,.085], bow:[.071,-.26],
  lute:[.16,.38], gut:[.211,-.048], skin:[.259,.09], rim:[.118,-.41], brush:[.053,.52]
};
const voice=(inst,scale=1)=>({inst,vol:seats[inst][0]*scale,pan:seats[inst][1]});
const sustain=(name,d)=>name+':'+d;
// Cada barra cierra el compás. La última nota sin duración se sostiene hasta la barra.
function line(m,notes){
  return notes.split('|').map(bar=>{
    const a=bar.trim().split(/\s+/);
    if(!a[a.length-1].includes(':')){
      const name=a.pop(), left=m-parse(a.join(' ')).len;
      if(left<=0)throw Error('Compás lleno '+bar);
      a.push(sustain(name,left));
    }
    const s=a.join(' ');
    if(Math.abs(parse(s).len-m)>.0001)throw Error('Compás incompleto '+bar);
    return s;
  }).join(' | ');
}
const up=(pc,lo)=>lo+(pc-lo%12+12)%12;
// Tablatura por corcheas. Guion prolonga la nota y punto deja un hueco.
// Las minúsculas son cuerdas apagadas. Raíz, quinta, tercera y color del acorde.
function tab(bars,patterns,hand) {
  const pat=patterns.split(' ');
  return bars.map(({c,len},i)=>{
    const root=up(c.bass,32), lo=up(c.pcs[0],45);
    const notes=hand==='bass'?[root,root+7,root+12,up(c.pcs[1],root)]:
      [lo,up(c.pcs[2],lo+1),up(c.pcs[1],lo+7),up(c.pcs[3]??c.pcs[0],lo+9)];
    const seq=pat[i%pat.length];
    if(seq.length!==len*2)throw Error('Tablatura '+seq);
    return [...seq.matchAll(/([A-Da-d.])(-*)/g)].map(([,s,tail])=>
      sustain(s==='.'?'-':m2n(notes['ABCD'.indexOf(s.toUpperCase())]),(1+tail.length)/2)
        + (s==='.'?'':s===s.toLowerCase()?'_':s==='A'?'^':'')).join(' ');
  }).join(' | ');
}
const drums={
  skin:{X:'D2',x:'A2',o:'G2'},rim:{X:'A3',x:'D4',o:'G3'},brush:{X:'E4',x:'A3',o:'A3'}
};
function rhythm(name,pattern,n,m){
  const grid=pattern.split(' ');
  return Array.from({length:n},(_,i)=>{
    const bar=grid[i%grid.length];
    if(bar.length!==m*2)throw Error('Ritmo '+bar);
    return [...bar].map(x=>x==='.'?'-:.5':drums[name][x]+':.5'+(x==='X'?'^':x==='o'?'_':'')).join(' ');
  }).join(' | ');
}
// Secciones de ocho compases. El instrumento principal pasa la frase al siguiente
// músico en la vuelta. Los contracantos se dejan al descubierto en el interludio.
function song(bpm,meter,book,parts,noCombat=false,loop=0){
  const voices={};
  const sections=parts.map(([page,solo,mix={},level=1])=>{
    const [chords,melody,answer]=book[page];
    const bars=chart(chords.split(' ').join('|'),meter);
    const out={bars:bars.length};
    function put(name,inst,notes,vol){
      voices[name]=voice(inst);
      out[name]=[notes,vol*level];
    }
    if(solo)put('lead'+solo,solo,tr(line(meter,melody),mix.shift||0),mix.solo||1);
    if(mix.reply)put('reply'+mix.reply,mix.reply,line(meter,answer),mix.voice||.63);
    if(mix.echo)put('echo','viol',tr(line(meter,melody),-12),.47);
    if(mix.low)put('bass','gut',tab(bars,mix.low,'bass'),mix.weight||1);
    if(mix.lute)put('strings'+(mix.pick||''),mix.pick||'lute',tab(bars,mix.lute),mix.pluck||.89);
    if(mix.bow)put('arco','bow',bars.map(({c,len})=>{
      const a=up(c.pcs[1],49),b=up(c.pcs[3]??c.pcs[2],55);
      return sustain(m2n(a)+(a!==b?'+'+m2n(b):''),len)+'~';
    }).join(' | '),mix.bow);
    for(const inst of Object.keys(drums))
      if(mix[inst])put(inst,inst,rhythm(inst,mix[inst],bars.length,meter),mix.drum||.78);
    return out;
  });
  return score({bpm,meter,parts:sections,voices,noCombat,loop});
}
const call=[
  'Dm Dm/C G/B Bbmaj7 Dm/A C Gm Asus4',
  'D4:.5^ D4:.5. -:.5 A4:2~ G4:.5 | F4:1.5 E4:.5 D4:1 -:1 | B3:.5 D4:1 G4:1.5 A4:1 | F4:2.5 -:1 D4:.5 | A4:1.5 G4:.5 F4:1 E4:1 | G4:1.5 E4:.5 C4:1 -:.5 D4:.5 | Bb3:1.5 D4:.5 G4:1 F4:.5 D4:.5 | E4:3 -:1',
  '-:2 F3:1 A3:1 | D4:2 A3 | G3:2 D3 | -:1 D4:1 C4:.5 A3:1.5 | F3:2 A3:2 | E3:1 G3:1 E3:1 G3:1 | D3:2 Bb3 | A3:2.5 -:1.5'
];
const leaf=[
  'Fadd9 C/E Dm Am7 Bbmaj7 Gm6 Asus4 A',
  'A4:1.5 G4:.5 F4 | E4:3.5 -:.5 | D4:.5 E4:.5 F4:1 A4:1.5 F4:.5 | E4:2 C4:1 -:1 | D4:1.5 F4:.5 C5:1 A4 | Bb4:1.5 A4:.5 G4:1 E4 | D4:3 C4:.5 D4:.5 | E4:2.5 -:1.5',
  'C4:2 A3:2 | -:.5 G3:.5 C4:1 G3 | F3:2 D3:2 | A3:2 G3:1 C4:1 | Bb3:2 F3 | G3:2 Bb3:1 A3:1 | A3:2 E3 | C#4:2 A3'
];
const march={low:'A--a--B- A--b--c-',lute:'A-bD-.c- A-bC-bd-',skin:'X.....o. ...x..o.',rim:'...x...o ...X....'};
const six={low:'A--B-. A----b',lute:'A-bD-c A-.B-c A-cB-. A-bC--',skin:'X..... ...x.o',rim:'...x.o ..oX..'};
const walk={low:'A---b--- A-----C-',lute:'A-b-D-c- A--bC--b A-b-..c- .-bC--d-'};
const slow={low:'A------- A----b--',lute:'A---b-D- .-B----c A--b--c- .---D---',pluck:.78};
const ride={low:'A-aA-bC- A-bA-aB-',lute:'A.bD.bC. A.cB.d.b',skin:'X..x..X. X.o...Xx',rim:'.o.X.o.. ...X.o.x',brush:'.o.x.o.x',drum:.88};
const home=[
  'Dm C G/B Dm F C G Asus4',
  'D4:.5 D4:.5. -:.5 A4:1 G4:.5 | E4:1.5 C4:1 -:.5 | B3:.5 D4:.5 E4:.5 G4 | F4:2 D4:1 | -:.5 A3:.5 C4:.5 F4:1 G4:.5 | E4:1 C4:.5 G3:1 -:.5 | B3:.5 D4:1 E4:.5 G4 | E4:2 -:1',
  '-:1.5 F3:.5 A3:1 | G3:2 C4:1 | D4:1 G3 | A3:1.5 F3:1 -:.5 | C4:1.5 A3 | G3:1 -:.5 E3:.5 G3:1 | G3:2 B3 | A3:2 -:1'
];
const ridge=[
  'Gm Dm/F Bb C Am7 Dm G Am',
  'D4:1.5 G4:1 F4:.5 | A4:2 -:1 | F4:1 D4:1 Bb3:1 | C4:.5 D4:.5 E4:1 G4 | C5:1.5 A4:1 G4:.5 | F4:1 E4:.5 D4:1 A3:.5 | B3:1.5 D4:.5 E4 | C4:2 -:.5 A3:.5',
  'Bb3:2 D4:1 | C4:1.5 A3 | D4:1.5 F3 | E3:2 G3:1 | A3:1 G3:1 C4:1 | A3:2 F3 | G3:1 D3:2 | E3:1.5 A3'
];
const rise=[
  'Bb F/A C Gm Dm/F C/E Asus4 Dadd9',
  'F4:1.5 D4:.5 Bb3:1 D4 | C4:2 -:1 A3 | G4:2 E4:1 C4 | Bb3:1 D4:1 G4 | A4:1.5 G4:.5 F4:2 | E4:3 -:1 | A3:.5 A3:.5. -:.5 E4:2.5 | D4',
  'D4:2 F3 | A3:1.5 F3:.5 C3:2 | E3:2 G3 | D3:2 G3 | F3:2 A3 | G3:2 C4 | D4:1 A3:2 E3:1 | F#3:2 D3'
];
const hollow=[
  'Cm Cm/Bb Abmaj7 Fm Eb/G Db Gsus4 G',
  'G3:1.5 Eb3:.5 C3:1 -:1 | Bb2:.5 Bb2:.5 -:1 G3:1 F3 | Eb3:2 G3:1 C4 | Ab3:3 -:1 | G3:1 Bb3:.5 G3:1.5 Eb3 | Db3:2 F3:1 Ab3 | C4:1.5 G3:.5 D3:1 G3 | B3:2 -:2',
  '-:2 G3 | Eb3:2 Bb3 | C4:2 G3 | Ab3:2 C4 | Bb3:2 Eb3 | F3:1 Ab3:1 Db4 | G3:2 C4 | G3'
];
const shadow=[
  'Em Cmaj7 Am Bm C Am/C B7 Em',
  'E4:.5 E4:.5. -:.5 B4:1.5 A4 | G4:1.5 E4:.5 B3:1 -:1 | C4:1 E4:1 A4:1 G4 | F#4:2 D4 | C4:.5 E4:1.5 G4:1 E4 | A3:2 C4:1 E4 | D#4:1.5 B3:.5 A3:1 F#3 | E3:3 -:1',
  'G3:1.5 B3:.5 E3 | C4:2 G3 | A3:2 C4 | D4:1 F#3:1 B3 | G3:2 C4 | E3:2 A3 | B3:2 F#3 | B3:1 E3'
];
const dash=[
  'Dm F C G/B Bb Gm A7 Dm',
  'A3:.5 D4:.5 F4:.5 A4:1 G4:.5 F4 | C4:1.5 A3:.5 C4:1 F4 | G4:1 E4:.5 C4:1 G3:.5 C4 | D4:2 B3:1 -:.5 A3:.5 | D4:.5 D4:.5. -:.5 F4:1.5 Bb4 | G4:1.5 F4:.5 D4:1 Bb3 | C#4:1 A3:.5 E4:1 G4:.5 E4 | D4:2 -:1 A3:.5 C4:.5',
  'D3:1.5 F3:.5 A3 | A3:2 F3 | E3:1 G3:1 C4 | G3:1 D3:1 G3 | Bb3:1 F3:1 D3 | G3:2 D3 | E3:1.5 A3:.5 C#4 | F3:2 A3'
];
const hunt=[
  'Dm Eb/D Dm A7/C# Bb Eb Gm A7',
  'D4:.5^ D4:.5. -:.5 A4:.5^ -:.5 G4:.5 F4 | Eb4:1.5 Bb3:.5 G3:1 -:.5 Eb4:.5 | D4:1 F4:.5 A4:1.5 D5 | C#5:1.5 A4:.5 G4:1 E4 | F4:.5 F4:.5. -:.5 D4:1.5 Bb3 | G3:1.5 Bb3:.5 Eb4:1 G4 | A4:.5 G4:1 D4:.5 Bb3:1 D4 | C#4:1.5 A3:.5 -:1 E4:.5 C#4:.5',
  'D3:1.5 A3:.5 F3:1 A3 | G3:2 Bb3 | D3:.5 D3:.5 -:.5 F3:1.5 A3 | E3:2 C#4 | D3:1.5 F3:.5 Bb3 | Eb3:2 G3 | G3:1.5 Bb3:.5 D4 | E3:1 G3:1 A3'
];
// Canción de trabajo de Antón, saludo en tres del Ciervo y la cuenta
// de la madre en siete. El último pulso del nido se queda sin respuesta.
const mother=[
  'Dm Eb/D Dm A7 Bb Gm Eb A7',
  'D3:.5 D3:.5. -:2 A3:2 Eb3 | Eb3:1.5 D3:.5 -:1 Bb2:2 A2 | D3:2 -:1 C3:1 F3:1 E3 | C#3:3 -:2 A2 | Bb2:1 Bb2:.5. -:1.5 F3:2 D3 | G3:2 D3:1 Bb2:2 G2 | Eb3:.5 Eb3:.5 -:1 D3:1 G3:2 Bb3 | A3:2 E3:1 C#3:1 -:3',
  'A3:3 F3:2 E3 | Bb3:2 A3:1 G3 | F4:2 E4:1 D4:2 A3 | Bb3:2 A3:2 G3 | F3:3 A3:2 Bb3 | G3:1 D4:2 C4:2 Bb3 | G3:2 Bb3:1 Eb4 | E4:1 D4:2 C#4:1 -:3'
];
const counting={low:'A--a--B--a--b- A-----b-a-b---',skin:'X..x..X.o.X... X....oX...X.o.',rim:'...o.....x...o ......x....o..'};
const firstLight=[
  'Dm Dsus2 Bbmaj7 Gm Dm/A Cadd9 Gm Dsus2',
  'D4:.5 D4:.5. -:2 | A3:2 -:1 | -:1 F4:.5 E4 | D4:2 -:1 | A3:1.5 C4:.5 D4 | E4:2 -:1 | G3:1 Bb3:.5 A3 | D4:1 -:2',
  'D3 | -:1 E3 | Bb2:1 F3 | G2 | A2:1 F3 | G3 | G2:1 D3 | A2'
];
export const SONGS={
  tema:song(93,4,[call,leaf],[
    [0,'vielle',{low:'A-----b- A-------',lute:'A-..b-D- .---B-C-',pick:'bark',bow:.7,shift:-12}],[1,'cane',{...walk,reply:'viol',bow:.69}],
    [0,'brass',{...march,bow:1,reply:'viol',brush:'.o.x.o.x',drum:1}],
    [1,'viol',{...slow,reply:'cane',bow:1},.85],
    [0,null,{...walk,reply:'brass',voice:.91,rim:'xX...... ........'}]
  ],true),
  cuento:song(74,4,[leaf,call],[
    [0,'bark',{reply:'vielle',voice:.72,solo:.93}],
    [1,'cane',{...slow,bow:.77}],[0,null,{...slow,reply:'viol',voice:.98}]
  ],true),
  final:song(69,4,[call,leaf,rise],[
    [0,'vielle',{shift:-12,solo:.81,lute:'A------- .---B---',pick:'bark',pluck:.55}],
    [1,'viol',{...slow,bow:.91}],[0,'cane',{...walk,bow:.84,reply:'viol'}],
    [2,'brass',{...march,reply:'viol',bow:1,drum:.55}],
    [2,'lute',{reply:'cane',bow:.87,low:'A-------',solo:1.22}]
  ],true),
  claro:song(79,3,[home,ridge,firstLight],[
    [2,'bark',{solo:1.15,reply:'lute',voice:.97,low:'A----- .-----',weight:.65}],
    [2,null,{lute:'A----- .--b-- A-c--- .-----',reply:'bow',voice:.86}],
    [0,'lute',{low:'A----- .--b--',brush:'...o.. ......',drum:.55}],[1,'viol',{...six,bow:.73,reply:'cane',drum:.56}],
    [0,null,{lute:'A-cB-d A-D.-b',reply:'viol',voice:.9,bow:.81}],
    [0,'brass',{...six,solo:.82,reply:'viol',bow:.7}],
    [1,'lute',{low:'A-----',reply:'cane',solo:1.25,bow:.73}]
  ]),
  // El agua adelanta la entrada de la siguiente frase medio pulso.
  arroyo:song(107,4,[[
    'Am7 Em/G Fadd9 C/E D G Em7 Asus4',
    '-:.5 E4:.5 A4:1.5 B4:.5 G4 | E4:1.5 D4:.5 B3:1 -:.5 C4:.5 | A3:1 C4:.5 F4:1 G4:.5 A4 | G4:2 E4:1 -:.5 D4:.5 | F#4:1.5 A4:.5 D5:1 C5 | B4:1 G4:1 D4:1.5 A3:.5 | B3:.5 E4:1.5 G4:1 B4 | A4:2.5 -:1.5',
    'C4:2 G3 | B3:1 G3:2 E3 | F3:2 C4 | E3:2 G3 | A3:2 D4 | G3:2 B3 | E3:2 G3 | D4:2 E4'
  ],[
    'Dm Am/C G/B Fmaj7 Dm C E7 Am',
    'A4:1 G4:.5 F4:1.5 D4 | E4:3 -:1 | D4:.5 D4:.5. -:1 G4:1.5 E4:.5 | A4:1 G4:1 E4 | F4:1 A4:.5 C5:1.5 D5 | G4:2 E4 | B3:1 D4:1 G#3:1.5 E3:.5 | A3:3 -:1',
    'F3:2 A3 | C4:2 A3 | B3:2 G3 | A3:1 C4:2 G3 | D4:2 A3 | C4:1 G3:1 C4 | D4:2 B3 | E3:2 A3'
  ]],[
    [0,'stone',{solo:.91,low:'A-----c-',reply:'lute',voice:.82}],
    [0,'viol',{...walk,lute:'A-bCd-b. A-..b-Dc',brush:'.o.x.o.x',reply:'cane'}],
    [1,'cane',{...march,bow:.72,drum:.57}],[1,null,{...walk,reply:'viol',voice:.94,bow:.8}]
  ]),
  hondonada:song(123,3,[[
    'Em D C Bm Am Em/G D B7',
    'B3:.5 B3:.5. -:.5 E4:.5 G4 | F#4:1 D4:.5 A3:1 -:.5 | E4:.5 G4:1 C5:1 B4:.5 | F#4:2 -:1 | A4:1 E4:.5 C4:.5 E4:1 | B3:1.5 G3:1 E3:.5 | A3:.5 D4:.5 F#4:.5 A4 | B4:1.5 F#4:.5 D#4',
    'G3:1.5 B3 | D4:1 A3 | G3:1 C4 | D4:1.5 B3 | E3:2 A3 | B3:1 G3 | F#3:1 A3 | B3'
  ],[
    'Cmaj7 D Em G C Am Bsus4 B',
    'G4:1.5 E4:.5 B3:1 | D4:2 -:.5 F#4:.5 | E4:1 G4:.5 B4:1 A4:.5 | G4:1 D4:.5 B3 | E4:.5 D4:1 C4:1 G3:.5 | A3:1 E4:1 C4:1 | B3:1.5 F#3:1 B3:.5 | D#4:2 -:1',
    'E3:1.5 G3 | F#3:1 A3 | B3:2 E3:1 | D3:2 B3 | C4:1 G3 | E3:1 A3 | F#3:1.5 B3 | F#3'
  ]],[
    [0,'vielle',{...six,lute:'A.cB.d A.cB-b',pick:'bark',shift:-12,drum:.89}],
    [1,'brass',{...six,bow:.91,reply:'cane'}],[0,null,{...six,reply:'viol',voice:1}],
    [1,'cane',{...six,bow:.81,reply:'viol',brush:'.o.x.o'}],[0,'lute',{solo:1.1,bow:1,low:'A--B--'}]
  ]),
  helechal:song(77,4,[[
    'Gmadd9 F/A Cm Bbmaj7 Gm Ebmaj7 F Dsus4',
    'D4:2.5 C4:.5 Bb3 | A3:2 -:1 F3 | G3:.5 G3:.5. -:1 Eb4:1 D4 | A3:2 Bb3 | -:1 D4:1 F4:1 G4 | Bb4:1.5 A4:.5 G4:1 D4 | C4:1.5 F4:.5 C4:1 A3 | G3:3 -:1',
    '-:2 D3 | F3:1 C4:1 F3 | Eb3:2 G3 | D4:2 F3 | G3:3 Bb3 | Eb3:2 Bb3 | A3:2 F3 | D3'
  ],[
    'Cm7 Dm Eb F Gm/D Cm6 D7 Gm',
    'Eb4:1 G4:1 D4:1 C4 | A3:3 -:1 | Bb3:.5 Bb3:1.5 Eb4:1 G4 | A4:2 F4 | G4:1.5 D4:.5 Bb3 | C4:1 G3:1 A3 | F#3:1 A3:1 C4:1 A3 | G3:2 -:2',
    'G3:2 Bb3 | F3:3 D3 | G3:2 Bb3 | C4:2 A3 | D4:2 G3 | Eb3:3 G3 | D3:2 A3 | D3:2 G3'
  ]],[
    [0,'lute',{bow:.71,reply:'stone',voice:.56}],[1,'viol',{...slow,reply:'cane',bow:.82,rim:'..o.o... ........',drum:.51}],
    [0,null,{...slow,reply:'viol',voice:.89}],[1,'lute',{solo:1.19,bow:1,reply:'cane',voice:.76}]
  ]),
  charca:song(82,3,[[
    'Am Am/G D/F# Fmaj7 Em Am/C D E7',
    'A3:.5 A3:.5. -:.5 E4:1 C4:.5 | G3:2 -:1 | A3:.5 D4:1 F#4:1 E4:.5 | C4:1.5 A3:1 -:.5 | G3:.5 B3:.5 E4:.5 G4 | E4:1 C4:1 A3 | F#3:1.5 A3:.5 D4 | B3:2 -:1',
    '-:1.5 A4 | E4:1 C4 | D4:1.5 A3 | A3:1 E4 | -:1 B3:1 G3 | C4:2 E4 | D4:1 A4 | G#4:1 E4'
  ],[
    'Dm7 Am Bb F G Dm E7 Am',
    'F4:1 E4:.5 D4:1 A3:.5 | C4:2 -:1 | Bb3:.5 D4:.5 F4:.5 Bb4 | A4:1 G4:.5 F4 | B3:1.5 D4:.5 G4 | F4:1 E4:.5 D4 | G#3:1 B3:.5 D4:1 E4:.5 | A3:2.5 -:.5',
    'A3:1.5 C4 | E3:1 A3 | D3:1 F3 | A3:2 F3 | D3:1 G3 | A3:2 F3 | E3:2 G#3 | A3'
  ]],[
    [0,'bark',{low:'A--.b. A---.b',lute:'.-bC-. .-dB-b',pick:'stone',pluck:.66}],
    [1,'cane',{...six,bow:.7,drum:.47}],[0,null,{...six,reply:'cane',voice:.84,drum:.43}],
    [1,'lute',{solo:1.4,reply:'viol',bow:.89,low:'A--b--'}]
  ]),
  madriguera:song(71,4,[hollow,shadow],[
    [0,'vielle',{shift:-12,low:'A-----b-',skin:'X......o ....o...',drum:.72}],
    [1,null,{low:'A---a--b',bow:.98,reply:'brass',voice:.89,rim:'o...x... .......o'}],
    [1,'cane',{...slow,bow:.73,reply:'viol'}],[0,'lute',{solo:1.34,bow:1,reply:'viol'}]
  ]),
  tocon:song(87,5,[[
    'Dm Eb/D Dm Cm/D Bb Gm Eb A',
    'D3:.5 D3:.5. -:1 A3:2 Eb4 | D4:2 Bb3:1 G3:1 -:1 | F3:1 A3:1 D4:1.5 E4:.5 F4 | Eb4:2 C4:2 -:1 | Bb3:2 F3:1 D4 | G3:2.5 A3:.5 Bb3:1 D4 | Eb4:1 D4:1 Bb3:2 G3 | A3:3 -:2',
    'A3:3 F3 | G3:2 Eb3 | D3:3 A3 | G3:2 Eb3 | F3:3 Bb3 | D3:3 G3 | G3:2 Eb3 | E3:2 C#4'
  ],[
    'Gm F/A Bb Eb Cm Gm/D Asus4 A7',
    'D4:2 A3:1 Bb3 | C4:1 F4:1 E4:1 C4 | D4:2 Bb3:1 F3 | G3:3 -:2 | C4:.5 C4:.5. -:1 Eb4:2 D4 | Bb3:1 G3:2 D4 | A3:1 E4:1 D4 | C#4:2.5 A3:.5 -:2',
    'G3:3 D3 | A3:3 C4 | F3:3 D3 | Eb3:2 G3 | G3:2 Eb3 | D3:3 Bb3 | E3:2 A3 | G3:3 E3'
  ]],[
    [0,'vielle',{low:'A--a--B---',bow:.87,skin:'X.....o.x. ...o..X...',rim:'...x.....o'}],
    [1,'viol',{low:'A-----b---',reply:'brass',lute:'A--b--C-d- .--c--B---',bow:.75}],
    [0,null,{low:'A--B--a-b-',rim:'oo....x... ..........',reply:'viol',voice:.86}],
    [1,'cane',{bow:.85,reply:'viol',skin:'X.....o... ...x..o.o.'}]
  ]),
  ramas:song(105,3,[ridge,[
    'Fmaj7 C/E Bb F/A G C Dm Am7',
    'C5:1.5 A4:1 G4:.5 | E4:1 G4:.5 C4 | D4:1 F4:.5 C5:1 Bb4:.5 | A4:2 -:1 | G4:.5 B4:1 A4:.5 G4 | E4:1 C4:.5 G3 | D4:1.5 A3:.5 F4 | E4:2 -:1',
    'A3:1 C4 | G3:1 C4 | F3:2 Bb3 | C4:1 A3 | D4:1.5 B3 | G3:1.5 C4 | F3:2 D3 | A3:1 G3'
  ]],[
    [1,'stone',{solo:.78,reply:'lute',voice:.61}],
    [0,'viol',{...six,brush:'..o..x',drum:.44}],[1,'cane',{...six,reply:'viol',bow:.71,drum:.59}],
    [0,null,{lute:'A-bD-c A-C-b-',reply:'brass',voice:.87,bow:.85}]
  ]),
  musgal:song(68,4,[[
    'Em7 Bm/D Cmaj7 Am7 G/B D/F# Am Bsus4',
    'G4:1.5 F#4:.5 E4 | D4:3 -:1 | E4:.5 E4:.5. -:1 B4:1 G4 | E4:1 D4:1 C4 | B3:2 D4:1 A4 | F#4:3 -:1 | E4:2 C4:1 A3 | B3:3 -:1',
    'B3:2 G3 | F#3:2 B3 | G3:2 E3 | C4:2 G3 | D3:2 G3 | A3:2 D4 | A3:1 E3:1 C4 | F#3'
  ],shadow],[
    [0,null,{low:'A------- .-------',reply:'stone',voice:.71,bow:.43}],
    [0,'viol',{...walk,bow:.65}],[1,'cane',{...slow,bow:.7,reply:'viol'}],
    [0,'lute',{solo:1.29,bow:1,reply:'viol',voice:.79}]
  ]),
  raices:song(94,4,[shadow,hollow],[
    [0,'vielle',{shift:-12,low:'A-------',bow:.71}],[1,'viol',{...walk,bow:1,reply:'brass'}],
    [0,null,{...march,reply:'cane',voice:.89}],[1,'cane',{...march,reply:'viol',bow:.7}]
  ]),
  reto:song(139,4,[dash,call],[
    [0,'viol',{...ride,bow:.73}],[1,'brass',{...march,reply:'viol',brush:'.x.x.o.x'}],
    [0,'cane',{...ride,reply:'brass',bow:.72}],[1,'viol',{...ride,reply:'cane',bow:.79}]
  ],true),
  ciervo:song(117,3,[ridge,firstLight,home],[
    [1,'lute',{solo:1.3,low:'A--b-- A-----',reply:'bow',voice:.86,skin:'X..x.. X.....',rim:'...o.x ....o.'}],
    [0,'brass',{...six,reply:'vielle',drum:1,shift:-12}],
    [2,'viol',{...six,reply:'brass',drum:.91,bow:.87}],
    [1,null,{...six,reply:'vielle',voice:1.14}]
  ],true),
  jefa:song(153,7,[mother],[
    [0,'vielle',{...counting,drum:1.09,reply:'viol',voice:.57,solo:.83}],
    [0,'brass',{...counting,bow:.94,reply:'viol',drum:1.07}],
    [0,null,{reply:'vielle',voice:.92,low:'A-----B-------',rim:'X..o......x...'}],
    [0,'vielle',{...counting,reply:'brass',voice:.72,drum:1.19,bow:.82}],
    [0,null,{low:'A-------------',reply:'bark',voice:.78}]
  ],true),
  anton:song(126,4,[hunt,dash,leaf],[
    [0,'vielle',{...ride,pick:'bark',shift:-12,drum:1.19}],
    [1,'viol',{...ride,reply:'brass',bow:.97}],
    [2,'brass',{...march,bow:1,reply:'viol',brush:'.o.x.o.x',echo:true}],
    [0,null,{...ride,reply:'viol',voice:1,bow:1}],
    [0,'viol',{...ride,reply:'brass',bow:.82,drum:1.12}]
  ],true)
};

// Señales escritas al tiempo del gesto. Se deja espacio al sonido del objeto.
function cue(bpm,beats,parts,duck=.105){
  return {bpm,duck,tracks:Object.entries(parts).map(([id,s])=>({
    ...voice(id,id==='lute'?1.26:1), notes:line(beats,s)
  }))};
}
export const JINGLES={
  item:cue(112,4,{
    rim:'D4:.33 A3:.67 -',gut:'D2:1 C3:1 D3',lute:'D3+A3:.5 D4:.5 G3+E4:1 F3+A3+D4',viol:'-:.5 A3:.5 C4:1 D4'
  }),
  key:cue(125,3,{
    rim:'A3:.25 D4:.25 -:.5 D4:.25 -',gut:'A2:1 D3',lute:'A3:.5 E4:.5 D4+A4',cane:'-:1 D4'
  }),
  amber:cue(98,5,{
    skin:'D2:.5 A2:.5 -:.5 D2',bow:'A3+D4:1.5 Bb3+F4:1.5 A3+D4',brass:'D3:.5 D3:.5 -:.5 F3:1.5 A3',
    viol:'-:1 A4:.5 G4:.5 F4:1 E4',lute:'D3+A3:1.5 Bb3+D4:1.5 D3+A3+E4'
  }),
  heart:cue(102,4,{
    skin:'D2:.375 A2:1.125 D2:.375 A2:.625 -',rim:'G3:.375 D4:.125 -:1 G3:.375 D4:.125 -',bow:'F3+C4:1.5 G3+D4:1.5 A3+D4',
    viol:'-:.5 A3:1 D4:1.5 E4',lute:'D3+A3:1.5 G3+B3:1.5 D3+A3+E4'
  }),
  secret:cue(94,2,{bark:'D3:.33 D3:.33 -',stone:'-:.75 A3'},.36),
  small:cue(118,1,{bark:'A3:.25 D4'},.65),
  talisman:cue(114,4,{
    gut:'G2:1 A2:1 D3',skin:'-:2 D2',lute:'G3+D4:.5 Bb3:.5 A3+E4:.5 C#4:.5 D3+A3+D4',cane:'D4:1 E4:1 F4'
  }),
  boss:cue(105,4,{
    skin:'D2:.5 A2:.5 -:.5 D2:1.5 A2:.5 D2',rim:'-:1 A3:.25 D4:.25 A3:1.5 A3',
    gut:'D2:1.5 Eb2:1.5 D2',brass:'D3:.5 D3:.5. -:.5 Eb3+A3:1.5 D3+A3',bow:'D3+A3:1.5 Eb3+Bb3:1.5 A3+Eb4'
  }),
  win:cue(88,5,{skin:'D2:.5 -',bark:'-:.5 D3:.5 D3:.5 -',vielle:'A2:1.5 C3:1 D3',lute:'-:2.5 A3+D4+E4'}),
  down:cue(69,3,{gut:'D2:2 A1',viol:'A3:1 F3:.5 E3',bow:'D3+A3:1.5 C3+G3',skin:'D2'}),
  race:cue(120,4,{
    rim:'D4:1 D4:1 D4:1 A3',skin:'A2:1 A2:1 A2:1 D2',brass:'-:3 D3+A3'
  }),
  raceWin:cue(145,4,{
    skin:'D2:.5 A2:1 A2:.5 D2',viol:'D4:.5 D4:.5 F4:.5 E4:.5 A4',brass:'A3:1 G3:1 D3+A3',lute:'-:1 C4+G4:1 D4+A4'
  }),
  jayCall:cue(135,3,{cane:'E4:.25 B4:.5 -:.5 E4:.25 A4',viol:'-:.75 B3:.75 A3'},.55),
  sister:cue(83,3,{lute:'A3:1.5 E4',viol:'-:.5 A3:1 G3:.5 E3'},.36),
  leaf:cue(108,4,{lute:'A4:.5 G4:.5 F4:1 E4',bow:'D3+A3:2 A3+E4'},.28),
  leafSays:cue(109,2,{cane:'A3:.5 G3:.5 E3'},.48),
  // Cada ensayo dura dos segundos. El golpe llega al desenrollarse, la caña
  // toma aire, el laúd vuelve por donde ha venido la sámara.
  ball:cue(120,3.5,{skin:'-:.5 D2:.75 A2:.5 A2:.25 D2',rim:'-:1 A3:.5 D4:.25 A3:.25 -'},.55),
  gust:cue(120,3.5,{brush:'-:.5 A3:.75 A3:.5 A3:.25 -',brass:'-:2 D3+A3'},.55),
  glide:cue(120,3.5,{bow:'-:1 A3+E4',cane:'-:1 A3:1 E4'},.55),
  samara:cue(120,3.5,{lute:'-:.5 D4:.5 A4:1.25 A4:.5 D4'},.55)
};

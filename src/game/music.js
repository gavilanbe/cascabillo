export { SONGS, JINGLES } from './score.js';

// Efectos: cada uno es una pequeña receta de tonos y ruido.
export function makeSfx(a) {
  const t = (o) => a.tone(o), n = (o) => a.noise(o);
  const chime = (f) => () => { for (const [m, v] of [[1, 0.18], [2, 0.07], [3, 0.035]]) t({ f: f * m, d: 1.15, vol: v }); };
  return {
    chitin:()=>{t({f:358,f2:126,d:.114,type:'triangle',vol:.229});n({f:2350,f2:635,d:.118,q:4,vol:.24});t({f:730,d:.06,vol:.101,at:.041});},
    webCut:()=>{for(const f of [517,723,1135])t({f,f2:f*.32,d:.18,vol:.061,type:'triangle'});n({f:5210,f2:902,d:.12,vol:.17});},
    burr:()=>{n({f:1140,f2:274,d:.157,q:.88,vol:.367});t({f:129,f2:68,d:.17,vol:.217});},
    splitWood:()=>{for(const at of [0,.038,.071])n({f:1900-at*12000,f2:481,d:.096,q:1.14,vol:.242,at});t({f:192,f2:88,d:.161,vol:.23,type:'triangle'});},
    slash: () => { n({ d: 0.16, f: 5200, f2: 900, q: 0.8, vol: 0.34 }); t({ f: 900, f2: 300, d: 0.1, type: 'triangle', vol: 0.06 }); },
    spin: () => { n({ d: 0.38, f: 900, f2: 5600, q: 0.7, vol: 0.36 }); n({ d: 0.3, f: 5000, f2: 800, q: 1, vol: 0.2, at: 0.16 }); },
    hit: () => { n({ d: 0.09, f: 1600, q: 0.6, vol: 0.5 }); t({ f: 240, f2: 90, d: 0.12, type: 'triangle', vol: 0.11 }); },
    bosshit: () => { n({ d: 0.14, f: 900, q: 0.5, vol: 0.6 }); t({ f: 160, f2: 50, d: 0.25, type: 'sawtooth', vol: 0.2 }); t({ f: 880, f2: 660, d: 0.2, type: 'triangle', vol: 0.12 }); },
    clink: () => { t({ f: 2400, f2: 2000, d: 0.09, type: 'square', vol: 0.09 }); t({ f: 3300, d: 0.14, vol: 0.08 }); },
    cut: () => { n({ d: 0.12, f: 3800, f2: 1500, q: 1.4, vol: 0.3 }); },
    rustle: () => { n({ d: 0.1, f: 4500, q: 2, vol: 0.07 }); },
    poof: () => { n({ d: 0.3, f: 700, f2: 180, q: 0.5, vol: 0.4 }); t({ f: 300, f2: 700, d: 0.16, type: 'triangle', vol: 0.1 }); },
    hurt: () => { t({ f: 520, f2: 180, d: 0.26, type: 'triangle', vol: 0.11 }); n({ d: 0.12, f: 1000, q: 0.6, vol: 0.3 }); },
    block: () => { t({ f: 190, f2: 120, d: 0.14, type: 'triangle', vol: 0.4 }); t({ f: 1500, f2: 1100, d: 0.07, type: 'square', vol: 0.07 }); n({ d: 0.06, f: 2600, q: 1, vol: 0.2 }); },
    guard: () => { t({ f: 300, f2: 220, d: 0.07, type: 'triangle', vol: 0.14 }); },
    roll: () => { n({ d: 0.3, f: 500, f2: 1400, q: 0.9, vol: 0.2 }); },
    hop: () => { t({ f: 300, f2: 620, d: 0.12, type: 'triangle', vol: 0.12 }); },
    land: () => { t({ f: 150, f2: 70, d: 0.12, vol: 0.28 }); n({ d: 0.08, f: 500, q: 0.6, vol: 0.14 }); },
    stepStone:()=>{
      t({f:246,f2:132,d:.043,vol:.059,type:'triangle'});
      n({d:.064,f:2489,f2:1274,q:1.04,vol:.061});
      n({at:.041,d:.049,f:1630,f2:2576,q:1.7,vol:.031});
    },
    stepTrail:()=>{
      n({d:.074,f:770,f2:329,q:.57,vol:.095});
      n({at:.024,d:.073,f:1920,f2:730,q:.72,vol:.046});
    },
    stepGrass:()=>{
      n({d:.053,f:671,f2:317,q:.61,vol:.071});
      n({at:.016,d:.086,f:2958,f2:1219,q:.84,vol:.043});
    },
    stepMoss:()=>n({d:.087,f:633,f2:340,q:.84,vol:.06}),
    stepCave:()=>{t({f:312,f2:145,d:.063,type:'triangle',vol:.051});n({f:1950,d:.074,q:1.7,vol:.048});},
    squelch:()=>{n({f:552,f2:1460,d:.075,vol:.082});t({f:382,f2:683,d:.045,vol:.039});},
    stepWood: () => { t({ f: 190 + Math.random() * 60, f2: 120, d: 0.04, type: 'triangle', vol: 0.07 }); },
    parry: () => { t({ f: 1250, f2: 2500, d: 0.1, type: 'triangle', vol: 0.26 }); t({ f: 1880, d: 0.34, type: 'sine', vol: 0.16, at: 0.05 }); n({ d: 0.07, f: 3200, q: 1.2, vol: 0.2 }); },
    crit: () => { t({ f: 900, f2: 1700, d: 0.09, type: 'square', vol: 0.08 }); t({ f: 2200, d: 0.16, type: 'triangle', vol: 0.1, at: 0.04 }); },
    gust: () => { n({ d: 0.6, f: 500, f2: 2600, q: 0.5, vol: 0.36 }); n({ d: 0.4, f: 2400, f2: 700, q: 0.6, vol: 0.2, at: 0.15 }); },
    bonk: () => { t({ f: 240, f2: 90, d: 0.16, type: 'triangle', vol: 0.4 }); t({ f: 900, f2: 500, d: 0.05, type: 'square', vol: 0.06 }); n({ d: 0.07, f: 900, q: 0.7, vol: 0.22 }); },
    crack: () => { n({ d: 0.12, f: 1600, f2: 500, q: 0.8, vol: 0.34 }); t({ f: 420, f2: 160, d: 0.1, type: 'square', vol: 0.1 }); },
    push:()=>{
      n({d:.33,f:580,f2:186,q:.82,vol:.201});
      for(const [at,f] of [[0,392],[.124,281],[.208,353],[.31,236]]){
        t({at,f,f2:f*.52,d:.066,vol:.105,type:'triangle'});
        n({at,d:.069,f:4*f,f2:448,q:1.55,vol:.119});
      }
    },
    coneLand:()=>{
      t({f:172,f2:61,d:.181,vol:.32,type:'triangle'});
      n({d:.146,f:748,f2:147,q:1.26,vol:.27});
      t({at:.084,f:230,f2:121,d:.076,vol:.128});
    },
    coneSeat:()=>{
      n({at:.056,f:2450,f2:366,d:.099,vol:.19});
      for(const [at,f] of [[.078,392],[.146,587.33],[.153,1174.66]])
        t({at,f,d:.71,vol:f>900?.04:.132});
    },
    click: () => { t({ f: 520, f2: 380, d: 0.06, type: 'square', vol: 0.1 }); t({ f: 260, d: 0.1, type: 'triangle', vol: 0.18, at: 0.03 }); },
    airCatch:()=>{
      n({d:.39,f:285,f2:1724,q:.61,vol:.285,attack:.064});
      n({d:.825,f:1240,f2:513,q:.79,vol:.184,attack:.193,at:.083});
      t({f:137,f2:288,d:.285,vol:.069,attack:.047});
    },
    airRise:()=>{
      n({d:1.32,f:432,f2:881,q:.66,vol:.193,attack:.345});
      n({d:.85,f:1670,f2:1180,q:2.1,vol:.046,attack:.23,at:.28});
    },
    airBreak:()=>{
      n({f:1386,f2:442,d:.62,attack:.131,q:.77,vol:.209});
      for(let j=0;j<3;j++)n({f:3644-j*365,f2:1938,d:.17,at:j*.064,q:1.5,vol:.099});
    },
    bellows:()=>{
      n({f:234,f2:102,d:.32,q:.91,vol:.39});
      t({f:133,f2:76,d:.21,vol:.119});
      n({f:470,f2:1814,at:.076,attack:.24,d:.93,q:.68,vol:.31});
    },
    whirr: () => { n({ d: 0.5, f: 900, f2: 2200, q: 2, vol: 0.14 }); },
    chirp: () => { const f = 2400 + Math.random() * 1400; t({ f, f2: f * 1.25, d: 0.06, vol: 0.035 }); t({ f: f * 1.1, f2: f * 0.9, d: 0.07, vol: 0.03, at: 0.09 }); if (Math.random() < 0.5) t({ f: f * 1.2, f2: f, d: 0.05, vol: 0.025, at: 0.19 }); },
    croak: () => { t({ f: 130, f2: 170, d: 0.1, type: 'sawtooth', vol: 0.035 }); t({ f: 150, f2: 190, d: 0.12, type: 'sawtooth', vol: 0.03, at: 0.14 }); },
    creak: () => { t({ f: 90 + Math.random() * 30, f2: 70, d: 0.5, type: 'sawtooth', vol: 0.025 }); },
    // Agua de corriente, orilla en calma y savia. Las patadas usan
    // el mismo pulso que el movimiento de las piernas.
    cascade:()=>{
      n({d:1.55,attack:.51,f:378,f2:626,q:.58,vol:.119});
      n({d:1.43,attack:.42,f:2220,f2:1441,q:.46,vol:.076});
    },
    lapping:()=>{
      n({d:1.28,attack:.38,f:466,f2:837,q:1.44,vol:.033});
      n({at:.19,d:.76,attack:.13,f:1213,f2:472,q:1.72,vol:.022});
    },
    brook:()=>{
      n({d:1.36,f:840,f2:1495,q:.79,vol:.061,attack:.43});
      n({at:.35,d:.59,f:2183,f2:1380,q:.76,vol:.024,attack:.16});
    },
    caveDrop:()=>{
      for(const [at,v] of [[0,.047],[.156,.016],[.31,.007]])t({f:793,f2:1546,d:.102,vol:v,at});
    },
    paddle:()=>{
      const f=756+Math.random()*496;
      n({d:.264,f,f2:403,q:1.14,vol:.077,attack:.024});
      n({at:.068,d:.196,f:f*2.7,f2:1299,q:1.24,vol:.059});
      t({f:276,f2:485,d:.093,vol:.028});
    },
    seep:()=>{
      n({attack:.34,f:235,f2:142,d:1.3,q:1.4,vol:.062});
      t({at:.283,f:116,f2:255,attack:.012,d:.122,vol:.047});
    },
    syrupStroke:()=>{
      n({f:474,f2:216,q:1.2,d:.282,vol:.086});
      t({at:.122,f:135,f2:84,d:.161,vol:.064});
    },
    syrup:()=>{
      n({f:411,f2:152,q:.85,d:.629,vol:.241});
      for(let j=0;j<4;j++)t({f:143+j*29,f2:293+j*56,at:.096*j,d:.143,vol:.092});
    },
    deepSplash:()=>{
      t({f:141,f2:58,d:.243,vol:.16});
      n({d:.322,f:664,f2:175,q:.55,vol:.39});
      n({d:.646,f:2917,f2:694,q:.78,vol:.31,attack:.081});
      for(const at of [.19,.276,.29,.45,.587])n({f:955+at*2701,f2:789,q:2.86,vol:.139,d:.084,at});
    },
    step: () => { n({ d: 0.04, f: 1300 + Math.random() * 500, q: 1.2, vol: 0.05 }); },
    splash: () => { n({ d: 0.4, f: 1800, f2: 500, q: 0.5, vol: 0.34 }); t({ f: 500, f2: 150, d: 0.2, vol: 0.1 }); },
    // Cristal, cáscara, hojas, pestillo y madera hueca.
    cluster:()=>{for(const [i,f] of [440,659,879].entries())t({at:i*.043,f,f2:f*1.007,d:.154,vol:.086});},
    pine:()=>{for(const [i,f] of [293,440,587].entries()){
      t({at:i*.061,f,f2:f*1.002,d:.361,vol:.112});n({at:i*.061,f:f*2.7,q:3,d:.039,vol:.063});
    }},
    nestFull:()=>{for(const [i,f] of [294,294,440,659].entries()){
      t({at:i*.095,f,d:.4,vol:.104});t({at:i*.095,f:f/2,type:'triangle',d:.31,vol:.078});
    }},
    reed:()=>{n({f:1727,f2:604,d:.266,q:1.04,vol:.111});
      for(const [i,f] of [294,440,586,660].entries())t({at:.147+i*.083,f:f*.96,f2:f,d:.179,vol:.113});
    },
    bud:()=>{for(let k=0;k<6;k++){
      n({at:.057*k,f:1580+k*207,d:.166,q:1.24,vol:.046});t({at:.056*k,f:240+k*31,f2:123,d:.064,vol:.086});
    }t({at:.331,f:523,f2:786,d:.591,vol:.116});},
    ratchet:()=>{for(let k=0;k<6;k++){
      n({at:k*.078,f:1973,q:4.7,d:.041,vol:.16});t({at:k*.078,f:379,f2:251,d:.046,vol:.102,type:'triangle'});
    }},
    latch:()=>{n({f:716,f2:177,d:.124,vol:.22});t({f:136,f2:67,type:'triangle',d:.24,vol:.24});
      for(const f of [987,1479,2970])t({at:.098,f,d:.67,vol:.057});
    },
    wingCase:()=>{for(let k=0;k<4;k++)n({at:k*.143,f:488,f2:1546,q:1.62,vol:.111,d:.294});
      for(const [i,f] of [392,588,784].entries())t({at:.131*i,f:f*.86,f2:f,attack:.098,d:.469,vol:.089});
    },
    oak:()=>{n({f:427,f2:183,q:1.3,d:.489,vol:.207});
      for(const [i,f] of [147,294,440,587,880].entries())t({at:i*.101,f:f*.955,f2:f,d:1.215,attack:.098,vol:.093});
    },
    dew: () => { t({ f: 624 + Math.random()*66, f2: 1174, d: .113, vol: .115 }); n({f:1727,q:3,d:.074,vol:.09}); },
    heart: () => { for(const at of [0,.136])t({f:196,f2:117,at,d:.21,vol:.232}); t({f:440,d:.42,vol:.093,at:.135}); },
    alert: () => { t({f:172,f2:293,d:.16,type:'triangle',vol:.19});n({f:1700,q:1.2,d:.076,vol:.12}); },
    windup: () => { n({f:184,f2:1102,q:1.19,d:.45,attack:.133,vol:.224}); t({f:95,f2:186,d:.38,attack:.114,type:'triangle',vol:.113}); },
    charge: () => { n({ d: 0.4, f: 400, f2: 1600, q: 0.8, vol: 0.22 }); },
    buzz: () => { t({ f: 210, f2: 380, d: 0.55, type: 'sawtooth', vol: 0.1 }); },
    dive: () => { t({ f: 520, f2: 200, d: 0.4, type: 'sawtooth', vol: 0.1 }); },
    spit: () => { t({ f: 300, f2: 110, d: 0.14, type: 'square', vol: 0.14 }); n({ d: 0.1, f: 800, q: 0.7, vol: 0.2 }); },
    lock: () => { t({ f: 1200, d: 0.05, type: 'square', vol: 0.06 }); t({ f: 1600, d: 0.07, type: 'square', vol: 0.06, at: 0.05 }); },
    talk: () => { t({ f: 420 + Math.random() * 160, d: 0.045, type: 'triangle', vol: 0.09 }); },
    talkLow: () => { t({ f: 190 + Math.random() * 60, d: 0.06, type: 'triangle', vol: 0.12 }); },
    talkHigh: () => { t({f:484+Math.random()*180,d:.038,type:'triangle',vol:.049}); },
    next: () => { n({f:1386,q:1.75,d:.063,vol:.077});t({f:418,f2:328,d:.06,vol:.086}); },
    menu: () => { t({ f: 640, d: 0.05, type: 'triangle', vol: 0.1 }); },
    shine: () => { n({d:.49,attack:.089,f:930,f2:2870,q:.89,vol:.127}); for(const f of [440,659,1321])t({f,attack:.065,d:.54,vol:.036}); },
    rattle: () => { for (let k = 0; k < 3; k++) { n({ d: 0.04, f: 900, q: 3, vol: 0.26, at: k * 0.05 }); t({ f: 170, d: 0.05, type: 'square', vol: 0.06, at: k * 0.05 }); } },
    open: () => { t({ f: 200, f2: 420, d: 0.3, type: 'triangle', vol: 0.2 }); n({ d: 0.25, f: 600, f2: 1800, q: 1, vol: 0.14 }); },
    bell: () => { for (const [f, v] of [[1320, 0.16], [1980, 0.08], [2640, 0.05]]) t({ f, d: 1.2, vol: v }); },
    // Ataques cortos de metal, rozamiento y golpe de madera. El portón
    // programa cada uno al pasar por la posición física correspondiente.
    keyShank:()=>{
      for (const [i,f] of [2112,3230,1456].entries())t({at:.072*i,f,d:.26,vol:.053});
      n({at:.215,f:3560,f2:760,q:2,d:.146,vol:.23});
      for(const at of [.335,.421,.553])n({at,f:1321,f2:341,q:4,d:.082,vol:.21});
    },
    gateBolt:()=>{
      n({f:3120,f2:610,q:1.75,d:.145,vol:.31});
      for(const [i,f] of [600,1108,1830].entries())t({at:i*.011,f,d:.257,vol:.044});
      n({at:.158,f:811,f2:251,q:1.32,d:.132,vol:.36});
      t({at:.158,f:214,f2:81,d:.183,type:'triangle',vol:.23});
    },
    gateHinge:()=>{
      n({f:265,f2:117,d:.643,attack:.083,q:1.12,vol:.32});
      for(const [i,f] of [134,208,298].entries()){
        n({at:.04*i,f,f2:f*1.72,d:.546,q:12,vol:.146});
        t({at:i*.053,f,f2:f*.833,attack:.137,d:.532,type:'triangle',vol:.049});
      }
      for(const at of [.038,.167,.25,.296,.356,.479])n({at,d:.074,f:790,f2:379,q:4,vol:.167});
    },
    gateSlide:()=>{
      n({f:511,f2:91,d:.773,q:1.52,attack:.162,vol:.41});
      for(let i=0;i<7;i++)n({at:.082*i,f:i%2?1241:760,f2:317,d:.088,q:3.2,vol:.23});
    },
    gateRest:()=>{
      for(const at of [0,.072]){
        n({at,f:349,f2:88,d:.193,vol:.327});
        t({at,f:112,f2:53,d:.212,vol:.21,type:'triangle'});
      }
      n({at:.139,f:1966,f2:466,q:1.7,d:.217,vol:.127});
    },
    gateSlam:()=>{
      n({f:890,f2:113,d:.36,q:1.2,vol:.48});t({f:98,f2:43,d:.452,vol:.31,type:'triangle'});
      n({at:.144,f:1896,f2:337,q:2.5,d:.208,vol:.209});
    },
    tearLow:chime(293.66),tearMid:chime(440),tearHigh:chime(587.33),
    gate: () => { n({ d: 0.8, f: 180, f2: 90, q: 0.6, vol: 0.5 }); t({ f: 70, f2: 45, d: 0.8, type: 'sawtooth', vol: 0.16 }); },
    crash: () => { n({ d: 0.5, f: 300, f2: 80, q: 0.4, vol: 0.7 }); t({ f: 90, f2: 35, d: 0.45, type: 'sawtooth', vol: 0.3 }); },
    roar: () => { t({ f: 160, f2: 70, d: 0.9, type: 'sawtooth', vol: 0.26 }); t({ f: 233, f2: 95, d: 0.9, type: 'square', vol: 0.12 }); n({ d: 0.9, f: 500, f2: 200, q: 0.7, vol: 0.3 }); },
    bosswind: () => { t({ f: 60, f2: 240, d: 0.85, type: 'sawtooth', vol: 0.2 }); n({ d: 0.8, f: 200, f2: 900, q: 1, vol: 0.14 }); },
    bosscharge: () => { n({ d: 0.9, f: 300, f2: 1400, q: 0.7, vol: 0.34 }); },
    throw: () => { n({ d: 0.25, f: 1500, f2: 4200, q: 1.5, vol: 0.2 }); },
    catch: () => { t({ f: 800, f2: 1300, d: 0.06, type: 'triangle', vol: 0.12 }); },
    jay: () => { for (let k = 0; k < 3; k++) { n({ d: .233, f: 1950, f2: 978, q: 2, vol: .32, at: k * .264 }); t({ f: 1365-92*k, f2: 745, d: .17, type: 'triangle', vol: .067, at: k * .264 }); } },
    flap: () => { n({ d: 0.22, f: 300, f2: 900, q: 0.6, vol: 0.4 }); },
    // Madera maciza, cáscara y aire. Sin cambiar el compás de la canción.
    throughLeaves:()=>{
      n({f:290,f2:1720,d:.54,q:.55,attack:.21,vol:.265});
      for(let i=0;i<6;i++)n({f:2300+391*i,f2:900+i*88,at:.07+i*.042,d:.17,attack:.042,q:.84,vol:.065});
    },
    streamAir:()=>{
      n({f:1750,f2:400,d:1.12,q:.55,attack:.18,vol:.24});
      for(const [at,f] of [[.095,557],[.19,828],[.36,445],[.66,1106]])t({f,f2:1.8*f,at,d:.097,attack:.012,vol:.062});
    },
    hollowAir:()=>{
      n({f:518,f2:85,d:1.36,attack:.16,q:.68,vol:.34});
      for(const [at,vol] of [[.12,.116],[.34,.056],[.56,.022]])t({f:137,f2:79,d:.29,at,vol});
    },
    highAir:()=>{
      n({f:924,f2:286,d:1.17,attack:.145,q:.86,vol:.27});
      n({f:1842,f2:2415,d:.8,attack:.31,at:.06,q:2.4,vol:.089});
    },
    autumnAir:()=>{
      n({f:1210,f2:265,d:.73,attack:.08,q:.58,vol:.24});
      for(const [at,f] of [[.13,1412],[.16,870],[.24,1028],[.45,1190]])n({at,f,d:.145,f2:f*.4,q:2,vol:.13});
    },
    paperNext:()=>{n({f:2310,f2:4430,d:.128,attack:.036,q:.62,vol:.09});n({f:1820,f2:697,d:.254,at:.079,attack:.085,q:.95,vol:.194});},
    paperBack:()=>{n({f:1510,f2:3390,d:.17,attack:.049,q:.78,vol:.113});n({f:2370,f2:826,d:.218,at:.10,attack:.088,q:.91,vol:.154});},
    paperLand:()=>{n({f:763,f2:249,d:.127,attack:.008,q:.57,vol:.16});n({f:2620,f2:1273,d:.079,at:.027,vol:.057});},
    shutBook:()=>{n({f:1788,f2:615,d:.16,attack:.046,q:.66,vol:.166});n({f:558,f2:153,d:.136,at:.146,vol:.18});t({f:149,f2:74,d:.124,at:.15,vol:.14});},
    openBook:()=>{n({f:544,f2:1253,d:.37,attack:.074,vol:.21,q:.65});t({f:186,f2:84,at:.29,d:.114,vol:.159});},
    page:()=>{n({f:2376,f2:683,d:.22,attack:.052,q:1.04,vol:.17});n({f:1553,f2:2355,d:.087,at:.16,vol:.085});},
    tapLow:()=>{t({f:358,f2:293,d:.122,vol:.214});n({f:976,d:.068,q:2,vol:.15});},
    tapHigh:()=>{t({f:432,f2:358,d:.118,vol:.222});n({f:1150,d:.061,q:3,vol:.164});},
    answerLeaf:()=>{for(const [at,f] of [[0,728],[.285,877]]){
      t({at,f,f2:f*.908,d:.213,vol:.123});t({at,f:f*1.994,d:.26,vol:.044});
      n({at,f:1321,f2:2080,q:1.71,d:.128,vol:.074});
    }},
    flutter:()=>{for(let i=0;i<8;i++)n({at:i*.077,d:.072,f:961+i*163,f2:718,q:2,vol:.063});},
    snip:()=>{n({f:3156,f2:1004,d:.114,q:2.8,vol:.23});t({f:1210,f2:407,d:.132,vol:.123});},
    hat: () => { t({f:488,f2:359,d:.103,vol:.082});n({f:1043,d:.039,vol:.068}); },
    fold: () => { n({f:1198,f2:623,d:.86,attack:.3,q:1.8,vol:.11}); },
    drips: () => {for(let j=0;j<5;j++)t({at:.068*j,f:656+j*88,f2:1290+j*90,d:.08,vol:.052});},
    call: () => { for(const at of [0,.205]){
      n({at,d:.058,f:953,q:3,vol:.19});t({at,f:391,f2:312,d:.134,vol:.215});t({at,f:786,f2:689,d:.067,vol:.066});
    }},
    // A través de la corteza sólo se oye el grave de los dos golpes.
    oakEcho: () => {
      for(const at of [0,.205]){
        n({at,f:582,f2:172,q:1.55,d:.174,vol:.088});
        t({at,f:196,f2:156,d:.389,vol:.117,attack:.011});
        t({at:at+.049,f:98,f2:86,d:.686,vol:.078,attack:.061});
      }
    },
    firstAnswer: () => {
      n({f:1220,q:2.9,d:.061,vol:.174});
      t({f:491,f2:439,d:.246,vol:.239});
      t({f:879,d:.34,vol:.064});
      t({f:439,d:.94,vol:.031,at:.108,attack:.161});
    },
    reply: () => {t({f:491,f2:439,d:.19,vol:.18});t({f:879,d:.28,vol:.049});n({f:1250,q:3,d:.058,vol:.11});},
    shell: () => {for(let j=0;j<5;j++){const at=j*(.092-.008*j);n({at,f:765+j*100,q:4,vol:.107,d:.07});t({at,f:201+19*j,f2:155,d:.07,vol:.114});}},
    silk: () => {t({f:742,f2:252,d:.26,vol:.108});t({f:361,f2:770,d:.21,vol:.071,at:.065});},
    burrow: () => {for(let i=0;i<4;i++)n({f:145+i*71,f2:406,d:.145,at:i*.089,q:1.55,vol:.169});},
    brush: () => n({f:810,f2:2193,attack:.035,q:1,d:.33,vol:.173}),
    swish: () => n({f:520,f2:1893,attack:.123,q:1.9,d:.47,vol:.2}),
    inhale: () => n({f:221,f2:847,attack:.59,q:1.33,d:.85,vol:.14}),
    release: () => {n({f:1730,f2:231,attack:.04,q:.85,d:.745,vol:.28});n({f:421,f2:805,d:.52,at:.11,vol:.12});},
    lift: () => {n({f:2438,f2:429,attack:.09,q:.57,d:.9,vol:.151});t({f:769,f2:805,attack:.17,d:.64,vol:.034});},
    tock: () => { t({ f: 520, f2: 480, d: 0.09, type: 'triangle', vol: 0.34 }); t({ f: 1040, d: 0.05, vol: 0.1 }); },
    hollow: () => { t({ f: 240, f2: 200, d: 0.22, type: 'sine', vol: 0.3 }); n({ d: 0.12, f: 500, q: 4, vol: 0.2 }); },
    grow: () => { n({d:.87,f:421,f2:2530,attack:.21,q:1.45,vol:.146});for(const [i,f] of [146,220,294,440].entries())t({at:i*.154,f,attack:.075,d:.59,vol:.106}); },
    wind: () => { n({ d: 2.2, f: 300, f2: 900, q: 0.8, vol: 0.2, attack: 0.8 }); },
    emerge: () => { t({ f: 85, f2: 260, d: 0.16, type: 'triangle', vol: 0.34 }); t({ f: 190, f2: 75, d: 0.22, type: 'sawtooth', vol: 0.14, at: 0.04 }); n({ d: 0.28, f: 350, f2: 1400, q: 0.7, vol: 0.44 }); },
    puddle: () => { n({ d: 0.26, f: 1400, f2: 320, q: 2.2, vol: 0.32 }); t({ f: 220, f2: 460, d: 0.11, type: 'sine', vol: 0.18 }); t({ f: 380, f2: 150, d: 0.15, type: 'triangle', vol: 0.14, at: 0.07 }); },
    note1: chime(784),
    note3: chime(988),
    note5: chime(1175),
    tick: () => { t({ f: 960, f2: 720, d: 0.045, type: 'triangle', vol: 0.14 }); n({ d: 0.025, f: 2600, q: 3, vol: 0.08 }); },
  };
}

// Música. Todo sale de dos motivos:
//  · el de Cascabillo, «el brote»: 1-3-5-6-5, una tríada que sube, se asoma un grado más y vuelve (sol si re mi re);
//  · el de la Marcescente, «la hoja que no cae»: 5-4-3-2, baja y se queda colgada en el segundo grado.
//    No resuelve nunca… hasta el final, en la cima, donde por fin cae a la tónica.
// Cada zona canta el brote en su modo; los gorgojos roen medio tono (re-mib-re) por debajo.
// Notación: "Nota:tiempos", "-" es silencio, "+" apila notas y "|" separa compases (solo para leer y comprobar).
const rep = (s, n) => Array(n).fill(s).join(' ');
const R = (beats) => `-:${beats}`;
const J = (...xs) => xs.join(' | ');
const arp = (ch, pat, d = 0.5) => pat.map((i) => `${ch[i]}:${d}`).join(' ');
const P8 = [0, 1, 2, 3, 1, 2, 3, 1], P6 = [0, 1, 2, 3, 2, 1], P4 = [0, 1, 2, 3];
const CH = {
  G: ['G3', 'D4', 'G4', 'B4'], Gb: ['B2', 'G3', 'B3', 'D4'], Em: ['E3', 'B3', 'E4', 'G4'], D: ['D3', 'A3', 'D4', 'F#4'], C: ['C3', 'G3', 'C4', 'E4'], Am: ['A2', 'E3', 'A3', 'C4'], Bm: ['B2', 'F#3', 'B3', 'D4'],
  Dm: ['D3', 'A3', 'D4', 'F4'], F: ['F3', 'C4', 'F4', 'A4'], Cl: ['C3', 'G3', 'C4', 'E4'], Gl: ['G2', 'D3', 'G3', 'B3'], Aml: ['A2', 'E3', 'A3', 'C4'],
};
const bars = (names, pat) => names.map((n) => arp(CH[n], pat)).join(' | ');

// ---------------------------------------------------------------- el tema
const T = {
  A: J('G4:0.5 B4:0.5 D5:1.5 E5:0.5 D5:1', 'B4:1 A4:0.5 B4:0.5 G4:2', 'G4:0.5 B4:0.5 D5:1.5 E5:0.5 G5:1', 'F#5:1 E5:0.5 F#5:0.5 D5:2', 'E5:1.5 G5:0.5 F#5:1 D5:1', 'C5:1.5 E5:0.5 D5:1 B4:1', 'A4:0.5 B4:0.5 C5:1 E5:1 D5:0.5 B4:0.5', 'A4:1.5 F#4:0.5 G4:2'),
  A8: J('G5:0.5 B5:0.5 D6:1.5 E6:0.5 D6:1', 'B5:1 A5:0.5 B5:0.5 G5:2', 'G5:0.5 B5:0.5 D6:1.5 E6:0.5 G6:1', 'F#6:1 E6:0.5 F#6:0.5 D6:2', 'E6:1.5 G6:0.5 F#6:1 D6:1', 'C6:1.5 E6:0.5 D6:1 B5:1', 'A5:0.5 B5:0.5 C6:1 E6:1 D6:0.5 B5:0.5', 'A5:1.5 F#5:0.5 G5:2'),
  counter: J('B4:2 D5:2', 'G4:2 B4:2', 'D5:2 B4:2', 'A4:2 F#4:2', 'G4:2 A4:2', 'E4:2 G4:2', 'E4:2 C5:2', 'C5:2 B4:2'),
  B: J('D5:1.5 C5:0.5 B4:1 A4:1', 'A4:3 -:1', 'E5:1.5 D5:0.5 C5:1 B4:1', 'B4:3 -:1', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'E5:1 D5:1 B4:2', 'C5:1 B4:0.5 A4:0.5 B4:1 C5:1', 'D5:2 F#5:1 A5:1'),
  Bend: J('D5:1.5 C5:0.5 B4:1 A4:1', 'A4:3 -:1', 'E5:1.5 D5:0.5 C5:1 B4:1', 'B4:3 -:1', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'E5:1 D5:1 B4:2', 'D5:1.5 C5:0.5 B4:1 A4:1', 'G4:4'),   // la hoja, por fin, cae
  harpA: J(bars(['G', 'Em', 'Gb', 'D', 'C', 'Gb', 'Am'], P8), arp(CH.D, P4) + ' ' + arp(CH.G, P4)),
  harpB: bars(['C', 'D', 'Em', 'Bm', 'C', 'Gb', 'Am', 'D'], P8),
  harpBend: J(bars(['C', 'D', 'Em', 'Bm', 'C', 'Gb'], P8), arp(CH.Am, P4) + ' ' + arp(CH.D, P4), 'G2+D3+G3+B3:4'),
  padA: J('G3+B3+D4:4', 'E3+G3+B3:4', 'G3+B3+D4:4', 'F#3+A3+D4:4', 'E3+G3+C4:4', 'D3+G3+B3:4', 'E3+A3+C4:4', 'F#3+A3+D4:2 G3+B3+D4:2'),
  padB: J('E3+G3+C4:4', 'F#3+A3+D4:4', 'E3+G3+B3:4', 'D3+F#3+B3:4', 'E3+G3+C4:4', 'D3+G3+B3:4', 'E3+A3+C4:4', 'F#3+A3+C4:4'),
  padBend: J('E3+G3+C4:4', 'F#3+A3+D4:4', 'E3+G3+B3:4', 'D3+F#3+B3:4', 'E3+G3+C4:4', 'D3+G3+B3:4', 'E3+A3+C4:2 F#3+A3+D4:2', 'G3+B3+D4:4'),
  bassA: J('G2:2 D3:2', 'E2:2 B2:2', 'G2:2 B2:2', 'D3:2 D2:2', 'C3:2 G2:2', 'B2:2 G2:2', 'A2:2 C3:2', 'D3:2 G2:2'),
  bassB: J('C3:4', 'D3:4', 'E3:2 E2:2', 'B2:4', 'C3:4', 'B2:4', 'A2:4', 'D3:2 D2:2'),
  bassBend: J('C3:4', 'D3:4', 'E3:2 E2:2', 'B2:4', 'C3:4', 'B2:4', 'A2:2 D3:2', 'G2:4'),
  glit: J('-:2 D6:0.5 G6:0.5 B6:1', '-:2 B5:0.5 E6:0.5 G6:1', '-:2 D6:0.5 G6:0.5 B6:1', '-:2 A5:0.5 D6:0.5 F#6:1', '-:2 G5:0.5 C6:0.5 E6:1', '-:2 D6:0.5 G6:0.5 B6:1', '-:2 A5:0.5 C6:0.5 E6:1', '-:2 D6:0.5 G6:0.5 B6:1'),
  timp: J('G2:1 -:3', '-:4', 'G2:1 -:3', 'D2:1 -:2 D2:1', 'C2:1 -:3', '-:4', '-:4', 'D2:1 D2:1 G2:2'),
};
// 3/4: el mismo canto con paso de vals, para el Claro y para el cuento del principio
const V = {
  A: J('G4:0.5 B4:0.5 D5:1 E5:1', 'D5:2 B4:1', 'A4:1 B4:1 G4:1', 'A4:3', 'G4:0.5 B4:0.5 D5:1 E5:1', 'G5:2 F#5:1', 'E5:1 D5:1 B4:1', 'D5:3', 'E5:1.5 G5:0.5 F#5:1', 'D5:2 B4:1', 'C5:1 E5:1 D5:1', 'B4:2 G4:1', 'A4:1 B4:1 C5:1', 'E5:1 D5:1 B4:1', 'A4:2 F#4:1', 'G4:3'),
  B: J('D5:1.5 C5:0.5 B4:1', 'A4:3', 'E5:1.5 D5:0.5 C5:1', 'B4:3', 'G5:1.5 F#5:0.5 E5:1', 'D5:2 B4:1', 'C5:1 B4:1 A4:1', 'D5:2 F#5:1'),
  harpA: bars(['G', 'G', 'Em', 'D', 'G', 'C', 'Gb', 'D', 'C', 'Gb', 'Am', 'G', 'Am', 'Em', 'D', 'G'], P6),
  harpB: bars(['C', 'D', 'Em', 'Bm', 'C', 'Gb', 'Am', 'D'], P6),
  padA: J('G3+B3+D4:6', 'E3+G3+B3:3', 'F#3+A3+D4:3', 'G3+B3+D4:3', 'E3+G3+C4:3', 'D3+G3+B3:3', 'F#3+A3+D4:3', 'E3+G3+C4:3', 'D3+G3+B3:3', 'E3+A3+C4:3', 'D3+G3+B3:3', 'E3+A3+C4:3', 'E3+G3+B3:3', 'F#3+A3+D4:3', 'G3+B3+D4:3'),
  padB: J('E3+G3+C4:3', 'F#3+A3+D4:3', 'E3+G3+B3:3', 'D3+F#3+B3:3', 'E3+G3+C4:3', 'D3+G3+B3:3', 'E3+A3+C4:3', 'F#3+A3+D4:3'),
  bassA: J('G2:3', 'G2:3', 'E2:3', 'D3:3', 'G2:3', 'C3:3', 'B2:3', 'D3:3', 'C3:3', 'B2:3', 'A2:3', 'G2:3', 'A2:3', 'E2:3', 'D2:3', 'G2:3'),
  bassB: J('C3:3', 'D3:3', 'E3:3', 'B2:3', 'C3:3', 'B2:3', 'A2:3', 'D3:3'),
};

export const SONGS = {
  // El tema de Cascabillo, entero: arpa sola, el brote en ocarina, lo recoge la trompa con contracanto,
  // la hoja que no cae en la caña, y todo junto. Pantalla de título.
  tema: {
    bpm: 100, meter: 4, loopFrom: 8, noCombat: true,
    tracks: [
      { inst: 'ocarina', vol: 0.2, notes: J(R(4), R(4), T.A, T.counter, rep(R(4), 8).replace(/ /g, ' | '), T.A8) },
      { inst: 'horn', vol: 0.17, notes: J(R(4), R(4), rep(R(4), 8).replace(/ /g, ' | '), T.A, rep(R(4), 8).replace(/ /g, ' | '), T.A) },
      { inst: 'reed', vol: 0.19, notes: J(R(4), R(4), rep(R(4), 16).replace(/ /g, ' | '), T.B, rep(R(4), 8).replace(/ /g, ' | ')) },
      { inst: 'harp', vol: 0.13, notes: J(arp(CH.G, P8), arp(CH.D, P8), T.harpA, T.harpA, T.harpB, T.harpA) },
      { inst: 'strings', vol: 0.12, notes: J('G3+D4:4', 'F#3+D4:4', rep(R(4), 8).replace(/ /g, ' | '), T.padA, T.padB, T.padA) },
      { inst: 'bass', vol: 0.19, notes: J('G2:4', 'D2:4', T.bassA, T.bassA, T.bassB, T.bassA) },
      { inst: 'celesta', vol: 0.1, notes: J(R(4), R(4), rep(R(4), 24).replace(/ /g, ' | '), T.glit) },
      { inst: 'timp', vol: 0.16, notes: J(R(4), R(4), rep(R(4), 24).replace(/ /g, ' | '), T.timp) },
    ],
  },
  // La cima: el tema despacio, y esta vez la hoja cae a la tónica.
  final: {
    bpm: 82, meter: 4, noCombat: true,
    tracks: [
      { inst: 'ocarina', vol: 0.2, notes: J(T.A, rep(R(4), 8).replace(/ /g, ' | '), T.A8) },
      { inst: 'reed', vol: 0.19, notes: J(rep(R(4), 8).replace(/ /g, ' | '), T.Bend, rep(R(4), 8).replace(/ /g, ' | ')) },
      { inst: 'horn', vol: 0.15, notes: J(rep(R(4), 16).replace(/ /g, ' | '), T.A) },
      { inst: 'harp', vol: 0.13, notes: J(T.harpA, T.harpBend, T.harpA) },
      { inst: 'strings', vol: 0.13, notes: J(T.padA, T.padBend, T.padA) },
      { inst: 'bass', vol: 0.19, notes: J(T.bassA, T.bassBend, T.bassA) },
      { inst: 'celesta', vol: 0.1, notes: J(rep(R(4), 16).replace(/ /g, ' | '), T.glit) },
    ],
  },
  // El cuento del principio: el brote en celesta, como una caja de música.
  cuento: {
    bpm: 92, meter: 3, noCombat: true,
    tracks: [
      { inst: 'celesta', vol: 0.2, notes: J(V.A, V.B) },
      { inst: 'harp', vol: 0.12, notes: J(V.harpA, V.harpB) },
      { inst: 'strings', vol: 0.1, notes: J(V.padA, V.padB) },
      { inst: 'bass', vol: 0.14, notes: J(V.bassA, V.bassB) },
    ],
  },
  // El Claro: casa. Vals pastoral; el brote en ocarina y, de puente, la hoja en la caña.
  claro: {
    bpm: 118, meter: 3,
    tracks: [
      { inst: 'ocarina', vol: 0.2, notes: J(V.A, rep(R(3), 8).replace(/ /g, ' | ')) },
      { inst: 'reed', vol: 0.18, notes: J(rep(R(3), 16).replace(/ /g, ' | '), V.B) },
      { inst: 'harp', vol: 0.13, notes: J(V.harpA, V.harpB) },
      { inst: 'strings', vol: 0.1, notes: J(V.padA, V.padB) },
      { inst: 'bass', vol: 0.19, notes: J(V.bassA, V.bassB) },
      { inst: 'wood', vol: 0.05, notes: rep('-:1 A5:1 A5:1', 24) },
    ],
  },
  // El Arroyo: re dórico, el arpa corre como el agua y el brote sube con el si natural.
  arroyo: {
    bpm: 116, meter: 4,
    tracks: [
      { inst: 'ocarina', vol: 0.19, notes: J('D5:0.5 F5:0.5 A5:1.5 B5:0.5 A5:1', 'F5:1 E5:0.5 F5:0.5 D5:2', 'E5:0.5 G5:0.5 C6:1.5 B5:0.5 G5:1', 'B5:1 A5:0.5 G5:0.5 D5:2', 'D5:0.5 F5:0.5 A5:1.5 B5:0.5 D6:1', 'C6:1 A5:1 F5:2', 'G5:1 B5:1 D6:1 B5:1', 'A5:1.5 G5:0.5 E5:2', rep(R(4), 8).replace(/ /g, ' | ')) },
      { inst: 'reed', vol: 0.17, notes: J(rep(R(4), 8).replace(/ /g, ' | '), 'A4:1 D5:1 F5:1 D5:1', 'B4:1.5 A4:0.5 G4:2', 'C5:1 E5:1 G5:1 E5:1', 'E5:1.5 D5:0.5 C5:2', 'D5:1 F5:1 A5:1 F5:1', 'G5:1.5 F5:0.5 D5:2', 'E5:1 C5:1 E5:1 A5:1', 'F5:1 E5:1 D5:2') },
      { inst: 'harp', vol: 0.14, notes: J(bars(['Dm', 'Dm', 'Cl', 'Gl', 'Dm', 'F', 'Gl', 'Aml'], P8), bars(['Dm', 'Gl', 'Cl', 'Aml', 'Dm', 'Gl', 'Aml', 'Dm'], P8)) },
      { inst: 'bass', vol: 0.19, notes: J(...['D2', 'D2', 'C2', 'G2', 'D2', 'F2', 'G2', 'A2', 'D2', 'G2', 'C2', 'A2', 'D2', 'G2', 'A2', 'D2'].map((r) => `${r}:1.5 ${r}:0.5 ${r}:2`)) },
      { inst: 'strings', vol: 0.08, notes: J('D3+F3+A3:8', 'E3+G3+C4:4', 'D3+G3+B3:4', 'D3+F3+A3:4', 'F3+A3+C4:4', 'D3+G3+B3:4', 'E3+A3+C4:4', 'D3+F3+A3:4', 'D3+G3+B3:4', 'E3+G3+C4:4', 'E3+A3+C4:4', 'D3+F3+A3:4', 'D3+G3+B3:4', 'E3+A3+C4:4', 'D3+F3+A3:4') },
      { inst: 'shaker', vol: 0.045, notes: rep('-:0.5 C4:0.5 -:0.5 C4:0.25 C4:0.25', 32) },
      { inst: 'wood', vol: 0.05, notes: rep('-:1 E5:1 -:1 E5:0.5 A5:0.5', 16) },
    ],
  },
  // La Hondonada: la mixolidio, a galope, con el brote en violín de caña y las cuerdas pellizcadas.
  hondonada: {
    bpm: 138, meter: 4,
    tracks: [
      { inst: 'reed', vol: 0.19, notes: J('A4:0.5 C#5:0.5 E5:1 F#5:0.5 E5:0.5 C#5:1', 'D5:0.5 B4:0.5 G4:1 B4:1 D5:1', 'A4:0.5 C#5:0.5 E5:1 F#5:0.5 E5:0.5 A5:1', 'G5:1 D5:1 B4:2', 'F#5:0.5 E5:0.5 D5:1 A5:1 F#5:1', 'E5:1 C#5:0.5 E5:0.5 A5:2', 'G5:0.5 F#5:0.5 E5:0.5 D5:0.5 B4:1 D5:1', 'C#5:1 E5:1 A4:2', rep(R(4), 8).replace(/ /g, ' | ')) },
      { inst: 'ocarina', vol: 0.18, notes: J(rep(R(4), 8).replace(/ /g, ' | '), 'E5:0.5 A5:0.5 C#6:1 B5:0.5 A5:0.5 E5:1', 'D5:0.5 G5:0.5 B5:1 A5:0.5 G5:0.5 D5:1', 'E5:0.5 A5:0.5 C#6:1 E6:1 C#6:1', 'B5:1 G5:1 D5:2', 'A5:1 F#5:1 D5:1 F#5:1', 'E5:1 A5:1 C#6:2', 'B5:0.5 A5:0.5 G5:0.5 F#5:0.5 E5:1 D5:1', 'E5:1 C#5:1 A4:2') },
      { inst: 'pizz', vol: 0.15, notes: rep(J(...['A3+C#4+E4', 'G3+B3+D4', 'A3+C#4+E4', 'G3+B3+D4', 'A3+D4+F#4', 'A3+C#4+E4', 'G3+B3+D4', 'A3+C#4+E4'].map((c) => `-:0.5 ${c}:0.5 -:0.5 ${c}:0.5 -:0.5 ${c}:0.5 -:0.5 ${c}:0.5`)), 2) },
      { inst: 'bass', vol: 0.2, notes: rep(J(...['A2', 'G2', 'A2', 'G2', 'D2', 'A2', 'G2', 'A2'].map((r) => rep(`${r}:0.5 ${r}:0.25 ${r}:0.25`, 4))), 2) },
      { inst: 'wood', vol: 0.06, notes: rep('E5:0.5 E5:0.25 E5:0.25', 64) },
      { inst: 'kick', vol: 0.14, notes: rep('C2:1 -:1', 32) },
    ],
  },
  // El Helechal: mi lidio. Un goteo de celesta que no cambia y el brote flotando encima, con su la sostenido.
  helechal: {
    bpm: 92, meter: 4,
    tracks: [
      { inst: 'celesta', vol: 0.13, notes: rep('E4:0.5 B4:0.5 F#5:0.5 B4:0.5 A#4:0.5 F#5:0.5 B4:0.5 G#4:0.5', 8) },
      { inst: 'ocarina', vol: 0.18, notes: J('E5:1 G#5:1 B5:2', 'C#6:1 B5:1 G#5:2', 'A#5:2 F#5:1 C#5:1', 'F#5:3 -:1', 'E5:1 G#5:1 C#6:2', 'B5:1 G#5:1 E5:2', 'D#5:1 F#5:1 B5:1 A#5:1', 'B5:3 -:1') },
      { inst: 'strings', vol: 0.1, notes: J('E3+B3+G#4:8', 'F#3+C#4+A#4:8', 'C#3+G#3+E4:8', 'B2+F#3+D#4:8') },
      { inst: 'bass', vol: 0.16, notes: J('E2:8', 'F#2:8', 'C#2:8', 'B1:8') },
      { inst: 'harp', vol: 0.09, notes: J('-:6 B3:1 E4:1', '-:6 C#4:1 F#4:1', '-:6 G#3:1 C#4:1', '-:6 F#3:1 B3:1') },
    ],
  },
  // La Charca: vals en fa, con el bajo a saltos de rana y el brote en lo más alto de la ocarina.
  charca: {
    bpm: 98, meter: 3,
    tracks: [
      { inst: 'ocarina', vol: 0.18, notes: J('F5:0.5 A5:0.5 C6:1 D6:1', 'C6:2 A5:1', 'Bb5:1 D6:1 G5:1', 'E5:2 G5:1', 'F5:0.5 A5:0.5 C6:1 D6:1', 'F6:2 D6:1', 'D6:1 Bb5:1 F5:1', 'G5:2 E5:1', 'A5:1.5 C6:0.5 F6:1', 'E6:2 C6:1', 'D6:1 F6:1 D6:1', 'C6:2 A5:1', 'Bb5:1 A5:1 G5:1', 'E5:1 G5:1 C6:1', 'A5:1 G5:1 F5:1', 'F5:3') },
      { inst: 'pizz', vol: 0.14, notes: J(...['F3+A3+C4', 'F3+A3+C4', 'G3+Bb3+D4', 'G3+C4+E4', 'F3+A3+C4', 'F3+A3+D4', 'F3+Bb3+D4', 'G3+C4+E4', 'F3+A3+C4', 'E3+A3+C4', 'F3+Bb3+D4', 'F3+A3+C4', 'G3+Bb3+D4', 'G3+C4+E4', 'F3+A3+C4', 'F3+A3+C4'].map((c) => `-:1 ${c}:1 ${c}:1`)) },
      { inst: 'bass', vol: 0.19, notes: J(...['F2', 'C2', 'G2', 'C2', 'F2', 'D2', 'Bb1', 'C2', 'F2', 'A1', 'Bb1', 'F2', 'G2', 'C2', 'F2', 'F2'].map((r) => `${r}:1 -:2`)) },
      { inst: 'strings', vol: 0.07, notes: J('F3+C4:6', 'G3+D4:3', 'G3+C4:3', 'F3+C4:3', 'F3+D4:3', 'F3+Bb3:3', 'E3+C4:3', 'F3+C4:3', 'E3+C4:3', 'F3+D4:3', 'F3+C4:3', 'G3+D4:3', 'E3+C4:3', 'F3+C4:6') },
      { inst: 'wood', vol: 0.045, notes: rep('-:2 C6:0.5 G5:0.5', 16) },
    ],
  },
  // La Madriguera: do menor, despacio. El brote en menor y por lo bajo; timbal de tierra.
  madriguera: {
    bpm: 76, meter: 4,
    tracks: [
      { inst: 'mallet', vol: 0.15, notes: J(...['C3 G3 Eb4 G3 D4 G3 Eb4 G3', 'C3 G3 Eb4 G3 D4 G3 Eb4 G3', 'Ab2 Eb3 C4 Eb3 Bb3 Eb3 C4 Eb3', 'Ab2 Eb3 C4 Eb3 Bb3 Eb3 C4 Eb3', 'F2 C3 Ab3 C3 G3 C3 Ab3 C3', 'G2 D3 B3 D3 G3 D3 B3 D3', 'C3 G3 Eb4 G3 D4 G3 Eb4 G3', 'G2 D3 B3 D3 G3 D3 B3 D3'].map((b) => b.split(' ').map((n) => n + ':0.5').join(' '))) },
      { inst: 'reed', vol: 0.17, notes: J('-:2 C4:0.5 Eb4:0.5 G4:1', 'Ab4:1.5 G4:0.5 Eb4:2', '-:2 C4:0.5 Eb4:0.5 Ab4:1', 'Bb4:1 Ab4:1 Eb4:2', 'F4:1 Ab4:1 C5:1.5 Bb4:0.5', 'B4:1 D5:1 G4:2', 'C5:1.5 Bb4:0.5 Ab4:1 G4:1', 'F4:1 D4:1 G4:2') },
      { inst: 'strings', vol: 0.1, notes: J('C3+G3+Eb4:8', 'Ab2+Eb3+C4:8', 'F2+C3+Ab3:4', 'G2+D3+B3:4', 'C3+G3+Eb4:4', 'G2+D3+B3:4') },
      { inst: 'bass', vol: 0.18, notes: J('C2:4', 'C2:4', 'Ab1:4', 'Ab1:4', 'F1:4', 'G1:4', 'C2:4', 'G1:4') },
      { inst: 'timp', vol: 0.14, notes: J('C2:3 C2:1', '-:4', 'Ab1:3 Ab1:1', '-:4', 'F2:3 F2:1', 'G1:2 G1:1 G1:1', 'C2:3 C2:1', 'G1:2 G1:2') },
    ],
  },
  // El Tocón: re frigio en cinco. Los gorgojos roen (re-mib-re) y el brote entra torcido, con miedo.
  tocon: {
    bpm: 84, meter: 5,
    tracks: [
      { inst: 'mallet', vol: 0.16, notes: rep(J('D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1', 'D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1', 'D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1', 'D3:1 Eb3:0.5 D3:0.5 Bb3:1 A3:1 F3:1'), 2) },
      { inst: 'reed', vol: 0.16, notes: J('-:5', 'D4:0.5 F4:0.5 A4:1.5 Bb4:0.5 A4:2', '-:3 G4:1 F4:1', 'Eb4:2 D4:3', '-:5', 'A4:0.5 C5:0.5 D5:1.5 Eb5:0.5 D5:2', 'C5:1 Bb4:1 A4:1 G4:2', 'A4:5') },
      { inst: 'strings', vol: 0.1, notes: J('D3+A3:10', 'Eb3+Bb3:5', 'D3+A3:5', 'D3+A3:10', 'C3+G3:5', 'D3+A3:5') },
      { inst: 'bass', vol: 0.18, notes: J('D2:5', 'D2:5', 'Eb2:5', 'D2:5', 'D2:5', 'D2:5', 'C2:5', 'D2:2.5 A1:2.5') },
      { inst: 'wood', vol: 0.05, notes: rep('-:2 D5:0.5 D5:0.5 -:2', 8) },
      { inst: 'timp', vol: 0.12, notes: rep(J('D2:5', '-:5', '-:5', 'D2:3 A1:2'), 2) },
    ],
  },
  // La jefa: el roer en el bajo, sin parar; el brote al revés, con tritono. Y en mitad de la pelea,
  // la trompa canta el brote en mayor: la bellota plantando cara.
  jefa: {
    bpm: 156, meter: 4, noCombat: true,
    tracks: [
      { inst: 'reed', vol: 0.18, notes: J('D5:0.5 -:0.5 D5:0.5 F5:0.5 Eb5:1 D5:1', 'Ab5:1.5 G5:0.5 F5:1 Eb5:1', 'D5:0.5 -:0.5 D5:0.5 F5:0.5 G5:1 Ab5:1', 'A5:3 -:1', 'D6:0.5 -:0.5 D6:0.5 C6:0.5 Bb5:1 A5:1', 'G5:1.5 F5:0.5 Eb5:1 D5:1', 'C#5:1 E5:1 G5:1 Bb5:1', 'A5:3 -:1', rep(R(4), 8).replace(/ /g, ' | ')) },
      { inst: 'horn', vol: 0.2, notes: J('D3:3 -:1', '-:4', 'D3:3 -:1', 'A3:3 -:1', 'D3:3 -:1', '-:4', 'A2:4', 'A2:3 -:1', 'F4:0.5 A4:0.5 C5:1.5 D5:0.5 C5:1', 'A4:1 G4:0.5 A4:0.5 G4:2', 'F4:0.5 Bb4:0.5 D5:1.5 E5:0.5 F5:1', 'E5:1 C#5:1 A4:2', 'D5:1.5 F5:0.5 E5:1 D5:1', 'Bb4:1.5 D5:0.5 C5:1 Bb4:1', 'G4:1 Bb4:1 A4:1 C#5:1', 'E5:2 A5:2') },
      { inst: 'strings', vol: 0.11, notes: J('D3+A3+D4:4', 'D3+Ab3+D4:4', 'D3+A3+D4:4', 'E3+A3+C#4:4', 'D3+A3+D4:4', 'Eb3+G3+Bb3:4', 'E3+G3+C#4:4', 'E3+A3+C#4:4', 'F3+A3+C4:4', 'E3+G3+C4:4', 'F3+Bb3+D4:4', 'E3+A3+C#4:4', 'F3+A3+D4:4', 'F3+Bb3+D4:4', 'G3+Bb3+D4:2 E3+A3+C#4:2', 'E3+A3+C#4:4') },
      { inst: 'bass', vol: 0.21, notes: J(rep('D2:0.5 D2:0.5 F2:0.5 D2:0.5 Ab2:0.5 D2:0.5 G2:0.5 F2:0.5', 6).replace(/F2:0.5 D2:0.5 D2/g, 'F2:0.5 | D2:0.5 D2').replace(/F2:0.5 D2:0.5 D2:0.5 F2/g, 'F2:0.5 D2:0.5 D2:0.5 F2'), 'A1:0.5 A1:0.5 C#2:0.5 A1:0.5 E2:0.5 A1:0.5 G2:0.5 E2:0.5', 'A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1 A2:1', rep('F2:0.5', 8), rep('C2:0.5', 8), rep('Bb1:0.5', 8), rep('A1:0.5', 8), rep('D2:0.5', 8), rep('Bb1:0.5', 8), rep('G1:0.5', 4) + ' ' + rep('A1:0.5', 4), 'A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1 A2:1') },
      { inst: 'kick', vol: 0.2, notes: rep('C2:1 C2:1 C2:0.5 C2:0.5 C2:1', 16) },
      { inst: 'snare', vol: 0.09, notes: rep('-:1 C4:1 -:1 C4:0.5 C4:0.5', 16) },
      { inst: 'timp', vol: 0.15, notes: J(rep(R(4), 7).replace(/ /g, ' | '), 'A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1 A1:1', 'F2:1 -:3', '-:4', 'Bb1:1 -:3', 'A1:1 -:2 A1:1', 'D2:1 -:3', '-:4', 'G1:1 -:1 A1:1 -:1', 'A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1 A1:1') },
    ],
  },
};

// Fanfarrias. Mientras suenan, la música se calla y espera.
export const JINGLES = {
  // objeto grande: el brote sube, cuarto y quinto grado, y arriba la tónica con su brillo de celesta
  item: { bpm: 132, tracks: [
    { inst: 'ocarina', vol: 0.22, notes: 'G5:0.5 B5:0.5 D6:0.5 E6:0.5 D6:1 C6:0.5 E6:0.5 D6:0.5 F#6:0.5 G6:4' },
    { inst: 'horn', vol: 0.24, notes: 'D4:0.5 G4:0.5 B4:0.5 C5:0.5 B4:1 G4:0.5 C5:0.5 A4:0.5 D5:0.5 B4:4' },
    { inst: 'strings', vol: 0.2, notes: 'G3+B3+D4:3 C4+E4+G4:1 D4+F#4+A4:1 G3+B3+D4+G4:4' },
    { inst: 'harp', vol: 0.2, notes: 'G2:0.5 D3:0.5 G3:0.5 B3:0.5 D4:1 C3:0.5 G3:0.5 D3:0.5 A3:0.5 G2+D3+G3+B3:4' },
    { inst: 'celesta', vol: 0.16, notes: '-:5 G5:0.25 B5:0.25 D6:0.25 G6:0.25 B6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' },
    { inst: 'bass', vol: 0.24, notes: 'G2:3 C3:1 D3:1 G2:4' }, { inst: 'timp', vol: 0.24, notes: 'G2:3 C3:1 D3:1 G2:4' }] },
  // la Marcescente: primero su motivo, colgado; luego el brote lo recoge
  leaf: { bpm: 116, tracks: [
    { inst: 'reed', vol: 0.24, notes: 'D5:1 C5:0.5 B4:0.5 A4:2 -:6' },
    { inst: 'horn', vol: 0.24, notes: '-:4 G4:0.5 B4:0.5 D5:0.5 E5:0.5 G5:4' }, { inst: 'ocarina', vol: 0.2, notes: '-:4 B4:0.5 D5:0.5 G5:0.5 A5:0.5 B5:4' },
    { inst: 'strings', vol: 0.2, notes: 'E3+G3+C4:2 F#3+A3+D4:2 G3+B3+D4:1 C4+E4:1 G3+B3+D4+G4:4' }, { inst: 'harp', vol: 0.18, notes: 'C3:0.5 G3:0.5 C4:0.5 E4:0.5 D3:0.5 A3:0.5 D4:0.5 F#4:0.5 G2:0.5 D3:0.5 G3:0.5 B3:0.5 G2+D3+G3+B3+D4:4' },
    { inst: 'celesta', vol: 0.15, notes: '-:6 G5:0.25 B5:0.25 D6:0.25 G6:0.25 B6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' }, { inst: 'bass', vol: 0.22, notes: 'C3:2 D3:2 G2:6' }, { inst: 'timp', vol: 0.2, notes: '-:4 G2:2 G2:4' }] },
  heart: { bpm: 120, tracks: [{ inst: 'celesta', vol: 0.24, notes: 'G5:0.5 B5:0.5 D6:1 E6:0.5 D6:0.5 G6:3' }, { inst: 'harp', vol: 0.2, notes: 'G3:0.5 D4:0.5 G4:1 C4:0.5 D4:0.5 G3+B3+D4+G4:3' }, { inst: 'strings', vol: 0.18, notes: 'G3+B3+D4:2 E3+G3+C4:0.5 F#3+A3+D4:0.5 G3+B3+D4+G4:3' }, { inst: 'bass', vol: 0.2, notes: 'G2:2 C3:0.5 D3:0.5 G2:3' }] },
  secret: { bpm: 168, tracks: [{ inst: 'celesta', vol: 0.24, notes: 'D5:0.5 A5:0.5 F#5:0.5 B5:0.5 A5:0.5 D6:0.5 C#6:0.5 E6:0.5 F#6:3' }, { inst: 'ocarina', vol: 0.14, notes: '-:2 F#5:0.5 A5:0.5 A5:0.5 C#6:0.5 D6:3' }, { inst: 'strings', vol: 0.16, notes: 'D3+A3:2 G3+B3:2 D3+F#3+A3+D4:3' }, { inst: 'bass', vol: 0.2, notes: 'D2:2 G2:2 D2:3' }] },
  small: { bpm: 150, tail: 0.1, tracks: [{ inst: 'celesta', vol: 0.26, notes: 'D5:0.25 G5:0.25 B5:0.25 D6:1' }, { inst: 'harp', vol: 0.16, notes: 'G3+D4:1.75' }] },
  boss: { bpm: 100, tracks: [{ inst: 'strings', vol: 0.24, notes: 'D2+Ab2+D3:2 Eb2+A2+Eb3:2.5' }, { inst: 'horn', vol: 0.24, notes: 'D3:1 Eb3:0.5 D3:0.5 Eb3:2.5' }, { inst: 'timp', vol: 0.3, notes: 'D2:2 D2:0.5 D2:2' }] },
  // victoria: el brote entero, en trompa, con todo detrás
  win: { bpm: 132, tracks: [
    { inst: 'horn', vol: 0.26, notes: 'G4:0.5 B4:0.5 D5:1.5 E5:0.5 D5:1 G5:1 F#5:0.5 E5:0.5 D5:1 B4:1 C5:1 E5:1 D5:1 F#5:1 G5:4' }, { inst: 'ocarina', vol: 0.18, notes: 'B4:0.5 D5:0.5 G5:1.5 G5:0.5 G5:1 B5:1 A5:0.5 G5:0.5 G5:1 D5:1 E5:1 G5:1 F#5:1 A5:1 B5:4' },
    { inst: 'strings', vol: 0.2, notes: 'G3+B3+D4:4 G3+B3+D4:2 E3+G3+B3:2 E3+G3+C4:2 F#3+A3+D4:2 G3+B3+D4+G4:4' }, { inst: 'harp', vol: 0.18, notes: 'G2:0.5 D3:0.5 G3:0.5 B3:0.5 D4:0.5 B3:0.5 G3:0.5 D3:0.5 G2:0.5 D3:0.5 G3:0.5 B3:0.5 E3:0.5 B3:0.5 E4:0.5 G4:0.5 C3:0.5 G3:0.5 C4:0.5 E4:0.5 D3:0.5 A3:0.5 D4:0.5 F#4:0.5 G2+D3+G3+B3+D4:4' },
    { inst: 'celesta', vol: 0.15, notes: '-:12 G5:0.25 B5:0.25 D6:0.25 G6:0.25 B6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' }, { inst: 'bass', vol: 0.24, notes: 'G2:4 G2:2 E2:2 C3:2 D3:2 G2:4' }, { inst: 'timp', vol: 0.24, notes: 'G2:1 -:3 G2:1 -:1 E2:1 -:1 C3:1 -:1 D3:0.5 D3:0.5 D3:1 G2:4' }] },
  // caer: la hoja baja y se queda en una quinta hueca
  down: { bpm: 80, tracks: [{ inst: 'reed', vol: 0.2, notes: 'D5:1 C5:1 Bb4:1 A4:3' }, { inst: 'strings', vol: 0.16, notes: 'G3+Bb3+D4:3 D3+A3:3' }, { inst: 'celesta', vol: 0.1, notes: '-:3 A5:0.5 D5:0.5 A4:2' }] },
  // citas que asoman por encima de la música
  leafSays: { bpm: 110, tracks: [{ inst: 'celesta', vol: 0.11, notes: 'D6:0.5 C6:0.5 B5:0.5 A5:1.5' }] },
  sister: { bpm: 96, tracks: [{ inst: 'celesta', vol: 0.15, notes: 'E5:0.5 G5:0.5 B5:1.5 C6:0.5 B5:2' }, { inst: 'strings', vol: 0.1, notes: 'E3+G3+B3:5' }] },
  jayCall: { bpm: 140, tracks: [{ inst: 'ocarina', vol: 0.16, notes: 'D6:0.25 A6:0.5 -:0.25 D6:0.25 A6:0.75' }] },
};

// Efectos: cada uno es una pequeña receta de tonos y ruido.
export function makeSfx(a) {
  const t = (o) => a.tone(o), n = (o) => a.noise(o);
  return {
    slash: () => { n({ d: 0.16, f: 5200, f2: 900, q: 0.8, vol: 0.34 }); t({ f: 900, f2: 300, d: 0.1, type: 'triangle', vol: 0.06 }); },
    spin: () => { n({ d: 0.38, f: 900, f2: 5600, q: 0.7, vol: 0.36 }); n({ d: 0.3, f: 5000, f2: 800, q: 1, vol: 0.2, at: 0.16 }); },
    hit: () => { n({ d: 0.09, f: 1600, q: 0.6, vol: 0.5 }); t({ f: 240, f2: 90, d: 0.12, type: 'square', vol: 0.16 }); },
    bosshit: () => { n({ d: 0.14, f: 900, q: 0.5, vol: 0.6 }); t({ f: 160, f2: 50, d: 0.25, type: 'sawtooth', vol: 0.2 }); t({ f: 880, f2: 660, d: 0.2, type: 'triangle', vol: 0.12 }); },
    clink: () => { t({ f: 2400, f2: 2000, d: 0.09, type: 'square', vol: 0.09 }); t({ f: 3300, d: 0.14, vol: 0.08 }); },
    cut: () => { n({ d: 0.12, f: 3800, f2: 1500, q: 1.4, vol: 0.3 }); },
    rustle: () => { n({ d: 0.1, f: 4500, q: 2, vol: 0.07 }); },
    poof: () => { n({ d: 0.3, f: 700, f2: 180, q: 0.5, vol: 0.4 }); t({ f: 300, f2: 700, d: 0.16, type: 'triangle', vol: 0.1 }); },
    hurt: () => { t({ f: 520, f2: 180, d: 0.26, type: 'square', vol: 0.16 }); n({ d: 0.12, f: 1000, q: 0.6, vol: 0.3 }); },
    block: () => { t({ f: 190, f2: 120, d: 0.14, type: 'triangle', vol: 0.4 }); t({ f: 1500, f2: 1100, d: 0.07, type: 'square', vol: 0.07 }); n({ d: 0.06, f: 2600, q: 1, vol: 0.2 }); },
    guard: () => { t({ f: 300, f2: 220, d: 0.07, type: 'triangle', vol: 0.14 }); },
    roll: () => { n({ d: 0.3, f: 500, f2: 1400, q: 0.9, vol: 0.2 }); },
    hop: () => { t({ f: 300, f2: 620, d: 0.12, type: 'triangle', vol: 0.12 }); },
    land: () => { t({ f: 150, f2: 70, d: 0.12, vol: 0.28 }); n({ d: 0.08, f: 500, q: 0.6, vol: 0.14 }); },
    stepWood: () => { t({ f: 190 + Math.random() * 60, f2: 120, d: 0.04, type: 'triangle', vol: 0.07 }); },
    parry: () => { t({ f: 1250, f2: 2500, d: 0.1, type: 'triangle', vol: 0.26 }); t({ f: 1880, d: 0.34, type: 'sine', vol: 0.16, at: 0.05 }); n({ d: 0.07, f: 3200, q: 1.2, vol: 0.2 }); },
    crit: () => { t({ f: 900, f2: 1700, d: 0.09, type: 'square', vol: 0.08 }); t({ f: 2200, d: 0.16, type: 'triangle', vol: 0.1, at: 0.04 }); },
    gust: () => { n({ d: 0.6, f: 500, f2: 2600, q: 0.5, vol: 0.36 }); n({ d: 0.4, f: 2400, f2: 700, q: 0.6, vol: 0.2, at: 0.15 }); },
    bonk: () => { t({ f: 240, f2: 90, d: 0.16, type: 'triangle', vol: 0.4 }); t({ f: 900, f2: 500, d: 0.05, type: 'square', vol: 0.06 }); n({ d: 0.07, f: 900, q: 0.7, vol: 0.22 }); },
    crack: () => { n({ d: 0.12, f: 1600, f2: 500, q: 0.8, vol: 0.34 }); t({ f: 420, f2: 160, d: 0.1, type: 'square', vol: 0.1 }); },
    push: () => { n({ d: 0.22, f: 260, f2: 180, q: 0.8, vol: 0.2 }); },
    click: () => { t({ f: 520, f2: 380, d: 0.06, type: 'square', vol: 0.1 }); t({ f: 260, d: 0.1, type: 'triangle', vol: 0.18, at: 0.03 }); },
    whirr: () => { n({ d: 0.5, f: 900, f2: 2200, q: 2, vol: 0.14 }); },
    chirp: () => { const f = 2400 + Math.random() * 1400; t({ f, f2: f * 1.25, d: 0.06, vol: 0.035 }); t({ f: f * 1.1, f2: f * 0.9, d: 0.07, vol: 0.03, at: 0.09 }); if (Math.random() < 0.5) t({ f: f * 1.2, f2: f, d: 0.05, vol: 0.025, at: 0.19 }); },
    croak: () => { t({ f: 130, f2: 170, d: 0.1, type: 'sawtooth', vol: 0.035 }); t({ f: 150, f2: 190, d: 0.12, type: 'sawtooth', vol: 0.03, at: 0.14 }); },
    creak: () => { t({ f: 90 + Math.random() * 30, f2: 70, d: 0.5, type: 'sawtooth', vol: 0.025 }); },
    brook: () => { n({ d: 0.9, f: 900 + Math.random() * 700, f2: 1500 + Math.random() * 600, q: 0.7, vol: 0.03, attack: 0.3 }); },
    step: () => { n({ d: 0.04, f: 1300 + Math.random() * 500, q: 1.2, vol: 0.05 }); },
    splash: () => { n({ d: 0.4, f: 1800, f2: 500, q: 0.5, vol: 0.34 }); t({ f: 500, f2: 150, d: 0.2, vol: 0.1 }); },
    dew: () => { t({ f: 1400 + Math.random() * 200, f2: 2100, d: 0.12, vol: 0.14 }); t({ f: 2800, d: 0.18, vol: 0.06, at: 0.05 }); },
    heart: () => { t({ f: 660, d: 0.12, type: 'triangle', vol: 0.18 }); t({ f: 990, d: 0.22, type: 'triangle', vol: 0.18, at: 0.09 }); },
    alert: () => { t({ f: 700, f2: 1100, d: 0.09, type: 'square', vol: 0.07 }); t({ f: 1100, f2: 1500, d: 0.09, type: 'square', vol: 0.07, at: 0.1 }); },
    windup: () => { t({ f: 120, f2: 320, d: 0.5, type: 'sawtooth', vol: 0.09 }); },
    charge: () => { n({ d: 0.4, f: 400, f2: 1600, q: 0.8, vol: 0.22 }); },
    buzz: () => { t({ f: 210, f2: 380, d: 0.55, type: 'sawtooth', vol: 0.1 }); },
    dive: () => { t({ f: 520, f2: 200, d: 0.4, type: 'sawtooth', vol: 0.1 }); },
    spit: () => { t({ f: 300, f2: 110, d: 0.14, type: 'square', vol: 0.14 }); n({ d: 0.1, f: 800, q: 0.7, vol: 0.2 }); },
    lock: () => { t({ f: 1200, d: 0.05, type: 'square', vol: 0.06 }); t({ f: 1600, d: 0.07, type: 'square', vol: 0.06, at: 0.05 }); },
    talk: () => { t({ f: 420 + Math.random() * 160, d: 0.045, type: 'triangle', vol: 0.09 }); },
    talkLow: () => { t({ f: 190 + Math.random() * 60, d: 0.06, type: 'triangle', vol: 0.12 }); },
    talkHigh: () => { t({ f: 700 + Math.random() * 300, d: 0.035, type: 'square', vol: 0.035 }); },
    next: () => { t({ f: 900, f2: 1250, d: 0.07, vol: 0.1 }); },
    menu: () => { t({ f: 640, d: 0.05, type: 'triangle', vol: 0.1 }); },
    shine: () => { for (let k = 0; k < 6; k++) t({ f: 1320 * Math.pow(1.19, k), d: 0.45, vol: 0.045, at: k * 0.035 }); n({ d: 0.7, f: 3500, f2: 9000, q: 1, vol: 0.1 }); },
    rattle: () => { for (let k = 0; k < 3; k++) { n({ d: 0.04, f: 900, q: 3, vol: 0.26, at: k * 0.05 }); t({ f: 170, d: 0.05, type: 'square', vol: 0.06, at: k * 0.05 }); } },
    open: () => { t({ f: 200, f2: 420, d: 0.3, type: 'triangle', vol: 0.2 }); n({ d: 0.25, f: 600, f2: 1800, q: 1, vol: 0.14 }); },
    bell: () => { for (const [f, v] of [[1320, 0.16], [1980, 0.08], [2640, 0.05]]) t({ f, d: 1.2, vol: v }); },
    gate: () => { n({ d: 0.8, f: 180, f2: 90, q: 0.6, vol: 0.5 }); t({ f: 70, f2: 45, d: 0.8, type: 'sawtooth', vol: 0.16 }); },
    crash: () => { n({ d: 0.5, f: 300, f2: 80, q: 0.4, vol: 0.7 }); t({ f: 90, f2: 35, d: 0.45, type: 'sawtooth', vol: 0.3 }); },
    roar: () => { t({ f: 160, f2: 70, d: 0.9, type: 'sawtooth', vol: 0.26 }); t({ f: 233, f2: 95, d: 0.9, type: 'square', vol: 0.12 }); n({ d: 0.9, f: 500, f2: 200, q: 0.7, vol: 0.3 }); },
    bosswind: () => { t({ f: 60, f2: 240, d: 0.85, type: 'sawtooth', vol: 0.2 }); n({ d: 0.8, f: 200, f2: 900, q: 1, vol: 0.14 }); },
    bosscharge: () => { n({ d: 0.9, f: 300, f2: 1400, q: 0.7, vol: 0.34 }); },
    throw: () => { n({ d: 0.25, f: 1500, f2: 4200, q: 1.5, vol: 0.2 }); },
    catch: () => { t({ f: 800, f2: 1300, d: 0.06, type: 'triangle', vol: 0.12 }); },
    jay: () => { for (let k = 0; k < 3; k++) { n({ d: 0.22, f: 2400, f2: 1700, q: 3, vol: 0.4, at: k * 0.3 }); t({ f: 1900, f2: 1300, d: 0.2, type: 'sawtooth', vol: 0.05, at: k * 0.3 }); } },
    flap: () => { n({ d: 0.22, f: 300, f2: 900, q: 0.6, vol: 0.4 }); },
    tock: () => { t({ f: 520, f2: 480, d: 0.09, type: 'triangle', vol: 0.34 }); t({ f: 1040, d: 0.05, vol: 0.1 }); },
    hollow: () => { t({ f: 240, f2: 200, d: 0.22, type: 'sine', vol: 0.3 }); n({ d: 0.12, f: 500, q: 4, vol: 0.2 }); },
    grow: () => { for (let k = 0; k < 8; k++) t({ f: 400 * Math.pow(1.122, k * 2), d: 0.18, type: 'triangle', vol: 0.1, at: k * 0.11 }); },
    wind: () => { n({ d: 2.2, f: 300, f2: 900, q: 0.8, vol: 0.2, attack: 0.8 }); },
  };
}

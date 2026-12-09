// Música y efectos. Cada tema lleva varias voces independientes (melodía, contracanto, bajo),
// y el motivo de Cascabillo (tercera que sube, cae una cuarta) reaparece transformado.
const rep = (s, n) => Array(n).fill(s).join(' ');

export const SONGS = {
  // 3/4, pastoral. Sol mixolidio con un fa natural que se cuela.
  claro: {
    bpm: 118,
    tracks: [
      { inst: 'flute', vol: 0.2, notes: 'B4:1 D5:1 A4:1 G4:2 E4:1 F#4:1 G4:1 A4:1 D4:3 B4:1 D5:1 E5:1 F#5:2 D5:1 E5:1 C5:1 A4:1 B4:3 G5:1.5 F#5:0.5 E5:1 D5:2 B4:1 C5:1 E5:1 D5:1 A4:2 -:1 B4:1 D5:1 A4:1 G4:1 E4:1 C5:1 B4:1.5 A4:0.5 F#4:1 G4:3' },
      { inst: 'mallet', vol: 0.16, notes: 'G3:1.5 B3:1.5 C4:1 B3:1 G3:1 A3:1.5 C4:1.5 B3:1 A3:1 F#3:1 G3:1.5 B3:1.5 A3:1 D4:1 F#4:1 A3:1 E3:1 F3:1 G3:1 D3:1 G3:1 E3:1.5 G3:1.5 B3:1 G3:1 D3:1 A3:1 C4:1 F#3:1 D3:1 F#3:1 A3:1 G3:1.5 B3:1.5 C4:1 G3:1 E3:1 D3:1 F#3:1 D4:1 G3:1 B3:1 D4:1' },
      { inst: 'bass', vol: 0.2, notes: 'G2:3 C3:3 A2:3 D3:3 G2:3 D3:3 A2:2 F2:1 G2:3 E2:3 G2:3 A2:3 D2:3 G2:3 C3:3 D3:3 G2:3' },
      { inst: 'pad', vol: 0.07, notes: 'B3+D4:6 A3+C4:3 A3+D4:3 B3+D4:3 A3+F#4:3 A3+C4:3 B3+D4:3 G3+B3:6 E3+A3:3 F#3+A3:3 B3+D4:3 G3+C4:3 F#3+A3:3 G3+B3:3' },
    ],
  },
  // La mixolidio, a galope: una cuesta abajo que no frena.
  hondonada: {
    bpm: 132,
    tracks: [
      { inst: 'flute', vol: 0.19, notes: 'E5:1 A5:0.5 G5:0.5 F#5:1 E5:1 D5:0.5 E5:0.5 F#5:1 A4:2 E5:1 A5:0.5 B5:0.5 C#6:1 A5:1 G5:0.5 F#5:0.5 E5:1 D5:2 F#5:1 G5:0.5 A5:0.5 B5:1 A5:1 G5:0.5 E5:0.5 D5:1 E5:2 A5:1 G5:0.5 E5:0.5 D5:1 C#5:1 B4:0.5 C#5:0.5 A4:3' },
      { inst: 'pluck', vol: 0.14, notes: rep('A3:0.5 E4:0.5 A4:0.5 E4:0.5 G3:0.5 D4:0.5 G4:0.5 D4:0.5', 8) },
      { inst: 'bass', vol: 0.2, notes: 'A2:2 G2:2 A2:2 G2:2 A2:2 G2:2 A2:2 G2:2 D2:2 E2:2 A2:2 E2:2 D2:2 E2:2 A2:4' },
      { inst: 'shaker', vol: 0.05, notes: rep('C4:0.5 C4:0.25 C4:0.25', 32) },
      { inst: 'kick', vol: 0.15, notes: rep('C2:1 -:1', 16) },
    ],
  },
  // Mi lidio: un ostinato de gotas y una flauta que flota por encima.
  helechal: {
    bpm: 96,
    tracks: [
      { inst: 'mallet', vol: 0.15, notes: rep('E3:0.5 B3:0.5 F#4:0.5 B3:0.5 A#3:0.5 F#4:0.5 B3:0.5 G#3:0.5', 6) },
      { inst: 'flute', vol: 0.17, notes: '-:2 B4:1.5 A#4:0.5 F#4:2 G#4:1 B4:1 E5:3 -:1 D#5:1.5 C#5:0.5 B4:2 A#4:1 G#4:1 F#4:2 E4:2 -:2' },
      { inst: 'pad', vol: 0.08, notes: 'E3+B3:6 F#3+C#4:6 E3+G#3:6 D#3+B3:6' },
      { inst: 'bass', vol: 0.17, notes: 'E2:6 F#2:6 C#2:6 B1:6' },
    ],
  },
  // 3/4 en fa: un vals de agua quieta.
  charca: {
    bpm: 88,
    tracks: [
      { inst: 'pluck', vol: 0.14, notes: rep('F3:1 C4:1 A4:1 C4:1 G3:1 D4:1 Bb3:1 F4:1 D5:1 F4:1 C4:1 E4:1', 2) },
      { inst: 'flute', vol: 0.17, notes: 'A5:2 G5:1 F5:2 C5:1 D5:1.5 F5:0.5 G5:1 A5:3 C6:2 A5:1 G5:2 F5:1 D5:1.5 C5:0.5 D5:1 F5:3' },
      { inst: 'bass', vol: 0.18, notes: 'F2:3 F2:3 G2:3 Bb2:3 F2:3 F2:3 Bb2:3 C2:3' },
      { inst: 'shaker', vol: 0.04, notes: rep('-:1 C4:0.5 C4:0.5 C4:1', 8) },
    ],
  },
  // Do menor, lento: tierra encima y algo que rueda al fondo.
  madriguera: {
    bpm: 72,
    tracks: [
      { inst: 'mallet', vol: 0.16, notes: rep('C3:1 G3:1 Eb3:1 G3:1 Ab2:1 Eb3:1 C3:1 Eb3:1', 3) },
      { inst: 'flute', vol: 0.14, notes: '-:4 G4:2 Ab4:1 G4:1 Eb4:3 -:1 C5:2 Bb4:1 Ab4:1 G4:3 -:1 F4:2 Eb4:2' },
      { inst: 'pad', vol: 0.09, notes: 'C3+G3:8 Ab2+Eb3:8 F2+C3:4 G2+D3:4' },
      { inst: 'bass', vol: 0.18, notes: 'C2:4 C2:4 Ab1:4 Ab1:4 F1:4 G1:4' },
      { inst: 'kick', vol: 0.12, notes: rep('C2:3 C2:1', 6) },
    ],
  },
  // 4/4, re dórico, con síncopas y una voz media que camina.
  arroyo: {
    bpm: 112,
    tracks: [
      { inst: 'flute', vol: 0.19, notes: 'D5:1.5 E5:0.5 F5:1 A5:1 G5:1.5 E5:0.5 C5:2 D5:0.5 E5:0.5 F5:0.5 G5:0.5 A5:1 C6:1 B5:1.5 A5:0.5 G5:1 E5:1 F5:1.5 G5:0.5 A5:1 D5:1 E5:1 C5:1 D5:0.5 E5:0.5 G5:1 F5:1 E5:0.5 D5:0.5 C5:1 B4:1 D5:3 -:1' },
      { inst: 'pluck', vol: 0.15, notes: '-:0.5 A3:0.5 D4:1 C4:0.5 D4:0.5 F4:1 E4:1 -:0.5 G3:0.5 C4:1 E4:0.5 D4:0.5 A3:1 D4:0.5 C4:0.5 -:0.5 F4:0.5 E4:1 G4:1 D4:0.5 B3:0.5 E4:1 G3:1 -:0.5 A3:0.5 D4:1 F4:0.5 E4:0.5 D4:1 C4:1 G3:0.5 A3:0.5 B3:1 C4:1 D4:1 A3:1 G3:0.5 A3:0.5 G3:1 D4:0.5 A3:0.5 F3:0.5 A3:0.5 D4:1 -:1' },
      { inst: 'bass', vol: 0.2, notes: 'D2:1.5 D2:0.5 A2:2 C2:1.5 C2:0.5 G2:2 D2:2 F2:2 G2:2 E2:2 D2:1.5 D2:0.5 A2:2 C2:2 G2:2 D2:1 F2:1 G2:1 A2:1 D2:3 -:1' },
      { inst: 'shaker', vol: 0.05, notes: rep('-:0.5 C4:0.5 -:0.5 C4:0.25 C4:0.25', 16) },
      { inst: 'kick', vol: 0.16, notes: rep('C2:2.5 C2:1.5', 8) },
    ],
  },
  // 5/4, re frigio: un ostinato de madera y una flauta que casi no se atreve.
  tocon: {
    bpm: 80,
    tracks: [
      { inst: 'mallet', vol: 0.17, notes: rep('D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1 D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1 D3:1 Eb3:0.5 D3:0.5 A3:1 G3:1 Eb3:1 D3:1 Eb3:0.5 D3:0.5 Bb3:1 A3:1 F3:1', 2) },
      { inst: 'flute', vol: 0.15, notes: '-:5 A4:2 Bb4:1 A4:2 -:2 D5:1.5 C5:0.5 A4:1 Bb4:3 -:2 -:5 D5:2 Eb5:1 D5:2 -:1 F5:1.5 Eb5:0.5 C5:1 A4:1 G4:2 A4:3' },
      { inst: 'pad', vol: 0.09, notes: 'D3+A3:10 Eb3+Bb3:10 D3+A3:10 C3+G3:10' },
      { inst: 'bass', vol: 0.18, notes: 'D2:5 D2:5 Eb2:5 Eb2:5 D2:5 D2:5 C2:5 C2:2.5 A1:2.5' },
    ],
  },
  // El motivo invertido y con tritono, sobre un bajo que no para.
  jefa: {
    bpm: 152,
    tracks: [
      { inst: 'flute', vol: 0.17, notes: 'D5:0.5 -:0.5 D5:0.5 F5:0.5 Eb5:1 D5:1 Ab5:1.5 G5:0.5 F5:1 Eb5:1 D5:0.5 -:0.5 D5:0.5 F5:0.5 G5:1 Ab5:1 A5:2 -:0.5 A4:0.5 C5:0.5 Eb5:0.5 F5:0.5 -:0.5 F5:0.5 Ab5:0.5 G5:1 F5:1 C6:1.5 Bb5:0.5 Ab5:1 G5:1 F5:0.5 Eb5:0.5 D5:0.5 C5:0.5 Bb4:1 A4:1 D5:2 -:2' },
      { inst: 'pluck', vol: 0.16, notes: 'A3:1 -:1 Bb3:1 A3:1 C4:1 Bb3:1 Ab3:1 G3:1 A3:1 -:1 Bb3:1 C4:1 C#4:2 -:2 C4:1 -:1 Db4:1 C4:1 Eb4:1 D4:1 C4:1 Bb3:1 A3:1 G3:1 F3:1 E3:1 A3:2 -:2' },
      { inst: 'bass', vol: 0.22, notes: rep('D2:0.5 D2:0.5 F2:0.5 D2:0.5 Ab2:0.5 D2:0.5 G2:0.5 F2:0.5', 6) + ' Bb1:0.5 Bb1:0.5 D2:0.5 Bb1:0.5 A1:0.5 A1:0.5 C#2:0.5 E2:0.5 D2:0.5 D2:0.5 F2:0.5 D2:0.5 A2:0.5 G2:0.5 F2:0.5 E2:0.5' },
      { inst: 'kick', vol: 0.2, notes: rep('C2:1 C2:1 C2:0.5 C2:0.5 C2:1', 8) },
      { inst: 'snare', vol: 0.09, notes: rep('-:1 C4:1 -:1 C4:0.5 C4:0.5', 8) },
    ],
  },
  // El tema del Claro, más lento y en mayor claro, para la cima y el final.
  final: {
    bpm: 84,
    tracks: [
      { inst: 'flute', vol: 0.2, notes: 'B4:1 D5:1 A4:1 G4:2 E4:1 F#4:1 G4:1 A4:1 D5:3 B4:1 D5:1 E5:1 G5:2 F#5:1 E5:1.5 D5:0.5 C5:1 D5:3 G5:1.5 F#5:0.5 E5:1 D5:2 B4:1 C5:1 E5:1 D5:1 B4:3 B4:1 D5:1 A4:1 G4:2 E4:1 A4:1.5 G4:0.5 F#4:1 G4:3' },
      { inst: 'pluck', vol: 0.12, notes: 'G3:1 D4:1 B3:1 E3:1 B3:1 G3:1 D3:1 A3:1 F#3:1 G3:1 B3:1 D4:1 G3:1 D4:1 B3:1 E3:1 B3:1 G4:1 C4:1 G3:1 E4:1 D3:1 A3:1 F#4:1 E3:1 B3:1 G4:1 G3:1 D4:1 B3:1 C3:1 G3:1 E4:1 G3:1 D4:1 B3:1 G3:1 D4:1 B3:1 E3:1 B3:1 G3:1 D3:1 A3:1 C4:1 G3:1 B3:1 D4:1' },
      { inst: 'pad', vol: 0.1, notes: 'G3+B3+D4:3 E3+G3+B3:3 D3+F#3+A3:3 G3+B3+D4:3 G3+B3+D4:3 E3+G3+B3:3 C3+E3+G3:3 D3+F#3+A3:3 E3+G3+B3:3 G3+B3+D4:3 C3+E3+G3:3 G3+B3+D4:3 G3+B3+D4:3 E3+G3+B3:3 D3+A3+C4:3 G3+B3+D4:3' },
      { inst: 'bass', vol: 0.2, notes: 'G2:3 E2:3 D2:3 G2:3 G2:3 E2:3 C2:3 D2:3 E2:3 G2:3 C2:3 G2:3 G2:3 E2:3 D2:3 G2:3' },
    ],
  },
};

export const JINGLES = {
  item: { bpm: 132, tracks: [
    { inst: 'flute', vol: 0.26, notes: 'G4:0.5 B4:0.5 D5:0.5 F#5:0.5 A5:0.5 G5:0.5 B5:3.5' }, { inst: 'flute', vol: 0.15, notes: 'D4:0.5 G4:0.5 B4:0.5 D5:0.5 F#5:0.5 E5:0.5 G5:3.5' },
    { inst: 'pluck', vol: 0.2, notes: 'G3:0.5 D4:0.5 G4:0.5 A4:0.5 C5:0.5 D5:0.5 G3+D4+G4+B4:3.5' }, { inst: 'pad', vol: 0.13, notes: 'G3+B3+D4:1.5 C4+E4+G4:0.75 D4+F#4+A4:0.75 G3+B3+D4+G4:3.5' },
    { inst: 'mallet', vol: 0.16, notes: '-:3 G5:0.25 B5:0.25 D6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' }, { inst: 'bass', vol: 0.24, notes: 'G2:1.5 C3:0.75 D3:0.75 G2:3.5' }, { inst: 'kick', vol: 0.26, notes: 'C2:1.5 C2:0.75 C2:0.75 C2:3.5' }] },
  heart: { bpm: 120, tracks: [{ inst: 'flute', vol: 0.24, notes: 'D5:0.5 G5:0.5 B5:0.5 D6:3' }, { inst: 'flute', vol: 0.13, notes: 'B4:0.5 D5:0.5 G5:0.5 B5:3' }, { inst: 'pad', vol: 0.15, notes: 'G3+B3+D4:1.5 G3+B3+D4+G4:3' }, { inst: 'mallet', vol: 0.15, notes: '-:1.5 G5:0.25 B5:0.25 D6:0.25 G6:2.25' }, { inst: 'bass', vol: 0.2, notes: 'G2:4.5' }] },
  secret: { bpm: 168, tracks: [{ inst: 'mallet', vol: 0.24, notes: 'D5:0.5 A5:0.5 F#5:0.5 B5:0.5 A5:0.5 D6:0.5 C#6:0.5 E6:0.5 F#6:3' }, { inst: 'flute', vol: 0.14, notes: '-:2 F#5:0.5 A5:0.5 A5:0.5 C#6:0.5 D6:3' }, { inst: 'pad', vol: 0.13, notes: 'D3+A3:2 G3+B3:2 D3+F#3+A3+D4:3' }, { inst: 'bass', vol: 0.2, notes: 'D2:2 G2:2 D2:3' }] },
  small: { bpm: 150, tracks: [{ inst: 'mallet', vol: 0.26, notes: 'D5:0.25 G5:0.25 B5:0.25 D6:1' }] },
  boss: { bpm: 100, tracks: [{ inst: 'pad', vol: 0.2, notes: 'D2+Ab2:2 Eb2+A2:2.5' }, { inst: 'kick', vol: 0.3, notes: 'C2:2 C2:0.5 C2:2' }] },
  win: { bpm: 126, tracks: [{ inst: 'flute', vol: 0.25, notes: 'D5:0.5 D5:0.25 D5:0.25 G5:1 B5:0.5 A5:0.5 G5:0.5 A5:0.5 B5:0.5 D6:3' }, { inst: 'pluck', vol: 0.2, notes: 'G3:0.5 B3:0.5 D4:1 E4:1 C4:1 D4:0.5 F#4:0.5 G3+B3+D4+G4:3' }, { inst: 'bass', vol: 0.24, notes: 'G2:2 E2:1 C2:1 D2:1 G2:3' }] },
  down: { bpm: 90, tracks: [{ inst: 'flute', vol: 0.2, notes: 'D5:1 Bb4:1 G4:1 Eb4:2.5' }, { inst: 'pad', vol: 0.12, notes: 'G3+Bb3:2 Eb3+G3:3.5' }] },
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

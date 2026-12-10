// Música. Todo sale de dos motivos:
//  · el de Cascabillo, «el brote»: 1-3-5-6-5, una tríada que sube, se asoma un grado más y vuelve;
//  · el de la Marcescente, «la hoja que no cae»: 5-4-3-2, baja y se queda colgada en el segundo grado.
//    No resuelve nunca… hasta la cima, donde por fin cae a la tónica.
// La melodía y los contracantos van escritos a mano; el arpa, la cuerda y el bajo salen del cifrado (compose.js).
// Recursos de la casa: bajo que desciende por grados bajo el brote, el iv menor prestado (la nostalgia),
// dominante secundaria hacia el IV, retardos 4-3 en las cadencias y la cadencia heroica bVI-bVII-I.
import { J, bass, chart, glit, guide, harp, pad, pizz, rep, score, tr } from './compose.js';

// ---------------------------------------------------------------- el tema (sol mayor, 4/4)
const cI = chart('G | Cadd9/G | G | Dsus4 D', 4);
const cA = chart('G | D/F# | Em7 | G/D | C | G/B | Am7 | Dsus4 D', 4);            // el bajo baja de sol a la
const cA2 = chart('G | D/F# | Em7 | Bm7 | C | Cm6 | G/D D7 | G', 4);              // …y el iv menor antes de cerrar
const cB = chart('Em | Cmaj7 | G/B | D | Em | C | F | Dsus4 D', 4);               // la hoja: relativo menor y un bVII
const cBend = chart('Em | Cmaj7 | G/B | D | Em | C | Am7 D7 | G', 4);
const cA3 = chart('G | D/F# | Em7 | G7/D | C | Cm6 | G/D | Eb F | G | G', 4);     // V7/IV, iv menor y bVI-bVII-I
const mA = J('D5:1.5 E5:0.5 D5:1 B4:1', 'A4:1.5 B4:0.5 A4:1 F#4:0.5 A4:0.5', 'G4:1.5 A4:0.5 B4:1 D5:1', '(A4)B4:3 G4:0.5 B4:0.5', 'E5:1.5 F#5:0.5 G5:1 E5:1', 'D5:1.5 E5:0.5 D5:1 B4:1', 'C5:1 E5:1 A4:1 C5:1', 'B4:2 A4:1 G4:0.5 B4:0.5');
const mA2 = J('D5:1.5 E5:0.5 D5:1 B4:1', 'A4:1.5 B4:0.5 A4:1 D5:1', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'F#5:2 D5:1 B4:1', 'E5:1.5 F#5:0.5 G5:2', 'Eb5:1 G5:1 Eb5:1 C5:1', 'D5:1.5 B4:0.5 A4:1 C5:1', 'G4:3 -:1');
const mB = J('B4:1.5 A4:0.5 G4:1 F#4:1', 'F#4:3 G4:0.5 A4:0.5', 'D5:1.5 C5:0.5 B4:1 A4:1', 'A4:3 B4:0.5 D5:0.5', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'E5:1 D5:0.5 C5:0.5 E5:2', 'F5:1.5 E5:0.5 C5:1 A4:1', 'A4:3 G4:0.5 B4:0.5');
const mBend = J('B4:1.5 A4:0.5 G4:1 F#4:1', 'F#4:3 G4:0.5 A4:0.5', 'D5:1.5 C5:0.5 B4:1 A4:1', 'A4:3 B4:0.5 D5:0.5', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'E5:1 D5:0.5 C5:0.5 E5:2', 'D5:1.5 C5:0.5 B4:1 A4:1', 'G4:4~');   // la hoja, por fin, cae
const mA3 = J('D5:1.5 E5:0.5 D5:1 B4:1', 'A4:1.5 B4:0.5 A4:1 D5:1', 'G5:1.5 F#5:0.5 E5:1 D5:1', 'F5:2 D5:1 B4:1', 'E5:1.5 F#5:0.5 G5:2', 'Eb5:1 G5:1 C6:1 A5:1', 'B5:2 D6:2', 'G5:1 Bb5:1 A5:1 C6:1', 'D6:4~', 'D6:2 -:1 G4:0.5 B4:0.5');
// contracanto: notas guía en movimiento contrario, con su retardo al final
const kA = J('B4:2 G4:2', 'A4:2 F#4:1 A4:1', 'G4:2 D4:1 G4:1', 'D4:1 G4:1 B4:2', 'G4:2 C5:1 G4:1', 'G4:2 D4:2', 'E4:1 G4:1 E4:2', 'G4:2 F#4:2');
const kA3 = J('B4:2 G4:2', 'A4:2 F#4:2', 'G4:2 B4:2', 'B4:2 F4:2', 'E4:2 G4:2', 'Eb4:2 G4:2', 'G4:2 B4:2', 'Bb4:2 A4:2', 'B4:4~', 'B4:3 -:1');
const echo = J('-:4', '-:2 B5:0.5_ E6:0.5_ G6:1', '-:4', '-:2 A5:0.5_ D6:0.5_ F#6:1', '-:4', '-:2 G5:0.5_ C6:0.5_ E6:1', '-:4', '-:4');
const timpA3 = J('G2:1^ -:3', '-:4', '-:4', 'G2:1 -:2 G2:1', 'C3:1 -:3', '-:4', 'D2:1 -:1 D2:1 D2:1', 'Eb2:1 Eb2:1 F2:0.5 F2:0.5 F2:0.5 F2:0.5', 'G2:1^ -:3', 'G2:1 -:3');
const ORQ = {
  oca: { inst: 'ocarina', vol: 0.2, pan: 0.1 }, reed: { inst: 'reed', vol: 0.19, pan: -0.2 }, clar: { inst: 'clar', vol: 0.17, pan: -0.3 }, horn: { inst: 'horn', vol: 0.18, pan: 0.3 },
  vln: { inst: 'strings', vol: 0.19, pan: -0.15 }, str: { inst: 'strings', vol: 0.11 }, harp: { inst: 'harp', vol: 0.12, pan: 0.35 }, cel: { inst: 'celesta', vol: 0.1, pan: -0.35 },
  pizz: { inst: 'pizz', vol: 0.14, pan: -0.25 }, mal: { inst: 'mallet', vol: 0.15, pan: 0.25 }, bass: { inst: 'bass', vol: 0.19 }, timp: { inst: 'timp', vol: 0.16, pan: 0.2 }, cym: { inst: 'cym', vol: 0.1 },
  wood: { inst: 'wood', vol: 0.05, pan: 0.3 }, shaker: { inst: 'shaker', vol: 0.045, pan: -0.3 }, kick: { inst: 'kick', vol: 0.16 }, snare: { inst: 'snare', vol: 0.08 },
};
const orq = (...k) => Object.fromEntries(k.map((n) => [n, ORQ[n]]));
const fullA3 = { bars: 10, name: 'A3', vln: mA3, oca: [mA3, 0.8], horn: kA3, harp: harp(cA3), str: pad(cA3), bass: bass(cA3, 'two'), timp: timpA3, cym: 'C4:4 -:28 C4:4 -:4', cel: glit(cA3) };

// ---------------------------------------------------------------- vals (3/4): el Claro y el cuento
const vCh = ['G', 'G', 'D/F#', 'D/F#', 'Em7', 'Em7', 'G/D', 'G/D', 'C', 'C', 'G/B', 'G/B'];
const cV = chart([...vCh, 'Am7', 'Cm6', 'D7sus4', 'D7'].join(' | '), 3), cV2 = chart([...vCh, 'Am7', 'Cm6', 'D7', 'G'].join(' | '), 3);
const cVB = chart('Em | Em | Cmaj7 | Cmaj7 | G/B | G/B | D | D | Em | Em | C | C | F | F | Dsus4 | D', 3);
const vM = ['G4:0.5 B4:0.5 D5:1 E5:1', 'D5:2 B4:1', 'A4:1.5 B4:0.5 A4:1', 'F#4:2 A4:1', 'G4:1 A4:1 B4:1', 'D5:2 E5:1', '(C#5)D5:3', 'B4:1 G4:1 B4:1', 'E5:1.5 F#5:0.5 G5:1', 'E5:2 C5:1', 'D5:1.5 E5:0.5 D5:1', 'B4:2 G4:1'];
const mV = J(...vM, 'C5:1 E5:1 A4:1', 'C5:1 Eb5:1 G5:1', 'G5:3~', 'F#5:2 D5:1'), mV2 = J(...vM, 'C5:1 E5:1 A4:1', 'C5:1 Eb5:1 G5:1', 'F#5:1.5 E5:0.5 D5:1', 'G5:3');
const mVB = J('B4:1.5 A4:0.5 G4:1', 'F#4:3', 'E4:1 G4:1 B4:1', 'A4:2 G4:1', 'D5:1.5 C5:0.5 B4:1', 'A4:3', 'F#4:1 A4:1 D5:1', 'C5:2 B4:1', 'G5:1.5 F#5:0.5 E5:1', 'D5:2 B4:1', 'E5:1 D5:1 C5:1', 'E5:3', 'F5:1.5 E5:0.5 C5:1', 'A4:2 C5:1', 'A4:3~', 'A4:2 -:1');

// ---------------------------------------------------------------- zonas
const zone = (o) => score(o);
const cAr = chart('Dm7 | G/D | Dm7 | G/D | Fmaj7 | C/E | Dm7 G | Am7', 4), cArB = chart('Bb | C | Dm7 | Dm7 | Bb | C | A7sus4 | A7', 4);
const mAr = J('D5:0.5 F5:0.5 A5:1.5 B5:0.5 A5:1', 'G5:1 B5:0.5 A5:0.5 G5:1 D5:1', 'D5:0.5 F5:0.5 A5:1.5 B5:0.5 D6:1', 'B5:1.5 A5:0.5 G5:2', 'A5:1 C6:1 E6:1.5 D6:0.5', 'C6:1 G5:1 E5:2', 'F5:0.5 E5:0.5 D5:1 G5:0.5 A5:0.5 B5:1', 'A5:1.5 G5:0.5 E5:2');
const mArB = J('-:0.5 D5:0.5 F5:1 Bb5:1.5 A5:0.5', 'G5:1 E5:1 C5:1 E5:1', 'F5:1.5 E5:0.5 D5:2', '-:1 A4:1 D5:1 E5:1', 'F5:0.5 D5:0.5 F5:1 Bb5:1.5 C6:0.5', 'Bb5:1 G5:1 E5:1 G5:1', 'A5:1.5 G5:0.5 E5:1 D5:1', 'C#5:1 E5:1 A5:2');
const shk = (bars) => rep('-:0.5 C4:0.5 -:0.5 C4:0.25_ C4:0.25_', bars * 2);

const cHo = chart('A | G | A | G | D | A/C# | G D/F# | E7sus4 E7', 4), cHoB = chart('F#m | D | A/E | E | F#m | D | G | E7', 4);
const mHo = J('A4:0.5 C#5:0.5 E5:1 F#5:0.5 E5:0.5 C#5:1', 'D5:0.5 B4:0.5 G4:1 B4:0.5 D5:0.5 G5:1', 'A4:0.5 C#5:0.5 E5:1 F#5:0.5 E5:0.5 A5:1', '(F#5)G5:1 D5:1 B4:1 D5:1', 'F#5:0.5 E5:0.5 D5:1 A5:1 F#5:1', 'E5:1 C#5:0.5 E5:0.5 A5:2', 'G5:0.5 F#5:0.5 G5:0.5 B5:0.5 A5:0.5 F#5:0.5 D5:1', 'E5:2 G#5:1 B5:1');
const mHoB = J('C#6:1.5 B5:0.5 A5:1 F#5:1', 'A5:1 F#5:0.5 D5:0.5 F#5:2', 'E5:0.5 A5:0.5 C#6:1 B5:0.5 A5:0.5 E5:1', 'G#5:1 B5:1 E5:2', 'F#5:0.5 A5:0.5 C#6:1 E6:1 C#6:1', 'D6:1 A5:1 F#5:2', 'G5:0.5 A5:0.5 B5:1 D6:1 B5:1', 'G#5:1 E5:1 D5:1 B4:1');

const cHe = chart('Emaj7 | F#/E | Emaj7 | F#/E | C#m7 | F#/A# | B6 | Bsus4 B', 4), cHeB = chart('Aadd9 | Emaj7/G# | F#m7 | B7 | Amaj7 | G#m7 | F#m7 | B7sus4', 4);
const mHe = J('E5:0.5 G#5:0.5 B5:2 C#6:1', 'A#5:1.5 F#5:0.5 A#5:2', 'E5:0.5 G#5:0.5 B5:2 D#6:1', 'C#6:1.5 A#5:0.5 F#5:2', 'E5:1 G#5:1 C#6:1.5 B5:0.5', 'A#5:2 C#6:1 F#5:1', 'G#5:1.5 F#5:0.5 D#5:2', 'E5:2~ D#5:2');
const mHeB = J('C#5:1.5 B4:0.5 A4:1 G#4:1', 'G#4:3 B4:1', 'A4:1 C#5:1 E5:1.5 F#5:0.5', 'D#5:2 B4:2', 'E5:1.5 D#5:0.5 C#5:1 B4:1', 'B4:3 D#5:1', 'C#5:1 E5:1 A5:1.5 G#5:0.5', 'F#5:2 E5:2');

const cCh = chart('F | F | C7/G | C7/G | F/A | F7/A | Bb | Bbm6 | F/C | D7 | Gm7 | Gm7 | C7sus4 | C7 | F | C7', 3), cChB = chart('Dm | Dm | A7 | A7 | Dm | G7 | C7sus4 | C7', 3);
const mCh = J('F5:0.5. A5:0.5. C6:1 D6:1', 'C6:2 A5:1', 'Bb5:1. G5:1. E5:1', 'G5:2 E5:1', 'F5:0.5. A5:0.5. C6:1 D6:1', 'Eb6:2 C6:1', 'D6:1.5 C6:0.5 Bb5:1', 'Db6:2 Bb5:1', 'C6:1 A5:1 F5:1', 'F#5:1 A5:1 C6:1', 'Bb5:1.5 A5:0.5 G5:1', 'D5:2 G5:1', 'F5:1 G5:1 Bb5:1', 'A5:1 G5:1 E5:1', 'F5:3', '-:1 C5:1. E5:1.');
const mChB = J('A5:1.5 G5:0.5 F5:1', 'E5:3', 'C#5:1 E5:1 G5:1', 'A5:2 G5:1', 'F5:1.5 E5:0.5 D5:1', 'B4:1 D5:1 F5:1', 'G5:2 F5:1', 'E5:2 C5:1');

const cMa = chart('Cm | Cm/Bb | Abmaj7 | G7 | Cm | Fm6 | Ab | G7sus4 G7', 4), cMaB = chart('Fm | Cm/Eb | Dm7b5 | G7 | Fm | Db | Dm7b5 | G7', 4);   // bajo que baja; sexta napolitana
const mMa = J('-:1 C4:0.5 Eb4:0.5 G4:1.5 Ab4:0.5', 'G4:3 Eb4:1', 'C5:1.5 Bb4:0.5 G4:1 Eb4:1', 'D4:2 B3:1 D4:1', '-:1 C4:0.5 Eb4:0.5 G4:1.5 C5:0.5', 'D5:1.5 C5:0.5 Ab4:2', 'C5:1 Eb5:1 Ab4:1 C5:1', 'C5:2~ B4:2');
const mMaB = J('Ab4:1.5 G4:0.5 F4:1 C5:1', 'Eb5:2 C5:1 G4:1', 'F4:1 Ab4:1 C5:1.5 D5:0.5', 'B4:2 G4:2', 'C5:1.5 Bb4:0.5 Ab4:1 F4:1', 'F4:1 Ab4:1 Db5:2', 'D5:1 C5:1 Ab4:1 F4:1', 'G4:2 D4:2');

const cTo = chart('Dm | Eb/D | Dm | Eb/D | Gm | Dm/F | Ebmaj7 | Asus4:3 A:2', 5), cToB = chart('Bbmaj7 | Gm6 | Em7b5 | A7', 5);
const mTo = J('-:5', 'D4:0.5 F4:0.5 A4:1.5 Bb4:0.5 A4:2', '-:3 G4:1 F4:1', 'Eb4:2 D4:3', 'G4:0.5 Bb4:0.5 D5:1.5 Eb5:0.5 D5:2', 'C5:1 A4:1 F4:1 A4:2', 'Bb4:1.5 G4:0.5 Eb4:1 D5:2', 'D5:3~ C#5:2');
const mToB = J('D4:1 Eb4:0.5 D4:0.5 F4:3', 'D4:1 Eb4:0.5 D4:0.5 G4:3', 'D4:1 E4:0.5 D4:0.5 Bb4:3', 'A4:3 C#4:2');   // el roer, en la trompa

const cJe = chart('Dm | Dm | Bb/D | Bb/D | Gm | Gm6 | A7sus4 | A7', 4), cJeB = chart('F | C/E | Dm | Am | Bb | F/A | Gm7 | A7', 4);
const mJe = J('D5:0.5^ -:0.5 D5:0.5 F5:0.5 Eb5:1 D5:1', 'Ab5:1.5^ G5:0.5 F5:1 D5:1', 'D5:0.5^ -:0.5 D5:0.5 F5:0.5 Bb5:1 A5:1', 'G5:1.5 F5:0.5 D5:2', 'G5:0.5^ -:0.5 G5:0.5 Bb5:0.5 A5:1 G5:1', 'E5:1 G5:1 Bb5:1 D6:1', 'D6:1.5^ C6:0.5 A5:1 G5:1', 'C#6:1 A5:1 E5:1 C#5:1');
const mJeB = J('F4:0.5 A4:0.5 C5:1.5 D5:0.5 C5:1', 'G4:1.5 C5:0.5 E5:2', 'F5:1.5 E5:0.5 D5:1 A4:1', 'C5:2 E5:1 A4:1', 'D5:1.5 F5:0.5 Bb4:1 D5:1', 'C5:1.5 A4:0.5 F4:2', 'G4:1 Bb4:1 D5:1 F5:1', 'E5:2 C#5:1 A4:1');
const dK = rep('C2:1 C2:1 C2:0.5 C2:0.5 C2:1', 8), dS = rep('-:1 C4:1 -:1 C4:0.5_ C4:0.5', 8);

export const SONGS = {
  // Título: entrada de arpa, el brote en ocarina con contracanto de clarinete, lo recoge la trompa,
  // la hoja en la caña, y la orquesta entera con la cadencia heroica.
  tema: score({ bpm: 104, meter: 4, loop: 1, noCombat: true, voices: orq('oca', 'reed', 'clar', 'horn', 'vln', 'str', 'harp', 'cel', 'bass', 'timp', 'cym'), parts: [
    { bars: 4, name: 'entrada', harp: harp(cI), str: [pad(cI), 0.6], cel: '-:4 | -:4 | -:2 D6:1.5 E6:0.5 | D6:3 -:1', oca: '-:4 | -:4 | -:4 | -:3 G4:0.5 B4:0.5', bass: bass(cI) },
    { bars: 8, name: 'A', oca: mA, clar: [kA, 0.8], harp: harp(cA), str: [pad(cA), 0.55], bass: bass(cA, 'two') },
    { bars: 8, name: 'A2', horn: tr(mA2, -12), oca: [mA2, 0.7], harp: harp(cA2), str: [pad(cA2), 0.85], bass: bass(cA2, 'walk'), cel: glit(cA2), timp: 'G2:1 -:15 C3:1 -:7 D2:1 -:3 G2:1 -:3' },
    { bars: 8, name: 'B', reed: mB, cel: echo, harp: harp(cB, 'roll'), str: pad(cB), bass: bass(cB) },
    fullA3,
  ] }),
  // La cima: el tema despacio, y esta vez la hoja cae a la tónica.
  final: score({ bpm: 84, meter: 4, noCombat: true, voices: orq('oca', 'reed', 'clar', 'horn', 'vln', 'str', 'harp', 'cel', 'bass', 'timp', 'cym'), parts: [
    { bars: 8, name: 'A', oca: mA, clar: [kA, 0.7], harp: harp(cA, 'roll'), str: [pad(cA), 0.5], bass: bass(cA) },
    { bars: 8, name: 'B', reed: mBend, cel: echo, harp: harp(cBend), str: pad(cBend), bass: bass(cBend, 'two') },
    fullA3,
  ] }),
  // El cuento del principio: el brote en celesta, como una caja de música; a la segunda vuelta entra la cuerda.
  cuento: score({ bpm: 96, meter: 3, noCombat: true, voices: orq('cel', 'clar', 'harp', 'str', 'bass'), parts: [
    { bars: 16, cel: [mV, 2], harp: [harp(cV, 'roll'), 0.8] },
    { bars: 16, cel: [mV, 2], clar: [guide(cV), 0.7], harp: harp(cV), str: [pad(cV), 0.8], bass: [bass(cV, 'waltz'), 0.7] },
  ] }),
  // El Claro: casa. Vals con pellizcos; el brote en ocarina, la hoja de puente en el clarinete y vuelta con la cuerda.
  claro: zone({ bpm: 120, meter: 3, voices: orq('oca', 'clar', 'reed', 'pizz', 'harp', 'str', 'bass', 'wood'), parts: [
    { bars: 16, name: 'A', oca: mV, pizz: pizz(cV, 'oompah'), harp: [harp(cV), 0.6], bass: bass(cV, 'waltz'), wood: rep('-:1 A5:1_ A5:1_', 16) },
    { bars: 16, name: 'B', clar: mVB, str: pad(cVB), harp: harp(cVB), bass: bass(cVB) },
    { bars: 16, name: 'A2', oca: mV2, reed: [guide(cV2), 0.6], pizz: pizz(cV2, 'oompah'), str: [pad(cV2), 0.6], harp: [harp(cV2), 0.6], bass: bass(cV2, 'waltz'), wood: rep('-:1 A5:1_ A5:1_', 16) },
  ] }),
  // El Arroyo: re dórico (el si natural del brote), arpa que corre y un puente bVI-bVII-i que acaba en dominante.
  arroyo: zone({ bpm: 118, meter: 4, voices: orq('oca', 'reed', 'clar', 'harp', 'pizz', 'str', 'bass', 'shaker', 'wood'), parts: [
    { bars: 8, name: 'A', oca: mAr, harp: harp(cAr), bass: bass(cAr, 'dotted'), shaker: shk(8) },
    { bars: 8, name: 'A2', oca: mAr, clar: [tr(mAr, -12), 0.6], harp: harp(cAr), pizz: pizz(cAr), bass: bass(cAr, 'dotted'), shaker: shk(8), wood: rep('-:1 E5:1 -:1 E5:0.5 A5:0.5', 8) },
    { bars: 8, name: 'B', reed: mArB, str: pad(cArB), harp: harp(cArB), bass: bass(cArB, 'dotted'), shaker: shk(8) },
    { bars: 8, name: 'A3', oca: mAr, clar: [guide(cAr), 0.7], str: [pad(cAr), 0.6], harp: harp(cAr), pizz: pizz(cAr), bass: bass(cAr, 'walk'), shaker: shk(8), wood: rep('-:1 E5:1 -:1 E5:0.5 A5:0.5', 8) },
  ] }),
  // La Hondonada: la mixolidio a galope, con la caña haciendo de violín de pueblo.
  hondonada: zone({ bpm: 140, meter: 4, voices: orq('reed', 'oca', 'clar', 'pizz', 'str', 'bass', 'wood', 'kick', 'snare'), parts: [
    { bars: 8, name: 'A', reed: mHo, pizz: pizz(cHo), bass: bass(cHo, 'gallop'), wood: rep('E5:0.5 E5:0.25_ E5:0.25_', 32), kick: rep('C2:1 -:1', 16) },
    { bars: 8, name: 'A2', reed: mHo, clar: [tr(mHo, -12), 0.7], pizz: pizz(cHo), bass: bass(cHo, 'gallop'), wood: rep('E5:0.5 E5:0.25_ E5:0.25_', 32), kick: rep('C2:1 -:1', 16), snare: rep('-:1 C4:1', 16) },
    { bars: 8, name: 'B', oca: mHoB, str: pad(cHoB), pizz: pizz(cHoB), bass: bass(cHoB, 'dotted'), wood: rep('E5:0.5 E5:0.25_ E5:0.25_', 32), kick: rep('C2:1 -:1', 16) },
    { bars: 8, name: 'A3', reed: mHo, oca: [guide(cHo, 72), 0.6], pizz: pizz(cHo), str: [pad(cHo), 0.6], bass: bass(cHo, 'gallop'), wood: rep('E5:0.5 E5:0.25_ E5:0.25_', 32), kick: rep('C2:1 -:1', 16), snare: rep('-:1 C4:1', 16) },
  ] }),
  // El Helechal: mi lidio. El II sobre pedal de tónica deja el la sostenido flotando; celesta que gotea.
  helechal: zone({ bpm: 92, meter: 4, voices: orq('oca', 'clar', 'cel', 'harp', 'str', 'bass'), parts: [
    { bars: 8, name: 'A', oca: mHe, cel: harp(cHe, 'arp', { lo: 59 }), str: [pad(cHe), 0.8], bass: bass(cHe) },
    { bars: 8, name: 'B', clar: mHeB, cel: glit(cHeB), harp: harp(cHeB), str: pad(cHeB), bass: bass(cHeB, 'two') },
    { bars: 8, name: 'A2', oca: mHe, clar: [guide(cHe), 0.6], cel: harp(cHe, 'arp', { lo: 59 }), harp: [harp(cHe, 'roll'), 0.8], str: pad(cHe), bass: bass(cHe) },
  ] }),
  // La Charca: vals cómico en fa, con picados, un F7 que tuerce al IV y su iv menor.
  charca: zone({ bpm: 100, meter: 3, voices: orq('oca', 'clar', 'pizz', 'str', 'harp', 'bass', 'wood'), parts: [
    { bars: 16, name: 'A', oca: mCh, pizz: pizz(cCh, 'oompah'), bass: bass(cCh, 'waltz'), wood: rep('-:2 C6:0.5 G5:0.5_', 16) },
    { bars: 8, name: 'B', clar: mChB, str: pad(cChB), harp: harp(cChB, 'roll'), bass: bass(cChB, 'waltz') },
    { bars: 16, name: 'A2', oca: mCh, clar: [guide(cCh), 0.6], pizz: pizz(cCh, 'oompah'), harp: [harp(cCh), 0.5], bass: bass(cCh, 'waltz'), wood: rep('-:2 C6:0.5 G5:0.5_', 16) },
  ] }),
  // La Madriguera: do menor con el bajo bajando; el brote en menor y por lo bajo, y una napolitana en el puente.
  madriguera: zone({ bpm: 76, meter: 4, voices: orq('reed', 'clar', 'mal', 'str', 'bass', 'timp'), parts: [
    { bars: 8, name: 'A', reed: mMa, mal: harp(cMa, 'arp', { lo: 48 }), str: [pad(cMa, { lo: 51 }), 0.8], bass: bass(cMa), timp: rep('C2:3_ C2:1 -:4', 4) },
    { bars: 8, name: 'B', clar: mMaB, mal: harp(cMaB, 'arp', { lo: 48 }), str: pad(cMaB, { lo: 51 }), bass: bass(cMaB, 'two'), timp: rep('-:4 G1:2_ G1:2', 4) },
  ] }),
  // El Tocón: re frigio en cinco. El brote entra torcido y con miedo; en el puente, la trompa roe (re-mib-re).
  tocon: zone({ bpm: 86, meter: 5, voices: orq('reed', 'horn', 'mal', 'str', 'bass', 'wood', 'timp'), parts: [
    { bars: 8, name: 'A', reed: mTo, mal: harp(cTo, 'arp', { lo: 50 }), str: [pad(cTo, { lo: 50 }), 0.8], bass: bass(cTo), wood: rep('-:2 D5:0.5 D5:0.5_ -:2', 8), timp: rep('D2:5 -:10 D2:3_ A1:2', 2) },
    { bars: 4, name: 'B', horn: mToB, mal: harp(cToB, 'arp', { lo: 50 }), str: pad(cToB, { lo: 50 }), bass: bass(cToB), timp: 'Bb1:5 G1:5 E2:5 A1:1 A1:1 A1:1 A1:1^ A1:1^' },
  ] }),
  // La jefa: re menor con segunda frigia y tritono; y a mitad de pelea la trompa canta el brote en fa mayor.
  jefa: score({ bpm: 158, meter: 4, noCombat: true, voices: orq('reed', 'horn', 'pizz', 'str', 'bass', 'kick', 'snare', 'timp', 'cym'), parts: [
    { bars: 8, name: 'A', reed: mJe, pizz: pizz(cJe, 'stab'), bass: bass(cJe, 'pulse'), kick: dK, snare: dS },
    { bars: 8, name: 'A2', reed: mJe, horn: 'D3:3 -:1 | -:4 | D3:3 -:1 | -:4 | G3:3 -:1 | -:4 | A2:4 | A2:3 -:1', pizz: pizz(cJe, 'stab'), str: [pad(cJe, { lo: 50 }), 0.7], bass: bass(cJe, 'pulse'), kick: dK, snare: dS, timp: '-:28 A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1^ A1:1^' },
    { bars: 8, name: 'B', horn: mJeB, str: pad(cJeB), bass: bass(cJeB, 'pulse'), kick: dK, snare: dS, cym: 'C4:4 -:28', timp: 'F2:1 -:11 A1:1 -:3 Bb1:1 -:7 G1:1 -:3 A1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:1^ A1:1^' },
  ] }),
};

// Fanfarrias. Mientras suenan, la música se calla y espera.
export const JINGLES = {
  // objeto grande: el brote sube, cuarto y quinto grado, y arriba la tónica con su brillo de celesta
  item: { bpm: 132, tracks: [
    { inst: 'ocarina', vol: 0.22, notes: 'G5:0.5 B5:0.5 D6:0.5 E6:0.5 D6:1 Eb6:1.5 D6:0.5 F6:1 G6:4' },
    { inst: 'horn', vol: 0.24, notes: 'B3:0.5 D4:0.5 G4:1 B4:1 Bb4:2 C5:1 D5:4' },
    { inst: 'strings', vol: 0.2, notes: 'G3+B3+D4:3 G3+Bb3+Eb4:2 A3+C4+F4:1 G3+B3+D4+G4:4' },
    { inst: 'harp', vol: 0.2, notes: 'G2:0.5 D3:0.5 G3:0.5 B3:0.5 D4:1 Eb3:0.5 Bb3:0.5 Eb4:0.5 G4:0.5 F3:0.5 C4:0.5 G2+D3+G3+B3:4' },
    { inst: 'celesta', vol: 0.16, notes: '-:6 G5:0.25 B5:0.25 D6:0.25 G6:0.25 B6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' },
    { inst: 'bass', vol: 0.24, notes: 'G2:3 Eb2:2 F2:1 G2:4' }, { inst: 'timp', vol: 0.24, notes: 'G2:3 Eb2:2 F2:0.5 F2:0.5 G2:4' }, { inst: 'cym', vol: 0.12, notes: '-:6 C4:4' }] },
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
    { inst: 'horn', vol: 0.26, notes: 'G4:0.5 B4:0.5 D5:1.5 E5:0.5 D5:1 G5:1 F#5:0.5 E5:0.5 D5:1 B4:1 Eb5:1 G5:1 F5:1 A5:1 G5:4' }, { inst: 'ocarina', vol: 0.18, notes: 'B4:0.5 D5:0.5 G5:1.5 G5:0.5 G5:1 B5:1 A5:0.5 G5:0.5 G5:1 D5:1 G5:1 Bb5:1 A5:1 C6:1 B5:4' },
    { inst: 'strings', vol: 0.2, notes: 'G3+B3+D4:4 G3+B3+D4:2 E3+G3+B3:2 G3+Bb3+Eb4:2 A3+C4+F4:2 G3+B3+D4+G4:4' }, { inst: 'harp', vol: 0.18, notes: 'G2:0.5 D3:0.5 G3:0.5 B3:0.5 D4:0.5 B3:0.5 G3:0.5 D3:0.5 G2:0.5 D3:0.5 G3:0.5 B3:0.5 E3:0.5 B3:0.5 E4:0.5 G4:0.5 Eb3:0.5 Bb3:0.5 Eb4:0.5 G4:0.5 F3:0.5 C4:0.5 F4:0.5 A4:0.5 G2+D3+G3+B3+D4:4' },
    { inst: 'celesta', vol: 0.15, notes: '-:12 G5:0.25 B5:0.25 D6:0.25 G6:0.25 B6:0.25 G6:0.25 D6:0.25 B5:0.25 G6:2' }, { inst: 'bass', vol: 0.24, notes: 'G2:4 G2:2 E2:2 Eb2:2 F2:2 G2:4' }, { inst: 'timp', vol: 0.24, notes: 'G2:1 -:3 G2:1 -:1 E2:1 -:1 Eb2:1 -:1 F2:0.5 F2:0.5 F2:1 G2:4' }, { inst: 'cym', vol: 0.12, notes: '-:12 C4:4' }] },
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

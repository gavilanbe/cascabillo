// Oficio de arreglista: a partir de un cifrado (acordes por compás) escribe el arpa, el colchón de cuerda,
// los pellizcos y el bajo, con sus voces bien llevadas. La melodía y el contracanto se escriben a mano.
import { parse } from '../engine/audio.js';
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const m2n = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const n2m = (n) => { const x = /^([A-G])([#b]?)(-?\d)$/.exec(n); return PC[x[1]] + (x[2] === '#' ? 1 : x[2] === 'b' ? -1 : 0) + (+x[3] + 1) * 12; };
const pcOf = (s) => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], aug: [0, 4, 8], madd9: [0, 3, 7, 14], add9: [0, 4, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], '7sus4': [0, 5, 7, 10], m7b5: [0, 3, 6, 10], 9: [0, 4, 7, 10, 14] };
function chord(sym) { const x = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(sym); if (!x || !(x[2] in Q)) throw new Error('acorde: ' + sym); const root = pcOf(x[1]); return { sym, root, bass: x[3] ? pcOf(x[3]) : root, pcs: Q[x[2]].map((i) => (root + i) % 12) }; }
// 'G | D/F# | Am7 D7 | Asus4:3 A:2' -> [{c, len}]
export function chart(str, meter) {
  const out = [];
  for (const bar of str.split('|')) { const toks = bar.trim().split(/\s+/), fixed = toks.map((t) => (t.includes(':') ? parseFloat(t.split(':')[1]) : null)), free = meter - fixed.reduce((a, b) => a + (b || 0), 0), nf = fixed.filter((f) => f === null).length; toks.forEach((t, i) => out.push({ c: chord(t.split(':')[0]), len: fixed[i] ?? free / nf })); }
  return out;
}
const above = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;
const voic = (c, lo, n = 3) => [...new Set([1, 3, 2, 0].filter((i) => i < c.pcs.length).slice(0, n).map((i) => c.pcs[i]))].map((p) => above(p, lo)).sort((a, b) => a - b);
function ladder(c, lo, n = 6) { const out = [above(c.bass, lo)], pcs = [...new Set(c.pcs)]; let m = out[0]; while (out.length < n) { let best = 99, any = 99; for (const pc of pcs) { const d = (((pc - m) % 12) + 12) % 12 || 12; if (d < any) any = d; if (d >= 3 && d < best) best = d; } m += best === 99 ? any : best; out.push(m); } return out; }
// colchón: tercera, séptima y quinta en registro fijo, así las voces se mueven por grados
export const pad = (ch, { lo = 55, n = 3 } = {}) => ch.map(({ c, len }) => `${voic(c, lo, n).map(m2n).join('+')}:${len}~`).join(' ');
// una sola voz con la nota guía de cada acorde
export const guide = (ch, lo = 60) => ch.map(({ c, len }) => `${m2n(above(c.pcs[c.pcs.length > 3 ? 3 : 1], lo))}:${len}~`).join(' ');
export function harp(ch, style = 'arp', { lo = 43 } = {}) {
  return ch.map(({ c, len }) => {
    const L = ladder(c, lo);
    if (style === 'roll') return `${m2n(L[0])}:0.125 ${m2n(L[1])}:0.125 ${m2n(L[2])}:0.125 ${m2n(L[3])}:${len - 0.375}`;
    const N = Math.round(len * 2), pk = Math.min(5, Math.max(1, Math.floor(N / 2))), out = [];
    for (let i = 0; i < N; i++) { const k = i % (2 * pk); out.push(`${m2n(L[k <= pk ? k : 2 * pk - k])}:0.5${i === 0 ? '^' : ''}`); }
    return out.join(' ');
  }).join(' ');
}
export function pizz(ch, style = 'off', { lo = 55 } = {}) {
  return ch.map(({ c, len }) => {
    const v = voic(c, lo).map(m2n).join('+'), out = [];
    if (style === 'stab' && len === 4) return `${v}:0.5^ -:1 ${v}:0.5 -:0.5 ${v}:0.5 -:1`;
    for (let b = 0; b < len; b++) out.push(style === 'oompah' ? (b === 0 ? '-:1' : `${v}:1`) : `-:0.5 ${v}:0.5`);
    return out.join(' ');
  }).join(' ');
}
export function bass(ch, style = 'hold', { lo = 36 } = {}) {
  return ch.map(({ c, len }, k) => {
    const r = above(c.bass, lo), R = m2n(r), fifth = m2n(r + 7 <= lo + 14 ? r + 7 : r - 5), third = m2n(above(c.pcs[1], r)), nx = above(ch[(k + 1) % ch.length].c.bass, lo), same = k > 0 && ch[k - 1].c.sym === c.sym;
    if (style === 'two' && len >= 4) return `${R}:${len / 2} ${fifth}:${len / 2}`;
    if (style === 'dotted' && len >= 2) return len >= 4 ? `${R}:1.5 ${R}:0.5 ${fifth}:1 ${R}:${len - 3}` : `${R}:1.5 ${R}:${len - 1.5}`;
    if (style === 'gallop') return Array(Math.round(len)).fill(`${R}:0.5^ ${R}:0.25 ${R}:0.25`).join(' ');
    if (style === 'pulse') return Array.from({ length: Math.round(len * 2) }, (_, i) => `${i === len * 2 - 1 ? m2n(r + 12) : R}:0.5${i % 2 ? '' : '^'}`).join(' ');
    if (style === 'waltz' && len === 3) return `${same ? fifth : R}:1 -:2`;
    if (style === 'walk' && len >= 2) return Array.from({ length: len }, (_, i) => `${i === 0 ? R : i === len - 1 ? m2n(nx - 1 === r ? nx + 1 : nx - 1) : i % 2 ? third : fifth}:1`).join(' ');
    return `${R}:${len}`;
  }).join(' ');
}
// brillo de celesta en la cola de cada acorde largo
export const glit = (ch, lo = 79) => ch.map(({ c, len }) => { if (len < 3) return `-:${len}`; const a = above(c.pcs[0], lo), b = above(c.pcs[1], a), d = above(c.pcs[2], b); return `-:${len - 2} ${m2n(a)}:0.5_ ${m2n(b)}:0.5_ ${m2n(d)}:1`; }).join(' ');
export const tr = (str, n) => str.replace(/[A-G][#b]?-?\d/g, (x) => m2n(n2m(x) + n));
export const vel = (str, v) => str.split(/\s+/).map((t) => (t === '|' || t.startsWith('-:') || t.includes('@') ? t : `${t}@${v}`)).join(' ');
export const rep = (s, n) => Array(n).fill(s).join(' ');
export const J = (...xs) => xs.join(' | ');
// Partitura por secciones: cada parte da lo que toca cada voz (lo que calla, calla) y se comprueba que cuadra.
export function score({ bpm, meter, loop = 0, noCombat, voices, parts }) {
  const names = Object.keys(voices), acc = Object.fromEntries(names.map((n) => [n, []])); let at = 0, loopFrom = 0;
  parts.forEach((p, i) => {
    const L = p.bars * meter; if (i === loop) loopFrom = at;
    for (const k of Object.keys(p)) if (k !== 'bars' && k !== 'name' && !(k in voices)) throw new Error(`voz desconocida: ${k}`);
    for (const n of names) { let s = p[n]; if (Array.isArray(s)) s = vel(s[0], s[1]); if (!s) s = `-:${L}`; else { const l = parse(s).len; if (Math.abs(l - L) > 1e-3) throw new Error(`${p.name || i}/${n}: ${l} tiempos, tocan ${L}`); } acc[n].push(s); }
    at += L;
  });
  return { bpm, meter, loopFrom, noCombat, tracks: names.map((n) => ({ ...voices[n], name: n, notes: acc[n].join(' | ') })) };
}

// Todas las texturas del juego, generadas a 64×64 (macro detalle antes que micro).
import { paint, fbm, vnoise, worley, hex, mix3, mul3, clamp, smooth, lerp } from '../engine/tex.js';

const TAU = Math.PI * 2;
const S = 64;

function grassCol(u, v, seed = 11) {
  const n1 = fbm(u, v, seed, 3, 3, 4), n2 = fbm(u, v, seed + 5, 12, 12, 2), w = worley(u, v, 9, seed + 2);
  let c = mix3(hex(0x4b6630), hex(0x768c45), smooth(0.25, 0.75, n1));
  c = mix3(c, hex(0x9aa25a), smooth(0.6, 0.85, n2) * 0.45);
  c = mix3(c, hex(0x34521f), smooth(0.25, 0.05, w.d1) * 0.35);
  return c;
}
function mossCol(u, v) {
  const w = worley(u, v, 7, 31), n = fbm(u, v, 33, 4, 4, 3);
  let c = mix3(hex(0x34501f), hex(0x7d9438), smooth(0.8, 0.1, w.d1));
  c = mix3(c, hex(0xa9b052), smooth(0.3, 0.0, w.d1) * 0.5 * n * 1.6);
  return mul3(c, 0.8 + n * 0.35);
}
function rockCol(u, v, seed = 51) {
  const w = worley(u, v, 2, seed, 2), e = w.d2 - w.d1, n = fbm(u, v, seed + 3, 3, 3, 4), n2 = fbm(u, v, seed + 8, 6, 6, 3);
  let c = mix3(hex(0x55653a), hex(0x868c50), smooth(0.2, 0.8, n));
  const lit = smooth(0.7, 0.05, w.d1) * clamp(0.7 - w.oy * 0.8, 0.15, 1); // bultos de roca, claros por arriba
  c = mix3(c, hex(0xcfc890), lit * (0.5 + n2 * 0.5));
  c = mix3(c, hex(0x4a6834), smooth(0.5, 0.75, n2) * 0.4);
  return mix3(c, hex(0x3a5032), smooth(0.2, 0.0, e) * smooth(0.35, 0.6, n) * 0.6);
}
function barkCol(u, v, seed = 71) {
  const n = fbm(u, v, seed, 10, 2, 3), n2 = fbm(u, v, seed + 9, 4, 4, 3);
  const ridge = Math.abs(Math.sin((u * 9 + n * 1.3) * TAU * 0.5));
  let c = mix3(hex(0x2d2416), hex(0x7d6238), smooth(0.15, 0.9, ridge) * (0.6 + n2 * 0.6));
  c = mix3(c, hex(0x56703a), smooth(0.62, 0.8, n2) * 0.5);
  return c;
}

export function makeTextures(r) {
  const T = {}, mk = (name, w, h, fn, opt, ss) => { const p = paint(w, h, fn, ss); T[name] = r.texture(p.data, p.w, p.h, opt); return T[name]; };

  mk('grass', S, S, (u, v) => grassCol(u, v));
  mk('moss', S, S, (u, v) => mossCol(u, v));
  mk('dirt', S, S, (u, v) => {
    const n = fbm(u, v, 41, 4, 4, 4), w = worley(u, v, 8, 43);
    let c = mix3(hex(0x5a4a2c), hex(0x9a8350), smooth(0.2, 0.8, n));
    c = mix3(c, hex(0xb3a474), smooth(0.2, 0.08, w.d1) * (w.id > 0.55 ? 0.4 : 0));
    return mix3(c, hex(0x3b3020), smooth(0.08, 0.02, w.d2 - w.d1) * 0.4);
  });
  mk('rock', S, S, (u, v) => rockCol(u, v));
  // Pared con la hierba colgando del borde y su sombra, como se pinta en la receta.
  mk('rockTop', S, S, (u, v) => {
    const edge = 0.2 + 0.13 * vnoise(u, 0, 10, 1, 5) + 0.07 * vnoise(u, 0, 28, 1, 6);
    const blade = 0.05 * Math.abs(Math.sin(u * TAU * 16 + vnoise(u, 0, 8, 1, 3) * 5));
    const e = edge + blade;
    if (v < e) return mul3(grassCol(u, v * 0.6), 0.85 + 0.3 * (v / e));
    return mul3(rockCol(u, v), lerp(0.5, 1, smooth(0, 0.14, v - e)));
  });
  mk('bark', S, S, (u, v) => barkCol(u, v));
  const ringsFn = (K) => (u, v) => {
    const dx = u - 0.5, dy = v - 0.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const wob = fbm(a / TAU + 0.5, d, 61, 8, 2, 2);
    const ring = 0.5 + 0.5 * Math.sin((d * K + wob * 2.2) * TAU * 0.5);
    let c = mix3(hex(0xd8b97a), hex(0x8f6b38), smooth(0.35, 0.95, ring));
    const crack = Math.abs(Math.sin(a * 3.5 + 0.7)) < 0.035 && d > 0.12 ? 1 : 0;
    c = mix3(c, hex(0x4a3519), crack * 0.8);
    return mix3(c, hex(0x5b4323), smooth(0.4, 0.5, d));
  };
  mk('rings', S, S, ringsFn(34), { repeat: false });
  mk('ringsBig', 128, 128, ringsFn(90), { repeat: false });
  mk('woodFloor', S, S, (u, v) => {
    const n = fbm(u, v, 81, 2, 8, 3), g = 0.5 + 0.5 * Math.sin((v * 7 + n * 1.8) * TAU), w = worley(u, v, 5, 83);
    let c = mix3(hex(0x6c4c26), hex(0x8c6836), smooth(0.1, 0.95, g));
    c = mix3(c, hex(0x3a2412), smooth(0.13, 0.05, w.d1) * 0.5);
    return mix3(c, hex(0xd9a650), smooth(0.7, 0.9, fbm(u, v, 85, 6, 6, 2)) * 0.25);
  });
  mk('woodWall', S, S, (u, v) => {
    const n = fbm(u, v, 91, 12, 2, 3), g = Math.abs(Math.sin((u * 8 + n * 1.6) * TAU * 0.5)), w = worley(u, v, 6, 93);
    let c = mix3(hex(0x2a190c), hex(0x7a5226), smooth(0.1, 0.9, g) * (0.5 + 0.7 * fbm(u, v, 95, 3, 3, 2)));
    c = mix3(c, hex(0x120a05), smooth(0.16, 0.07, w.d1));
    c = mix3(c, hex(0xe0a23a), smooth(0.78, 0.92, fbm(u, v, 97, 14, 3, 2)) * 0.5);
    return c;
  });
  mk('woodTop', S, S, (u, v) => {
    const n = fbm(u, v, 91, 12, 2, 3), g = Math.abs(Math.sin((u * 8 + n * 1.6) * TAU * 0.5));
    const c = mix3(hex(0x2a190c), hex(0x7a5226), smooth(0.1, 0.9, g) * (0.5 + 0.7 * fbm(u, v, 95, 3, 3, 2)));
    const edge = 0.16 + 0.1 * vnoise(u, 0, 9, 1, 15);
    return v < edge ? mix3(hex(0xb08a48), hex(0x6a4a22), v / edge) : mul3(c, lerp(0.45, 1, smooth(0, 0.12, v - edge)));
  });
  mk('riverbed', S, S, (u, v) => {
    const w = worley(u, v, 6, 101), n = fbm(u, v, 103, 4, 4, 3);
    let c = mix3(hex(0x2f4f48), hex(0x5f7a60), smooth(0.6, 0.1, w.d1) * (0.5 + n));
    return mix3(hex(0x284640), c, smooth(0, 0.2, w.d2 - w.d1));
  });
  // Bosque de fondo: troncos enormes y, encima, copas con recorte arriba y abajo.
  mk('farTrunks', S, S, (u, v) => {
    let c = mix3(hex(0x102018), hex(0x1b3324), fbm(u, v, 111, 4, 4, 3));
    const trunks = [[0.1, 0.09], [0.31, 0.05], [0.47, 0.11], [0.7, 0.06], [0.88, 0.08]];
    for (const [cx, hw] of trunks) {
      let d = Math.abs(u - cx); d = Math.min(d, 1 - d);
      if (d < hw) { const b = barkCol(u * 2, v, 113); const lit = 1 - Math.abs(d / hw); c = mix3(c, mul3(mix3(b, hex(0x3e5a36), 0.45), 0.45 + 0.5 * lit), smooth(0, 0.3, lit)); }
    }
    return mul3(c, lerp(0.75, 1.05, v));
  });
  mk('farTops', S, S, (u, v) => {
    const w = worley(u, v, 6, 121, 5), n = fbm(u, v, 123, 5, 4, 3);
    const mass = (1 - w.d1 * 1.25) + n * 0.5 - Math.pow(Math.abs(v - 0.45) * 1.9, 2.2) * 1.6;
    let c = mix3(hex(0x163420), hex(0x4f7a3a), smooth(0.3, 0.0, w.d1) * (0.4 + n));
    c = mix3(c, hex(0x8faa52), smooth(0.2, 0.0, w.d1) * smooth(0.5, 0.8, n) * 0.6);
    return [c[0], c[1], c[2], smooth(0.28, 0.4, mass)];
  });
  mk('leaves', S, S, (u, v) => {
    const w = worley(u, v, 5, 131), n = fbm(u, v, 133, 4, 4, 3), d = Math.hypot(u - 0.5, v - 0.5);
    const mass = (1 - w.d1 * 1.3) + n * 0.4 - smooth(0.28, 0.5, d) * 1.4;
    let c = mix3(hex(0x1d4420), hex(0x6f9a3e), smooth(0.35, 0.0, w.d1) * (0.5 + n * 0.8));
    c = mix3(c, hex(0xb9c860), smooth(0.16, 0.0, w.d1) * 0.5);
    return [c[0], c[1], c[2], smooth(0.3, 0.42, mass)];
  });
  // Masa de hojas: gris, para que el color lo ponga el vértice. Hojitas claras sobre huecos oscuros.
  mk('leafMass', S, S, (u, v) => {
    const w = worley(u, v, 4, 151), w2 = worley(u + 0.37, v + 0.21, 3, 153), n = fbm(u, v, 155, 4, 4, 3);
    let k = 0.4 + 0.17 * smooth(0.5, 0.05, w.d1) + 0.09 * (n - 0.5) - 0.1 * smooth(0.3, 0.55, w2.d1);
    k += smooth(0.14, 0.02, w.d1) * 0.06;
    return [k, k, k];
  }, { smooth: true });
  mk('autumn', S, S, (u, v) => {
    const w = worley(u, v, 5, 141), n = fbm(u, v, 143, 4, 4, 3), d = Math.hypot(u - 0.5, v - 0.5);
    const mass = (1 - w.d1 * 1.3) + n * 0.4 - smooth(0.28, 0.5, d) * 1.4;
    let c = mix3(hex(0x6b3a12), hex(0xd08a2a), smooth(0.35, 0.0, w.d1) * (0.5 + n * 0.8));
    c = mix3(c, hex(0xf0c85a), smooth(0.16, 0.0, w.d1) * 0.6);
    return [c[0], c[1], c[2], smooth(0.3, 0.42, mass)];
  });
  mk('tuft', S, S, (u, v) => {
    let a = 0, t = 0;
    for (let k = 0; k < 9; k++) {
      const cx = 0.08 + k * 0.105 + 0.03 * Math.sin(k * 7.1), top = 0.08 + 0.3 * Math.abs(Math.sin(k * 3.3 + 1)), lean = 0.22 * Math.sin(k * 2.1 + 0.5);
      if (v < top) continue;
      const h = (v - top) / (1 - top), x = cx + lean * (1 - h) * (1 - h), wd = 0.012 + 0.05 * h;
      if (Math.abs(u - x) < wd) { a = 1; t = Math.max(t, 1 - h); }
    }
    const c = mix3(hex(0x2c4c1c), hex(0xb8c45a), t * t);
    return [c[0], c[1], c[2], a];
  }, undefined, 4);
  mk('fern', S, S, (u, v) => {
    // Fronda: raquis central y pinnas a los lados.
    const x = u - 0.5, h = 1 - v, wmax = 0.46 * Math.sin(Math.min(1, h * 1.15) * Math.PI) ** 0.7;
    const pin = Math.abs(Math.sin((h * 11 + Math.abs(x) * 5) * Math.PI));
    const inside = Math.abs(x) < wmax * (0.35 + 0.65 * pin) || Math.abs(x) < 0.025;
    const c = mix3(hex(0x1f4a22), hex(0x7fae44), smooth(0, 0.4, Math.abs(x)) * 0.8 + h * 0.3);
    return [c[0], c[1], c[2], inside && h < 0.97 ? 1 : 0];
  }, undefined, 4);
  mk('bramble', S, S, (u, v) => {
    let a = 0, thorn = 0;
    for (let k = 0; k < 5; k++) {
      const y = 0.5 + 0.34 * Math.sin(u * TAU * (1 + (k % 3)) + k * 1.7) * Math.cos(k * 0.9 + u * TAU), d = Math.abs(v - y);
      if (d < 0.035) a = 1;
      if (d < 0.1 && Math.abs(Math.sin(u * TAU * 9 + k)) > 0.93) { a = 1; thorn = 1; }
    }
    const w = worley(u, v, 6, 151); let leaf = 0;
    if (w.d1 < 0.2 && w.id > 0.55) { a = 1; leaf = 1; }
    const c = leaf ? mix3(hex(0x2c4a22), hex(0x5c7a34), w.id) : thorn ? hex(0xc8a880) : mix3(hex(0x3a1c2a), hex(0x7a3c4a), fbm(u, v, 153, 8, 8, 2));
    return [c[0], c[1], c[2], a];
  });
  // Agua: dos ruidos en gris (cáusticas), que el material tiñe y desplaza.
  mk('waterA', S, S, (u, v) => { const n = fbm(u, v, 161, 3, 3, 3), r = 1 - Math.abs(2 * n - 1); const k = Math.pow(r, 5) * 0.9 + 0.3 * n; return [k, k, k]; }, { smooth: true });
  mk('waterB', S, S, (u, v) => { const n = fbm(u, v, 171, 4, 4, 3), r = 1 - Math.abs(2 * n - 1); const k = clamp(Math.pow(r, 3) * 0.85 + 0.25 * fbm(u, v, 173, 2, 2, 2), 0, 1); return [k, k, k]; }, { smooth: true });
  mk('fall', S, S, (u, v) => { const n = fbm(u, v, 181, 8, 2, 3), s = Math.pow(1 - Math.abs(2 * fbm(u, v, 183, 10, 3, 2) - 1), 3); const k = clamp(0.3 + 0.55 * n + 0.5 * s, 0, 1); return [k, k, k]; }, { smooth: true });
  // Cielo: degradado reflejado (oscuro arriba y abajo, claro en medio) con nubes.
  const sky = (name, top, mid, low, cloud) => mk(name, 256, 64, (u, v) => {
    let c = v < 0.55 ? mix3(top, mid, smooth(0, 0.55, v)) : mix3(mid, low, smooth(0.55, 1, v));
    const n = fbm(u, v * 0.5, 191, 6, 3, 4), band = smooth(0.1, 0.4, v) * smooth(0.8, 0.5, v);
    c = mix3(c, cloud, smooth(0.5, 0.72, n) * band * 0.85);
    return c;
  }, { repeat: true });
  sky('sky', hex(0x24564a), hex(0xe4efc4), hex(0x6a987a), hex(0xfafde8));
  sky('skyDusk', hex(0x3b2d52), hex(0xffc98a), hex(0x8a6a5a), hex(0xffe9c4));
  sky('skyDark', hex(0x0b0704), hex(0x2a1a0c), hex(0x1a1008), hex(0x3a2410));
  mk('rays', S, S, (u, v) => {
    let k = 0; const bands = [[0.08, 0.05], [0.2, 0.015], [0.31, 0.07], [0.5, 0.02], [0.58, 0.04], [0.74, 0.09], [0.9, 0.025]];
    for (const [c, w] of bands) { let d = Math.abs(u - c); d = Math.min(d, 1 - d); k = Math.max(k, smooth(w, w * 0.3, d)); }
    return [1, 1, 1, k];
  }, { smooth: true });
  mk('env', S, S, (u, v) => {
    let c = v < 0.5 ? mix3(hex(0xffffff), hex(0x9fe0c8), smooth(0, 0.5, v)) : mix3(hex(0x1f5a4a), hex(0x0c2a2a), smooth(0.5, 1, v));
    c = mix3(c, hex(0xffffff), smooth(0.06, 0.0, Math.abs(v - 0.3 - 0.1 * Math.sin(u * TAU))) * 0.9);
    return c;
  }, { smooth: true, repeat: false });
  mk('envGold', S, S, (u, v) => {
    let c = v < 0.5 ? mix3(hex(0xfffbe0), hex(0xf0b040), smooth(0, 0.5, v)) : mix3(hex(0x8a4a10), hex(0x3a1a04), smooth(0.5, 1, v));
    return mix3(c, hex(0xffffff), smooth(0.05, 0.0, Math.abs(v - 0.28)) * 0.9);
  }, { smooth: true, repeat: false });
  mk('dot', S, S, (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; return [1, 1, 1, smooth(1, 0.15, d)]; }, { smooth: true, repeat: false });
  mk('spark', S, S, (u, v) => { const x = Math.abs(u - 0.5) * 2, y = Math.abs(v - 0.5) * 2; const k = Math.max(smooth(1, 0, x) * smooth(0.14, 0, y), smooth(1, 0, y) * smooth(0.14, 0, x)) + smooth(0.4, 0, Math.hypot(x, y)); return [1, 1, 1, clamp(k, 0, 1)]; }, { smooth: true, repeat: false });
  mk('ring', S, S, (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; return [1, 1, 1, smooth(0.62, 0.82, d) * smooth(1, 0.86, d)]; }, { smooth: true, repeat: false });
  mk('arc', S, S, (u, v) => { // estela del tajo: u a lo largo del arco, v del filo hacia dentro
    const k = smooth(0, 0.25, u) * smooth(1, 0.55, u) * Math.pow(1 - v, 2.2); return [1, 1, 1, k];
  }, { smooth: true, repeat: false });
  mk('leafbit', S, S, (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2; const a = Math.abs(x) < 0.95 * Math.sqrt(Math.max(0, 1 - y * y)) * (0.55 + 0.2 * Math.sin(y * 9)) ? 1 : 0; const c = Math.abs(x) < 0.07 ? 0.36 : 0.5; return [c, c, c, a]; }, { repeat: false });
  mk('plain', 4, 4, () => [0.5, 0.5, 0.5], undefined, 1);
  mk('white', 4, 4, () => [1, 1, 1], undefined, 1);

  // ---- personajes y objetos ----
  mk('acorn', S, S, (u, v) => {
    const st = 0.5 + 0.5 * Math.sin(u * TAU * 14), n = fbm(u, v, 201, 6, 3, 2);
    let c = mix3(hex(0xe2a550), hex(0x9c5c22), smooth(0.15, 1, v));
    c = mix3(c, hex(0x7c4418), st * 0.13 + n * 0.12);
    return mix3(c, hex(0xffe9b0), smooth(0.1, 0.0, Math.abs(v - 0.3)) * 0.25);
  });
  mk('cap', S, S, (u, v) => {
    const a = (u * 10 + v * 7) % 1, b = (u * 10 - v * 7 + 20) % 1, d = Math.min(Math.abs(a - 0.5), Math.abs(b - 0.5));
    let c = mix3(hex(0x8f6e3e), hex(0x4f3619), smooth(0.38, 0.5, d * 1.02 + 0.02) );
    c = mix3(c, hex(0xb9965a), smooth(0.2, 0.0, d) * 0.5);
    return mul3(c, 0.85 + 0.3 * fbm(u, v, 211, 5, 5, 2));
  });
  mk('twig', S, S, (u, v) => mix3(hex(0x6a4a26), hex(0x3d2912), fbm(u, v, 221, 8, 3, 2)));
  // La Marcescente: hoja de roble seca, cobre y oro, con nervios.
  mk('blade', 128, 128, (u, v) => {
    const x = Math.abs(u - 0.5), n = fbm(u, v, 231, 5, 5, 3);
    let c = mix3(hex(0xa9500f), hex(0xffd35a), clamp(smooth(1, 0.05, v) * 0.75 + n * 0.3, 0, 1));
    const vd = Math.abs(((v * 7 - x * 6.5) % 1 + 1) % 1 - 0.5);
    c = mix3(c, hex(0x6e300a), smooth(0.09, 0.03, vd) * 0.6 * smooth(0.02, 0.1, x));
    c = mix3(c, hex(0xffe9a0), smooth(0.2, 0.09, vd) * 0.18);
    c = mix3(c, hex(0xfff6c8), smooth(0.06, 0.0, x));
    c = mix3(c, hex(0x8a3a0c), smooth(0.34, 0.5, x) * 0.55);
    return mix3(c, hex(0xfff0a8), smooth(0.47, 0.5, x) * 0.5);
  }, { smooth: true });
  mk('weevil', S, S, (u, v) => {
    const st = Math.abs(Math.sin(u * TAU * 5)), n = fbm(u, v, 241, 8, 8, 3);
    let c = mix3(hex(0x3a2c22), hex(0x8a6a48), st * 0.5 + n * 0.5);
    return mix3(c, hex(0xd8c090), smooth(0.72, 0.86, n) * 0.8);
  });
  mk('wasp', S, S, (u, v) => { const b = Math.sin(v * TAU * 3.5) > 0.1; const c = b ? hex(0xf2c230) : hex(0x1c1410); return mul3(c, 0.85 + 0.3 * fbm(u, v, 251, 6, 6, 2)); });
  mk('wing', S, S, (u, v) => { const vein = Math.abs(Math.sin(u * 9 + v * 4)) < 0.1 || Math.abs(Math.sin(v * 11 - u * 3)) < 0.08; return [0.9, 0.97, 1, vein ? 0.7 : 0.3]; }, { smooth: true });
  mk('gall', S, S, (u, v) => {
    const w = worley(u, v, 5, 261), n = fbm(u, v, 263, 4, 4, 3);
    let c = mix3(hex(0x8a9a3a), hex(0xc24a2e), smooth(0.2, 0.8, n + (0.5 - v) * 0.6));
    return mix3(c, hex(0xf0d890), smooth(0.14, 0.06, w.d1) * 0.7);
  });
  mk('shell', S, S, (u, v) => {
    const k = 0.5 + 0.5 * Math.sin((u * 3 + v * 5) * TAU), n = fbm(u, v, 271, 6, 6, 2);
    return mix3(mix3(hex(0x7a4a2a), hex(0xe2b878), smooth(0.2, 0.9, k)), hex(0x4a2a18), n * 0.3);
  });
  mk('slug', S, S, (u, v) => mix3(hex(0xb8b06a), hex(0xe6e2a8), fbm(u, v, 281, 8, 8, 3)));
  mk('shroomCap', S, S, (u, v) => {
    const w = worley(u, v, 4, 291), n = fbm(u, v, 293, 4, 4, 2);
    let c = mix3(hex(0xc8501e), hex(0xf08a2e), n + (0.4 - v) * 0.5);
    return mix3(c, hex(0xfff0d0), smooth(0.2, 0.13, w.d1));
  });
  mk('shroomStem', S, S, (u, v) => { const g = Math.abs(Math.sin(u * TAU * 12)); return mix3(hex(0xf2e6c4), hex(0xb8a070), (v < 0.25 ? g * 0.7 : 0.1) + fbm(u, v, 301, 6, 3, 2) * 0.3); });
  mk('walnut', S, S, (u, v) => { const n = fbm(u, v, 311, 5, 5, 3), r = Math.pow(1 - Math.abs(2 * n - 1), 3); return mix3(hex(0xc49a5a), hex(0x6a4a22), r * 0.9); });
  mk('walnutIn', S, S, (u, v) => { const w = worley(u, v, 3, 321); return mix3(hex(0xf0dca8), hex(0x9a7038), smooth(0.2, 0.0, w.d2 - w.d1)); });
  mk('feather', S, S, (u, v) => { const n = fbm(u, v, 331, 3, 10, 3); return mix3(hex(0xc09a86), hex(0xe2c2aa), n); });
  mk('jayWing', S, S, (u, v) => {
    // El parche azul listado de negro del arrendajo.
    if (v < 0.3) { const b = Math.sin(u * TAU * 9) > 0; return b ? hex(0x2a8ae0) : hex(0x10203a); }
    if (v < 0.5) return hex(0xf4f4f0);
    return mix3(hex(0x1a1a1e), hex(0x3a3238), fbm(u, v, 341, 3, 12, 2));
  });
  mk('sprout', S, S, (u, v) => mix3(hex(0x4a9a2a), hex(0xc8e070), smooth(1, 0, v) * 0.7 + 0.3 * fbm(u, v, 351, 4, 4, 2)));
  mk('petal', S, S, (u, v) => mix3(hex(0x7a5ad0), hex(0xe8c8ff), smooth(1, 0.1, v) * (0.7 + 0.3 * Math.sin(u * TAU * 5))));
  mk('plank', S, S, (u, v) => { const n = fbm(u, v, 301, 2, 13, 3), l = fbm(u, v, 302, 1, 34, 2), k = fbm(u, v, 303, 3, 3, 2); return mix3(mix3(hex(0xc08a48), hex(0x6a3f18), clamp(n * 0.7 + l * 0.45, 0, 1)), hex(0x4a2a10), smooth(0.62, 0.9, k) * 0.35); });
  mk('paper', S, S, (u, v) => mix3(hex(0xe9dcb4), hex(0xc4aa74), clamp(fbm(u, v, 311, 2, 2, 2) * 0.55 + fbm(u, v, 312, 2, 30, 2) * 0.3 + vnoise(u, v, 32, 32, 313) * 0.12, 0, 1)));
  mk('root', S, S, (u, v) => mix3(mul3(barkCol(u, v, 361), 1.15), hex(0x8a7a4a), 0.25));
  mk('resin', S, S, (u, v) => { const n = fbm(u, v, 371, 4, 4, 3); return mix3(hex(0x8a4a08), hex(0xffc040), n); });
  return T;
}

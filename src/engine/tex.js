// Generador de texturas. Como en la receta: se «fotografía» a más resolución
// (ruidos, celdas, vetas) y se reduce a 64×64 promediando, para ese aspecto blando.
import { clamp, lerp, smooth } from './math.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const md = (a, n) => ((a % n) + n) % n;

// Ruido de valor enlosable: periodo px×py en el cuadrado unidad.
export function vnoise(u, v, px, py, seed) {
  const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(md(x0, px), md(y0, py), seed), b = hash2(md(x0 + 1, px), md(y0, py), seed);
  const c = hash2(md(x0, px), md(y0 + 1, py), seed), d = hash2(md(x0 + 1, px), md(y0 + 1, py), seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}
export function fbm(u, v, seed, px = 4, py = px, oct = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise(u, v, px << o, py << o, seed + o * 17); t += a; a *= 0.5; }
  return s / t;
}
// Celdas (Worley) enlosables: distancia al punto más cercano, al segundo y desplazamiento.
export function worley(u, v, n, seed, m = n) {
  const x = u * n, y = v * m, cx = Math.floor(x), cy = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0, ox = 0, oy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = cx + i, gy = cy + j, wx = md(gx, n), wy = md(gy, m);
    const px = gx + 0.15 + 0.7 * hash2(wx, wy, seed), py = gy + 0.15 + 0.7 * hash2(wx, wy, seed + 91);
    const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    if (d < d1) { d2 = d1; d1 = d; id = hash2(wx, wy, seed + 7); ox = dx; oy = dy; } else if (d < d2) d2 = d;
  }
  return { d1, d2, id, ox, oy };
}

export const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export { clamp, lerp, smooth };

// fn(u, v) -> [r, g, b] o [r, g, b, a] en 0..1. Devuelve { data, w, h }.
export function paint(w, h, fn, ss = 3) {
  const data = new Uint8Array(w * h * 4), inv = 1 / (ss * ss);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, a = 0, r0 = 0, g0 = 0, b0 = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const c = fn((x + (sx + 0.5) / ss) / w, (y + (sy + 0.5) / ss) / h);
      const ca = c.length > 3 ? c[3] : 1;
      r += c[0] * ca; g += c[1] * ca; b += c[2] * ca; a += ca; r0 += c[0]; g0 += c[1]; b0 += c[2];
    }
    const o = (y * w + x) * 4;
    if (a > 0.001) { r /= a; g /= a; b /= a; } else { r = r0 * inv; g = g0 * inv; b = b0 * inv; }
    data[o] = clamp(r, 0, 1) * 255; data[o + 1] = clamp(g, 0, 1) * 255; data[o + 2] = clamp(b, 0, 1) * 255; data[o + 3] = clamp(a * inv, 0, 1) * 255;
  }
  return { data, w, h };
}

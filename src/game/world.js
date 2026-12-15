import { copse } from './copse.js';
import { basin, cascade } from './pools.js';
import { cliff, outcrop } from './stone.js';
import { paving, scatter } from './track.js';
import { landmarks } from './landmarks.js';
import { habitat } from './habitats.js';
// El mundo: una rejilla de alturas por zona, convertida en suelo y paredes en facetas,
// con los colores de vértice pintados solos (azul en los pliegues, amarillo en los bordes).
import { MB, shade } from '../engine/mesh.js';
import { M4, TAU, clamp, lerp, smooth } from '../engine/math.js';
import { rng, vnoise } from '../engine/tex.js';
import { grow } from './understory.js';
import { props } from './models.js';

export const CELL = 2, HU = 0.75, WDEPTH = 0.6;
const hash = (i, j, s) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const THEMES = {
  forest: { ground: 'grass', path: 'path', bed: 'bed', top: 'rock', wall: 'rock', water: 'water', jit: 0.44, bump: 0.26, wallH: 4.8 },
  burrow: { ground: 'burrowFloor', path: 'burrowPath', bed: 'bed', top: 'rock', wall: 'rock', water: 'water', jit: 0.36, bump: 0.16, wallH: 10 },
  stump: { ground: 'woodFloor', path: 'woodPath', bed: 'woodFloor', top: 'woodTop', wall: 'woodWall', water: 'resin', jit: 0.2, bump: 0.08, wallH: 13 },
  moss: { ground: 'mossFloor', path: 'mossPath', bed: 'bed', top: 'rock', wall: 'rock', water: 'water', jit: 0.42, bump: 0.22, wallH: 5.8 },
  canopy: { ground: 'woodFloor', path: 'woodPath', bed: 'bed', top: 'bark', wall: 'bark', water: 'water', jit: 0.22, bump: 0.08, wallH: -18 },
  meadow: { ground: 'grass', path: 'path', bed: 'bed', top: 'rock', wall: 'rock', water: 'water', jit: 0.45, bump: 0.2, wallH: -10 },
};

export class World {
  constructor(r, def, seedN = 7) {
    this.r = r; this.def = def; const th = this.th = THEMES[def.theme]; this.waterOff = 0; this.waterT = 0;
    const W = this.W = def.h[0].length, H = this.H = def.h.length;
    for (const row of def.h) if (row.length !== W) throw new Error(`fila de alturas desigual en ${def.id}: «${row}»`);
    for (const row of def.f) if (row.length !== W) throw new Error(`fila de objetos desigual en ${def.id}: «${row}»`);
    if (def.f.length !== H) throw new Error(`capas de distinto alto en ${def.id}`);
    const N = W * H, base = this.base = new Float32Array(N), wall = this.wall = new Uint8Array(N), ramp = new Uint8Array(N), water = this.water = new Uint8Array(N), path = new Uint8Array(N), vd = this.vd = new Uint8Array(N);
    this.fch = [];
    this.cell=CELL;
    this.tiles=new Array(N);
    this.trailRand=rng(W*53+H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, hc = def.h[j][i], fc = def.f[j][i]; this.fch.push(fc);
      if (hc === '#') { wall[k] = 1; base[k] = (def.wallH ?? th.wallH) + hash(i, j, 3) * (def.theme === 'forest' || def.theme === 'moss' || def.theme === 'meadow' ? 2.2 : 3); } else base[k] = parseInt(hc, 36) * HU;
      if ('^v<>'.includes(fc)) ramp[k] = '^v<>'.indexOf(fc) + 1; if (hc === (def.water || '1') && !def.noWater) water[k] = 1; if (fc === 'p' || ramp[k] || (def.pathChars || '').includes(fc)) path[k] = 1;
    }
    const inb = (i, j) => i >= 0 && j >= 0 && i < W && j < H;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!wall[j * W + i]) continue; let near = false;
      for (let b = -2; b <= 2 && !near; b++) for (let a = -2; a <= 2; a++) if (inb(i + a, j + b) && !wall[(j + b) * W + i + a]) { near = true; break; }
      if (!near) vd[j * W + i] = 1;
    }
    // Alturas de las cuatro esquinas de cada celda.
    const C = this.C = new Float32Array(N * 4); // 00,10,01,11
    const corner = (i, j, ci, cj) => { // esquina (ci,cj) de la celda (i,j)
      const k = j * W + i, gi = i + ci, gj = j + cj;
      const share = []; for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) if (inb(gi + a, gj + b)) share.push((gj + b) * W + gi + a);
      if (ramp[k]) { // rampa con dirección: interpola entre la celda baja y la alta
        const [dx, dz] = [[0, -1], [0, 1], [-1, 0], [1, 0]][ramp[k] - 1];
        let a = 1; while (inb(i + dx * a, j + dz * a) && ramp[(j + dz * a) * W + i + dx * a]) a++;
        let b = 1; while (inb(i - dx * b, j - dz * b) && ramp[(j - dz * b) * W + i - dx * b]) b++;
        const hi = base[(j + dz * a) * W + i + dx * a], lo = base[(j - dz * b) * W + i - dx * b], L = a + b - 1;
        const far = dx ? (dx > 0 ? ci === 1 : ci === 0) : (dz > 0 ? cj === 1 : cj === 0);
        return lerp(lo, hi, (b - 1 + (far ? 1 : 0)) / L);
      }
      if (wall[k] || water[k]) return base[k];
      let same = share.length === 4; for (const q of share) if (Math.abs(base[q] - base[k]) > 0.01 || ramp[q] || water[q] || wall[q]) same = false;
      return base[k] + (same ? (hash(gi, gj, 5) - 0.5) * th.bump : 0);
    };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; C[k] = corner(i, j, 0, 0); C[k + 1] = corner(i, j, 1, 0); C[k + 2] = corner(i, j, 0, 1); C[k + 3] = corner(i, j, 1, 1); }
    // Crecida: lo que queda bien por debajo del agua cuando sube la llave (islas bajas) se inunda de verdad,
    // en vez de quedarse como un hoyo seco dentro del agua. Se propaga desde el agua, celda a celda.
    const flood = this.flood = new Float32Array(W * H).fill(-99);
    if (def.waterHi) {
      const q = []; for (let k = 0; k < W * H; k++) if (water[k]) q.push(k);
      while (q.length) {
        const k = q.pop(), lvl = water[k] ? base[k] + WDEPTH : flood[k], i0 = k % W, j0 = (k - i0) / W;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const i2 = i0 + a, j2 = j0 + b; if (!inb(i2, j2)) continue; const n = j2 * W + i2; if (water[n] || wall[n] || flood[n] > -50) continue;
          const h = Math.max(C[n * 4], C[n * 4 + 1], C[n * 4 + 2], C[n * 4 + 3]); if (h < lvl - 0.01 || h > lvl + def.waterHi - 0.75) continue;
          flood[n] = lvl; q.push(n);
        }
      }
    }
    // Posición XZ de cada esquina de la rejilla (con un poco de desorden).
    const PX = new Float32Array((W + 1) * (H + 1)), PZ = new Float32Array((W + 1) * (H + 1));
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      const e = i === 0 || j === 0 || i === W || j === H ? 0 : th.jit;
      PX[j * (W + 1) + i] = i * CELL + (hash(i, j, 11) - 0.5) * e; PZ[j * (W + 1) + i] = j * CELL + (hash(i, j, 13) - 0.5) * e;
    }
    const cpos = (gi, gj) => [PX[gj * (W + 1) + gi], PZ[gj * (W + 1) + gi]];
    const cornerH = (i, j, gi, gj) => C[(j * W + i) * 4 + (gi - i) + (gj - j) * 2];
    // Talud lineal por esquina de rejilla: inclina muros y cortados grandes sin alterar hAt ni abrir rendijas.
    const SX = new Float32Array((W + 1) * (H + 1)), SZ = new Float32Array((W + 1) * (H + 1)), Y0 = new Float32Array((W + 1) * (H + 1));
    for (let gj = 1; gj < H; gj++) for (let gi = 1; gi < W; gi++) {
      let minH = 99, maxH = -99, skip = false, allWall = true, anyWalkHigh = false, maxWalkH = -99, anyLowWalk = false;
      const cells = [];
      for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) {
        const qi = gi + a, qj = gj + b, q = qj * W + qi;
        if (vd[q]) continue;
        if (ramp[q] || water[q] || flood[q] > -50) { skip = true; break; }
        const h = cornerH(qi, qj, gi, gj);
        if (h < minH) minH = h; if (h > maxH) maxH = h;
        if (!wall[q]) allWall = false;
        cells.push([qi, qj, a, b, q, h]);
      }
      const dh = maxH - minH;
      if (skip || allWall || dh <= 1.3 || cells.length < 2) continue;
      let ux = 0, uz = 0;
      for (const [qi, qj, a, b, q, h] of cells) {
        const f = (h - minH) / dh;
        ux += (f - 0.5) * (a + 0.5); uz += (f - 0.5) * (b + 0.5);
        if (f > 0.5 && !wall[q]) { anyWalkHigh = true; if (h > maxWalkH) maxWalkH = h; }
        if (f <= 0.5 && !wall[q]) anyLowWalk = true;
      }
      const ul = Math.hypot(ux, uz); if (ul < 0.05) continue;
      ux /= ul; uz /= ul;
      if (anyWalkHigh && anyLowWalk) {
        const di = Math.round(-ux), dj = Math.round(-uz);
        let tight = false;
        for (const [qi, qj, a, b, q, h] of cells) {
          if ((h - minH) / dh <= 0.5 && !wall[q]) {
            const oi = qi + di, oj = qj + dj;
            if (!inb(oi, oj) || wall[oj * W + oi] || base[oj * W + oi] > minH + 0.5) { tight = true; break; }
          }
        }
        if (tight) continue;
      }
      const idx = gj * (W + 1) + gi, shift = anyWalkHigh ? Math.min(0.42, dh * 0.075) : Math.min(0.46, dh * 0.085), sk = shift / dh;
      SX[idx] = ux * sk; SZ[idx] = uz * sk; Y0[idx] = anyWalkHigh ? maxWalkH : minH;
    }
    const cposY = (gi, gj, y) => { const idx = gj * (W + 1) + gi, dy = y - Y0[idx]; return [PX[idx] + SX[idx] * dy, PZ[idx] + SZ[idx] * dy]; };
    const lights = def.lights && def.lights.length ? def.lights : null;
    const litV = lights ? (c, x, y, z) => {
      let r = c[0], g = c[1], b = c[2];
      for (let q = 0; q < lights.length; q++) {
        const L = lights[q], f = smooth(L.r, 0, Math.hypot(x - L.x, z - L.z)) * (L.k ?? 0.5);
        if (f > 0.001) { const yf = L.y !== undefined ? smooth(L.r * 1.1, 0, Math.abs(y - L.y)) : 1, w = f * yf; r += L.col[0] * w; g += L.col[1] * w; b += L.col[2] * w; }
      }
      return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), c[3]];
    } : (c) => c;
    const wallAo = (gi, gj, y) => {
      let n = 0;
      for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) {
        const qi = gi + a, qj = gj + b; if (!inb(qi, qj)) continue; const q = qj * W + qi;
        if (wall[q] && !vd[q] && cornerH(qi, qj, gi, gj) > y + 0.4) n++;
      }
      return n >= 3 ? 0.78 : n >= 2 ? 0.9 : 1;
    };
    const mulC = (c, f) => (f === 1 ? c : [c[0] * f, c[1] * f, c[2] * f, c[3]]);

    const sets = new Map(), set = (m) => { if (!sets.has(m)) sets.set(m, new MB()); return sets.get(m); };
    this.set = set;
    this.archways = set.archways = [];
    const soilSize=def.theme==='stump'||def.theme==='canopy'?5.72:4.84;
    const TS = def.theme==="stump"?2.56:2.72; // metros por repetición de textura
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (vd[k]) continue;
      // --- cara superior
      const P = [], UV = [], COL = []; let anyPath = false; const pf = [];
      for (const [ci, cj] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const gi = i + ci, gj = j + cj, hc = cornerH(i, j, gi, gj), [x, z] = cposY(gi, gj, hc);
        let mx = -99, mn = 99, np = 0, nw = 0, nwWall = 0;
        for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) {
          const qi = gi + a, qj = gj + b; if (!inb(qi, qj)) continue; const q = qj * W + qi;
          if (path[q]) np++; if (water[q]) nw++;
          if (q === k || vd[q]) continue; const oh = cornerH(qi, qj, gi, gj);
          if (wall[q] && oh > hc + 0.4) nwWall++;
          mx = Math.max(mx, oh); mn = Math.min(mn, oh);
        }
        const up = mx - hc, dn = hc - mn; let t = 0.5 + (hash(gi, gj, 17) - 0.5) * 0.2;
        if (up > 0.4) t = lerp(0.36, 0.04, clamp(up / 2.5, 0, 1)); else if (dn > 0.4) t = 0.86;
        if (!wall[k] && nwWall >= 2) t -= 0.24;
        let al;
        const pfr = np * .25; pf.push(pfr); if (np) anyPath = true;
        if (wall[k]) al = smooth(0.4, 0.75, vnoise(x / 26, z / 26, 4, 4, 23));
        else al = clamp(smooth(0.5, 0.74, vnoise(x / 19, z / 19, 5, 5, 29)) + (up > 0.4 ? 0.55 : 0), 0, 1);
        // En el empalme con un camino ambas baldosas comparten hierba pura.
        let pathBorder = false;
        for (let b=-2;b<=1 && !pathBorder;b++) for (let a=-2;a<=1;a++) {
          if(inb(gi+a,gj+b) && path[(gj+b)*W+gi+a]) { pathBorder=true; break; }
        }
        if (def.theme === 'stump') al = smooth(0.66, 0.8, vnoise(x / 15, z / 15, 6, 6, 31)) * 0.9;
        if (pathBorder && !wall[k]) al=0;
        if (water[k]) t = 0.42;
        let col = shade(t, al);
        if (!wall[k] && nwWall >= 2) col = mulC(col, nwWall >= 3 ? 0.78 : 0.9);
        P.push([x, hc, z]); const size=water[k]?TS:soilSize; UV.push([x / size, z / size]); COL.push(litV(col, x, hc, z));
      }
      let mat = th.ground;
      if (water[k]) mat = th.bed; else if (anyPath && !wall[k]) { mat = th.path; for (let q = 0; q < 4; q++) COL[q][3] = pf[q]; }
      const adj=mat===th.path?[path[k-W]||0,i+1<W?path[k+1]:0,path[k+W]||0,i?path[k-1]:0]:null;
      paving(set(mat),P,UV,COL,adj?path[k]:null,adj);
      if(!wall[k]&&!water[k]){
        const center=adj?P[0].map((v,n)=>(v+P[1][n]+P[2][n]+P[3][n])*.25):null;
        this.tiles[k]={index:k,points:P,center,path:!!adj,road:!!path[k],ramp:!!ramp[k]};
        scatter(this,set,P,i,j,path,ramp);
      }
      // --- paredes hacia cada vecino más bajo
      const edges = [[1, 0, 1, 0, 1, 1], [-1, 0, 0, 1, 0, 0], [0, 1, 1, 1, 0, 1], [0, -1, 0, 0, 1, 0]]; // di,dj, esquinaA(gi,gj), esquinaB
      for (const [di, dj, a0i, a0j, a1i, a1j] of edges) {
        const ni = i + di, nj = j + dj; if (!inb(ni, nj)) continue; const nk = nj * W + ni; if (vd[nk]) continue;
        const g0 = [i + a0i, j + a0j], g1 = [i + a1i, j + a1j];
        const A0 = cornerH(i, j, g0[0], g0[1]), A1 = cornerH(i, j, g1[0], g1[1]);
        const B0 = Math.min(A0, cornerH(ni, nj, g0[0], g0[1])), B1 = Math.min(A1, cornerH(ni, nj, g1[0], g1[1]));
        if (A0 - B0 < 0.05 && A1 - B1 < 0.05) continue;
        const [x0, z0] = cpos(g0[0], g0[1]), [x1, z1] = cpos(g1[0], g1[1]);
        const [ax0, az0] = cposY(g0[0], g0[1], A0), [ax1, az1] = cposY(g1[0], g1[1], A1);
        const [bx0, bz0] = cposY(g0[0], g0[1], B0), [bx1, bz1] = cposY(g1[0], g1[1], B1);
        const u0 = (di ? z0 : x0) / TS, u1 = (di ? z1 : x1) / TS, hmax = Math.max(A0 - B0, A1 - B1);
        if(th.wall==='rock'){
          cliff(this,set,[ax0,A0,az0],[ax1,A1,az1],[bx0,B0,bz0],[bx1,B1,bz1],
            di,dj,hash(i,j,74+di*3+dj),litV,wall[k]&&wall[nk]);
          continue;
        }
        const wet = water[nk] ? 0.03 : 0.1, ao0 = wallAo(g0[0], g0[1], B0), ao1 = wallAo(g1[0], g1[1], B1);
        if (hmax > TS + 0.5) {
          const M0 = Math.max(B0, A0 - TS), M1 = Math.max(B1, A1 - TS);
          const [mx0, mz0] = cposY(g0[0], g0[1], M0), [mx1, mz1] = cposY(g1[0], g1[1], M1);
          set(th.top).quad([[mx0, M0, mz0], [mx1, M1, mz1], [ax1, A1, az1], [ax0, A0, az0]], [[u0, (A0 - M0) / TS], [u1, (A1 - M1) / TS], [u1, 0], [u0, 0]], [litV(shade(0.4), mx0, M0, mz0), litV(shade(0.4), mx1, M1, mz1), litV(shade(0.9), ax1, A1, az1), litV(shade(0.9), ax0, A0, az0)]);
          set(th.wall).quad([[bx0, B0, bz0], [bx1, B1, bz1], [mx1, M1, mz1], [mx0, M0, mz0]], [[u0, (M0 - B0) / TS], [u1, (M1 - B1) / TS], [u1, 0], [u0, 0]], [litV(mulC(shade(wet), ao0), bx0, B0, bz0), litV(mulC(shade(wet), ao1), bx1, B1, bz1), litV(shade(0.4), mx1, M1, mz1), litV(shade(0.4), mx0, M0, mz0)]);
        } else {
          const lo = lerp(0.5, wet, clamp(hmax / 3, 0, 1));
          set(th.top).quad([[bx0, B0, bz0], [bx1, B1, bz1], [ax1, A1, az1], [ax0, A0, az0]], [[u0, (A0 - B0) / TS], [u1, (A1 - B1) / TS], [u1, 0], [u0, 0]], [litV(mulC(shade(lo), ao0), bx0, B0, bz0), litV(mulC(shade(lo), ao1), bx1, B1, bz1), litV(shade(0.88), ax1, A1, az1), litV(shade(0.88), ax0, A0, az0)]);
        }
      }
    }
    basin(this,set,cpos,CELL,WDEPTH);
    // --- decorado que sale del mapa
    const rnd = this.rnd = rng(seedN * 977 + W * 31 + H);
    this.solids = []; this.spawns = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, fc = this.fch[k], x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, y = this.hAt(x, z);
      if (fc === 'T') { const R = 1.25 + rnd() * 0.5; props.tree(set, x, y, z, rnd, R, 22); this.solids.push({ x, z, r: R * 1.12 }); }
      else if (fc === 'r') { const R = 0.7 + rnd() * 0.25; outcrop(this,set, x, y, z, rnd, R); this.solids.push({ x, z, r: R * 0.85 }); }
      else if (fc === 'R') { outcrop(this,set, x, y, z, rnd, 1.5); outcrop(this,set, x + 1.1, y, z + 0.6, rnd, 0.8); this.solids.push({ x, z, r: 1.35, camTop: y + 2.2 }); }
      else if (fc === 'f') { props.fern(set, x + (rnd() - 0.5), y, z + (rnd() - 0.5), rnd, 0.9 + rnd() * 0.5); }
      else if (fc === 'm') { props.shroom(set, x + (rnd() - 0.5) * 0.8, y, z + (rnd() - 0.5) * 0.8, rnd, 0.35 + rnd() * 0.3); if (rnd() < 0.6) props.shroom(set, x + 0.6, y, z - 0.5, rnd, 0.22); }
      else if (fc === 'S') { props.stump(set, x, y, z, rnd); this.solids.push({ x, z, r: 1.55, camTop: y + 0.95 }); }
      else if (!' .#^v<>p'.includes(fc)) this.spawns.push({ c: fc, x, z, y, i, j });
      // hojarasca y helechos sueltos
      if ((def.theme === 'forest' || def.theme === 'meadow') && !wall[k] && !water[k]) {
        const n = hash(i, j, 41) < 0.55 ? 1 + Math.floor(hash(i, j, 43) * 3) : 0;
        for (let q = 0; q < n; q++) { const lx = x + (rnd() - 0.5) * 1.8, lz = z + (rnd() - 0.5) * 1.8; props.litter(set, lx, this.hAt(lx, lz), lz, rnd); }
      }
      if ((def.theme === 'forest' || def.theme === 'moss') && wall[k] && !vd[k] && base[k] > 0 && hash(i, j, 47) < 0.3) props.fern(set, x, base[k], z, rnd, 1.6);
    }
    // Las bóvedas conservan su propio material para apartar sólo la corteza
    // que se cruza entre la cámara y la bellota al mirar de lado.
    this.tunnels = [];
    set.tunnel = (arch) => {
      this.tunnels.push(arch);
      return name => set('hollow_' + name);
    };
    if (def.build) def.build(this, set, rnd);
    this.buildBackdrop(set, rnd);
    for (const f of def.falls || []) cascade(this,set,f);
    grow(this, set, path, ramp, cposY, CELL);
    habitat(this,set,ramp,CELL);
    landmarks(this,set);
    copse(this,set,ramp,CELL);
    this.meshes=[];
    for(const [mat,mb] of sets)if(mb.count){
      const mesh=mb.build(r);
      mesh.scenery=![th.wall,th.top,th.ground,th.path,th.bed].includes(mat);
      this.meshes.push({mat,mesh});
    }
  }
  hAt(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    if (i < 0 || j < 0 || i >= this.W || j >= this.H) return 99;
    const k = j * this.W + i; if (this.vd[k]) return 99;
    const fx = x / CELL - i, fz = z / CELL - j, C = this.C, o = k * 4;
    return lerp(lerp(C[o], C[o + 1], fx), lerp(C[o + 2], C[o + 3], fx), fz);
  }
  waterAt(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    if (i < 0 || j < 0 || i >= this.W || j >= this.H) return -99;
    const k = j * this.W + i; return this.water[k] ? this.base[k] + WDEPTH + this.waterOff : this.flood[k] > -50 ? this.flood[k] + this.waterOff : -99;
  }
  isWall(x, z) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); if (i < 0 || j < 0 || i >= this.W || j >= this.H) return true; return !!this.wall[j * this.W + i]; }
  blocked(x, z, y, r, o) {
    const step = o.step ?? 0.42;
    for (let s = 0; s < 8; s++) { const a = s * TAU / 8; if (this.hAt(x + Math.cos(a) * r, z + Math.sin(a) * r) > y + step) return true; }
    const h = this.hAt(x, z); if (h > y + step || this.isWall(x, z)) return true;
    if (o.noDrop && h < y - 0.7) return true;
    if (o.noWater && this.waterAt(x, z) > h) return true;
    return false;
  }
  // Mueve un cuerpo circular deslizando contra las paredes. Devuelve si chocó.
  move(p, dx, dz, r, o = {}) {
    let hit = false;
    if (dx) { if (!this.blocked(p.x + dx, p.z, p.y, r, o)) p.x += dx; else hit = true; }
    if (dz) { if (!this.blocked(p.x, p.z + dz, p.y, r, o)) p.z += dz; else hit = true; }
    for (const s of this.solids) {
      if (s.off || s.ent === p) continue; const ex = p.x - s.x, ez = p.z - s.z, d = Math.hypot(ex, ez), m = r + s.r;
      if (d < m && d > 0.0001) { const nx = p.x + ex / d * (m - d), nz = p.z + ez / d * (m - d); if (!this.blocked(nx, nz, p.y, r * 0.5, o)) { p.x = nx; p.z = nz; } hit = true; }
    }
    return hit;
  }
  // Dos anillos de planos: troncos lejanos y copas recortadas. Y el cubo del cielo.
  buildBackdrop(set, rnd) {
    const def = this.def, cx = this.W * CELL / 2, cz = this.H * CELL / 2, R = Math.hypot(cx, cz) * 0.82 + 10, N = 12, y0 = -4;
    const bd = def.backdrop || def.theme;
    if (bd === 'forest' || bd === 'moss' || bd === 'canopy' || bd === 'meadow') {
      const ring = (mat, rad, ya, yb, urep, ca, cb, ph) => {
        for (let k = 0; k < N; k++) {
          const a0 = ph + (k / N) * TAU, a1 = ph + ((k + 1) / N) * TAU;
          const P0 = [cx + Math.cos(a0) * rad, cz + Math.sin(a0) * rad], P1 = [cx + Math.cos(a1) * rad, cz + Math.sin(a1) * rad];
          set(mat).quad([[P0[0], ya, P0[1]], [P1[0], ya, P1[1]], [P1[0], yb, P1[1]], [P0[0], yb, P0[1]]], [[k * urep, 1], [(k + 1) * urep, 1], [(k + 1) * urep, 0], [k * urep, 0]], [ca, ca, cb, cb]);
        }
      };
      const by = def.backY ?? (bd === 'canopy' ? -14 : 0);
      ring('farTrunks', R + 6, y0 + by, 30 + by, 1.5, shade(0.18), shade(0.5), 0);
      ring('farTops', R + 3, 13 + by, 40 + by, 1, shade(0.3, 0.2), shade(0.75, 1), 0.2);
      ring('farTops', R - 3, 9 + by, 30 + by, 1.3, shade(0.22, 0.2), shade(0.6, 1), 0.7);
      ring('farTrunks', R - 1, y0 + by, 15 + by, 2.1, shade(0.12), shade(0.36), 0.4);
    }
    const sky = new MB(), SR = 300, SN = 8, c = [0.5, 0.5, 0.5, 1];
    for (let k = 0; k < SN; k++) {
      const a0 = (k / SN) * TAU, a1 = ((k + 1) / SN) * TAU, v0 = 0.012, v1 = 0.988;
      const A = [Math.cos(a0) * SR, Math.sin(a0) * SR], B = [Math.cos(a1) * SR, Math.sin(a1) * SR], u0 = k / SN * 2, u1 = (k + 1) / SN * 2;
      sky.quad([[A[0], -120, A[1]], [B[0], -120, B[1]], [B[0], 200, B[1]], [A[0], 200, A[1]]], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], [c, c, c, c]);
      sky.triP([[A[0], 200, A[1]], [B[0], 200, B[1]], [0, 260, 0]], [[u0, v0], [u1, v0], [u0, v0]], [c, c, c]);
      sky.triP([[A[0], -120, A[1]], [B[0], -120, B[1]], [0, -160, 0]], [[u0, v1], [u1, v1], [u0, v1]], [c, c, c]);
    }
    this.skyMesh = sky.build(this.r);
  }
  draw(r, mats) {
    for (const m of this.meshes) r.draw(m.mesh, mats[m.mat], (m.mat === this.th.water || m.mat === 'lilies') && this.waterOff ? M4.trs(0, this.waterOff, 0) : undefined);
  }
  free() { for (const m of this.meshes) this.r.freeMesh(m.mesh); this.r.freeMesh(this.skyMesh); }
}

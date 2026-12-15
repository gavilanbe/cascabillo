import { grip,flex } from './gesture.js';
import { lift as titleLift } from './frontispiece.js';
import { carving, inlay } from './carving.js';
import { fauna, expression } from './fauna.js';
// Personajes: diseño (silueta, cara, proporciones) y animación por código.
// La animación sale de tres cosas: muelles (arrastre y rebote), cinemática inversa
// en brazos y piernas (poses por objetivos) y curvas con anticipación y remate.
import { gild } from './twig.js';
import { duet, leafAct, catchLeaf } from './acting.js';
import { Wake } from './fx.js';
import { Plume } from './plume.js';
import { MB, shade } from '../engine/mesh.js';
import { M4, TAU, clamp, lerp, damp, smooth, angDiff } from '../engine/math.js';
import { sph, tube } from './models.js';

const PI = Math.PI;
const sinBeat=(u,a,b)=>Math.sin(Math.PI*clamp((u-a)/(b-a),0,1));
const litc = (x, y, z, t, a, nx, ny) => shade(0.52 + 0.42 * ny + 0.1 * nx);
const flat = (c) => () => c;
const pc = (r, g, b) => (x, y, z, t, a, nx, ny) => { const k = 0.8 + 0.28 * ny; return [r * k, g * k, b * k, 1]; };
const DARK = [0.06, 0.05, 0.07, 1], WHITE = [0.98, 0.98, 0.95, 1];
const ell = (rx, ry, rz, n = 5, sides = 8, color = litc, uRep = 1) => new MB().add(new MB().lathe(sph(1, 1, n), sides, { color, uRep }), M4.trs(0, 0, 0, 0, 0, 0, rx, ry, rz));
const RX90 = M4.trs(0, 0, 0, 0, PI / 2, 0);
const ellZ = (rx, ry, rz, n = 6, sides = 8, color = litc, uRep = 1) => new MB().add(new MB().lathe(sph(1, 1, n), sides, { color: (x, y, z, t, a, nx, ny, nz) => color(x, -z, y, t, a, nx, -nz, ny), uRep }), M4.mul(M4.trs(0, 0, 0, 0, 0, 0, rx, ry, rz), RX90));
const oq = (t) => 1 - (1 - t) * (1 - t), oc = (t) => 1 - Math.pow(1 - t, 3);
const bounce = (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const swingQ = (f) => (f < 0.12 ? -0.12 * oq(f / 0.12) : f < 0.5 ? lerp(-0.12, 1.06, oc((f - 0.12) / 0.38)) : lerp(1.06, 1, smooth(0.5, 1, f)));
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Muelle amortiguado: lo que hace que las cosas lleguen tarde, se pasen y vuelvan.
export class Spring {
  constructor(k = 200, d = 12) { this.x = 0; this.v = 0; this.k = k; this.d = d; }
  step(target, dt) {
    let n = Math.ceil(dt / 0.006) || 0; if (n > 12) n = 12; const h = n ? dt / n : 0;
    for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; }
    return this.x;
  }
}
// Codo o rodilla de una cadena de dos huesos. Si el objetivo no llega, se estira (goma).
function ik(a, t, l1, l2, pole) {
  const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-4;
  if (d >= l1 + l2 - 1e-4) return [a[0] + dx * 0.5, a[1] + dy * 0.5, a[2] + dz * 0.5];
  const al = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - al * al));
  const ux = dx / d, uy = dy / d, uz = dz / d, pd = pole[0] * ux + pole[1] * uy + pole[2] * uz;
  const px = pole[0] - ux * pd, py = pole[1] - uy * pd, pz = pole[2] - uz * pd, pl = Math.hypot(px, py, pz) || 1;
  return [a[0] + ux * al + px / pl * h, a[1] + uy * al + py / pl * h, a[2] + uz * al + pz / pl * h];
}
// Matriz que tiende una malla unidad (eje Y de 0 a 1) de a hasta b, con ancho w.
function aim(a, b, w, hint = [0, 0, 1]) {
  const yx = b[0] - a[0], yy = b[1] - a[1], yz = b[2] - a[2];
  let xx = yy * hint[2] - yz * hint[1], xy = yz * hint[0] - yx * hint[2], xz = yx * hint[1] - yy * hint[0], l = Math.hypot(xx, xy, xz);
  if (l < 1e-5) { xx = 1; xy = 0; xz = 0; l = 1; } xx /= l; xy /= l; xz /= l;
  let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx; l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  const m = new Float32Array(16);
  m[0] = xx * w; m[1] = xy * w; m[2] = xz * w; m[4] = yx; m[5] = yy; m[6] = yz; m[8] = zx * w; m[9] = zy * w; m[10] = zz * w; m[12] = a[0]; m[13] = a[1]; m[14] = a[2]; m[15] = 1;
  return m;
}

// ================================================================ CASCABILLO
// Cuerpo = cabeza: una bellota rechoncha con la cara grande, sombrero con visera
// que sobresale, guantes y botas grandes (se leen las poses) y un pañuelo azul
// de pluma de arrendajo que arrastra todo lo que hace.
const BP = [[0.001, -0.04], [0.06, -0.01], [0.2, 0.07], [0.31, 0.2], [0.36, 0.36], [0.35, 0.5], [0.31, 0.6], [0.2, 0.66], [0.001, 0.68]];
export function heroParts2() {
  const P = {};
  P.body = new MB().lathe(BP, 24, { cy: 0.2, phase: -PI / 2, color: (x, y, z, t, a, nx, ny, nz) => {
    const c = shade(0.5 + 0.4 * ny + 0.08 * nx), k = smooth(0.3, 0.95, nz) * smooth(0.1, 0.28, y) * smooth(0.66, 0.5, y);
    return [c[0] + 0.17 * k, c[1] + 0.15 * k, c[2] + 0.08 * k, 1];
  } });
  const face = new MB();
  for (const sd of [-1, 1]) {
    const cheek = M4.trs(sd * 0.235, 0.434, 0.215, sd * 0.83, 0.25);
    for(let i=0;i<2;i++)face.add(carving('tile',0xd85531,.011,.029,.006),
      M4.mul(cheek,M4.trs((i-.5)*sd*.031,0,.006,0,0,-.441*sd)));
  }
  P.face = face;
  const eye = new MB();
  inlay(eye,0x261424,0,0,.016,.072,.097,.022,.101);
  for(let k=0;k<eye.count;k++){
    const warmth=smooth(-.022,-.091,eye.p[k*3+1]);
    eye.c[k*4]+=64*warmth;eye.c[k*4+1]+=23*warmth;
  }
  inlay(eye,0xfff4db,.014,.037,.044,.018,.024,.006);
  P.eye = eye;
  const ink = () => [0.21,0.078,0.058,1];
  P.brow = tube(new MB(), [[-0.054,0,0],[0,0.011,0.003],[0.052,0,0]], t=>lerp(0.015,0.009,t),5,{color:ink});
  const sm = [];
  for(let k=0;k<=8;k++) {
    const u = k/4-1; sm.push([u*0.057,0.028*u*u,-0.014*u*u]);
  }
  P.smile = tube(new MB(),sm,0.011,5,{color:ink});
  P.mouthO = ell(0.055,0.051,0.02,6,10,flat([0.24,0.055,0.05,1])).add(ell(0.036,0.02,0.012,4,8,flat([1,0.43,0.38,1])),M4.trs(0,-0.022,0.01));
  // Ala redondeada y contraborde oscuro. El rabito nace inclinado hacia la izquierda.
  P.cap = new MB().lathe([[0.001,-0.03],[0.32,-0.055],[0.441,-0.047],[0.499,-0.016],[0.492,0.009],
    [0.447,0.035],[0.462,0.052],[0.428,0.138],[0.369,0.212],[0.265,0.287],[0.135,0.342],
    [0.072,0.35],[0.046,0.38],[0.047,0.464],[0.062,0.522],[0.044,0.545],[0.001,0.55]], 32, {
    uRep: 2, vRep: 1.12,
    color: (x,y,z,t,a,nx,ny) => {
      if(y < -0.02) return [0.19,0.11,0.16,1];
      if(y < 0.035) return y < 0 ? [0.36,0.17,0.1,1] : [0.84,0.61,0.32,1];
      if(y < 0.05 || y > 0.35) return shade(0.23+0.25*nx+0.25*ny);
      return shade(0.45+0.42*ny+0.09*nx);
    },
    warp: (x,y,z) => y>0.35 ? [x+(y-0.35)*(y-0.35)*3.25,y,z-(y-0.35)*0.4] : [x,y-.048*Math.pow(Math.max(0,z/.48),3),z]
  });
  // Escamas solapadas en tres hileras y dobladillo de la visera.
  P.scales=new MB();
  for(const [y,r,count,w,a] of [[.103,.433,14,.109,.398],[.198,.368,12,.106,.712],[.282,.257,9,.096,1.016]]){
    for(let i=0;i<count;i++){
      const angle=(i+(count%3)*.417)*TAU/count;
      const scale=carving('tile',(x,y,z,t,u,nx,ny)=>shade(.47+.217*ny+.064*z+.074*Math.cos(i*13)),w,.093,.017);
      P.scales.add(scale,M4.trs(r*Math.sin(angle),y-.048*Math.pow(Math.max(0,r*Math.cos(angle)/.48),3),
        r*Math.cos(angle),angle,-a,.071*Math.cos(i*7)));
    }
  }
  P.seg = tube(new MB(), [[0,0,0],[0,0.5,0],[0,1,0]],1,7);
  const leather = pc(0.54,0.245,0.12), cuff = pc(0.89,0.53,0.21);
  P.hand = carving('cuff',leather,.87,1,.926).add(carving('wedge',pc(.67,.34,.15),.412,.62,.417),M4.trs(0,.14,.739,0,-.38));
  P.hand.add(new MB().lathe([[0.62,0.5],[0.92,0.61],[0.91,0.82],[0.6,0.91]],8,{color:cuff}));
  P.foot = carving('boot',leather,.098,.064,.148);
  P.foot.add(carving('cuff',0x401c23,.104,.018,.155), M4.trs(0,-.054,.031));
  P.foot.add(new MB().lathe([[0.07,0.013],[0.087,0.062],[0.094,0.074],[0.094,0.1],[0.062,0.106],[0.002,0.085]],9,{
    color:(x,y)=>y>0.065 && y<0.105 ? [0.89,0.49,0.19,1] : [0.36,0.13,0.09,1]
  }),M4.trs(0,0,-0.045));
  // Pluma de arrendajo. Dos vueltas cruzadas, costura clara y nudo en la espalda.
  const BLUE=pc(0.18,0.52,0.99);
  P.scarf = new MB();
  for (const layer of [0,1]) {
    const ring=[];
    for (let k=0;k<=24;k++){
      const a=k/24*TAU, r=0.25+layer*0.029;
      ring.push([Math.cos(a)*r,0.294+layer*0.035+Math.cos(a)*(layer?0.022:-0.026),Math.sin(a)*r]);
    }
    tube(P.scarf,ring,layer ? 0.046 : 0.055,7,{color:(t,nx,ny)=>{
      const k=0.74+0.22*ny+0.14*layer;
      return [0.19*k,0.51*k,1.04*k,1];
    }});
  }
  for(let i=0;i<32;i++){
    const a=TAU*i/32;
    P.scarf.add(ell(.02,.005,.006,3,5,flat([.79,.889,1,1])),M4.trs(.324*Math.sin(a),.333+Math.cos(a)*.022,.324*Math.cos(a),a,0,.23));
  }
  P.scarf.add(carving('tile',BLUE,.087,.102,.069),M4.trs(-0.13,0.312,-0.257));
  P.pin = carving('gem',0xe89023,.034,.054,.018).add(carving('gem',0xffec6a,.017,.029,.009),M4.trs(0,0.005,0.014));
  const B0 = [0.16, 0.42, 0.85, 1], B1 = [0.26, 0.6, 1, 1], WH = [0.95, 0.97, 1, 1], BK = [0.08, 0.08, 0.12, 1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  P.ribbon = new MB().quad([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]], uv, [B0, B1, B1, B0], [0, 0, 1]);
  P.ribbonTip = new MB().quad([[-1, 0, 0], [1, 0, 0], [1, 0.45, 0], [-1, 0.45, 0]], uv, [B0, B1, WH, WH], [0, 0, 1])
    .triP([[-1, 0.45, 0], [0, 0.45, 0], [-0.75, 1.1, 0]], uv, [BK, BK, BK], [0, 0, 1]).triP([[0, 0.45, 0], [1, 0.45, 0], [0.75, 1.1, 0]], uv, [BK, BK, BK], [0, 0, 1]);
  // La Marcescente: hoja de roble con cuatro lóbulos por lado, sección en V con el nervio
  // alzado, punta que se riza, y un mango de verdad: peciolo liado con hilo azul, gavilanes y pomo.
  const bl = new MB(), N = 24, len = 1.04;
  const halfW = (t) => 0.028 + 0.215 * Math.pow(Math.sin(PI * clamp(t * 0.93 + 0.05, 0, 1)), 0.6) * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(t * PI * 4.2 + 0.3)), 0.8));
  for (let k = 0; k <= N; k++) {
    const t = k / N, y = 0.17 + t * len, w = halfW(t), zm = 0.1 * Math.sin(PI * t) - 0.09 * t * t * t, tw = 0.05 * Math.sin(t * PI * 1.3);
    for (let j = 0; j < 5; j++) { const q = (j - 2) / 2, x = q * w, z = zm - Math.abs(q) * w * 0.42 + q * tw - (1 - Math.abs(q)) * 0.0, c = j === 2 ? shade(0.9) : shade(Math.abs(q) > 0.9 ? 0.36 + 0.3 * t : 0.6 + 0.15 * t); bl.v(x, y, z, 0.5 + q * 0.5, 1 - t, q * 0.4, 0, 0.9, c); }
    if (k) { const a = (k - 1) * 5; for (let j = 0; j < 4; j++) bl.quadI(a + j, a + j + 1, a + j + 6, a + j + 5); }
  }
  P.blade = bl;
  const hilt = new MB(), WOOD = (t, nx, ny) => { const k = 0.8 + 0.3 * ny; return [0.42 * k, 0.26 * k, 0.12 * k, 1]; }, GLD = (t, nx, ny) => { const k = 0.8 + 0.3 * ny; return [0.95 * k, 0.68 * k, 0.2 * k, 1]; };
  tube(hilt, [[0, -0.1, 0], [0, 0.06, 0.004], [0, 0.2, 0.012]], (t) => lerp(0.03, 0.026, t), 6, { color: WOOD });
  for (let k = 0; k < 4; k++) { const r = []; for (let q = 0; q <= 8; q++) { const a = q / 8 * TAU; r.push([Math.cos(a) * 0.034, -0.06 + k * 0.045 + q * 0.004, Math.sin(a) * 0.034]); } tube(hilt, r, 0.012, 3, { color: (t, nx, ny) => { const g = 0.8 + 0.3 * ny; return [0.2 * g, 0.5 * g, 0.95 * g, 1]; } }); }
  for (const sd of [-1, 1]) tube(hilt, [[0, 0.17, 0.01], [sd * 0.1, 0.215, 0.02], [sd * 0.17, 0.25, 0.01], [sd * 0.2, 0.31, -0.01]], (t) => lerp(0.032, 0.006, t), 5, { color: GLD });
  hilt.add(ell(0.05, 0.04, 0.05, 4, 7, pc(0.95, 0.68, 0.2)), M4.trs(0, -0.12, 0));
  hilt.add(ell(0.03, 0.03, 0.03, 3, 6, pc(0.95, 0.68, 0.2)), M4.trs(0, 0.185, 0.03));
  P.hilt = hilt;
  return P;
}
// La sámara doble del arce: dos semillas y dos alas en V, un bumerán que ya existía.
export function samaraParts2() {
  const seed = new MB(), wing = new MB();
  for (const sd of [-1, 1]) {
    seed.add(ellZ(0.085, 0.07, 0.115, 5, 7, litc), M4.trs(sd * 0.075, 0, 0.03, sd * 0.35));
    const N = 14, base = wing.count;
    for (let k = 0; k <= N; k++) {
      const t = k / N, cx = sd * (0.1 + t * 0.62), cz = -0.02 - t * 0.34 - 0.1 * t * t, w = 0.039 + 0.211 * Math.pow(Math.sin(PI * clamp(t * 0.8 + 0.12, 0, 1)), 0.8), y = 0.02 + 0.07 * Math.sin(PI * t * 0.9);
      const st = k % 2 ? 0.93 : 0.8;
      wing.v(cx + sd * 0.03, y + 0.012, cz + w * 0.45, 0, t, 0, 1, 0, [.804,.369,.109,1]);
      wing.v(cx, y, cz - w * 0.1, 0.5, t, 0, 1, 0, [.984*st,.705*st,.251*st,1]);
      wing.v(cx - sd * 0.05, y - 0.012, cz - w * 0.75, 1, t, 0, 1, 0, [.724,.98,.626,1]);
      if (k) { const a = base + (k - 1) * 3; wing.quadI(a, a + 1, a + 4, a + 3); wing.quadI(a + 1, a + 2, a + 5, a + 4); }
    }
  }
  for(const s of [-1,1]){
    for(let i=2;i<14;i+=2){
      const u=i/14, x=s*(.10+.62*u),z=-.02-.34*u-.1*u*u,y=.02+.07*Math.sin(PI*u*.9);
      const k=.031+.156*Math.sin(PI*u);
      tube(wing,[[x,y+.009,z],[x+.043*s,y+.012,z-.29*k],[x+.074*s,y+.01,z-.6*k]],.006,4,{color:()=>[1,.95,.62,1]});
    }
    wing.add(new MB().lathe(sph(.065,.054,6),12,{color:()=>[.141,.674,.563,1]}),M4.trs(.078*s,.041,.018));
  }
  tube(seed, [[0, 0.02, 0.08], [0, 0.05, 0.2]], (t) => lerp(0.02, 0.012, t), 4);
  return { seed, wing };
}

const SH = [0.31, 0.43, 0], HIP = [0.12, 0.24, 0];
export class HeroRig {
  constructor() {
    this.sq = new Spring(260, 11); this.capP = new Spring(120, 8); this.capR = new Spring(120, 8); this.capB = new Spring(210, 11); this.capT = new Spring(90, 9); this.bl = new Spring(100, 9);
    this.pvx = 0; this.pvz = 0; this.pyaw = 0; this.ptw = 0; this.pst = 'idle'; this.psq = 0; this.pground = true; this.accL = 0; this.bank = 0; this.fEye = 1; this.fBrow = 0; this.fMouth = 0; this.fLookX = 0; this.fLookY = 0; this.plume = new Plume(); this.wake = new Wake(); this.landed = false; this.resetPose(0);
  }
  resetPose(yaw) {
    this.pyaw=yaw; this.pvx=this.pvz=this.bank=this.accL=this.ptw=0;
    this.pground=true; this.pst='idle'; this.sm=null; this.plume.nodes=null; this.wake.history.length=0;
    this.idleT=this.glideT=this.air=this.land=0;
    for(const spring of [this.capP,this.capR,this.capB,this.capT,this.sq,this.bl]) spring.x=spring.v=0;
  }
  draw(p, g) {
    const dt = Math.min(g.dt || 0, 0.05), T = g.time, st = p.state, H = g.G.hero, m = g.mats, r = g.r;
    const grounded = p.onGround && !p.swim, leaf = (!!g.save.flags.leaf || g.oath?.held) && !p.noBlade && !p.dropBlade;
    // --- lo que el cuerpo hereda del movimiento
    const sny = Math.sin(p.yaw), csy = Math.cos(p.yaw);
    let fAcc = 0, yawRate = 0;
    if (dt > 0) { fAcc = ((p.vx - this.pvx) * sny + (p.vz - this.pvz) * csy) / dt; yawRate = angDiff(this.pyaw, p.yaw) / dt; }
    this.pvx = p.vx; this.pvz = p.vz; this.pyaw = p.yaw;
    this.accL = damp(this.accL, clamp(fAcc * 0.006, -0.2, 0.24), 9, dt);
    this.bank = damp(this.bank, clamp(-yawRate * 0.035, -0.3, 0.3) * clamp(p.speed / 4, 0, 1), 9, dt);
    if (st !== this.pst) {
      if (st === 'attack') this.sq.v -= 2.2; else if (st === 'roll') this.sq.v -= 3.5; else if (st === 'hurt') this.sq.v += 5; else if (st === 'guard') this.sq.v -= 3; else if (this.pst === 'roll') this.sq.v += 3.2; else if (this.pst === 'guard') this.sq.v += 2;
      this.pst = st; this.landed = false;
    } else if (st === 'attack' && p.t < 0.03 && !this.landed) { this.sq.v -= 1.6; this.landed = true; }
    const sqv = p.squash || 0; if (sqv > this.psq + 0.25) { this.sq.v -= 5.8*sqv; this.capB.v -= 1.15*sqv; this.land = sqv; } this.psq = sqv;
    if (this.pground && !p.onGround && p.vy > 2) this.sq.v += 4; this.pground = p.onGround;
    if (p.capHit > 0.9 && dt>0) { this.sq.v -= 2; this.capP.v -= 2.8; }
    this.land=damp(this.land,0,12,dt);
    this.air=grounded || p.swim ? 0 : this.air+dt;
    const wind=p.upwind||0;
    // Evita replegar la hoja un instante en el punto más alto del vuelo.
    const sail=p.glide || (wind>0&&!p.onGround&&!p.swim&&st==='idle'&&g.input.held('jump'));
    this.glideT=sail ? this.glideT+dt : 0;
    const s = clamp(this.sq.step(0, dt), -0.4, 0.4);

    // --- pose base: quieto / andar
    const travel=p===g.player?p.gesture:null;
    const sp = p.frozen ? (p.entryStride||0) : p.stride, ph = p.walk, still = 1 - sp, br = Math.sin(T * 2.2);
    let yb = 0, twist = 0, lean = 0.16 * sp + this.accL, bank = this.bank, side = 0, rollA = 0, sy = 1 + s + br * 0.014 * still, pivotY = 0.7;
    const hands=grounded&&st==='idle'&&!p.frozen&&!p.pose&&p.pushPose?clamp(p.pushing,0,1):0;
    let fA = [0.12, 0.045, 0], fB = [-0.12, 0.045, 0], fpA = 0, fpB = 0, feetBody = false;
    let hA = [0.4, 0.3 + br * 0.008, 0.03], hB = [-0.4, 0.3 + br * 0.008, 0.03], hARoot = false;
    let bd = [0.38, 0.94, -0.37 - this.bl.step(sp * 0.22 + Math.abs(Math.cos(ph)) * 0.1 * sp, dt)], bn = [0, 0.5, 1], bdRoot = false, bladeS = 1;
    let capY = 0, capRx = -0.1, capS = 1, capZ = 0;
    let eye = 1, brow = 0, browY = 0, mouth = 0, lookX = Math.sin(T * 0.7) * Math.sin(T * 0.23) * 0.8 * still, lookY = 0;
    // Apoyo, impulso, vuelo y recobro. La suela viaja a la velocidad
    // opuesta al cuerpo mientras toca el suelo, incluso si se avanza de lado.
    const forward = p.speed>0.1 ? (p.vx*sny+p.vz*csy)/p.speed : 1;
    const lateral = p.speed>0.1 ? (p.vx*csy-p.vz*sny)/p.speed : 0;
    const foot = (off, x) => {
      const u = (ph / TAU + off) % 1, planted = 0.45-0.172*sp;
      const k = clamp((u-planted)/(1-planted),0,1);
      const extent = Math.min(0.26,planted*0.92)*smooth(0,0.32,sp);
      const stride = u<planted ? lerp(extent,-extent,u/planted)
        : lerp(-extent,extent,smooth(0.14,0.88,k)) - 0.086*sp*Math.sin(k*TAU);
      const fx = x + lateral*stride*0.74, fz = forward*stride;
      const ground = g.world.hAt(p.x+csy*fx+sny*fz, p.z-sny*fx+csy*fz)-p.y;
      const lift = Math.sin(k*PI)*(0.23+0.095*Math.cos(k*PI))*sp;
      const angle = k ? Math.sin(k*TAU)*1.02 : 0;
      return [[fx, 0.046+lift+(Math.abs(ground)<0.14 ? ground : 0), fz], angle*sp*forward];
    };
    if (grounded) {
      [fA,fpA]=foot(0,0.127); [fB,fpB]=foot(0.5,-0.127);
      const rise=-Math.cos(2*ph-1.08);
      if(travel?.brace&&travel.anchor){
        // El pie interior frena el giro sin cambiar la trayectoria de juego.
        const [x,z]=travel.anchor,fx=x-p.x,fz=z-p.z;
        const sole=travel.foot>0?fA:fB;
        const k=travel.brace*(1-smooth(.3,.56,Math.hypot(fx,fz)));
        sole[0]=lerp(sole[0],fx*csy-fz*sny,k);sole[1]=lerp(sole[1],.046,k);
        sole[2]=lerp(sole[2],fx*sny+fz*csy,k);
        if(travel.foot>0)fpA*=1-k;else fpB*=1-k;
      }
      yb=(0.04+0.058*rise)*sp-0.05*this.land;
      sy+=0.041*rise*sp; twist=-Math.cos(ph+0.67)*0.18*sp*forward;
      bank+=Math.sin(ph+0.6)*0.062*sp+Math.sin(T*0.9)*0.021*still;
      lean+=this.land*0.23;
      const swing=Math.cos(ph+0.56)*sp*forward, lift=0.1*sp+0.08*Math.abs(swing);
      hB=[-0.395-0.1*this.land,0.304+lift+br*0.016,0.04+0.285*swing];
      hA=leaf ? [0.398,0.403+0.04*rise*sp+br*0.013,0.05-0.105*swing]
              : [0.395+0.1*this.land,0.304+lift+br*0.016,0.04-0.285*swing];
      if(travel&&st==='idle'){
        const {turn,brace,balance,wind,fix,flick,slip,worry,exert}=travel;
        const run=sp*sp,reach=Math.max(fix,wind*.92);
        twist+=turn*.32-run*.081*Math.cos(ph+.18);
        bank+=turn*.124+balance*.16*Math.sin(ph*.57);
        lean+=run*.122-.12*brace-.146*worry;
        sy-=.088*brace+.04*balance;yb+=.024*run*rise;
        capRx+=.35*slip-.18*flick+.095*wind;
        capZ+=.081*slip;capY+=.095*flick-.067*slip;
        lookX=clamp(lookX+turn*1.35,-1,1);
        lookY+=.82*worry-.93*balance+.78*slip;
        brow+=.29*run+.33*exert-.41*worry;
        browY+=.034*worry;
        eye*=1-.56*wind-.24*run-.315*exert;
        mouth=Math.max(mouth,.46*slip,.68*worry,.154*exert);
        hB[2]+=.107*run*swing;
        const open=balance*(1-exert);
        hB=mix(hB,[-.67,.54-.121*Math.sin(ph),.01],open);
        hA=mix(hA,[.63,.57+.111*Math.sin(ph),.01],open);
        hB=mix(hB,[-.308,.819+flick*.114,.254],reach);
        // La llamada se mezcla más abajo. El agarre vuelve al soltar la nota,
        // aunque la respuesta siga escrita en pantalla.
        if(leaf&&g.save.flags.leaf&&!p.lock&&!g.ui.dialog&&!g.study){
          const q=grip(p,travel,T),k=(1-exert)*(1-open)*(1-smooth(1.74,2.73,p.acting?.rest||0));
          hA=mix(hA,q.hand,k);bd=mix(bd,q.vector,k);bladeS=lerp(bladeS,q.size,k);
          const relax=travel.rest;
          bd=mix(bd,[-.175,.76,-.88],relax);
          hA=mix(hA,[.441,.57,.181],relax);
          lean+=.127*relax;eye*=1-.56*relax;
        }
      }
      if(this.land>0.23){eye=0.14; brow=0.3;}
      if (sp > 0.6) { brow = 0.12; }
      if(hands>.001){
        // Primero flexiona las piernas. El talón de atrás se despega al soltar.
        const {load,drive}=p.pushPose;
        lean=lerp(lean,.158+.098*load+.28*drive,hands);
        yb=lerp(yb,-.076*load+.012*drive,hands);
        sy=lerp(sy,1-.056*load+.045*drive,hands);
        twist*=1-hands; bank*=1-hands;
        fA=mix(fA,[.171,.045,.112],hands);
        fB=mix(fB,[-.144,.045+drive*.059,-.171],hands);
        fpA*=1-hands;fpB=lerp(fpB,.09+drive*.52,hands);
        brow=lerp(brow,.68,hands);eye*=1-hands*load*.43;
        mouth=lerp(mouth,.26+drive*.32,hands);lookX*=1-hands;
      }
    } else if (!p.swim) { // en el aire
      const up=smooth(0,7,p.vy), fall=smooth(0,-7,p.vy), apex=1-up-fall;
      const open=smooth(0,0.16,this.air), lead=Math.cos(ph+0.6)>=0 ? 1 : -1;
      feetBody=true;
      const tuck=[0.14,0.16+up*0.07-fall*0.15,0.19+0.06*apex];
      const trail=[-0.14,0.06+0.11*apex-fall*0.06,-0.19+0.12*fall];
      fA=lead>0 ? tuck : [0.14,trail[1],trail[2]];
      fB=lead>0 ? trail : [-0.14,tuck[1],tuck[2]];
      fpA=lead>0 ? -0.52 : 0.78; fpB=lead>0 ? 0.78 : -0.52;
      twist=-lead*0.16*open; lean=0.2*up-0.15*apex-0.08*fall;
      bank+=lead*0.11*apex; capRx-=0.11*apex;
      hA=leaf ? [0.45,0.44+0.18*open,0.05] : [0.48,0.33+0.37*open,0.14*up];
      hB=[-0.53,0.28+0.41*open,-0.16*up+0.08*fall];
      if(travel&&st==='idle'&&!sail){
        const lift=smooth(0,.107,this.air), landSoon=fall*(1-smooth(.19,1.14,p.y-g.world.hAt(p.x,p.z)));
        sy+=.115*up*lift-.091*landSoon;
        lean+=.139*up-.148*apex+.176*landSoon;
        capY+=.092*apex+.064*fall;
        hB=mix(hB,[-.39,1.04,.061],up*lift);
        hB=mix(hB,[-.61,.62,.22],fall);
        hA=mix(hA,[.557,.678,-.11],apex);
        bd=mix(bd,[.541,.562,-.85],fall);
        fA[2]+=.109*lead*apex;fB[2]-=.109*lead*apex;
        fA[1]+=landSoon*.08;fB[1]+=landSoon*.08;
        eye-=.69*landSoon;
      }
      sy+=0.085*fall-0.043*apex; browY=0.033; mouth=0.65*open; lookY=0.75*up-0.92*fall;
    }

    if (st === 'attack') {
      if (p.combo < 2) {
        const f = clamp(p.t / 0.3, 0, 1), dir = p.combo === 0 ? 1 : -1;
        const q = swingQ(f), qc = clamp(q, 0, 1), arc = Math.sin(PI * qc);
        const th = dir * lerp(1.9, -1.7, q), thB = dir * lerp(1.9, -1.7, q - 0.22 * arc);
        twist = th * 0.32; hARoot = true; hA = [Math.sin(th) * 0.48, 0.54 - 0.12 * qc, Math.cos(th) * 0.48 + 0.05];
        bdRoot = true; bd = [Math.sin(thB), 0.12 - 0.2 * qc, Math.cos(thB)]; bn = [0, 1, 0];
        hB = [-0.38, 0.5, -0.22 + 0.1 * qc]; lean = 0.08 + 0.2 * arc; yb = -0.05 * arc; bank = -dir * 0.12 * Math.cos(PI * qc);
        fA = [0.18, 0.045, dir * lerp(-0.1, 0.15, qc)]; fB = [-0.18, 0.045, -dir * lerp(-0.1, 0.15, qc)]; fpA = fpB = 0; feetBody = false;
        // El brazo tira primero. La bota contraria se levanta al cruzar el filo.
        const lift=.119*Math.sin(PI*qc);
        if(dir>0){fB[1]+=lift;fpB+=lift*4;}else{fA[1]+=lift;fpA+=lift*4;}
        capRx+=.119*arc-.08*(1-qc);capZ+=.057*arc;
        sy += 0.07 * arc; brow = 0.5; mouth = 0.75 * (1 - smooth(0.45, 0.9, f)); eye = 0.85; lookX = 0;
      } else {
        const f = clamp(p.t / 0.52, 0, 1), k0 = f < 0.15 ? oq(f / 0.15) : 1, k1 = clamp((f - 0.15) / 0.6, 0, 1), up = Math.sin(PI * k1);
        twist = f < 0.15 ? 0.7 * k0 : lerp(0.7, -TAU, oc(k1)); yb = -0.08 * k0 * (1 - k1) + 0.3 * up; sy += -0.16 * k0 * (1 - k1) + 0.13 * up; lean = 0; bank = 0;
        hA = [0.52, 0.5, 0]; bd = [1, 0.08, 0]; bn = [0, 1, 0]; hB = [-0.48, 0.54, 0];
        if (k1 > 0 && k1 < 1) { feetBody = true; fA = [0.11, 0.1, 0.04]; fB = [-0.11, 0.08, -0.03]; fpA = fpB = 0.6; } else { fA = [0.19, 0.045, 0.05]; fB = [-0.19, 0.045, -0.05]; fpA = fpB = 0; feetBody = false; }
        if (k1 >= 1 && !this.landed) { this.landed = true; this.sq.v -= 4.5; }
        brow = 0.55; mouth = 0.9 * (1 - smooth(0.75, 1, f)); eye = 0.8; lookX = 0;
      }
    } else if (st === 'roll') {
      const k = clamp(p.t / 0.42, 0, 1), tk = smooth(0, 0.14, k) * (1 - smooth(0.82, 1, k));
      rollA = TAU * 2 * (1 - Math.pow(1 - k, 1.7)); lean = 0; bank = 0; twist = 0; yb = -0.1 * tk; sy -= 0.07 * tk;
      feetBody = true; fA = [0.12, lerp(0.045, 0.2, tk), 0.1 * tk]; fB = [-0.12, lerp(0.045, 0.2, tk), 0.1 * tk]; fpA = fpB = 0;
      hA = [lerp(0.4, 0.3, tk), lerp(0.3, 0.5, tk), 0.14 * tk]; hB = [-hA[0], hA[1], hA[2]]; bladeS = 1 - 0.88 * tk; bd = [0.1, 0.9, -0.3]; eye = lerp(1, 0.25, tk); brow = 0.3;
    } else if (st === 'ball') {
      rollA = p.ballA || 0; lean = 0; bank = 0; twist = 0; yb = -0.1; sy -= 0.07; feetBody = true; fA = [0.12, 0.2, 0.1]; fB = [-0.12, 0.2, 0.1]; fpA = fpB = 0;
      hA = [0.3, 0.5, 0.14]; hB = [-0.3, 0.5, 0.14]; bladeS = 0.12; bd = [0.1, 0.9, -0.3]; eye = 0.25; brow = 0.3;
    } else if (st === 'charge') {
      const k = smooth(0, 0.5, p.t), tr = Math.sin(T * 46) * 0.012 * k; twist = 0.95 * k; sy -= 0.13 * k; yb = -0.04 * k + tr; lean = 0.12 * k;
      hARoot = false; hA = [0.44 + tr, 0.42, -0.34 * k]; bd = [0.9, 0.18 + 0.1 * Math.sin(T * 30) * k, -0.75]; bn = [0, 1, 0]; hB = [-0.3, 0.46, 0.26]; bladeS = 1 + 0.12 * k;
      fA = [0.2, 0.045, -0.1 * k]; fB = [-0.2, 0.045, 0.12 * k]; fpA = fpB = 0; brow = 0.6; eye = 0.8; mouth = 0.15; lookX = 0;
    } else if (st === 'plunge') {
      const k = smooth(0, 0.12, p.t); lean = 0.5 * k; twist = 0; feetBody = true; fA = [0.14, 0.3, -0.2]; fB = [-0.14, 0.26, -0.28]; fpA = fpB = 0.9;
      hA = [0.1, lerp(1.0, 0.5, k), 0.2]; hB = [-0.1, lerp(1.0, 0.56, k), 0.2]; bd = [0, -1, 0.35]; bn = [1, 0, 0]; bladeS = 1.15; sy += 0.12 * k; brow = 0.6; mouth = 0.9; eye = 0.85; lookX = 0; lookY = -0.8;
    } else if (st === 'recover') {
      const k = 1 - smooth(0, 0.24, p.t); sy -= 0.2 * k; yb = -0.05 * k; lean = 0.3 * k; hA = [0.2, 0.36, 0.3]; hB = [-0.36, 0.36, 0.2]; bd = [0.1, -0.7, 0.7]; brow = 0.4; eye = lerp(1, 0.6, k);
    } else if (st === 'hurt') {
      lean = -0.45; hA = [0.5, 0.8, -0.05]; hB = [-0.5, 0.8, -0.05]; feetBody = true; fA = [0.14, 0.05, 0.15]; fB = [-0.14, 0.07, 0.1]; fpA = fpB = -0.5;
      eye = 0.12; brow = -0.5; mouth = 1; bd = [0.6, 0.6, -0.5]; lookX = 0;
    } else if (st === 'dead') {
      side = 1.45 * bounce(clamp(p.t / 0.7, 0, 1)); hA = [0.44, 0.34, 0.1]; hB = [-0.44, 0.3, 0.1]; feetBody = true; fA = [0.12, 0.03, 0.06]; fB = [-0.12, 0.03, -0.02]; eye = 0.1; brow = -0.4; mouth = 0.3; lean = 0; lookX = 0;
    }
    if (sail) { // la hoja de paraguas: se mece colgada de ella
      const pop=Math.exp(-this.glideT*7)*Math.sin(this.glideT*22);
      const sw=Math.sin(T*3.1); bank=sw*0.15+this.bank*0.85; lean = 0.14 + 0.05 * Math.sin(T * 2.3); twist = 0; feetBody = true; fA = [0.11, 0.0, 0.05 + 0.07 * sw]; fB = [-0.11, -0.02, -0.03 - 0.07 * sw]; fpA = fpB = 0.7;
      hA=[0.060,1.3+pop*0.11,-0.445]; hB=[-0.061,1.32+pop*0.11,-0.336];
      bd=[-0.06,0.17+sw*0.06,1]; bn=[sw*0.17,1,-0.1]; bladeS=1.48+0.24*pop; sy += 0.05; eye = 1.1; browY = 0.03; mouth = 0.5; lookY = -0.4; lookX = 0;
      if(wind){
        const billow=Math.sin(T*8.6), swing=Math.sin(T*4.7);
        lean-=.19*wind;bank+=wind*(.085*swing-.052*sw);
        fA[1]-=.046*wind;fB[1]-=.031*wind;
        fA[2]+=.132*wind*swing;fB[2]-=.127*wind*swing;
        hA[1]+=.059*wind;hB[1]+=.059*wind;
        bd[1]+=wind*(.051*billow+.083);bn[0]+=.09*wind*billow;
        lookY+=wind*.64;mouth=.34+.15*billow;
      }
    }
    if (p.swim && leaf) { // la hoja de tabla: se agarra a ella y patalea
      const a=p.stroke||0, effort=p.effort||0, bob=Math.sin(a*.5-.53);
      lean=.42+.31*effort+.054*bob; bank=this.bank*.49+(.063+.084*effort)*Math.sin(a);
      twist=Math.sin(a*.5)*.084; feetBody=true; yb=.039+.041*bob;
      hA=[.117,.341+.032*bob,.343]; hB=[-.118,.351+.033*bob,.357];
      bd=[.03*Math.sin(a),.358+.091*bob-.153*effort,1]; bn=[bank,1,-.38]; bladeS=1.41;
      const kick=.069+.137*effort;
      fA=[.139,.09+kick*.43*Math.cos(a),-.13+kick*Math.sin(a)];
      fB=[-.139,.09-kick*.43*Math.cos(a),-.13-kick*Math.sin(a)];
      fpA=1.03+.25*Math.sin(a); fpB=1.03-.25*Math.sin(a); mouth=.21+.31*effort; browY=.02;
    } else if (p.swim) {
      const a = p.stroke||0; lean = 0.5; bank=0.16*Math.sin(a); twist = Math.sin(a) * 0.12; feetBody = true;
      hA = [0.42, 0.42 + 0.1 * Math.sin(a), 0.14 + 0.2 * Math.cos(a)]; hB = [-0.42, 0.42 - 0.1 * Math.sin(a), 0.14 - 0.2 * Math.cos(a)];
      fA = [0.12, 0.08, -0.06 + 0.12 * Math.sin(a * 1.3)]; fB = [-0.12, 0.08, -0.06 - 0.12 * Math.sin(a * 1.3)]; fpA = fpB = 0.9; bd = [0.1, 0.6, -0.8]; mouth = 0.35;
    }
    const acting=g.state==='play'&&!g.study&&st==='idle'&&grounded&&!p.pose&&!p.busy?p.acting:null;
    const duo=acting?duet(acting,leaf):null;
    if(duo){
      const {u,stumble,fix,shake,nap,touch,stretch,observe,quarrel,breath}=duo;
      const {tend,shield,loss,proud,inspect}=acting;
      const tremble=proud*Math.sin(T*34)*smooth(.9,1.62,T-p.victory);
      lean+=.22*loss+.154*tend-.13*proud+.13*shield;
      twist+=inspect*.52;bank+=.029*tremble;eye*=1-.83*loss;
      lookY-=loss*.83+tend*.86;lookX+=.93*inspect;
      capRx+=.24*loss-.14*proud;capY+=.22*loss;
      fA[0]+=.037*tremble;fB[0]-=.036*tremble;
      const cold=acting.shiver,rain=acting.cover,edge=acting.edge;
      const tremor=shake*Math.sin(acting.dry*38),teeth=cold*Math.sin(T*34);
      const hand=duo.catchLeaf*(1-rain);
      twist+=.41*tremor+.06*teeth-.27*hand+.34*quarrel;
      lean+=.32*stumble+.36*edge-.16*observe-.13*hand-.19*nap-.07*stretch;
      bank+=.135*tremor+.17*fix-.12*stumble+.1*observe+.12*hand-.21*nap+.046*teeth;
      yb-=.12*nap+.045*stumble+.024*edge;
      sy+=.107*stretch-.09*stumble-.067*cold-.074*edge-.021*nap*breath;
      capRx+=.22*edge-.29*fix+.13*nap+.098*touch+.13*tremor;
      capY+=.05*fix-.064*touch+.027*shake;
      browY+=.028*(edge+hand+observe);brow-=.53*edge+.41*cold;
      brow+=quarrel*.37;
      eye+=.16*edge+.1*observe;
      mouth+=.59*edge+.29*hand+.96*stretch+.29*stumble;
      eye=lerp(eye,.07,Math.max(shake,fix*.91,nap,stretch*.84));
      if(nap>.65){mouth=.13+.11*breath;lookX=0;lookY=0;}
      if(edge>.05){lookX*=1-edge;lookY=lerp(lookY,-1,edge);}
      lookX=lerp(lookX,.33,observe);lookY=lerp(lookY,.34,observe);
      lookX=lerp(lookX,-1,hand);lookY=lerp(lookY,1-smooth(6.3,7.1,u),hand);
      if(leaf){lookX=lerp(lookX,1,quarrel);lookY=lerp(lookY,.68,quarrel);}
      const no=quarrel*Math.max(0,Math.sin((u-10.15)*10))*smooth(10.21,10.56,u);
      lean+=.17*no;capRx+=.094*no;
      hB=mix(hB,[-.54,.6,.23],Math.max(stumble,edge));
      hB=mix(hB,[-.37,.84,.213],fix);
      hB=mix(hB,[-.412,.79+.067*Math.sin(u*11),.26],hand);
      hB=mix(hB,[-.105,.34,.362],cold);
      hA=mix(hA,[.109,.34,.358],cold*(1-rain));
      hB=mix(hB,[-.32,.42,.29],quarrel);
      hA=mix(hA,[.44,1.29,.032],rain);
      // Antes de conocer a la Marcescente se abraza las rodillas al dormirse.
      hB=mix(hB,leaf?[-.38,.25,.13]:[-.09,.24,.31],nap);
      hA=mix(hA,leaf?[.41,.28,.13]:[.08,.27,.325],nap);
      hB=mix(hB,[-.45,.94,-.02],stretch);hA=mix(hA,[.47,.96,0],stretch);
      fA=mix(fA,[.17,.094,.32],nap);fB=mix(fB,[-.17,.097,.32],nap);
      fpA-=1.1*nap;fpB-=1.1*nap;fA[2]+=.19*stumble;fB[1]+=.092*stumble;
      hB=mix(hB,[-.36,1.01,.22],loss);
      hB=mix(hB,[-.14+.14*Math.sin(T*6),.61,.483],tend);
      hA=mix(hA,[.425,.84,.21],proud);bd=mix(bd,[.37,.99,.1],proud);
      hA=mix(hA,[.449,.576,.274],inspect);
      hA=mix(hA,[.39,.418,.492],tend);
      if(leaf&&cold>.01)bd=mix(bd,[.86,.69,.08],cold*(1-rain));
    }
    const call=g.echo?.t??10;
    const speaking=leaf&&g.ui?.dialog?.name==='La Marcescente'&&!g.oath;
    const signal=leaf&&call<2.61&&st==='idle'&&grounded&&!p.pose&&!p.busy&&!p.lock&&!g.study;
    if((speaking||signal)&&p===g.player){
      // La hoja inclina el peciolo al hablar. Los ojos siguen el nervio central.
      const k=speaking?1:smooth(0,.27,call)*(1-smooth(1.74,2.52,call));
      const syllable=speaking&&!g.ui.dialog.done?Math.sin(T*21)*.082:0;
      const dip=signal?Math.exp(-Math.abs(call-.612)*8):0;
      const hit=signal?Math.exp(-Math.abs(call-.09)*24)+Math.exp(-Math.abs(call-.297)*24):0;
      hA=mix(hA,[.472,.452+.063*Math.sin(T*4)+syllable*.29,.293],k);
      bd=mix(bd,[.127+.18*Math.sin(T*4)-.39*dip,.91+syllable,.25+syllable],k);
      bn=mix(bn,[-.69,.13,.69],k);
      if(signal){
        const tap=smooth(0,.075,call)*(1-smooth(.34,.59,call));
        hB=mix(hB,[-.45+.12*hit,.87,.161],tap);
        capRx+=.16*hit;capY-=.041*hit;eye-=.57*hit;
        lean+=.097*dip;
      }
      twist+=k*.24;lookX=lerp(lookX,1,k);lookY=lerp(lookY,.73-dip*.68,k);
    }
    if(travel&&st==='attack'){
      const heavy=p.combo===2, u=clamp(p.t/(heavy?.52:.30),0,1);
      const settle=smooth(.56,.81,u)*(1-smooth(.87,1,u));
      const catchup=Math.exp(-14*(T-(p.lastContact??-8)));
      const dir=p.combo===1?-1:1;
      lean+=.17*settle-.12*catchup;
      twist+=dir*(.18*catchup-.21*settle);
      capRx+=.19*catchup;sy-=.091*settle;
      if(heavy){
        hB=mix(hB,[-.37,.19,.321],settle);
        bank+=.135*settle;lookY-=.55*settle;
      }
    }
    const gT = p.guardT;
    if (gT > 0.01) { // agazapado bajo el sombrero, sujetando el ala
      sy *= 1 - 0.2 * gT; capRx = lerp(capRx, 0.78, gT); capZ = 0.17 * gT; capS = 1 + 0.4 * gT; capY = -0.13 * gT; lean = lerp(lean, 0.1, gT);
      hA = mix(hA, [0.34, 0.68, 0.27], gT); hB = mix(hB, [-0.34, 0.68, 0.27], gT); bd = mix(bd, [0.5, 0.1, -0.85], gT); eye = lerp(eye, 0.7, gT); brow = lerp(brow, -0.3, gT);
      fA = [fA[0] + 0.05 * gT, fA[1], fA[2]]; fB = [fB[0] - 0.05 * gT, fB[1], fB[2]];
      if (p.capHit) capS += p.capHit * 0.25;
    }
    p.capHit=Math.max(0,(p.capHit||0)-dt*4.8);
    const pt = g.time - (p.poseAt || 0);
    if (p.pose === 'lie') { side = 1.5; eye = 0.08; hA = [0.44, 0.34, 0.1]; hB = [-0.44, 0.3, 0.1]; feetBody = true; fA = [0.12, 0.03, 0.06]; fB = [-0.12, 0.03, -0.02]; lean = 0; sy = 1 + Math.sin(T * 1.6) * 0.03; lookX = 0; }
    else if(p.pose==='tap'){
      const hit=Math.exp(-Math.abs(pt-.079)*32);
      hB=[-.38-.103*(1-hit),.86,.158];bank+=.086;
      eye=1-.78*hit;capRx+=.219*hit;capY-=.064*hit;lookY=.89;lookX=.69;
    }
    else if(p.pose==='offer'||p.pose==='hat'){
      const high=p.pose==='hat';
      const u=g.oath?.flight||0,z=smooth(1.17,1.28,u)*(1-smooth(1.35,1.63,u));
      hARoot=true;bdRoot=true;
      hA=high?[.36,.826,.178]:[.415,.568,.275];hB=high?[-.364,.805,.18]:[-.369,.4,.16];
      bd=[.28,.97,0];bn=[-.55,0,.92];eye=high?1-.94*z:1.12-.29*z;
      lookY=high?1:.574;lookX=high?.09:.96;lean-=high?.211:.081;
      capRx+=.21*z;capY-=.058*z;sy-=.086*z;mouth=.34+.31*z;
    }
    else if(['tend','listenPod','windKey'].includes(p.pose)){
      const key=p.pose==='windKey',listen=p.pose==='listenPod';
      const k=smooth(0,.22,pt),r=pt*23;
      lean+=.213*k;sy-=.101*k;lookX=.26;lookY=listen?.63:-.12;
      hB=[-.197+.063*Math.sin(r)*key,.54+.078*Math.cos(r)*key,.59];
      hA=[.293,.321,.43];bd=[.105,listen?.781:.334,.89];bn=[.41,.84,.12];
      bank=listen?.207:.032*Math.sin(r);eye=listen?.53:1.1;mouth=.25;
    }
    else if(p.pose==='knock'){
      const hit=Math.exp(-Math.abs(pt-.106)*24)+Math.exp(-Math.abs(pt-.31)*24);
      const k=smooth(0,.084,pt)*(1-smooth(.36,.63,pt));
      hB=mix(hB,[-.39-.11*(1-hit),.82,.213],k);
      bank+=.124*k; eye=1-.7*hit;capRx+=.19*hit;capY-=.042*hit;lookY=.8*k;lookX=-.65*k;
    }
    else if (p.pose === 'wake') { const k = p.poseT || 0, up = Math.sin(PI * smooth(0.55, 1, k)); side = lerp(1.5, 0, smooth(0, 0.7, k)); eye = k > 0.6 ? 1 : 0.08; sy += 0.1 * up; hA = [0.4, 0.3 + 0.5 * up, 0.03]; hB = [-0.4, 0.3 + 0.5 * up, 0.03]; mouth = 0.6 * up; lean = 0; lookX = 0; }
    else if (p.pose === 'get') { if (p.holdItem) { hA = [0.5, 1.14, 0.08]; hB = [-0.5, 1.14, 0.08]; bd = [0.5, -0.3, -0.8]; } else { hA = [0.46, 1.12, 0.12]; hB = [-0.37, 0.36, 0.14]; bd = [0.06, 1, 0.02]; bn = [0, 0, 1]; twist = -0.25; } lean = -0.1; eye = 1.15; browY = 0.035; mouth = 0.85; yb = 0.03 + Math.abs(Math.sin(T * 5)) * 0.02; fpA = fpB = 0.5; lookX = 0; lookY = 0.6; }
    else if (p.pose === 'prep') { sy -= 0.16; hA = [0.2, 0.3, 0.3]; hB = [-0.2, 0.3, 0.3]; lean = 0.15; eye = 1.1; browY = 0.03; mouth = 0.3; lookX = 0; lookY = -0.5; bd = [0.3, 0.5, 0.6]; }
    else if (p.pose === 'look') { lean = -0.28; lookY = 1; lookX = 0; mouth = 0.35; browY = 0.025; hA = [0.44, 0.34, -0.05]; hB = [-0.44, 0.34, -0.05]; }
    else if (p.pose === 'surprise') { const k = Math.exp(-pt * 5); sy += 0.16 * k * Math.cos(pt * 16); yb = 0.1 * Math.max(0, Math.sin(Math.min(pt, 0.3) / 0.3 * PI)); lean = -0.16; eye = 1.25; browY = 0.045; mouth = 0.8; hA = [0.52, 0.62 + 0.1 * k, 0.05]; hB = [-0.52, 0.62 + 0.1 * k, 0.05]; lookX = 0; lookY = 0.3; }
    else if (p.pose === 'sad') { const k = smooth(0, 0.5, pt); lean = 0.2 * k; sy -= 0.07 * k; eye = 0.72; brow = 0.55 * k; browY = -0.01; mouth = 0.12; hA = [0.4, 0.3, 0.12]; hB = [-0.4, 0.3, 0.12]; lookX = 0; lookY = -0.8 * k; capRx += 0.12 * k; }
    else if (p.pose === 'think') { const k = smooth(0, 0.4, pt); twist = 0.22 * k; lean = -0.05; eye = 0.85; brow = -0.15; browY = 0.02; mouth = 0.1; hA = [0.2, 0.52 + Math.sin(T * 2.2) * 0.015, 0.34]; hB = [-0.42, 0.34, 0.08]; lookX = 0.7 * k; lookY = 0.7 * k; }
    else if (p.pose === 'nod') { const a = Math.max(0, Math.sin(pt * 11)) * Math.exp(-pt * 1.6); lean = 0.3 * a; sy -= 0.06 * a; eye = 1.05; browY = 0.02; mouth = 0.25; lookX = 0; lookY = 0.2; }
    else if (p.pose === 'brave') { const k = oq(clamp(pt / 0.25, 0, 1)); sy += 0.07 * k - 0.1 * Math.exp(-pt * 7); lean = -0.1 * k; eye = 1.05; brow = -0.5 * k; mouth = 0.3; hA = [0.34, 0.6, 0.3]; hB = [-0.5, 0.42, -0.05]; lookX = 0; lookY = 0.3; yb = 0.03 * Math.abs(Math.sin(T * 6)) * Math.exp(-pt * 1.5); }
    else if (p.pose === 'held') { const a = T * 9; hA = [0.3, 0.98, 0]; hB = [-0.3, 0.98, 0]; feetBody = true; fA = [0.12, 0.05 + 0.05 * Math.sin(a), 0.1 * Math.sin(a)]; fB = [-0.12, 0.05 - 0.05 * Math.sin(a), -0.1 * Math.sin(a)]; eye = 1.2; mouth = 0.9; browY = 0.035; lookX = 0; lean = 0; }
    if(g.state==='play'&&!p.pose&&!p.busy&&grounded&&st==='idle'&&sp<.22){
      const near=g.near;
      if(near){
        const dx=near.x-p.x,dz=near.z-p.z;
        lookX=clamp(dx*csy-dz*sny,-1,1); lookY=clamp(near.y+(near.hy||.29)-p.y-.65,-.71,.89);
        lean-=.147*lookY; twist+=.226*lookX; browY+=.016;
      }else if(g.save.hp<=2){
        lean+=.115; sy-=.039+.022*Math.sin(T*5.7); mouth=.31;eye=.77;
        hB=[-.19,.34,.31]; brow=-.48;
      }
    }
    // Primer despertar. La visera precede al ojo, luego apoya una mano,
    // se endereza, comprueba el sombrero y prueba las piernas.
    if(p.pose==='firstLight'){
      const u=p.poseT,up=smooth(2.91,4.22,u);
      const arc=(a,b)=>Math.sin(PI*smooth(a,b,u));
      const knock=arc(1.22,1.48), hop=arc(5.18,5.67)+arc(6.01,6.52)+.62*arc(6.68,7.13);
      const tip=smooth(2.28,2.92,u)*(1-smooth(4.27,4.87,u));
      const breath=.018*Math.sin(u*3.4);
      side=(1.34+.035*Math.sin(u*4)-.13*knock)*(1-up);
      bank=-.11*arc(3.92,4.6)+.072*hop;
      yb+=(1-up)*.008+.17*arc(3.24,4.26)+.27*hop;
      sy=1+breath-.094*arc(3.02,3.48)-.13*arc(4.05,4.44)+.073*hop;
      lean=-.145*arc(4.31,5.48)+.22*arc(3.01,3.76);
      twist=.202*arc(4.17,5.26);
      capRx+=-.15*(1-up)-.31*tip;
      capY+=.099*knock+.053*tip+.044*arc(4.18,4.61);
      eye=.044+.94*smooth(1.43,1.8,u)-.907*arc(1.88,2.22)+.149*arc(4.24,4.93);
      browY=.032*tip;lookX=-.72*arc(2.04,3.1)+.866*arc(4.25,5.01);
      lookY=.87*arc(4.05,5.43);mouth=.6*arc(1.44,2.87)+.44*arc(4.23,5.29);
      hB=mix([-.36,.28,.198],[-.356,.791,.189],tip);
      hA=[.422,.354+.161*hop-.194*arc(2.87,3.89),.11];
      feetBody=u<3.82;fA=[.133,.06+.089*hop,.081];fB=[-.13,.049+.126*hop,-.013];
    }
    let wink = 0;
    // El saludo se monta solo en la portada, sin intervenir en las escenas.
    if(g.state==='title'){
      const u=g.opts.still?0:g.shotT, wave=smooth(2.1,2.52,u)*(1-smooth(4.3,4.76,u));
      const bow=smooth(1.7,1.96,u)*(1-smooth(1.96,2.19,u));
      const hop=Math.sin(PI*smooth(1.99,2.51,u));
      yb+=0.25*hop; sy+=0.092*hop-0.13*bow;
      bank+=0.14*wave; lean+=0.19*bow-0.095*wave;
      hB=mix(hB,[-0.52+0.095*Math.sin(13*u),0.84+0.07*Math.cos(13*u),0.12],wave);
      fB[1]+=0.12*hop; fpB+=0.55*hop; fA[1]+=0.06*hop;
      // Sigue la hoja con la mirada, se vuelve al jugador y guiña un ojo.
      const watch = smooth(0.08,0.48,u)*(1-smooth(1.48,1.98,u));
      lookX=lerp(lookX,-1.15,watch); lookY=lerp(lookY,0.87,watch);
      twist-=0.26*watch; lean-=0.12*watch;
      mouth=watch*0.55+wave*0.8*(1-smooth(2.42,2.77,u));
      browY=0.028*wave; eye=1+0.09*wave;
      wink=smooth(2.83,2.94,u)*(1-smooth(3.21,3.33,u));
      bank+=0.08*wink;
      // En cada ráfaga hace una reverencia y alza la Marcescente.
      const cycle=(u+2.55)%9.8;
      const tip=smooth(.12,.61,cycle)*(1-smooth(1.01,1.52,cycle));
      bd=mix(bd,[.055,1,-.19],tip);
      hA=mix(hA,[.47,.66,.23],tip);
      twist-=tip*.23;
      hB=mix(hB,[-0.32,0.8,0.245],tip); capRx-=tip*0.28; capY+=tip*0.043;
      eye-=0.92*tip; lean+=0.14*tip;
    }
    if(g.conv&&p===g.player&&g.ui.dialog?.who===g.conv.n){
      const dl=g.ui.dialog,n=g.conv.n,u=dl.t;
      const attend=smooth(0,.29,u),listen=1-smooth(.73,1.66,u);
      const pause=dl.done?1:0,side=g.conv.side;
      const nod=sinBeat(u,.68,.99)*.081+sinBeat(u,1.13,1.39)*.043;
      twist+=side*(.27+.11*listen);
      lookX=lerp(lookX,-side*.82,attend);
      if(p.pose!=='sad'){
        lookY=lerp(lookY,clamp(((n.hy||1)-.69)*1.16,.21,.97),attend);
        lean+=nod-.097*listen;bank-=.083*side*listen;
        browY+=.018*listen;mouth=Math.max(mouth,.25*listen*(1-pause));
      }
      hB=mix(hB,[-.294,.386,.261],attend*(.72+.11*Math.cos(4*T)));
      if(p.pose==='sad')hB=mix(hB,[-.147,.403,.322],attend);
    }
    if (p.blink < 0 && !wink) eye = Math.min(eye, 0.08);
    if (g.near && !p.frozen) lookX = clamp(angDiff(p.yaw, Math.atan2(g.near.x - p.x, g.near.z - p.z)), -1, 1);
    this.fEye = damp(this.fEye, eye, eye < this.fEye ? 60 : 22, dt); this.fBrow = damp(this.fBrow, brow, 20, dt); this.fMouth = damp(this.fMouth, mouth, 24, dt);
    this.fLookX = damp(this.fLookX, lookX, 8, dt); this.fLookY = damp(this.fLookY, lookY, 8, dt);

    // --- matrices
    p.twist = twist; sy = clamp(sy, 0.55, 1.5);
    const sxz = 1 / Math.sqrt(sy), Rw = M4.trs(p.x, p.y+(g.ui.titleA>0?titleLift:0), p.z, p.yaw+(acting?acting.turn:0));
    let Bm = M4.trs(0, yb + 0.3 * Math.sin(Math.min(side, PI / 2)), 0, twist, lean, bank + side);
    if (rollA) Bm = M4.mul(M4.mul(Bm, M4.trs(0, pivotY, 0, 0, rollA, 0)), M4.trs(0, -pivotY, 0));
    Bm = M4.mul(Bm, M4.trs(0, 0, 0, 0, 0, 0, sxz, sy, sxz));
    const W = M4.mul(Rw, Bm), bp = (v) => M4.point(Bm, v[0], v[1], v[2]), o0 = bp([0, 0, 0]), bdir = (v) => { const q = bp(v); return [q[0] - o0[0], q[1] - o0[1], q[2] - o0[2]]; };
    // muelles del sombrero: llega tarde a todo lo que hace el cuerpo
    const dTw = dt > 0 ? clamp(angDiff(this.ptw, twist) / dt, -30, 30) : 0; this.ptw = twist;
    const cP = this.capP.step(-this.accL * 1.3 - (lean - 0.2 * sp) * 0.25, dt), cR = this.capR.step(-bank * 1.1, dt), cB = this.capB.step(clamp(-p.vy * 0.012, -0.07, 0.09) + 0.03 * sp * Math.cos(2 * ph), dt), cT = this.capT.step(-dTw * 0.03, dt);
    // Una pulsación en el material mantiene legible la silueta durante todo el desvío.
    const safe=p.inv>0&&st!=='dead'&&st!=='hurt';
    const veil=safe?{flash:T-p.shelter<1.94?[.47,1,.87]:[1,.89,.52],
      flashA:Math.min(1,p.inv*4)*(g.opts.still?.17:.19+.105*Math.cos(14*T))}:null;
    const ov = p.flash > 0 ? { flash: [1, 0.3, 0.2], flashA: p.flash * 0.7 } : veil || (p.hollow > 0.01 ? { tint: [1 - 0.38 * p.hollow, 1 - 0.4 * p.hollow, 1 - 0.4 * p.hollow, 1] } : p.wet > 0.05 ? { tint: [1 - 0.18 * p.wet, 1 - 0.14 * p.wet, 1 - 0.1 * p.wet, 1] } : null);
    const D = (mesh, mat, M, o) => { r.draw(mesh, mat, M, ov || o || null); }, DB = (mesh, mat, L, o) => D(mesh, mat, M4.mul(W, L), o), sv = [null, { tint: [4.5, 0.3, 0.18, 1] }, { tint: [4.6, 1.9, 1.05, 1] }][g.save.flags.scarf | 0], cv = g.save.flags.goldCap ? { tint: [1.7, 1.35, 0.5, 1] } : null, DR = (mesh, mat, L) => D(mesh, mat, M4.mul(Rw, L));

    DB(H.body, m.acorn, M4.ident()); DB(H.face, m.ink, M4.ident()); DB(H.scarf, m.plainLit, M4.ident(), sv);
    DB(H.pin, m.plainLit, M4.trs(-0.125,0.318,0.298,-0.38));
    if (p.capOff < 1){
      const hat=M4.trs(0,.8+capY+cB+p.capOff*2,capZ,cT+p.capOff*5,capRx+cP,cR,capS);
      DB(H.cap,m.cap,hat,cv); DB(H.scales,m.cap,hat,cv);
    }
    const eS = this.fEye, lx = this.fLookX * 0.019, ly = this.fLookY * 0.023;
    for (const sd of [-1, 1]) {
      const shut = sd === 1 ? wink : 0;
      if (shut > 0.8 || duo?.nap>.66) DB(H.smile, m.ink, M4.trs(sd*0.125+lx, 0.566+ly, 0.344, sd*0.36, 0, PI, 1.08, 1.12, 1));
      else DB(H.eye, m.ink, M4.trs(sd * 0.125 + lx, 0.56 + ly, 0.327 - sd*lx*0.37, sd * 0.36, 0, sd*.105, 1, clamp(eS*(1-shut), 0.06, 1.25), 1));
      DB(H.brow, m.ink, M4.trs(sd * 0.125 + lx * 0.5, 0.695 + browY - (1 - Math.min(eS, 1)) * 0.07, 0.33, sd * 0.36, 0, sd * this.fBrow + this.fLookX*0.08));
    }
    if (this.fMouth > 0.08) DB(H.mouthO, m.ink, M4.trs(0, 0.405, 0.318, 0, 0.1, 0, 0.7 + 0.3 * this.fMouth, this.fMouth, 1)); else DB(H.smile, m.ink, M4.trs(0, 0.395, 0.322));
    // objetivos suavizados: ninguna pose salta a la siguiente, se funde
    const tg = { hA: hARoot ? hA : bp(hA), hB: bp(hB), fA: feetBody ? bp(fA) : fA, fB: feetBody ? bp(fB) : fB, bd: nrm(bdRoot ? bd : bdir(bd)), bn: bdRoot ? bn : nrm(bdir(bn)) };
    if(hands>.001){
      const {load,drive,reach}=p.pushPose;
      const height=.557-.074*load+.044*drive;
      tg.hA=mix(tg.hA,[.239,height+.033,reach],hands);
      tg.hB=mix(tg.hB,[-.244,height-.027,reach],hands);
    }
    const rate = st === 'attack' ? 60 : st === 'roll' ? 80 : 28, kS = dt > 0 ? 1 - Math.exp(-rate * dt) : 0, S = this.sm || (this.sm = tg);
    for (const key in tg) for (let i = 0; i < 3; i++) S[key][i] += (tg[key][i] - S[key][i]) * kS;
    // Durante el barrido, la punta y el nacimiento de la estela comparten el mismo instante.
    if (st === 'attack' && p.t > (p.combo < 2 ? 0.036 : 0.078)) {
      S.hA = tg.hA; S.bd = tg.bd; S.bn = tg.bn;
    }
    if (grounded && st==='idle' && !feetBody && !p.frozen && sp>0.12) {
      for (const key of ['fA','fB']) if(tg[key][1]<0.084) S[key]=tg[key].slice();
    }
    const pf = bdir([0, 0, 1]), fPit = feetBody ? lean + rollA : 0;
    const leg = (sd, t, pitch) => {
      const hip = bp([sd * HIP[0], HIP[1], 0]), kn = ik(hip, t, 0.115, 0.115, feetBody ? pf : [sd * 0.15, 0, 1]);
      DR(H.seg, m.twig, aim(hip, kn, 0.036)); DR(H.seg, m.twig, aim(kn, t, 0.032)); const boot = M4.trs(t[0], t[1], t[2], twist*0.5 + sd*0.18, pitch + fPit, 0);
      DR(H.foot, m.plainLit, M4.mul(boot, M4.trs(0,0.025,0.043)));
    };
    leg(1, S.fA, fpA); leg(-1, S.fB, fpB);
    if(grounded&&travel&&!feetBody)for(const foot of [S.fA,S.fB]){
      const [x,y,z]=M4.point(Rw,...foot),floor=g.world.hAt(x,z),fade=1-smooth(.08,.26,y-floor);
      if(fade>0&&Math.abs(floor-p.y)<.22)r.draw(g.G.quadXZ,m.shadow,
        M4.trs(x,floor+.024,z,p.yaw,0,0,.142,1,.21),{tint:[.113,.044,.116,.52*fade]});
    }
    const arm = (sd, t) => {
      const sh = bp([sd * SH[0], SH[1], 0]);
      // Al desplegar la hoja, los codos rodean la visera por fuera.
      const bend = ik(sh, t, 0.13, 0.13, bdir([sd * 0.5, -0.5, -0.7]));
      const el = mix(bend, bp([sd * 0.514, 0.82, -0.336]), smooth(0, 0.095, this.glideT));
      DR(H.seg, m.twig, aim(sh, el, 0.034)); DR(H.seg, m.twig, aim(el, t, 0.03)); DR(H.hand, m.plainLit, M4.trs(t[0], t[1], t[2], twist, 0, 0, 0.091 * sd, 0.091, 0.091));
    };
    arm(1, S.hA); arm(-1, S.hB);
    if(duo)catchLeaf(g,Rw,duo);
    let wing = null;
    if (leaf) {
      let [h,direction,normal,size,width]=leafAct(acting,duo,S.hA,S.bd,S.bn,bladeS);
      if(hands>.001){
        const back=smooth(.03,.91,hands);
        h=mix(h,[.33,.342,-.294],back);
        h[0]+=.319*Math.sin(back*Math.PI);
        direction=mix(direction,[-.739,.812,-.287],back);
        normal=mix(normal,[0,.25,-1],back);
      }
      const d=nrm(direction);
      const Bl = aim(h, [h[0] + d[0] * size, h[1] + d[1] * size, h[2] + d[2] * size], size, normal);
      const foil = sail ? M4.mul(Bl, M4.trs(0, 0, 0, 0, 0, 0, 1.53 + 0.2 * Math.exp(-this.glideT * 9)+wind*(.193+.036*Math.sin(T*9)), 1, 1)) : p.swim ? M4.mul(Bl,M4.trs(0,0,0,0,0,0,1.43,1,1)) : width>1 ? M4.mul(Bl,M4.trs(0,0,0,0,0,0,width,1,1)) : Bl;
      if (sail) wing = M4.mul(Rw, foil);
      const worldFoil=M4.mul(Rw,foil);
      const curl=travel?flex(g,p,travel,sail):null;
      const tired=travel?.scarce||0;
      const tint=[1-.205*tired,1-.26*tired,1-.15*tired,1];
      r.draw(H.blade,m.blade,worldFoil,{tint,...ov,curl}); DR(H.hilt, m.plainLit, Bl);
      if(travel&&!p.hidden)g.leafLight=[...M4.point(worldFoil,0,.62,.04),
          (.32+.115*travel.curious+.23*Number(st==='charge'))*(1-.67*tired)*bladeS];
      r.draw(H.blade, m.bladeGlow, worldFoil, { curl,tint: [1, 0.72, 0.28, (st === 'attack' ? 0.4 : 0.08 + 0.05 * Math.sin(T * 3)) * bladeS*(1-.81*tired)] });
      if(p===g.player){
        const marks=g.oath?0:g.save.flags.ambers||0;
        const pulse=signal||speaking||g.oath?1:0;
        if(marks||pulse||travel)gild(g,worldFoil,Math.max(pulse,.29*(travel?.curious||0)),marks,curl);
      }
      this.trail(p, g, Rw, Bl);
    }
    this.wake.draw(p, g, wing);
    this.plume.draw(p, g, W, dt, true, ov || sv);
    if (p.holdItem) p.holdItem(g, M4.mul(Rw, M4.trs(0, 1.8 + Math.sin(T * 3) * 0.05, 0, p.showFace?.531*Math.sin(2.31*T):T*2, 0, 0, p.holdK ?? 1)));
    g.shadow(p.x,p.z,.44,g.ui.titleA>0?p.y+titleLift:undefined);
  }
  // Estela de la hoja: una cinta que recorre exactamente el camino del filo.
  trail(p, g, Rw, Bl) {
    if (p.state !== 'attack') return; const N = 36, two = p.combo < 2, f = clamp(p.t / (two ? 0.3 : 0.52), 0, 1), fade = two ? 1 - smooth(0.42, 0.8, f) : 1 - smooth(0.7, 0.95, f); if (fade <= 0.01) return;
    const P = [];
    for (let i = 0; i <= N; i++) {
      const fi = f - (i / N) * (two ? 0.32 : 0.36); if (fi < (two ? 0.12 : 0.15)) break; let h, d;
      if (two) { const dir = p.combo === 0 ? 1 : -1, q = swingQ(fi), qc = clamp(q, 0, 1), th = dir * lerp(1.9, -1.7, q), thB = dir * lerp(1.9, -1.7, q - 0.22 * Math.sin(PI * qc)); h = [Math.sin(th) * 0.48, 0.54 - 0.12 * qc, Math.cos(th) * 0.48 + 0.05]; d = nrm([Math.sin(thB), 0.12 - 0.2 * qc, Math.cos(thB)]); }
      else { const k1 = clamp((fi - 0.15) / 0.6, 0, 1), tw = lerp(0.7, -TAU, oc(k1)); h = [0.52 * Math.cos(tw), 0.5 + 0.3 * Math.sin(PI * k1), -0.52 * Math.sin(tw)]; d = nrm([Math.cos(tw), 0.08, -Math.sin(tw)]); }
      P.push([h, d]);
    }
    if (P.length < 2) return;
    const D = this.td || (this.td = { p: new Float32Array((N + 1) * 6), u: new Float32Array((N + 1) * 4), n: new Float32Array((N + 1) * 6), c: new Uint8Array((N + 1) * 8), i: new Uint16Array(N * 6) });
    const tip = M4.point(Bl, 0, 1.185, -0.08), base = M4.point(Bl, 0, 0.26, 0.01);
    const [hand, dir] = P[0];
    const end = P.length - 1;
    for (let i = 0; i < P.length; i++) {
      const [h, d] = P[i], a = Math.pow(1 - i / end, 0.83) * fade * 240, o = i * 6;
      const u = i / end, attach = 1 - smooth(0, 0.36, u);
      for (let j = 0; j < 3; j++) {
        const at = h[j] + d[j] * 1.185 + (tip[j] - hand[j] - dir[j] * 1.185) * attach;
        const inner = h[j] + d[j] * 0.26 + (base[j] - hand[j] - dir[j] * 0.26) * attach;
        D.p[o+j] = at;
        D.p[o+3+j] = lerp(inner, at, u*u);
      }
      D.u[i * 4] = 0.45; D.u[i * 4 + 1] = 0; D.u[i * 4 + 2] = 0.45; D.u[i * 4 + 3] = 0.92; D.n[o + 1] = 1; D.n[o + 4] = 1;
      for (let q = 0; q < 2; q++) { D.c[i * 8 + q * 4] = 255; D.c[i * 8 + q * 4 + 1] = 255; D.c[i * 8 + q * 4 + 2] = 255; D.c[i * 8 + q * 4 + 3] = a; }
      if (i) { const b = (i - 1) * 2, e = (i - 1) * 6; D.i[e] = b; D.i[e + 1] = b + 2; D.i[e + 2] = b + 3; D.i[e + 3] = b; D.i[e + 4] = b + 3; D.i[e + 5] = b + 1; }
    }
    if (!this.tm) this.tm = g.r.mesh(D, true);
    g.r.updateMesh(this.tm, D, (P.length - 1) * 6);
    g.r.draw(this.tm, g.mats.arc, Rw, { tint: [1, 0.86, 0.48, 1] });
  }

}

// ================================================================== GORGOJO
// Lomo jorobado, ojos amarillos con ceño (lenguaje de enemigo) y una trompa que
// actúa: husmea, se alza antes de embestir y va por delante como una lanza.
const LEGZ = [0.22, 0.02, -0.2], LEGB = [0.55, 0.0, -0.6];
// Rm: raíz con escala. P: { walk, amp, rx, rz, yb, zb, sy, sz, snout, front, shx }
export function drawWeevil(g, Rm, P, ov) {
  const W = fauna(g,'weevil'), m = g.mats, r = g.r, sy = P.sy || 1, sz = P.sz || 1, sx = 1 / Math.sqrt(sy * sz), yb = P.yb || 0;
  const Bm = M4.mul(Rm, M4.mul(M4.trs(P.shx || 0, 0.3 + yb, P.zb || 0, 0, P.rx || 0, P.rz || 0, sx, sy, sz), M4.trs(0, -0.3, 0)));
  r.draw(W.body,m.enamel,Bm,ov); expression(g,'weevil',Bm,ov,P.enemy);
  const Sm = M4.mul(Bm, M4.trs(0, .384, .589, P.snoutY || 0, P.snout || 0, 0)); r.draw(W.nose, m.plainLit, Sm, ov);
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
    const ph = P.walk + (((i + (sd > 0 ? 0 : 1)) % 2) ? PI : 0), sw = Math.sin(ph) * 0.5 * P.amp, lift = Math.max(0, Math.cos(ph)) * 0.42 * P.amp + (i === 0 ? (P.front || 0) : 0) + (P.curl || 0);
    r.draw(W.leg, m.plainLit, M4.mul(Rm, M4.trs(sd * 0.17, 0.26 + yb * 0.6, LEGZ[i] + (P.zb || 0) * 0.5, -(LEGB[i] + sw) * sd, 0, lift * sd, sd, 1, 1)), ov);
  }
  return Sm;
}

// ==================================================================== AVISPA
export function drawWasp(g, M, P, ov) {
  const W = fauna(g,'wasp'), m = g.mats, r = g.r, T = g.time;
  r.draw(W.body,m.enamel,M,ov); expression(g,'wasp',M,ov,P.enemy);
  const A = M4.mul(M, M4.trs(0, -0.02, -0.1, 0, P.curl, 0)); r.draw(W.tail,m.enamel,A,ov);
  r.draw(W.feet, m.plainLit, M4.mul(M, M4.trs(0, 0, 0, 0, P.legs || 0, 0)), ov);
  const fl = P.limp ? Math.sin(T * 12) * 0.25 - 0.5 : Math.sin(T * 95) * 0.75, fl2 = P.limp ? fl : Math.cos(T * 95) * 0.75;
  for (const s of [-1, 1]) {
    r.draw(W.wing, m.wing, M4.mul(M, M4.trs(s * 0.07, 0.13, 0.02, 0, 0, s * (0.3 + fl), s, 1, 1)));
    if (!P.limp) r.draw(W.wing, m.wing, M4.mul(M, M4.trs(s * 0.07, 0.13, 0.02, 0, 0, s * (0.3 + fl2), s, 1, 1)), { tint: [1, 1, 1, 0.5] });
  }
}

// Sol de rayos (plano XY) para cuando se consigue algo.
export function burstMesh() {
  const b = new MB(), N = 14, C1 = [1, 1, 1, 0.9], C0 = [1, 1, 1, 0];
  for (let k = 0; k < N; k++) { const a = (k / N) * TAU, da = 0.1, R = k % 2 ? 0.62 : 1; b.triP([[Math.cos(a - da) * 0.1, Math.sin(a - da) * 0.1, 0], [Math.cos(a + da) * 0.1, Math.sin(a + da) * 0.1, 0], [Math.cos(a) * R, Math.sin(a) * R, 0]], [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], [C1, C1, C0], [0, 0, 1]); }
  const C2 = [1, 1, 1, 0.45]; b.quad([[-0.45, -0.45, 0], [0.45, -0.45, 0], [0.45, 0.45, 0], [-0.45, 0.45, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [C2, C2, C2, C2], [0, 0, 1]);
  return b;
}

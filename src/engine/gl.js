// Renderizador propio (WebGL2). Receta «N64 con herramientas modernas»:
//  · texturas de 64 px con el filtro de 3 puntos de la consola
//  · sin luces reales: luz ambiente plana + colores de vértice mezclados en «overlay»
//  · niebla por distancia, recortes alfa, planos translúcidos con ruido desplazándose
//  · reflejos falsos con un degradado muestreado por el vector de reflexión
import { M4 } from './math.js';

const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec3 aNrm; layout(location=3) in vec4 aCol;
uniform mat4 uVP, uM; uniform vec3 uEye; uniform float uSway, uTime;
out vec2 vUV; out vec4 vCol; out vec3 vN; out vec3 vW; out float vDist; out float vT;
void main(){
  vec4 w = uM * vec4(aPos, 1.0); vT = uTime;
  if (uSway < 0.0) w.y += sin(uTime * 1.5 + w.x * 0.8 + w.z * 0.6) * uSway;   // oleaje
  if (uSway > 0.0) {
    float k = uSway * aCol.a;
    w.x += sin(uTime * 1.7 + w.x * 0.9 + w.z * 0.6) * k;
    w.z += cos(uTime * 1.3 + w.x * 0.5 - w.z * 0.8) * k * 0.7;
  }
  vW = w.xyz; vN = mat3(uM) * aNrm; vUV = aUV; vCol = aCol; vDist = length(w.xyz - uEye);
  gl_Position = uVP * w;
}`;

const FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vCol; in vec3 vN; in vec3 vW; in float vDist;
uniform sampler2D uT0, uT1; uniform vec2 uS0, uS1;
uniform int uMode; uniform bool uHasT1, uClamp;
uniform vec4 uTint; uniform vec3 uTint1; uniform vec4 uPan; uniform vec2 uUVs;
uniform float uCut, uLit, uFlashA, uFogK; uniform vec3 uFlash;
uniform vec3 uFogC, uFogP, uAmb, uLDir, uLCol, uEye;
in float vT;
out vec4 o;
vec4 fetch(sampler2D t, ivec2 p, ivec2 sz){
  if (uClamp) p = clamp(p, ivec2(0), sz - 1); else p = ivec2(mod(vec2(p), vec2(sz)));
  return texelFetch(t, p, 0);
}
// Filtro de 3 puntos: interpola en el triángulo de téxeles, no en el cuadrado.
vec4 tex3(sampler2D t, vec2 uv, vec2 size){
  vec2 p = uv * size - 0.5; vec2 i = floor(p); vec2 f = p - i; ivec2 ip = ivec2(i); ivec2 sz = ivec2(size);
  vec4 c00 = fetch(t, ip, sz), c10 = fetch(t, ip + ivec2(1,0), sz), c01 = fetch(t, ip + ivec2(0,1), sz), c11 = fetch(t, ip + ivec2(1,1), sz);
  vec4 c = (f.x + f.y < 1.0) ? c00 + f.x * (c10 - c00) + f.y * (c01 - c00)
                             : c11 + (1.0 - f.x) * (c01 - c11) + (1.0 - f.y) * (c10 - c11);
  vec2 dx = dFdx(uv * size), dy = dFdy(uv * size);
  float lod = 0.5 * log2(max(dot(dx, dx), dot(dy, dy)));
  if (lod > 0.0) c = mix(c, texture(t, uv), clamp(lod, 0.0, 1.0));
  return c;
}
vec3 ov(vec3 a, vec3 b){ return mix(2.0 * a * b, 1.0 - 2.0 * (1.0 - a) * (1.0 - b), step(0.5, a)); }
void main(){
  vec3 rgb; float al;
  float fog = clamp((vDist - uFogP.x) / (uFogP.y - uFogP.x), 0.0, 1.0) * uFogP.z * uFogK;
  if (uMode == 0) {
    vec4 c = tex3(uT0, vUV, uS0);
    if (uHasT1) c = mix(c, tex3(uT1, vUV, uS1), vCol.a);
    rgb = ov(c.rgb, vCol.rgb);
    if (uLit > 0.0) { float l = max(dot(normalize(vN), uLDir), 0.0); rgb *= mix(vec3(1.0), uAmb + uLCol * l, uLit); }
    rgb *= uTint.rgb; al = c.a * uTint.a;
    if (al < uCut) discard;
    if (uCut > 0.0) al = 1.0;
  } else if (uMode == 1) {
    float a = texture(uT0, vUV * uUVs.x + uPan.xy).r, b = texture(uT1, vUV * uUVs.y + uPan.zw).r;
    float ca = a * b;
    float sh = clamp((1.0 - vCol.a) * 2.0, 0.0, 1.0);                       // 1 en la orilla, 0 agua adentro
    float fr = pow(1.0 - abs(normalize(vW - uEye).y), 2.5);                  // a ras de agua refleja el cielo
    rgb = mix(uTint.rgb * 0.72, uTint.rgb * 1.0, sh * 0.7);
    rgb = mix(rgb, uTint1, smoothstep(0.15, 0.75, ca) * 0.6);
    rgb = mix(rgb, uTint1 * 1.12, fr * 0.5);
    float foam = smoothstep(0.62, 0.92, ca);
    float lap = sin(vT * 1.7 + (vW.x - vW.z) * 1.1) * 0.5 + 0.5;            // la orilla respira
    float edge = smoothstep(0.62 - lap * 0.12, 0.9, sh + (b - 0.5) * 0.3) * smoothstep(1.0, 0.86, sh) * step(0.9, normalize(vN).y);   // solo en agua tendida: las cascadas no llevan orilla
    float flatK = step(0.9, normalize(vN).y); fr *= flatK; float gl = flatK * smoothstep(0.9, 0.99, a * texture(uT1, vUV * uUVs.y * 1.9 - uPan.zw * 1.4).r * 1.5) * (0.3 + fr);
    rgb += foam * 0.2 + gl * 0.4;
    rgb = mix(rgb, uTint1 * 1.2 + 0.06, edge * 0.7);
    rgb *= vCol.rgb * 2.0;
    al = clamp(uTint.a * vCol.a * (0.8 + foam * 0.5) + edge * 0.12 * vCol.a + gl * 0.2, 0.0, 1.0);
  } else if (uMode == 2) {
    vec3 r = reflect(normalize(vW - uEye), normalize(vN));
    vec2 ruv = vec2(r.x * 0.5 + 0.5, 0.5 - r.y * 0.5);
    rgb = texture(uT0, ruv).rgb * uTint.rgb * (vCol.rgb * 2.0); al = uTint.a;
  } else if (uMode == 3) {
    rgb = tex3(uT0, vUV, uS0).rgb * uTint.rgb; al = 1.0; fog = 0.0;
  } else {
    vec4 c = texture(uT0, vUV + uPan.xy);
    rgb = c.rgb * vCol.rgb * uTint.rgb; al = c.a * vCol.a * uTint.a;
    if (al < uCut) discard;
  }
  rgb = mix(rgb, uFlash, uFlashA);
  rgb = mix(rgb, uFogC, fog);
  o = vec4(rgb, al);
}`;

const PVS = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUV;
void main(){ vUV = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Salida: el suavizado horizontal de la consola, un velo de luz, gradación y viñeta.
const PFS = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uT; uniform vec2 uPx; uniform vec3 uGrade; uniform float uFade, uGlow, uVig, uTime; uniform vec3 uFadeC; uniform vec4 uIris; uniform float uAsp;
out vec4 o;
// El iris con forma de bellota: cuerpo, punta, sombrero y rabito.
float acorn(vec2 p){
  float body = length((p - vec2(0.0, -0.14)) / vec2(0.6, 0.66)) - 1.0;
  float tip = length((p - vec2(0.0, -0.8)) / vec2(0.1, 0.12)) - 1.0;
  float cap = max(length((p - vec2(0.0, 0.2)) / vec2(0.74, 0.5)) - 1.0, (0.16 - p.y) / 0.5);
  vec2 st = abs(p - vec2(0.03, 0.78)) - vec2(0.055, 0.14); float stem = max(st.x / 0.6, st.y / 0.6);
  return min(min(body, tip) * 0.6, min(cap * 0.5, stem));
}
vec3 s(vec2 d){ return texture(uT, vUV + d * uPx).rgb; }
void main(){
  vec3 c = s(vec2(0.0)) * 0.5 + (s(vec2(-0.75, 0.0)) + s(vec2(0.75, 0.0))) * 0.25;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854; vec2 d = vec2(cos(a), sin(a));
    vec3 q = s(d * 3.5) + s(d * 8.0) * 0.7;
    float lq = dot(q, vec3(0.3, 0.59, 0.11)) / 1.7;
    g += q * smoothstep(0.72, 1.0, lq);
  }
  c += g * uGlow * 0.035;
  c = clamp(c * uGrade, 0.0, 1.0);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(l), c, 0.96);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);
  vec2 q = vUV - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.5;
  c = mix(c, uFadeC, uFade);
  if (uIris.z < 3.0) {
    vec2 u = (floor(vUV / uPx) + 0.5) * uPx, p = (u - uIris.xy) * vec2(uAsp, 1.0) / max(uIris.z, 0.0001);
    float cs = cos(uIris.w), sn = sin(uIris.w); p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
    float d = uIris.z < 0.004 ? 1.0 : acorn(p) * uIris.z;                       // en alturas de pantalla
    vec3 dark = vec3(0.035, 0.045, 0.025);
    // tres filetes: luz, corteza y sombra, como el canto de una tabla
    vec3 rim = d < 0.006 ? vec3(1.0, 0.86, 0.5) : d < 0.02 ? vec3(0.62, 0.36, 0.13) : d < 0.028 ? vec3(0.2, 0.11, 0.05) : dark;
    c = d < 0.0 ? c : rim;
  }
  o = vec4(c, 1.0);
}`;

function compile(gl, vs, fs) {
  const mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

const IDENT = M4.ident();
const DEF = {
  mode: 0, blend: 'opaque', tint: [1, 1, 1, 1], tint1: [1, 1, 1], pan: [0, 0, 0, 0], uvs: [1, 1], cut: 0, lit: 0,
  sway: 0, clamp: false, depthWrite: true, fogK: 1, order: 0,
};
export function material(o) { return Object.assign({}, DEF, o); }

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Hace falta WebGL2');
    this.main = compile(gl, VS, FS);
    this.post = compile(gl, PVS, PFS);
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.queue = []; this.hudQ = []; this.time = 0;
    this.env = { fogC: [0.4, 0.6, 0.45], fogP: [10, 60, 0.9], amb: [0.75, 0.78, 0.7], ldir: [0.4, 0.8, 0.45], lcol: [0.6, 0.55, 0.4], grade: [1, 1, 1], glow: 1, vig: 0.5 };
    this.fade = 0; this.fadeC = [0, 0, 0]; this.iris = [0.5, 0.5, 9, 0];
    this.iw = 0; this.ih = 0;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  resize(cssW, cssH, internalH = 480) {
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    const ih = Math.min(internalH, H), iw = Math.round(ih * W / H);
    if (iw === this.iw && ih === this.ih) return;
    this.iw = iw; this.ih = ih;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.fboTex); gl.deleteRenderbuffer(this.fboDepth); }
    this.fboTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, iw, ih, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fboDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.fboDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, iw, ih);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.fboDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // data: Uint8Array RGBA (w*h*4)
  texture(data, w, h, { smooth = true, repeat = true } = {}) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    return { t, w, h };
  }
  mesh({ p, u, n, c, i }, dynamic = false) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const usage = dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    const buf = (loc, data, size, type, norm) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); return b;
    };
    const m = { vao, dynamic };
    m.bp = buf(0, p, 3, gl.FLOAT, false); m.bu = buf(1, u, 2, gl.FLOAT, false);
    m.bn = buf(2, n, 3, gl.FLOAT, false); m.bc = buf(3, c, 4, gl.UNSIGNED_BYTE, true);
    m.bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, usage);
    m.count = i.length; m.type = i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    gl.bindVertexArray(null);
    return m;
  }
  updateMesh(m, { p, u, n, c, i }, count) {
    const gl = this.gl; gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bp); gl.bufferData(gl.ARRAY_BUFFER, p, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bu); gl.bufferData(gl.ARRAY_BUFFER, u, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bn); gl.bufferData(gl.ARRAY_BUFFER, n, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bc); gl.bufferData(gl.ARRAY_BUFFER, c, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.DYNAMIC_DRAW);
    m.count = count; gl.bindVertexArray(null);
  }
  freeMesh(m) {
    const gl = this.gl; gl.deleteVertexArray(m.vao);
    for (const k of ['bp', 'bu', 'bn', 'bc', 'bi']) gl.deleteBuffer(m[k]);
  }
  // Encola un dibujo. `ov` permite variar por objeto: tint, flash, flashA.
  draw(mesh, mat, model = IDENT, ov = null) {
    if (!mesh || !mesh.count) return;
    this.queue.push({ mesh, mat, model, ov, z: 0 });
  }
  // La interfaz se dibuja en el mismo búfer de baja resolución que el juego, con sus mismas
  // texturas y su mismo filtro: una pasada ortográfica en píxeles internos, con luz fija.
  hud(mesh, mat, model = IDENT, ov = null) { if (mesh && mesh.count) this.hudQ.push({ mesh, mat, model, ov }); }
  // Lienzo 2D (letras y tinta) subido como textura; se compone dentro de la pasada de interfaz.
  overlay(cv) {
    const gl = this.gl; if (!this.ovT) { this.ovT = { t: gl.createTexture(), w: 1, h: 1 }; gl.bindTexture(gl.TEXTURE_2D, this.ovT.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, this.ovT.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); this.ovT.w = cv.width; this.ovT.h = cv.height; return this.ovT;
  }
  render(cam) {
    const gl = this.gl, { p, u } = this.main, env = this.env;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.iw, this.ih);
    gl.clearColor(env.fogC[0], env.fogC[1], env.fogC[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    const vp = M4.mul(cam.proj, cam.view);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1f(u.uTime, this.time);
    gl.uniform3fv(u.uFogC, env.fogC); gl.uniform3fv(u.uFogP, env.fogP); gl.uniform3fv(u.uAmb, env.amb);
    const l = Math.hypot(...env.ldir); gl.uniform3f(u.uLDir, env.ldir[0] / l, env.ldir[1] / l, env.ldir[2] / l); gl.uniform3fv(u.uLCol, env.lcol);
    gl.uniform1i(u.uT0, 0); gl.uniform1i(u.uT1, 1);
    const rank = { sky: 0, opaque: 1, cutout: 2, decal: 3, blend: 4, add: 4 };
    for (const q of this.queue) {
      const m = q.model, dx = m[12] - cam.eye[0], dy = m[13] - cam.eye[1], dz = m[14] - cam.eye[2];
      q.z = dx * dx + dy * dy + dz * dz; q.r = rank[q.mat.blend];
    }
    this.queue.sort((a, b) => a.r - b.r || (a.r >= 4 ? (a.mat.order - b.mat.order) || (b.z - a.z) : 0));
    const drawList = (list) => { let last = null;
    for (const q of list) {
      const mt = q.mat;
      if (mt !== last) {
        last = mt;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mt.t0.t); gl.uniform2f(u.uS0, mt.t0.w, mt.t0.h);
        gl.uniform1i(u.uHasT1, mt.t1 && mt.mode === 0 ? 1 : 0);
        if (mt.t1) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mt.t1.t); gl.uniform2f(u.uS1, mt.t1.w, mt.t1.h); }
        gl.uniform1i(u.uMode, mt.mode); gl.uniform1i(u.uClamp, mt.clamp ? 1 : 0);
        gl.uniform3fv(u.uTint1, mt.tint1); gl.uniform2fv(u.uUVs, mt.uvs);
        const t = this.time; gl.uniform4f(u.uPan, mt.pan[0] * t, mt.pan[1] * t, mt.pan[2] * t, mt.pan[3] * t);
        gl.uniform1f(u.uCut, mt.cut); gl.uniform1f(u.uLit, mt.lit); gl.uniform1f(u.uSway, mt.sway); gl.uniform1f(u.uFogK, mt.fogK);
        const bl = mt.blend;
        if (bl === 'blend' || bl === 'decal') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
        else if (bl === 'add') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); }
        else gl.disable(gl.BLEND);
        gl.depthMask(mt.depthWrite && (bl === 'opaque' || bl === 'cutout'));
        if (bl === 'sky') gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
        if (bl === 'decal') { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); } else gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      const o = q.ov;
      gl.uniform4fv(u.uTint, o && o.tint ? o.tint : mt.tint);
      gl.uniform1f(u.uFlashA, o && o.flashA ? o.flashA : 0);
      if (o && o.flash) gl.uniform3fv(u.uFlash, o.flash); else gl.uniform3f(u.uFlash, 1, 1, 1);
      gl.uniformMatrix4fv(u.uM, false, q.model);
      gl.bindVertexArray(q.mesh.vao);
      gl.drawElements(gl.TRIANGLES, q.mesh.count, q.mesh.type, 0);
    } };
    drawList(this.queue);
    if (this.hudQ.length) {
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.uVP, false, new Float32Array([2 / this.iw, 0, 0, 0, 0, 2 / this.ih, 0, 0, 0, 0, -1 / 600, 0, -1, -1, 0, 1]));
      gl.uniform3f(u.uEye, this.iw / 2, this.ih / 2, 3000); gl.uniform3f(u.uFogP, 1e7, 2e7, 0);
      gl.uniform3f(u.uAmb, 0.66, 0.63, 0.58); gl.uniform3f(u.uLDir, -0.33, 0.62, 0.71); gl.uniform3f(u.uLCol, 0.62, 0.58, 0.48);
      drawList(this.hudQ); this.hudQ.length = 0;
    }
    this.queue.length = 0;
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL);
    // Pasada de salida
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(this.post.p);
    const pu = this.post.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboTex); gl.uniform1i(pu.uT, 0);
    gl.uniform2f(pu.uPx, 1 / this.iw, 1 / this.ih); gl.uniform3fv(pu.uGrade, env.grade);
    gl.uniform4fv(pu.uIris, this.iris); gl.uniform1f(pu.uAsp, this.iw / this.ih);
    gl.uniform1f(pu.uFade, this.fade); gl.uniform3fv(pu.uFadeC, this.fadeC); gl.uniform1f(pu.uGlow, env.glow); gl.uniform1f(pu.uVig, env.vig);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
  }
}

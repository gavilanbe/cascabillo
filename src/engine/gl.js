import { Focus } from './focus.js';
import { terrainShader } from './terrain.js';
import { WaterPass, waterShader } from './water.js';
// Renderizador propio (WebGL2). Receta «N64 con herramientas modernas»:
//  · texturas de 64 px con el filtro de 3 puntos de la consola
//  · luz moteada y sombras direccionales sobre el color pintado de cada vértice
//  · niebla por distancia, recortes alfa, planos translúcidos con ruido desplazándose
//  · reflejos falsos con un degradado muestreado por el vector de reflexión
import { M4 } from './math.js';
import { Paper } from './paper.js';

const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec3 aNrm; layout(location=3) in vec4 aCol;
uniform mat4 uVP, uM; uniform vec3 uEye, uHero; uniform float uSway, uTime;
uniform vec3 uCurl;
uniform vec4 uRipple;
out vec2 vUV; out vec4 vCol; out vec3 vN; out vec3 vW; out float vDist; out float vT;
void main(){
  vec3 local=aPos; vec3 normal=aNrm;
  vT = uTime;
  // La lámina y sus nervaduras comparten la misma curva, también en la sombra.
  if(uCurl.z>0.){
    float h=clamp(local.y-.17,0.,1.04);
    float side=local.x;
    float phase=uTime*10.-5.*h+side*8.;
    float wave=sin(phase)*uCurl.z;
    local.z+=h*h*uCurl.x+side*side*(wave+uCurl.y)*3.2*h;
    local.y-=.53*uCurl.x*uCurl.x*h*h*h;
    local.x+=h*h*.021*wave;
    normal.xy-=normal.z*vec2(side*(wave+uCurl.y)*6.4*h,2.*uCurl.x*h);
  }
  vec4 w = uM * vec4(local, 1.0);
  if (uSway < 0.0) w.y += sin(uTime * 1.5 + w.x * 0.8 + w.z * 0.6) * uSway;   // oleaje
  if (uSway > 0.0) {
    float k = uSway * aCol.a;
    // Ráfagas largas por encima del temblor de las puntas. Las raíces quedan cosidas.
    float gust = sin(dot(w.xz, vec2(0.35, 0.13)) - uTime * 2.4);
    w.x += (0.32 + gust * 0.76) * k;
    vec3 dp = w.xyz - uHero;
    float push = (1.0 - smoothstep(0.15, 0.92, length(dp))) * aCol.a;
    w.xz += dp.xz * push * 1.04; w.y -= push * 0.18;
    if(uRipple.w>0.){
      vec3 off=w.xyz-uRipple.xyz;
      float r=length(off.xz), phase=uRipple.w*6.8-r;
      float bend=smoothstep(-.28,.22,phase)*(1.-smoothstep(.24,1.52,phase));
      bend*=aCol.a*(1.-smoothstep(.27,1.64,abs(off.y)))*(1.-smoothstep(1.34,2.52,r));
      w.xz+=off.xz/max(.16,r)*bend*.38; w.y-=.21*bend;
    }
    w.x += sin(uTime * 1.7 + w.x * 0.9 + w.z * 0.6) * k;
    w.z += cos(uTime * 1.3 + w.x * 0.5 - w.z * 0.8) * k * 0.7;
  }
  vW = w.xyz; mat3 basis = mat3(uM);
  vec3 sq = vec3(dot(basis[0],basis[0]), dot(basis[1],basis[1]), dot(basis[2],basis[2]));
  vN = basis * (normal / max(sq, vec3(1e-8))); vUV = aUV; vCol = aCol; vDist = length(w.xyz - uEye);
  gl_Position = uVP * w;
}`;

// Misma deformación de las plantas en ambas pasadas. Solo se guarda la profundidad.
const DEPTH = `#version 300 es
precision highp float;
in vec2 vUV; uniform float uCut; uniform sampler2D uT0;
void main(){ if (uCut > 0.0 && texture(uT0, vUV).a < uCut) discard; }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vCol; in vec3 vN; in vec3 vW; in float vDist;
uniform sampler2D uT0, uT1; uniform vec2 uS0, uS1;
uniform int uMode; uniform bool uHasT1, uClamp;
uniform vec4 uTint; uniform vec3 uTint1; uniform vec4 uPan; uniform vec2 uUVs;
uniform float uCut, uLit, uFlashA, uFogK; uniform vec3 uFlash;
uniform vec3 uFogC, uFogP, uAmb, uLDir, uLCol, uEye;
in float vT;
uniform highp sampler2DShadow uShade;
uniform sampler2D uDapple;
uniform mat4 uSun;
uniform vec3 uHero;
uniform bool uHollow;
uniform vec4 uStage;
uniform float uDay, uEmit, uAura;
uniform bool uScene;
uniform vec3 uCurl;
uniform vec3 uKeyColor,uShadeColor,uLampColor;
uniform vec4 uPoint[4],uLeaf,uWeight;
uniform float uWeather,uSway;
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
// La proyección del sol no depende de la cámara. Cuatro muestras bilineales
// dan una penumbra pequeña sin romper la silueta de la bellota.
float sunlight(){
  vec3 p = (uSun * vec4(vW, 1.0)).xyz * 0.5 + 0.5;
  float edge = smoothstep(0.41, 0.5, max(abs(p.x - 0.5), abs(p.y - 0.5)));
  if(edge >= 1.0) return 1.0;
  p.z -= 0.00024;
  vec3 d = vec3(0.92, 0.42, 0.0) / float(textureSize(uShade, 0).x);
  vec3 a = vec3(-d.y, d.x, 0.0);
  float l = texture(uShade, p+d) + texture(uShade, p-d) + texture(uShade, p+a) + texture(uShade, p-a);
  return mix(l * 0.25, 1.0, edge);
}
float canopy(){
  vec2 p = (vW.xz - vW.y * uLDir.xz/uLDir.y) * 0.051;
  vec2 wind = vec2(sin(vT * 0.83 + p.y * 8.0), cos(vT * 0.57 + p.x * 7.0));
  vec2 pattern = texture(uDapple, p + 0.009 * wind).rg;
  float lace = texture(uDapple, p * 1.86 - 0.012 * wind).g;
  return smoothstep(0.32, 0.67, pattern.r * 0.83 + pattern.g * 0.10 + lace * 0.07);
}
${terrainShader}
${waterShader}
vec3 paintLight(vec3 rgb){
  float lit = sunlight(), dap = canopy();
  vec3 n = normalize(vN), V = normalize(uEye - vW);
  float key = max(0.0, dot(n,uLDir));
  float actor = min(1.0, uLit * 2.0);
  // Luz rebotada del cielo, luz de miel en los claros.
  float cloud=smoothstep(.15,.83,texture(uDapple,vW.xz*.012+vT*vec2(.004,.002)).r);
  // Les damos una sola masa de luz a los claros, conservando el dibujo del ramaje.
  float sun=lit*(.24+.76*mix(dap,cloud,.24))*(1.-.23*uWeather*(1.-cloud));
  vec3 shade = vec3(0.597,0.651,0.958) * (0.9 + 0.1 * lit);
  vec3 warm = vec3(1.29,1.21,1.01);
  vec3 daylight = rgb * mix(shade, warm, sun * (0.64 + 0.43 * key))
                + vec3(0.012,0.038,0.080) * (1.0 - sun);
  vec3 cave = rgb * mix(vec3(0.54,0.6,0.75),vec3(1.27,1.12,0.98), lit * (0.34 + dap * 0.49))
            + vec3(0.012,0.019,0.046);
  vec3 base = mix(cave, daylight, uDay);
  float exposed=mix(lit*(.26+dap*.63),sun,uDay);
  base*=mix(uShadeColor,uKeyColor,exposed);
  if(uSway>0.){
    float back=pow(max(0.,dot(-V,uLDir)),2.)+.5*(1.-abs(dot(n,uLDir)));
    base+=rgb*vec3(1.,.79,.18)*lit*back*(.17+.24*vCol.a)*uDay;
  }
  // El borde de los personajes recibe el cielo incluso en sombra.
  base = mix(base, rgb * (0.81 + 0.235 * key + 0.118 * sun), actor * 0.72);
  float rim = pow(1.0-clamp(abs(dot(n,V)),0.0,1.0), 2.6);
  vec3 edge = mix(vec3(0.34,0.76,1.0),vec3(1.0,0.84,0.45),uDay);
  base += edge * rim * (0.06 + 0.33 * key) * actor;
  // Reflejo corto de barniz y un poco de cielo en la silueta.
  vec3 halfVector=normalize(V+uLDir);
  float lacquer=pow(max(0.0,dot(n,halfVector)),29.0);
  // Los tintes se depositan en bandas suaves, con veladuras cortas
  // en la madera y un brillo más concentrado sobre la quitina.
  float enamel=smoothstep(.86,.95,uLit);
  base+=actor*edge*(0.073*rim+(.046+enamel*.131)*lacquer);
  base+=actor*vec3(.039,.016,.041)*(1.-key);
  vec2 brush = vec2(vW.x*.71+vW.z*.42,vW.y*1.6+vW.z*.29);
  float tooth=texture(uDapple,brush*.17).g-.5;
  float fiber=texture(uDapple,brush*vec2(.068,.84)+tooth*.044).r-.5;
  float wash=smoothstep(.12,.96,key+tooth*.12)-key;
  // Las zonas planas llevan veta. Los rostros conservan contornos de tinta
  // y dos valores de luz, sin textura en coordenadas del mundo sobre la piel.
  base*=1.+wash*.29+(tooth*.058+fiber*.072)*(1.-actor);
  float planes=smoothstep(.22,.31,key)*.098+smoothstep(.67,.78,key)*.062;
  base*=mix(vec3(1.),vec3(.923,.909,.935)+planes,actor);
  float value=dot(base,vec3(.27,.59,.14));
  float farPaint=smoothstep(6.,27.,vDist);
  base=mix(base,vec3(value)*vec3(.91,.985,1.045),(.073+farPaint*.28)*(1.-actor*.84));
  base=mix(base,vec3(.098,.062,.141),(.085+.055*(1.-uDay))*(1.-exposed)*(1.-actor));
  float line=smoothstep(.54,.91,rim);
  base=mix(base,vec3(.104,.055,.103),actor*line*.41);
  base=mix(base,base*vec3(.55,.38,.48),smoothstep(.72,.96,rim)*.58*actor);
  // Velos de humedad al fondo de las raíces.
  float mist=(1.0-uDay)*(1.-actor)*smoothstep(4.,24.,vDist);
  mist*=.13+.093*sin(vW.y*1.73+vT*.24+vW.z*.36);
  base=mix(base,uFogC*1.54,mist);
  // La Marcescente tiñe la ropa, las paredes y el camino alrededor de ella.
  vec3 delta = vW - (uHero + vec3(0.0,0.78,0.0));
  float pool = max(0.0,1.0-dot(delta,delta)/6.25);
  base += vec3(1.0,0.56,0.12)*pool*pool*uAura*(1.0-actor*0.68);
  if(uLeaf.w>.0&&uCurl.z==0.){
    vec3 l=uLeaf.xyz-vW;
    float side=.23+.77*max(dot(n,l*inversesqrt(dot(l,l)+.004)),0.);
    base+=vec3(1.,.522,.112)*side*uLeaf.w/(1.+dot(l,l)*4.9);
  }
  float glow=0.;
  for(int i=0;i<4;i++){
    vec3 offset=uPoint[i].xyz-vW;
    float pool=max(0.,1.-dot(offset,offset)/max(.0001,uPoint[i].w*uPoint[i].w));
    glow+=uWeight[i]*pool*pool*(.31+.69*max(dot(n,offset*inversesqrt(.01+dot(offset,offset))),0.));
  }
  base+=uLampColor*min(glow,1.21)*mix(.34,.119,uDay);
  if(uEmit > 0.0) base += rgb * (0.69 + 0.17 * sin(vT * 2.4 + vW.x)) * uEmit;
  return base;
}
void main(){
  vec3 rgb; float al;
  float fog = clamp((vDist - uFogP.x) / (uFogP.y - uFogP.x), 0.0, 1.0) * uFogP.z * uFogK;
  if (uMode == 0) {
    // Las setas y las frondas del primer plano dejan libre la línea
    // de visión en los planos de diálogo. El suelo conserva su sombra.
    if(uStage.w>0. && vW.y>uHero.y+.094 && dot(vW-uEye,uStage.xyz)<uStage.w)discard;
    if(uStage.w<0. && vW.y>uHero.y+.055){
      vec3 axis=uHero+vec3(0.,.77,0.)-uEye;
      vec3 ray=vW-uEye;
      float t=dot(axis,ray)/max(.001,dot(axis,axis));
      if(t>0. && t<.974){
        float r=length(ray-axis*t);
        float mask=1.-smoothstep(.72,1.44,r/max(.5,t));
        float hatch=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(hatch<mask*(1.-smoothstep(.83,.974,t))*.976)discard;
      }
    }
    if (uHollow) {
      // Si se gira la cámara dentro del tronco, recortar sólo el primer plano.
      vec3 axis = uHero + vec3(0.,.77,0.) - uEye;
      vec3 ray = vW - uEye;
      float t = dot(ray,axis) / max(.001,dot(axis,axis));
      if (t > 0. && t < 1.) {
        float r = length(ray - t*axis);
        float edge = smoothstep(1.05,1.52,r/max(.5,t));
        float dotPattern = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
        if (edge <= dotPattern) discard;
      }
    }
    vec4 c;
    if(uTerrain!=0)c=groundPaint();
    else {
      c = tex3(uT0, vUV, uS0);
      if (uHasT1) c = mix(c, tex3(uT1, vUV, uS1), vCol.a);
    }
    rgb = ov(c.rgb, vCol.rgb);
    if (uLit > 0.0) { float l = max(dot(normalize(vN), uLDir), 0.0); rgb *= mix(vec3(1.0), uAmb + uLCol * l, uLit); }
    rgb *= uTint.rgb; al = c.a * uTint.a;
    if (al < uCut) discard;
    if (uCut > 0.0) al = 1.0;
    if (uScene && uEmit >= 0.0) rgb = paintLight(rgb);
  } else if (uMode == 1) {
    if(vN.y>.92){
      rgb=pool();al=1.;
    }else{
      vec3 stream=texture(uT0,vUV+uPan.xy).rgb;
      float v=texture(uT1,vUV*vec2(.73,.385)+uPan.zw).g;
      float curl=1.-smoothstep(.0,.24,abs(vCol.r-.171));
      float ribbon=stream.r*.63+stream.g*.37+vCol.b*.105;
      float white=smoothstep(.57,.71,ribbon+.18*curl+.16*smoothstep(.8,1.,vCol.r));
      rgb=mix(vec3(.019,.253,.34),vec3(.32,.83,.81),smoothstep(.23,.66,ribbon));
      rgb=mix(rgb,vec3(.87,.994,.96),white*(.61+.39*v));
      rgb+=smoothstep(.674,.78,stream.g)*vec3(.25,.25,.25);
      al=vCol.a*(.46+.47*white+.21*stream.b);
    }
  } else if (uMode == 2) {
    vec3 r = reflect(normalize(vW - uEye), normalize(vN));
    vec2 ruv = vec2(r.x * 0.5 + 0.5, 0.5 - r.y * 0.5);
    rgb = texture(uT0, ruv).rgb * uTint.rgb * (vCol.rgb * 2.0); al = uTint.a;
  } else if (uMode == 3) {
    rgb = tex3(uT0, vUV, uS0).rgb * uTint.rgb; al = 1.0; fog = 0.0;
  } else {
    vec4 c = texture(uT0, vUV + uPan.xy);
    rgb = c.rgb * vCol.rgb * uTint.rgb; al = c.a * vCol.a * uTint.a;
    if(uMode == 5) al *= smoothstep(1.0,5.5,vDist)*(1.0-smoothstep(19.0,39.0,vDist));
    if (al < uCut) discard;
  }
  rgb = mix(rgb, uFlash, uFlashA);
  if (uScene && uMode < 3) {
    // Perspectiva aérea: los planos del fondo se enfrían y pierden contraste.
    float mist = (1.0 - exp(-max(vDist-5.0,0.0) * 0.021)) * (1.0-fog) * uFogK;
    vec3 haze = mix(vec3(0.16,0.21,0.31), uFogC * vec3(0.94,1.1,1.28), uDay);
    float layer=smoothstep(7.,32.,vDist)*(1.-fog)*uFogK;
    haze=mix(haze,uFogC*vec3(1.09,1.028,.93),uDay*.54);
    rgb=mix(rgb,haze,mist*(.42+uDay*.46)+layer*(.11+.056*uWeather));
  }
  rgb = mix(rgb, uFogC, fog);
  // En las superficies opacas se reserva el alfa para la tinta del contorno.
  if(uScene && uMode==0 && uLit>.28 && al>.998)
    al=1.-(.37+.62*step(.5,uLit))*(1.-smoothstep(8.,22.,vDist));
  o = vec4(rgb, al);
}`;

const PVS = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUV;
void main(){ vUV = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Velo de luz a media resolución interna: evita repetir 16 muestreos en cada píxel Retina.
const BFS = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uT; uniform vec2 uPx;
out vec4 o;
vec3 s(vec2 d){ return texture(uT, vUV + d * uPx).rgb; }
void main(){
  vec3 g = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854; vec2 d = vec2(cos(a), sin(a));
    vec3 q = s(d * 3.5) + s(d * 8.0) * 0.7;
    float lq = dot(q, vec3(0.3, 0.59, 0.11)) / 1.7;
    g += q * smoothstep(0.72, 1.0, lq);
  }
  o = vec4(g * 0.035, 1.0);
}`;

// Salida: el suavizado horizontal de la consola, el velo de luz, gradación y viñeta.
const PFS = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uT, uB; uniform vec2 uPx; uniform vec3 uGrade; uniform float uFade, uGlow, uVig, uTime; uniform vec3 uFadeC; uniform vec4 uIris; uniform float uAsp;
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
  vec3 c = s(vec2(0.0)) * 0.78 + (s(vec2(-0.7, 0.0)) + s(vec2(0.7, 0.0))) * 0.11;
  vec2 px=uPx*1.17;
  float a=texture(uT,vUV).a;
  float neighbor=min(min(texture(uT,vUV+vec2(px.x,0)).a,texture(uT,vUV-vec2(px.x,0)).a),
                     min(texture(uT,vUV+vec2(0,px.y)).a,texture(uT,vUV-vec2(0,px.y)).a));
  float line=max(0.,a-neighbor);
  vec3 ink=mix(vec3(.095,.059,.139),vec3(.30,.107,.056),smoothstep(-.26,.42,c.r-c.b));
  c=mix(c,ink,line*.715);
  c += texture(uB, vUV).rgb * uGlow;
  c = clamp(c * uGrade, 0.0, 1.0);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(l), c, 1.045);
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

const IDENT = M4.ident(), ZERO=new Float32Array(4);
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
    this.water = new WaterPass(gl,compile,VS);
    this.sun = compile(gl, VS, DEPTH);
    this.initSun();
    this.bloom = compile(gl, PVS, BFS);
    this.post = compile(gl, PVS, PFS);
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.queue = []; this.hudQ = []; this.time = 0;
    this.env = { fogC: [0.4, 0.6, 0.45], fogP: [10, 60, 0.9], amb: [0.75, 0.78, 0.7], ldir: [-0.62, 1, -0.38], lcol: [0.6, 0.55, 0.4], grade: [1, 1, 1], glow: 1, vig: 0.5 };
    this.fade = 0; this.fadeC = [0, 0, 0]; this.iris = [0.5, 0.5, 9, 0];
    this.iw = 0; this.ih = 0;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  initSun() {
    const gl = this.gl, sun = this.sun, size = sun.size = 1536;
    sun.depth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sun.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    sun.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sun.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sun.depth, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  shadowPass(cam) {
    const gl = this.gl, { p, u, fbo, size } = this.sun;
    const [dx, dy, dz] = this.env.ldir, [x, y, z] = cam.target;
    const half = 19.2, snap = n => Math.round(n * size / (half * 2)) * 2 / size;
    // Proyección oblicua centrada en el encuadre y alineada a téxeles.
    const vp = new Float32Array([1/half,0,0,0, -dx/dy/half,-dz/dy/half,-1/54,0,
      0,1/half,0,0, -snap(x-dx*y/dy),-snap(z-dz*y/dy),y/54,1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, size, size);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.45, 2);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uTime, this.time);
    gl.uniform3fv(u.uHero, cam.hero); gl.uniform1i(u.uT0, 0); gl.activeTexture(gl.TEXTURE0);
    let last = null;
    let flex=null;
    gl.uniform3f(u.uCurl,0,0,0);
    gl.uniform4fv(u.uRipple,cam.ripple||ZERO);
    for (const {mat, mesh, model,ov} of this.queue) {
      if (mat.mode > 2 || mat.cast === false || (mat.blend !== 'opaque' && mat.blend !== 'cutout')) continue;
      if (model !== IDENT && (Math.abs(model[12]-x)>30 || Math.abs(model[14]-z)>30)) continue;
      if (mat !== last) {
        gl.uniform1f(u.uSway, mat.sway); gl.uniform1f(u.uCut, mat.cut);
        gl.bindTexture(gl.TEXTURE_2D, mat.t0.t); last = mat;
      }
      if(flex!== (ov?.curl||null)){
        flex=ov?.curl||null;
        if(flex)gl.uniform3fv(u.uCurl,flex);else gl.uniform3f(u.uCurl,0,0,0);
      }
      gl.uniformMatrix4fv(u.uM, false, model); gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, mesh.type, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    return vp;
  }
  resize(cssW, cssH, internalH = 480) {
    if (cssW <= 0 || cssH <= 0) return;
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    const ih = Math.min(internalH, H), iw = Math.round(ih * W / H);
    if (iw === this.iw && ih === this.ih) return;
    this.iw = iw; this.ih = ih;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.fboTex); gl.deleteRenderbuffer(this.fboDepth); }
    if (this.bloomFbo) { gl.deleteFramebuffer(this.bloomFbo); gl.deleteTexture(this.bloomTex); }
    this.fboTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, iw, ih, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fboDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.fboDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, iw, ih);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.fboDepth);
    // FBO de velo de luz a media resolución interna
    this.bw = Math.max(1, iw >> 1); this.bh = Math.max(1, ih >> 1);
    this.bloomTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.bloomTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.bw, this.bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.bloomFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.bloomTex, 0);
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
  // Lotes de partículas con topología fija. El búfer ya está reservado
  // y sólo se envían los vértices visibles. Índices y normales no cambian.
  updateDynamic(m, data, vertices, count, uv=false) {
    const gl=this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER,m.bp);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data.p,0,vertices*3);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.bc);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data.c,0,vertices*4);
    if(uv){
      gl.bindBuffer(gl.ARRAY_BUFFER,m.bu);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data.u,0,vertices*2);
    }
    m.count=count;
  }
  freeMesh(m) {
    const gl = this.gl; gl.deleteVertexArray(m.vao);
    for (const k of ['bp', 'bu', 'bn', 'bc', 'bi']) gl.deleteBuffer(m[k]);
  }
  // Encola un dibujo. `ov` permite variar por objeto: tint, flash, flashA.
  draw(mesh, mat, model = IDENT, ov = null) {
    if (!mesh || !mesh.count) return;
    this.queue.push({ mesh, mat, model, ov, z: 0, scenery:this.backstage||!!mesh.scenery });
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
    const sunVP = this.shadowPass(cam);
    const vp = M4.mul(cam.proj, cam.view);
    const wet = this.water.visible(cam.water,cam,vp);
    if(cam.cover||cam.tale)this.water.ensure(this);
    if(wet)this.water.reflect(this,cam,vp,cam.water);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.iw, this.ih);
    if(cam.book&&!this.paper)this.paper=new Paper(gl,compile,PVS);
    this.paper?.begin(this,cam.book);
    gl.clearColor(env.fogC[0], env.fogC[1], env.fogC[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    this.water.bind(this,u,cam,wet?cam.water:null);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1f(u.uTime, this.time);
    gl.uniform3fv(u.uFogC, env.fogC); gl.uniform3fv(u.uFogP, env.fogP); gl.uniform3fv(u.uAmb, env.amb);
    const l = Math.hypot(...env.ldir); gl.uniform3f(u.uLDir, env.ldir[0] / l, env.ldir[1] / l, env.ldir[2] / l); gl.uniform3fv(u.uLCol, env.lcol);
    gl.uniform1i(u.uT0, 0); gl.uniform1i(u.uT1, 1);
    const stage=cam.stage;
    gl.uniform4f(u.uStage,0,0,0,0);
    let backdrop=false,flex=null;
    gl.uniform3f(u.uCurl,0,0,0);
    gl.uniform4fv(u.uRipple,cam.ripple||ZERO);
    const {sun,shade,amber,pools,weights,weather}=cam.light;
    gl.uniform3fv(u.uKeyColor,sun); gl.uniform3fv(u.uShadeColor,shade);
    gl.uniform3fv(u.uLampColor,amber); gl.uniform4fv(u['uPoint[0]'],pools);
    gl.uniform4fv(u.uWeight,weights);
    gl.uniform1f(u.uWeather,weather); gl.uniform4fv(u.uLeaf,cam.leafLight||ZERO);
    gl.uniform1f(u.uAura, cam.aura); gl.uniform1i(u.uScene, 1); gl.uniform3fv(u.uHero, cam.hero); gl.uniform1f(u.uDay, cam.day);
    gl.uniformMatrix4fv(u.uSun, false, sunVP);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sun.depth); gl.uniform1i(u.uShade, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, cam.dapple.t); gl.uniform1i(u.uDapple, 3);
    const rank = { sky: 0, opaque: 1, cutout: 2, decal: 3, blend: 4, add: 4 };
    for (const q of this.queue) {
      const m = q.model, dx = m[12] - cam.eye[0], dy = m[13] - cam.eye[1], dz = m[14] - cam.eye[2];
      q.z = dx * dx + dy * dy + dz * dz; q.r = rank[q.mat.blend];
    }
    this.queue.sort((a, b) => a.r - b.r || (a.r >= 4 ? (a.mat.order - b.mat.order) || (b.z - a.z) : 0));
    let captured=false;
    const drawList = (list) => { let last = null;
    for (const q of list) {
      const mt = q.mat;
      if(mt.mode===1){
        if(!wet)continue;
        if(!captured){this.water.capture(this);captured=true;}
      }
      if (mt !== last) {
        last = mt;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mt.t0.t); gl.uniform2f(u.uS0, mt.t0.w, mt.t0.h);
        gl.uniform1i(u.uHasT1, mt.t1 && mt.mode === 0 ? 1 : 0);
        if (mt.t1) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mt.t1.t); gl.uniform2f(u.uS1, mt.t1.w, mt.t1.h); }
        gl.uniform1i(u.uTerrain,mt.terrain||0);
        gl.uniform1i(u.uHollow, mt.hollow ? 1 : 0);
        gl.uniform1i(u.uMode, mt.mode); gl.uniform1i(u.uClamp, mt.clamp ? 1 : 0);
        gl.uniform3fv(u.uTint1, mt.tint1); gl.uniform2fv(u.uUVs, mt.uvs);
        const t = this.time; gl.uniform4f(u.uPan, mt.pan[0] * t, mt.pan[1] * t, mt.pan[2] * t, mt.pan[3] * t);
        gl.uniform1f(u.uEmit, mt.emit || 0); gl.uniform1f(u.uCut, mt.cut); gl.uniform1f(u.uLit, mt.lit); gl.uniform1f(u.uSway, mt.sway); gl.uniform1f(u.uFogK, mt.fogK);
        const bl = mt.blend;
        if (bl === 'blend' || bl === 'decal') {
          gl.enable(gl.BLEND);
          // La lámina tapa también los trazos de contorno de los objetos sumergidos.
          if((cam.cover||cam.tale)&&list===this.hudQ)gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          else gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,mt.mode===1?gl.ONE:gl.ZERO,gl.ONE);
        }
        else if (bl === 'add') { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE); }
        else gl.disable(gl.BLEND);
        gl.depthMask(mt.depthWrite && (bl === 'opaque' || bl === 'cutout' || !!mt.surface));
        if (bl === 'sky') gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
        if (bl === 'decal') { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); } else gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      if(stage&&q.scenery!==backdrop){
        backdrop=q.scenery;
        if(backdrop)gl.uniform4fv(u.uStage,stage);
        else gl.uniform4f(u.uStage,0,0,0,0);
      }
      const o = q.ov;
      if(flex!==(o?.curl||null)){
        flex=o?.curl||null;
        if(flex)gl.uniform3fv(u.uCurl,flex);else gl.uniform3f(u.uCurl,0,0,0);
      }
      gl.uniform4fv(u.uTint, o && o.tint ? o.tint : mt.tint);
      gl.uniform1f(u.uFlashA, o && o.flashA ? o.flashA : 0);
      if (o && o.flash) gl.uniform3fv(u.uFlash, o.flash); else gl.uniform3f(u.uFlash, 1, 1, 1);
      gl.uniformMatrix4fv(u.uM, false, q.model);
      gl.bindVertexArray(q.mesh.vao);
      gl.drawElements(gl.TRIANGLES, q.mesh.count, q.mesh.type, 0);
    } };
    drawList(this.queue);
    if((cam.cover||cam.tale)&&cam.paper<1){
      this.focus??=new Focus(gl,compile,PVS);
      this.focus.draw(this,cam);
    }
    if(cam.book?.mode===1||cam.book?.mode===4)this.paper.copy(this.paper.past);
    if (this.hudQ.length) {
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.uVP, false, new Float32Array([2 / this.iw, 0, 0, 0, 0, 2 / this.ih, 0, 0, 0, 0, -1 / 600, 0, -1, -1, 0, 1]));
      gl.uniform3f(u.uEye, this.iw / 2, this.ih / 2, 3000); gl.uniform3f(u.uFogP, 1e7, 2e7, 0);
      gl.uniform3f(u.uAmb, 0.66, 0.63, 0.58); gl.uniform3f(u.uLDir, -0.33, 0.62, 0.71); gl.uniform3f(u.uLCol, 0.62, 0.58, 0.48);
      gl.uniform1i(u.uScene, 0); drawList(this.hudQ); this.hudQ.length = 0;
    }
    this.queue.length = 0;
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL);
    if(cam.book)this.paper.draw(this,cam.book);
    // Pasada de velo de luz a media resolución interna
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.quad);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFbo); gl.viewport(0, 0, this.bw, this.bh);
    gl.useProgram(this.bloom.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboTex); gl.uniform1i(this.bloom.u.uT, 0);
    gl.uniform2f(this.bloom.u.uPx, 1 / this.iw, 1 / this.ih);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // Pasada de salida al lienzo nativo
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.post.p);
    const pu = this.post.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboTex); gl.uniform1i(pu.uT, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.bloomTex); gl.uniform1i(pu.uB, 1);
    gl.uniform2f(pu.uPx, 1 / this.iw, 1 / this.ih);
    // En el papel del estudio se conserva el color de la tinta.
    const paper = cam.paper || 0;
    gl.uniform3fv(pu.uGrade, paper ? env.grade.map(v => v + (1-v)*paper) : env.grade);
    gl.uniform4fv(pu.uIris, this.iris); gl.uniform1f(pu.uAsp, this.iw / this.ih);
    gl.uniform1f(pu.uFade, this.fade); gl.uniform3fv(pu.uFadeC, this.fadeC); gl.uniform1f(pu.uGlow, env.glow*(1-paper));
    gl.uniform1f(pu.uVig, env.vig*(1-0.81*paper));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
  }
}

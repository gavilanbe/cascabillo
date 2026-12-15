// Un solo nivel de agua por escenario. La cámara reflejada no ve el lecho.
// El color y la profundidad de la escena opaca se guardan antes de los velos.
import { M4 } from './math.js';

const reflection = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vCol; in vec3 vW;
uniform sampler2D uT0;
uniform float uLevel, uCut, uEmit;
uniform vec3 uColor;
uniform int uMode;
out vec4 o;
void main(){
  if(vW.y < uLevel-.026) discard;
  vec4 c=texture(uT0,vUV);
  if(c.a<uCut)discard;
  vec3 v=vCol.rgb;
  vec3 paint=mix(2.*c.rgb*v,1.-2.*(1.-c.rgb)*(1.-v),step(.5,c.rgb));
  if(uMode==3)paint=c.rgb;
  if(uMode==2)paint=v*1.35;
  o=vec4(paint*uColor*(1.+uEmit*.57),1.);
}`;

// Las ondas viajan con la masa de agua. La profundidad se reconstruye con
// los dos coeficientes de la proyección para que funcione también en los planos cortos.
export const waterShader = `
uniform sampler2D uMirror, uBottom;
uniform highp sampler2D uBedDepth;
uniform vec2 uLens;
uniform vec4 uFlow;
uniform vec3 uDeep, uShallow;
uniform vec4 uWave[12];
uniform int uCount;
uniform float uTide;
uniform vec4 uFall;
float bedZ(vec2 uv){
  return uLens.y/(texture(uBedDepth,uv).r*2.-1.+uLens.x);
}
vec3 pool(){
  vec3 ray=normalize(vW-uEye);
  float grazing=pow(1.-abs(ray.y),2.1);
  float sap=step(.51,uDeep.r);
  float t=vT*uFlow.w;
  vec2 P=vW.xz;
  float flow=uFlow.y*(1.-smoothstep(uFlow.z-1.,uFlow.z+1.,P.x));
  vec2 adv=vec2(uFlow.y,0.);
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(uBottom,0));
  float eyeZ=1./gl_FragCoord.w;
  float path=max(0.,bedZ(uv)-eyeZ);
  float depth=path*abs(ray.y);
  float shore=mix(vCol.r,vCol.g,uTide);
  float sun=sunlight()*(.32+.68*canopy())*uDay;
  float close=1.-smoothstep(8.,34.,vDist);
  // Dos tamaños de onda, con sus pliegues cruzados. Los mismos pliegues
  // desvían el fondo y rompen el reflejo en direcciones contrarias.
  vec3 a=texture(uT0,P*vec2(.082,.154)-adv*vT*.082+vec2(.014,-.021)*t).rgb;
  vec3 b=texture(uT0,P.yx*vec2(.206,.134)-adv.yx*vT*.134+vec2(-.031,.016)*t+.025*a.rg).rgb;
  if(uFlow.y>0.){
    vec3 eddy=texture(uT0,P*vec2(.082,.154)+vec2(.014,-.021)*t).rgb;
    a=mix(eddy,a,flow/uFlow.y);
  }
  vec2 slope=(a.rg-.5)*.81+(b.gr-.5)*.46;
  float chop=sin(dot(P,vec2(1.43,2.77))-t*1.84+a.g*4.);
  slope+=chop*vec2(.035,.047);
  float crest=0.;
  for(int j=0;j<12;j++){
    if(j>=uCount)break;
    vec4 pulse=uWave[j];
    vec2 delta=P-pulse.xy;
    float r=length(delta);
    float d=r-pulse.z;
    float ring=1.-smoothstep(.0,.076+pulse.z*.025,abs(d));
    float low=1.-smoothstep(.025,.186,abs(d+.099));
    slope+=pulse.w*(ring-low*.7)*delta/max(.055,r)*.69;
    crest+=pulse.w*ring;
  }
  float rush=0.;
  if(uFall.w>0.){
    vec2 gap=P-uFall.xy;
    vec2 dist=vec2(gap.x*uFall.z,gap.y/uFall.w*1.77);
    float r=length(dist)+.001;
    rush=1.-smoothstep(.24,1.13,r+.327*(b.r-.5));
    float spray=sin(r*13.8-vT*6.37+a.r*3.63)*(1.-smoothstep(.47,3.8,r));
    slope+=dist/r*(spray*.19+rush*(b.b-.5)*.64);
    crest+=.46*max(0.,spray)*max(0.,spray);
  }
  vec2 offset=slope*vec2(.067,.093)*(.33+.67*close)*uFlow.x;
  vec2 lookup=uv-offset*.33*min(path*1.82,1.);
  if(bedZ(lookup)<eyeZ)lookup=uv;
  vec3 gravel=texture(uBottom,lookup).rgb;
  vec3 mirror=texture(uMirror,uv+offset).rgb;
  // La lejanía vira al color de la poza. Los bancos de arena se leen
  // incluso cuando la cámara queda a ras de agua.
  float deep=smoothstep(.04,.98,shore+.49*max(depth-.63,0.)+.19*(a.r-.5));
  vec3 dye=mix(uShallow,uDeep,deep);
  float opacity=mix(.42,.82,deep)+.085*sap;
  float cover=smoothstep(.0,.23,depth+.019);
  vec3 water=mix(gravel*mix(vec3(.49,1.05,1.09),vec3(1.25,.78,.28),sap),dye,opacity*cover);
  water*=.83+.28*sun+.13*a.g;
  vec3 foamColor=mix(vec3(.83,1.,.945),vec3(1.,.82,.33),sap);
  // Red de luz sobre el fondo, separada del dibujo que corre por encima.
  vec2 sand=P+ray.xz*min(1.62,path)+slope*.77+.253*chop;
  vec3 caustic=texture(uT1,sand*.155+vec2(.013,-.009)*t).rgb;
  float lace=smoothstep(.29,.84,caustic.r)*(.42+.58*a.g);
  water+=foamColor*lace*close*(.038+.258*sun+.115*sap)*(1.-.78*deep)*cover;
  vec3 sky=mirror*vec3(.78,1.04,1.13)+uShallow*.11;
  sky=mix(sky,mirror*vec3(1.41,.84,.48)+uShallow*.14,sap);
  float fresnel=(.265+.53*grazing+.12*(1.-deep))*(1.-sap*.21);
  water=mix(water,sky,cover*fresnel);
  // Espuma discontinua en la línea de contacto y un segundo labio al retirarse.
  vec3 bubbles=texture(uT1,P*vec2(.21,.32)-adv*vT*.21+slope*.12+vec2(-.017,.026)*t).rgb;
  float bank=shore*3.64+.092*chop+.265*(a.r-.5);
  float rim=1.-smoothstep(.022,.086,abs(bank-.139));
  float fringe=1.-smoothstep(.01,.058,abs(bank-.32));
  float froth=max(rim*.83,fringe*.51*smoothstep(.38,.6,bubbles.g));
  froth=max(froth,(1.-smoothstep(.015,.102,path))*.77);
  froth*=.24+.76*smoothstep(.22,.63,b.g);
  froth+=bubbles.b*(.22+.39*flow)*(1.-smoothstep(.18,.6,bank));
  // Pequeñas pinceladas casi horizontales hacia la luz.
  vec2 grain=P-adv*vT;
  float streak=mix(texture(uT0,grain*vec2(1.16,.283)+vec2(-.085,.024)*t+slope*.146).b,
    texture(uT0,grain*vec2(.283,1.16)+vec2(.024,-.085)*t+slope*.146).b,
    smoothstep(.44,.8,abs(ray.z)));
  float beam=clamp(dot(reflect(ray,normalize(vec3(slope.x*.48,1.,slope.y*.48))),uLDir),0.,1.);
  float fleck=smoothstep(.687,.81,streak*.68+a.b*.32);
  vec3 fire=mix(vec3(1.,.99,.79),vec3(1.,.67,.236),sap);
  water+=fire*((.18+.51*sun+.26*sap)*fleck+pow(beam,49.)*sun*.62)*close;
  water+=foamColor*crest*.37;
  float lamp=1.-smoothstep(.0,1.67,length(P-uHero.xz+slope*.32));
  lamp*=1.-smoothstep(.26,.86,abs(vW.y-uHero.y));
  water+=vec3(1.,.51,.086)*min(.81,uAura*2.7)*lamp*lamp;
  // El lomo de los peces y las piedras justo bajo la superficie conservan el color.
  water=mix(water,gravel,.39*(1.-smoothstep(.08,.27,depth)));

  float frothAtFall=rush*(.32+.81*smoothstep(.29,.64,bubbles.g))+.54*rush*bubbles.b;
  return mix(water,foamColor,clamp(froth*close*.71+crest*.29+frothAtFall,0.,.932));
}
`;

function buffer(gl,w,h,depthTexture){
  const fbo=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  const texture=(format,slot,filter)=>{
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
    for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,slot,gl.TEXTURE_2D,tex,0);
    return tex;
  };
  const color=texture(gl.RGBA8,gl.COLOR_ATTACHMENT0,gl.LINEAR);
  let depth;
  if(depthTexture)depth=texture(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,gl.NEAREST);
  else{
    depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  }
  return {fbo,color,depth,w,h,free(){
    gl.deleteFramebuffer(fbo);gl.deleteTexture(color);
    if(depthTexture)gl.deleteTexture(depth);else gl.deleteRenderbuffer(depth);
  }};
}

export class WaterPass{
  constructor(gl,compile,vs){
    this.program=compile(gl,vs,reflection);
    this.pulses=new Float32Array(48);
  }
  // Descarta grupos de teselas fuera de la vista, incluido el caso de los mapas secos.
  visible(w,cam,vp){
    if(!w||cam.eye[1]<w.level-.15)return false;
    return w.patches.some(([x,z])=>{
      const y=w.level,dx=x-cam.eye[0],dz=z-cam.eye[2];
      if(dx*dx+dz*dz>56*56)return false;
      const proj=i=>vp[i]*x+vp[i+4]*y+vp[i+8]*z+vp[i+12];
      const d=proj(3);
      return d> -7&&Math.abs(proj(0))<d+7*(1+cam.proj[0])&&Math.abs(proj(1))<d+7*(1+cam.proj[5]);
    });
  }
  ensure(r){
    const {gl,iw,ih}=r;
    if(this.floor?.w!==iw||this.floor?.h!==ih){
      this.mirror?.free(); this.floor?.free();
      this.mirror=buffer(gl,Math.max(1,iw>>1),Math.max(1,ih>>1),false);
      this.floor=buffer(gl,iw,ih,true);
    }
  }
  reflect(r,cam,vp,w){
    const {gl,iw,ih}=r, {p,u}=this.program;
    this.ensure(r);
    const {fbo,w:mw,h:mh}=this.mirror;
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,mw,mh);
    gl.clearColor(...r.env.fogC,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p);
    const m=M4.trs(0,w.level*2,0,0,0,0,1,-1,1);
    gl.uniformMatrix4fv(u.uVP,false,M4.mul(vp,m));
    gl.uniform1f(u.uTime,r.time);gl.uniform3fv(u.uHero,cam.hero);
    gl.uniform1i(u.uT0,0);gl.uniform1f(u.uLevel,w.level);
    gl.activeTexture(gl.TEXTURE0);
    let last=null;
    for(const {mat,mesh,model,ov} of r.queue){
      if(mat.blend!=='sky'&&mat.blend!=='cutout'&&mat.blend!=='opaque')continue;
      if((model[12]||model[14])&&mat.blend!=='sky'){
        const dx=model[12]-cam.eye[0],dz=model[14]-cam.eye[2];
        if(dx*dx+dz*dz>33*33)continue;
      }
      if(mat!==last){
        gl.bindTexture(gl.TEXTURE_2D,mat.t0.t);
        gl.uniform1f(u.uCut,mat.cut);gl.uniform1f(u.uSway,mat.sway);
        gl.uniform1f(u.uEmit,Math.max(mat.emit||0,0));gl.uniform1i(u.uMode,mat.mode);
        if(mat.blend==='sky')gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);
        last=mat;
      }
      const c=ov?.tint||mat.tint;
      gl.uniform3f(u.uColor,c[0],c[1],c[2]);
      gl.uniformMatrix4fv(u.uM,false,model);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES,mesh.count,mesh.type,0);
    }
    gl.enable(gl.DEPTH_TEST);
  }
  // La copia ocurre tras los objetos opacos. No se lee el búfer que se está dibujando.
  capture(r){
    const {gl,iw,ih}=r;
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.floor.fbo);
    gl.blitFramebuffer(0,0,iw,ih,0,0,iw,ih,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,r.fbo);
  }
  bind(r,u,cam,w){
    const gl=r.gl;
    for(const [unit,name,t] of [[4,u.uMirror,this.mirror?.color],[5,u.uBottom,this.floor?.color],[6,u.uBedDepth,this.floor?.depth]]){
      gl.uniform1i(name,unit);
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t||cam.dapple.t);
    }
    if(!w)return;
    const f=w.fall;
    if(f)gl.uniform4f(u.uFall,f.x,f.z,1.,f.width);else gl.uniform4f(u.uFall,0,0,0,0);
    gl.uniform2f(u.uLens,cam.proj[10],cam.proj[14]);
    gl.uniform3fv(u.uDeep,w.deep);gl.uniform3fv(u.uShallow,w.shallow);
    gl.uniform1f(u.uTide,w.tide);gl.uniform4f(u.uFlow,w.still?.54:1,w.speed,w.end,w.rate);
    let n=0;
    for(let i=w.rings.length-1;i>=0&&n<12;i--){
      const q=w.rings[i];
      if(!q.water)continue;
      const k=q.t/q.d, r=q.size*.5*(.1+.9*k*(1.71-.71*k));
      this.pulses.set([q.x+q.drift*q.t,q.z,r,q.power*Math.min(1,k*8)*(1-k*k)],4*n++);
    }
    gl.uniform1i(u.uCount,n);
    if(n)gl.uniform4fv(u['uWave[0]'],this.pulses);
  }
}

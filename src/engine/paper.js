// Cada cara recibe una cara distinta del cuaderno completo, incluidos los objetos
// WebGL. Todo el recorrido se hace en la GPU, sin leer píxeles desde JavaScript.
const GROUND = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D past, present;
uniform vec2 size;
uniform vec4 rect;
uniform float time, direction, opacity;
uniform highp int mode;
out vec4 outColor;
void main(){
  vec2 p = (vUV*size-rect.xy)/rect.zw;
  vec3 before = texture(past,vUV).rgb;
  vec3 after = texture(present,vUV).rgb;
  float t = smoothstep(0.,1.,time);
  // El modo tranquilo funde la tinta en su sitio. Al recorrer una lista
  // la ficha de la derecha cambia sin volver a pasar una hoja completa.
  if(mode>=2){
    float ink = mode==3 && p.x<0. ? min(1.,t*2.) : t;
    outColor=vec4(mix(before,after,ink),1.);
    return;
  }
  float x=p.x*direction;
  float edge=smoothstep(.63,1.,t);
  bool inside=abs(p.y)<.5 && abs(x)<1.;
  vec3 color=after;
  if(mode==1){
    // Cuando abre la tapa, sólo la parte derecha está sobre la mesa.
    float slide=.5*(1.-smoothstep(.05,.81,time));
    vec2 sampleUV=vUV+vec2(slide*rect.z/size.x,0.);
    bool rightPage=x+slide>=0. && x+slide<=1. && abs(p.y)<.5;
    float show=rightPage?1.:edge;
    vec3 table=before*mix(1.,.392,opacity);
    color=mix(table,texture(present,sampleUV).rgb,show*opacity);
    x+=slide;
  } else {
    color=inside?(x<0.?before:after):after;
  }
  // Sombra suave de la página en las hojas de abajo. La penumbra
  // crece al separarse del papel y vuelve a afilarse al descansar.
  float high=sin(t*3.14159265);
  float limit=cos(t*3.14159265)+high*(.21-.15*p.y);
  float blur=.017+.16*high;
  float lo=min(0.,limit), hi=max(0.,limit);
  float shadow=smoothstep(lo-blur,lo+blur,x)*(1.-smoothstep(hi-blur,hi+blur,x));
  shadow*=1.-smoothstep(.493,.51+.093*high,abs(p.y-.047*high));
  float seam=exp(-abs(x)*16.)*(1.-smoothstep(.48,.52,abs(p.y)));
  color*=1.-vec3(.76,.91,1.)*(shadow*.39*sqrt(max(0.,high))+seam*.24*high);
  outColor=vec4(color,1.);
}`;

// Hoja de longitud constante. Se integra la tangente de un arco circular
// desde el hilo hasta el canto. El ángulo varía también a lo alto de la
// página para que la esquina de abajo despegue antes que la superior.
const LEAF = `#version 300 es
precision highp float;
layout(location=0) in vec2 st;
uniform vec2 size;
uniform vec4 rect;
uniform float time,direction;
uniform highp int mode;
out vec2 uv0,uv1,paperUV;
out float roll,height;
void main(){
  float u=st.x, v=st.y-.5;
  float t=smoothstep(0.,1.,time);
  float lift=sin(3.14159265*t);
  float flex=mode==1?.11:1.;
  float twist=flex*lift*(.41*v+.068*sin(v*4.));
  float theta=3.14159265*t-twist;
  float curve=flex*lift*(1.73+.39*cos(3.14159265*t)+.18*v);
  float halfArc=.5*curve*u;
  float radius=u*(abs(halfArc)<.0001?1.:sin(halfArc)/halfArc);
  float axis=theta+.5*curve-halfArc;
  float x=direction*radius*cos(axis);
  float z=max(0.,radius*sin(axis));
  float y=v+.028*z+.033*flex*u*u*lift*cos(t*3.14159265);
  float w=1.-.139*z;
  if(mode==1)x-=.5*(1.-smoothstep(.05,.81,time))*w;
  vec2 ndc=2.*(rect.xy*w+vec2(x,y)*rect.zw)/size-w;
  gl_Position=vec4(ndc,-.74*z,w);
  uv0=(rect.xy+vec2(direction*u,v)*rect.zw)/size;
  uv1=(rect.xy+vec2(-direction*u,v)*rect.zw)/size;
  paperUV=st;
  roll=theta+curve*(.5-u);
  height=z;
}`;
const PRINT = `#version 300 es
precision highp float;
uniform sampler2D past,present,cover;
uniform float direction,time,opacity;
uniform highp int mode;
in vec2 uv0,uv1,paperUV;
in float roll,height;
out vec4 outColor;
void main(){
  bool front=gl_FrontFacing==(direction>0.);
  bool board=mode==1&&front;
  vec3 face=texture(past,uv0).rgb, back=texture(present,uv1).rgb;
  vec3 ink=front?face:back;
  if(board)ink=texture(cover,vec2(paperUV.x,1.-paperUV.y)).rgb;
  float u=paperUV.x;
  vec2 rim=min(paperUV,1.-paperUV);
  float across=min(1.-u,rim.y);
  float high=sin(time*3.14159265);
  float nz=abs(cos(roll)), nx=sin(roll)*direction*(front?1.:-1.);
  float light=dot(vec2(nx,nz),vec2(.45,.89));
  float shade=.668+.337*light+.038*height;
  float shine=pow(max(0.,light),18.)*.055;
  float edge=(1.-smoothstep(.0008,.0055,across))*smoothstep(.01,.08,u);
  vec3 color=ink*mix(1.,shade,high);
  color+=vec3(1.,.89,.63)*(shine+.5*edge)*high;
  color*=1.-.25*exp(-u*12.)*high;
  outColor=vec4(color,opacity);
}`;

function texture(gl,w,h,canvas){
  const t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(canvas)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  return t;
}

export class Paper {
  constructor(gl,compile,quadVS){
    this.gl=gl;
    this.base=compile(gl,quadVS,GROUND);
    this.leaf=compile(gl,LEAF,PRINT);
    const cols=64, rows=24, vertices=[], indices=[];
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
      vertices.push(x/cols,y/rows);
      if(x===cols||y===rows)continue;
      const a=y*(cols+1)+x, b=a+cols+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
    this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    this.count=indices.length;
    gl.bindVertexArray(null);
  }
  copy(t){
    const gl=this.gl;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,this.w,this.h);
  }
  // El búfer de escena todavía contiene el último fotograma completo.
  begin(r,frame){
    if(!frame){this.last=null;return;}
    const gl=this.gl;
    if(this.w!==r.iw||this.h!==r.ih){
      if(this.past){gl.deleteTexture(this.past);gl.deleteTexture(this.present);}
      this.w=r.iw;this.h=r.ih;
      this.past=texture(gl,this.w,this.h);
      this.present=texture(gl,this.w,this.h);
      this.last=null;
    }
    if(!this.cover)this.cover=texture(gl,0,0,frame.cover);
    if(frame.id!==this.last){
      // Si se hojea de prisa se conserva la página limpia, nunca su pliegue.
      if(this.last)[this.past,this.present]=[this.present,this.past];
      else this.copy(this.past);
    }
    this.last=frame.id;
  }
  draw(r,frame){
    const gl=this.gl;
    if(!frame.freeze)this.copy(this.present);
    const program=({p,u})=>{
      gl.useProgram(p);
      gl.uniform2f(u.size,this.w,this.h);
      gl.uniform4fv(u.rect,frame.rect);
      gl.uniform1i(u.mode,frame.mode);
      gl.uniform1f(u.time,frame.t);
      gl.uniform1f(u.direction,frame.dir);
      gl.uniform1f(u.opacity,frame.alpha);
      gl.uniform1i(u.past,0);gl.uniform1i(u.present,1);
    };
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.past);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.present);
    gl.disable(gl.DEPTH_TEST);
    program(this.base);
    gl.bindVertexArray(r.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(frame.mode>=2)return;
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.cover);
    program(this.leaf);gl.uniform1i(this.leaf.u.cover,2);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    if(frame.alpha<1){
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    }
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  }
}

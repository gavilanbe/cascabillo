// Antes de imprimir el título, enfocar el escenario a la distancia de
// Cascabillo. El fondo se enfría y las luces forman discos de desenfoque.
const lens=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D scene;
uniform highp sampler2D distanceMap;
uniform vec2 projection;
uniform vec4 subject;
uniform bool tale;
out vec4 color;
void main(){
  vec4 raw=texture(scene,vUV);
  float z=projection.y/(2.*texture(distanceMap,vUV).r-1.+projection.x);
  float farPlane=smoothstep(.71,5.25,z-subject.x);
  if(tale)farPlane=subject.w*smoothstep(max(.39,subject.x*.214),max(2.15,subject.x*.87),abs(z-subject.x));
  vec2 stepSize=vec2(1./subject.y,1.)/720.;
  vec3 rgb=raw.rgb;
  if(farPlane>.015){
    vec3 sum=rgb;
    float w=1.;
    vec2 v=vec2(0.,1.);
    for(int i=1;i<=14;i++){
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
      vec3 tap=texture(scene,vUV+v*stepSize*farPlane*2.15*sqrt(float(i))).rgb;
      float p=1.+2.6*smoothstep(.47,.86,dot(tap,vec3(.29,.57,.14)));
      sum+=tap*p;w+=p;
    }
    rgb=mix(rgb,sum/w,.96);
  }
  if(tale){
    // Luz rasante sobre el camino, contraluz frío durante la helada.
    float amber=clamp(subject.z,0.,1.);
    float frost=clamp(-subject.z,0.,1.);
    float back=smoothstep(.22,7.,z-subject.x);
    float beam=1.-smoothstep(.0,.37,abs(vUV.x-.61-.42*(vUV.y-.5)));
    float light=smoothstep(.07,.87,vUV.y);
    vec3 shadow=rgb*vec3(.58,.68,.76)+vec3(.018,.021,.046);
    vec3 evening=rgb*vec3(1.28,1.008,.804)+vec3(.045,.018,.012);
    vec3 night=rgb*vec3(.53,.73,.996)+vec3(.014,.042,.087);
    vec3 sky=mix(vec3(.18,.22,.21),vec3(.87,.421,.123),amber);
    sky=mix(sky,vec3(.214,.334,.478),frost);
    vec3 film=mix(rgb,evening,amber);
    film=mix(film,night,frost*.61);
    film=mix(film,shadow,back*.67);
    film+=sky*back*light*(.108+.39*beam);
    film+=vec3(.193,.079,.024)*beam*amber*light;
    float edge=length((vUV-vec2(.5,.52))*vec2(1.17,1.32));
    film*=1.-.41*smoothstep(.36,.86,edge);
    color=vec4(mix(raw.rgb,film,subject.w),mix(raw.a,1.,farPlane));
    return;
  }
  float glow=length((vUV-vec2(subject.z,.693))*vec2(subject.y,1.));
  float amber=1.-smoothstep(.033,.541,glow);
  float sky=1.-smoothstep(.0,.32,abs(vUV.x-subject.z-(vUV.y-.55)*.32));
  vec3 cool=rgb*vec3(.42,.67,.71)+vec3(.004,.064,.076);
  vec3 warm=rgb*vec3(1.37,1.21,.85)+vec3(.58,.306,.075);
  vec3 forest=mix(cool,warm,amber*.683+.24*sky*vUV.y);
  vec3 fg=rgb*vec3(1.145,1.119,1.077);
  float foot=1.-smoothstep(.07,.31,vUV.y);
  fg*=vec3(1.)-foot*vec3(.25,.057,.024);
  rgb=mix(fg,forest,farPlane);
  float backdrop=mix(vUV.y,1.-vUV.x,subject.w);
  rgb*=1.-smoothstep(.24,.74,backdrop)*.26;
  color=vec4(rgb,mix(raw.a,1.,farPlane));
}`;

export class Focus {
  constructor(gl,compile,vs){
    this.program=compile(gl,vs,lens);
  }
  draw(r,cam){
    const {gl}=r,{p,u}=this.program;
    // Reutilizar la copia de color y profundidad del agua. Las transparencias
    // ya se han compuesto y la refracción no la volverá a leer en este cuadro.
    r.water.capture(r);
    const target=r.water.floor;
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.depthMask(false);gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,target.color);gl.uniform1i(u.scene,0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,target.depth);gl.uniform1i(u.distanceMap,1);
    gl.uniform2f(u.projection,cam.proj[10],cam.proj[14]);
    gl.uniform1i(u.tale,cam.tale?1:0);
    gl.uniform4fv(u.subject,cam.tale||cam.cover);
    gl.bindVertexArray(r.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.useProgram(r.main.p);
  }
}

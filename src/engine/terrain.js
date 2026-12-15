// Terreno pintado. El canal alfa de los vértices es cobertura de musgo,
// desgaste o camino, independiente del color y de la luz de cada zona.
export const terrainShader = `
uniform int uTerrain;
vec4 groundPaint(){
  bool cliff=uTerrain>=3;
  vec2 p=cliff?vec2(vW.x+vW.z*.89,-vW.y+.116*vW.z):vW.xz;
  vec2 field=texture(uDapple,p*.061).rg;
  vec2 curl=texture(uDapple,p.yx*.102+field*.035).rg;
  float small=texture(uDapple,p*.289+.09*field).r;
  vec2 uv=vUV+(vec2(field.x,curl.x)-.5)*.068;
  vec3 base,second;
  if(cliff){
    // Proyección en los tres planos para no estirar las vetas al doblar una esquina.
    vec3 n=abs(vN);n*=n;
    n/=max(.001,n.x+n.y+n.z);
    vec3 rock=vW*(uTerrain==4?.472:.209);
    rock.y=-rock.y+vW.x*.021-vW.z*.014;
    vec2 shift=(vec2(field.x,curl.x)-.5)*.064;
    vec2 a=rock.zy+shift,b=rock.xz+shift,c=rock.xy+shift;
    base=texture(uT0,a).rgb*n.x+texture(uT0,b).rgb*n.y+texture(uT0,c).rgb*n.z;
    second=texture(uT1,a).rgb*n.x+texture(uT1,b).rgb*n.y+texture(uT1,c).rgb*n.z;
  }else{
    base=tex3(uT0,uv,uS0).rgb;
    vec3 glaze=texture(uT0,vec2(uv.x+.47*uv.y,uv.y-.47*uv.x)*.623+.19).rgb;
    base=mix(base,glaze,.33*smoothstep(.22,.74,curl.x));
    second=tex3(uT1,uv,uS1).rgb;
  }
  float brush=(field.x-.5)*.376+(curl.x-.5)*.28+(field.y-.61)*.046+(small-.5)*.105;
  float paint=clamp(vCol.a+brush,.0,1.);
  if(cliff){
    if(uTerrain==4){
      vec2 grain=vec2(length(vW.xz),vW.y-.071*vW.x+.137*vW.z);
      float tooth=texture(uDapple,grain*vec2(.284,.579)).r;
      float vein=abs(fract(grain.y*2.39+.34*tooth+.2*field.x)-.5);
      base*=.87+tooth*.264;
      base=mix(base,vec3(.87,.833,.677),.441*(1.-smoothstep(.0,.046,vein))*smoothstep(.22,.62,field.x));
      paint+=.39*(tooth-.5);
    }
    float moss=smoothstep(.39,.536,paint);
    float seam=1.-smoothstep(.0,.143,abs(paint-.35));
    vec3 stone=base*(1.-seam*.38);
    // Mica y pequeñas islas de liquen. Las vetas siguen el estrato.
    float freckles=smoothstep(.75,.85,field.x+.29*(curl.y-.5)+.19*(small-.5));
    stone=mix(stone,vec3(.76,.71,.442),freckles*.39);
    base=mix(stone,second*(.9+.34*small),moss);
  }else if(uTerrain==2){
    float pass=smoothstep(.273,.687,paint);
    float verge=1.-smoothstep(.017,.19,abs(paint-.435));
    float wear=smoothstep(.43,.88,paint);
    base=mix(base,second*(vec3(.86,.78,.79)+vec3(.28,.29,.26)*wear),pass);
    base*=1.-verge*.123;
  }else{
    base=mix(base,second,smoothstep(.07,.96,paint)*smoothstep(0.,.26,vCol.a));
  }
  // Pincel seco orientado con las vetas, más fino en las caras de roca.
  vec2 stroke=vec2(p.x+.7*p.y,p.y-.7*p.x);
  float strokeInk=texture(uDapple,stroke*vec2(.087,.64)+curl.x*.06).r;
  float grain=smoothstep(.63,.758,strokeInk)*(1.-smoothstep(8.,17.,vDist));
  if(!cliff){
    base=mix(base,texture(uT0,uv,1.45).rgb,.24*(1.-paint));
    base=mix(base,dot(base,vec3(.28,.61,.11))*vec3(.98,1.,.93),.109);
    base=base*.93+vec3(.028,.03,.021);
  }
  base+=grain*vec3(.064,.046,.026);
  float light=(field.x-.5)*.64;
  base*=vec3(1.)+light*vec3(.246,.149,.076)+(small-.58)*.083;
  return vec4(base,1.);
}`;

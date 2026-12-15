// Plantillas de talla para las piezas de los títeres. Y es el hilo de la madera.
// Cada par del perfil indica el radio y la altura del corte.
import { MB } from '../engine/mesh.js';
import { M4 } from '../engine/math.js';

const profiles={
  keel:[[.01,-1],[.24,-.76],[.78,-.34],[1,.25],[.82,.71],[.38,.94],[.01,1]],
  scute:[[.01,-1],[.91,-.76],[1,-.28],[.97,.25],[.47,.85],[.01,1]],
  barb:[[.01,-1],[.85,-.74],[1,-.31],[.67,.08],[.01,1]],
  jaw:[[.01,-1],[.48,-.88],[.86,-.57],[1,-.15],[.96,.49],[.74,.81],[.36,.98],[.01,1]],
  wedge:[[.01,-1],[.57,-.72],[.93,-.33],[1,.31],[.92,.68],[.61,.91],[.01,1]],
  bell:[[.01,-1],[.91,-.97],[1,-.8],[.96,-.41],[.76,.61],[.64,.86],[.01,1]],
  boot:[[.01,-1],[.95,-.91],[1,-.48],[.94,.26],[.71,.69],[.36,.91],[.01,1]],
  crest:[[.01,-1],[.55,-.84],[.94,-.48],[1,-.17],[.75,.41],[.39,.77],[.01,1]],
  leaf:[[.01,-1],[.59,-.76],[1,-.31],[.95,.13],[.52,.62],[.01,1]],
  tile:[[.01,-1],[.82,-.52],[1,.16],[.88,.75],[.56,.96],[.01,1]],
  cuff:[[.01,-1],[.86,-.86],[1,-.53],[.97,.67],[.86,.93],[.01,1]],
  gem:[[.01,-1],[1,.08],[.63,.69],[.01,1]]
};
const facets={keel:9,scute:8,barb:5,jaw:12,wedge:10,bell:14,boot:9,crest:7,leaf:6,tile:8,cuff:14,gem:6};
export const tint=(c,k)=>[(c>>16)/255*k,(c>>8&255)/255*k,(c&255)/255*k,1];
export function carving(form,color,w,h,d){
  const profile=profiles[form]||form;
  const edge=form==='crest'||form==='leaf'||form==='tile';
  return new MB().add(new MB().lathe(profile,facets[form]||14,{
    color:typeof color==='function'?color:(x,y,z,t,a,nx,ny,nz)=>tint(color,
      .837+.152*ny+.064*nz-.056*nx+.068*y+(edge?.083*Math.cos(3*a):0)),
    warp:(x,y,z)=>{
      if(edge)return [x,y,z+(form==='tile'?-.49:1.04)*y*y];
      if(form==='barb')return [x,y,z-.62*y*y-.25*y];
      if(form==='keel')return [x*(1+.11*y),y,z-.31*y];
      if(form==='scute')return [x,y-.27*z,z*(1+.13*y)];
      if(form==='boot')return [x,y,z-.32*y];
      return [x,y,z];
    }
  }),M4.trs(0,0,0,0,0,0,w,h,d));
}
export function carve(m,form,color,x,y,z,w,h,d,yaw=0,pitch=0,roll=0){
  m.add(carving(form,color,w,h,d),M4.trs(x,y,z,yaw,pitch,roll));
  return m;
}
// Incrustación de frente. El centro es plano y las esquinas terminan en punta.
// Las capas ocupan profundidades distintas para que el párpado pueda cerrarse.
export function inlay(m,c,x,y,z,w,h,d,corner=0){
  const edge=[[-1,0],[-.72,.62],[-.28,.96],[.23,1],[.74,.66],[1,0],[.71,-.58],[.18,-.91],[-.25,-.92],[-.71,-.6]];
  const base=m.count;
  for(const [k,q,light] of [[1,-.68,.56],[1,.12,.79],[.81,.81,.94],[.005,1,1]]){
    for(const [a,b] of edge){
      const u=a*k;
      m.v(x+w*u,y+h*(b*k+Math.abs(u)**3*corner),z+d*q,.5+u*.5,.5-b*k*.5,
        a*(1-q)*.53,b*(1-q)*.53,.84,tint(c,light+.076*b));
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<10;j++){
    const a=base+10*i+j,b=base+10*i+(j+1)%10;
    m.quadI(a,b,b+10,a+10);
  }
  return m;
}

// Profundidad en la cara delantera de los perfiles sin deformación.
// Se interpola en cada arista del polígono, igual que hace la malla.
export function faceDepth(form,x,y){
  const profile=profiles[form],n=facets[form];
  let j=1;
  while(j<profile.length-1&&profile[j][1]<y)j++;
  const [a,low]=profile[j-1],[b,high]=profile[j];
  const r=a+(b-a)*(y-low)/(high-low);
  const step=Math.PI*2/n;
  const sector=Math.floor(Math.acos(Math.max(-1,Math.min(1,x/r)))/step);
  const normal=(sector+.5)*step;
  return (r*Math.cos(step*.5)-x*Math.cos(normal))/Math.sin(normal);
}

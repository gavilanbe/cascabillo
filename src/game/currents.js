import {smooth, TAU, clamp} from '../engine/math.js';

const {sin,cos,hypot}=Math;
const N=23, MAX=85;
const unit=x=>x-Math.floor(x);

// Un solo dibujo para todos los trazos del viento. Los cantos siguen la
// tangente de la corriente en pantalla, incluso al mirar desde arriba.
export class Currents{
  constructor(r,mat){
    const size=MAX*(N+1)*2;
    this.p=new Float32Array(size*3);this.n=new Float32Array(size*3);
    this.u=new Float32Array(size*2);this.c=new Uint8Array(size*4);
    this.i=new Uint16Array(MAX*N*6);
    this.count=0;this.r=r;this.mat=mat;
    for(let i=0;i<MAX;i++)for(let j=0;j<=N;j++){
      const v=2*(i*(N+1)+j);
      this.u.set([j/N,0,j/N,1],2*v);
      if(j<N)this.i.set([v,v+1,v+2,v+2,v+1,v+3],6*(i*N+j));
    }
    this.mesh=r.mesh(this,true);
  }
  spiral(f,g,dist,height){
    const quiet=g.opts.still, air=f.puff, kick=sin(Math.PI*(f.kick||0));
    const r=f.r, h=f.h-height, col=f.hue;
    const gain=f.open*smooth(40,23,dist)*(quiet?.71:1);
    const v=g.cam.view,eye=g.cam.eyeS;
    // Coordenadas del personaje en la base de la cámara. Atenuar sólo
    // el tramo que pasa por delante de la cara o de la hoja desplegada.
    const hero=g.player;
    const hx=hero.x-eye[0],hy=hero.y+.86-eye[1],hz=hero.z-eye[2];
    const depth=-(hx*v[2]+hy*v[6]+hz*v[10]);
    const hxScreen=hx*v[0]+hy*v[4]+hz*v[8],hyScreen=hx*v[1]+hy*v[5]+hz*v[9];
    const time=g.time*(quiet?.64:1);
    const lines=quiet||dist>23?8:15;
    const p=this.p,c=this.c;
    for(let j=0;j<lines&&this.count<MAX;j++){
      const foot=j<2&&!f.draft, edge=j===2, curl=j===3||j===4, thread=j>=10;
      const phase=unit(time*(3.25+.46*sin(j*4))/h+.38*j+f.x*.117);
      const angle=TAU*unit(j*.618)+time*(foot?1.7:edge?.93:.55);
      const broad=(edge?.128:foot?.108:curl?.136:thread?.08:.199)*(1+air*.34+kick*.43);
      const alpha=gain*(edge?.42:foot?.59:curl?.71:thread?.53:.66)*(1+air*.37);
      const start=this.count++*(N+1)*2;
      for(let k=0;k<=N;k++){
        const t=k/N,q=phase*1.48-.48+t*(thread?.28:.49);
        let y,a,b,fade=1;
        if(foot){
          a=angle+t*2.83;
          y=.135+.047*sin(a*3)+.41*t*t;
          b=r*(.933-.42*t*t);
        }else if(edge){
          a=angle+t*3.6;
          y=f.h-.06+.115*sin(a*2.3);
          b=r*(.76+.18*t);
        }else if(curl){
          // Una ráfaga corta se recoge en el labio, se enrosca y se deshace.
          const f=unit(time*.81+j*.5);
          a=angle+f*3.1+t*3.83;
          y=height+.12+f*1.72+t*(.23+f*.42);
          b=r*(.116+.63*f+.12*t);
          fade=sin(Math.PI*f);
        }else{
          a=angle+q*(5.2+1.4*sin(j*2.64))+.28*sin(6.7*q+j+time);
          b=(.57+.12*sin(j*8)+.11*sin(q*9+j+time))*(.32+.68*smooth(0,.27,q))+.2*smooth(.79,1,q);
          b*=r;
          y=height+h*q;
          fade=smooth(0,.081,q)*smooth(1.014,.859,q);
        }
        const x=f.x+sin(a)*b,z=f.z+cos(a)*b;
        const vi=start+2*k;
        const ix=vi*3,ic=vi*4;
        p[ix]=x;p[ix+1]=y+f.y;p[ix+2]=z;
        const glow=thread||foot?.25+.36*sin(Math.PI*t):.07;
        const dx=x-eye[0],dy=y+f.y-eye[1],dz=z-eye[2];
        const d=-(dx*v[2]+dy*v[6]+dz*v[10]);
        if(!hero.hidden&&d>.01&&d<depth+.37){
          const X=(dx*v[0]+dy*v[4]+dz*v[8])*depth/d-hxScreen;
          const Y=(dx*v[1]+dy*v[5]+dz*v[9])*depth/d-hyScreen;
          fade*=.024+.976*smooth(.58,1.14,hypot(X,Y*.56));
        }
        const op=clamp(alpha*fade*smooth(.56,2.83,d),0,1);
        c[ic]=c[ic+4]=255*(col[0]+glow*(1-col[0]));
        c[ic+1]=c[ic+5]=255*col[1];
        c[ic+2]=c[ic+6]=255*col[2];
        c[ic+3]=c[ic+7]=255*op;
      }
      // El siguiente centro se conserva hasta que se ha calculado la normal.
      let px=p[start*3],py=p[start*3+1],pz=p[start*3+2];
      for(let k=0;k<=N;k++){
        const t=k/N,ix=(start+2*k)*3,n=k<N?ix+6:ix;
        const x=p[ix],y=p[ix+1],z=p[ix+2];
        const dx=p[n]-px,dy=p[n+1]-py,dz=p[n+2]-pz;
        const sx=dx*v[0]+dy*v[4]+dz*v[8],sy=dx*v[1]+dy*v[5]+dz*v[9];
        const w=broad*(.1+.9*sin(Math.PI*t))*(.56+.7*t)/(hypot(sx,sy)+.0001);
        const wx=(sy*v[0]-sx*v[1])*w,wy=(sy*v[4]-sx*v[5])*w,wz=(sy*v[8]-sx*v[9])*w;
        p[ix]=x+wx;p[ix+1]=y+wy;p[ix+2]=z+wz;
        p[ix+3]=x-wx;p[ix+4]=y-wy;p[ix+5]=z-wz;
        px=x;py=y;pz=z;
      }
    }
  }
  draw(){
    if(!this.count)return;
    const n=this.count*2*(N+1);
    this.r.updateDynamic(this.mesh,this,n,this.count*N*6);
    this.r.draw(this.mesh,this.mat);this.count=0;
  }
}

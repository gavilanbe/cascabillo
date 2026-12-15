// Bosquetes de borde. Las ramas nacen en paredes o en los flancos de
// plataformas ya transitables. Ninguna de estas piezas bloquea la marcha.
import {MB} from '../engine/mesh.js';
import {M4,TAU,lerp} from '../engine/math.js';
import {hex,rng} from '../engine/tex.js';
import {tube} from './models.js';
import {sprig} from './stone.js';
const {sin,cos,PI}=Math,uv=[[0,0],[1,0],[1,1],[0,1]];
const paint=(c,k=1,bend=1)=>[...hex(c).map(q=>Math.min(1,q*k)),bend];
function wood(m,points,r,end,c,sides=6){
  const base=hex(c);
  tube(m,points,t=>lerp(r,end,t),sides,{color:(t,nx,ny,nz)=>{
    const light=.81+.18*ny+.113*nx+.084*sin(nx*9+nz*4+t*3);
    return [...base.map(v=>v*light),1];
  }});
}
function leaflet(m,base,d,len,width,pitch,c,bend=1){
  const at=(f,s,y=0)=>[base[0]+len*(f*sin(d)+s*cos(d)*width),
    base[1]+len*(y+pitch*f+.146*sin(f*PI)),
    base[2]+len*(f*cos(d)-s*sin(d)*width)];
  const low=paint(c,.51,0),light=paint(c,1.34,bend),tip=at(1,0);
  for(const s of [-1,1]){
    const a=at(.33,s,-.048),b=at(.704,s*.78,-.056),center=at(.49,0,.033);
    const mid=paint(c,s>0?.81:1,.46*bend),vein=paint(c,1.13,.46*bend);
    m.triP([base,a,center],uv,[low,mid,vein]);
    m.triP([a,b,center],uv,[mid,mid,vein]);
    m.triP([center,b,tip],uv,[vein,mid,light]);
  }
}
// Perfil de una seta joven, un sombrero mordido o una seta seca y combada.
function fan(m,x,y,z,s,a,cave,age){
  const dry=age===2;
  const stem=cave?0x648dbc:0xe8c993;
  const color=cave?[0x4288af,0x68c8bf,0x90669d][age]:[0xed882e,0xd54725,0xa56944][age];
  const cap=age===0?[[.002,.03],[.22,-.09],[.39,-.06],[.35,.312],[.21,.496],[.001,.53]]:
    [[.001,-.08],[.39,-.029],[.67,dry?.17:-.086],[.7,dry?.205:0],[.386,.187],[.001,dry?.09:.248]];
  const hand=new MB();
  hand.lathe(cap,12,{color:(x,y,z,t,d,nx,ny)=>paint(t<.48?stem:color,.84+.15*ny+.116*sin(d*3)),
    warp:(x,y,z,t,d)=>{
      const notch=age&&cos(d-.54)>.95?.58:1;
      return [x*notch,y+.069*sin(d*3)*Math.hypot(x,z),z*notch];
    }});
  for(let i=0;i<12;i++){
    const d=i*TAU/12;if(age&&i===1)continue;
    const r=age?.654:.35,h=dry?.156:-.078;
    wood(hand,[[0,-.076,0],[.25*cos(d),-.067,.25*sin(d)],[r*cos(d),h+.032*sin(3*d),r*sin(d)]],.018,.006,cave?0xa9fff4:0xffe6a8,3);
  }
  wood(m,[[x,y-.091,z],[x+.146*s,y+.321*s,z],[x,y+.638*s,z]],s*.112,s*.062,stem);
  m.add(hand,M4.trs(x,y+.631*s,z,a,.113+age*.115,.18,s));
}
// Dos troncos tendidos sobre los vacíos de la copa. El centro es la
// superficie original, con lascas largas y dos labios de corteza al borde.
function causeway(w,b,f,r,start,end){
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const path=[];
      for(let j=0;j<=9;j++){
        const x=lerp(start-.64,end+.67,j/9),z=38+side*(1.71+i*.129+.093*sin(x*1.24+i));
        path.push([x,5.91-i*.183+.091*cos(x+i),z]);
      }
      wood(b,path,.215,.194,[0x8d4932,0x503034,0x583333][i],8);
      if(!i)for(let k=1;k<9;k+=3){
        const [x,y,z]=path[k];
        wood(b,[[x,y-.31,z],[x+.19,y+.14,z+side*.31],[x+.35,y+.48,z+side*.57]],.138,.061,0x753527);
        sprig(f,x+.15,y+.07,z+side*.28,.69,r,false,5);
      }
    }
  }
  for(let i=0;i<22;i++){
    const x=lerp(start,end-1.42,r()),z=38+(r()-.5)*3.19;
    const pt=(dx,dz)=>[x+dx,w.hAt(x+dx,z+dz)+.027,z+dz];
    const c=paint(i%3?0x804024:0xf4af56,.91);
    b.triP([pt(0,0),pt(.661,.03+r()*.06),pt(1+r()*.41,.036)],uv,[c,c,c]);
  }
}
function bracken(m,x,y,z,a,h,c){
  const point=(u,k=0)=>[x+sin(a)*h*u*u+k*cos(a),y+h*(1.62*u-.85*u*u),z+cos(a)*h*u*u-k*sin(a)];
  for(let j=0;j<9;j++){
    const f=j/9,col=paint(c,.72+.5*f,f);
    m.quad([point(f,-.016),point(f,.016),point(f+.112,.013),point(f+.112,-.013)],uv,[col,col,col,col]);
    if(j)for(const d of [-1,1])leaflet(m,point(f),a+d*(1.36-.61*f),(.09+.267*sin(f*PI))*h,.193,.18-.38*f,c,f);
  }
  leaflet(m,point(1),a,.17*h,.23,-.27,c);
}
export function copse(w,set,ramp,cell){
  const id=w.def.id, b=set('bast'),f=set('fronds'),dry=set('duff'),lit=set('lantern');
  const r=rng(652+w.W*21+w.H*13), cave=w.def.sky==='skyDark';
  const blue=cave||id==='musgal',gold=id==='hondonada'||id==='ramas';
  const stem=blue?0x513b51:0x82412a;
  const colors=gold?[0xd05524,0xdc8727,0xb64420]:blue?[0x378384,0x337699,0x6ab7a5]:[0x97be35,0x53883b,0xadca4c];
  w.lamps=[];
  if(id==='tocon')nursery(w,b,lit,rng(96));
  if(['helechal','ramas','hondonada'].includes(id))ledges(w,b,f,rng(73));
  if(id==='epilogo'||id==='cima')return;
  if(id==='ramas'){
    causeway(w,b,f,r,22,32);causeway(w,b,f,r,52,60);
  }
  const shade=id==='tocon'?0xff9132:0x64fcdb;
  for(let j=1;j<w.H-1;j++)for(let i=1;i<w.W-1;i++){
    const k=j*w.W+i,x=(i+.5)*cell,z=(j+.5)*cell;
    if(w.wall[k]||w.water[k]||ramp[k]||w.vd[k])continue;
    const y=w.hAt(x,z),fc=w.fch[k];
    if(fc==='m'||fc==='T'||fc==='S'){
      const rad=fc==='m'?.39:1.55;
      const rot=r()*TAU;
      for(let n=0;n<3;n++){
        const X=x+sin(rot+n*.44)*rad,Z=z+cos(rot+n*.44)*rad;
        if(!w.isWall(X,Z)&&Math.abs(w.hAt(X,Z)-y)<.28)fan(b,X,w.hAt(X,Z),Z,.28+.36*r(),rot,blue,n);
      }
    }
    const edge=[1,-1,w.W,-w.W].find(s=>w.wall[k+s]&&w.base[k+s]>y+1.6&&!w.vd[k+s]);
    if(!edge||!'.fmTg'.includes(fc))continue;
    const nx=edge===1?-1:edge===-1?1:0,nz=edge===w.W?-1:edge===-w.W?1:0;
    const a=Math.atan2(nx,nz);
    const at=(side,up,out)=>[x+nx*(out-1)+nz*side,y+up,z+nz*(out-1)-nx*side];
    if(!cave&&r()<.68){
      for(let q=0;q<10;q++){
        const [X,,Z]=at(r()*1.7-.85,0,.26+r()*.89);
        if(w.isWall(X,Z))continue;
        leaflet(dry,[X,w.hAt(X,Z)+.029,Z],r()*TAU,.15+r()*.31,.284,-.014,
          [0xe29d3c,0xa45429,0xcb5a20,0xffcb61][q%4],.36);
      }
    }
    if(r()>.46)continue;
    const h=Math.min(6.6,w.base[k+edge]-y)+.35;
    const side=r()>.5?1:-1;
    // Un contrafuerte y dos raíces menores que salen del muro en distintos planos.
    const rail=[at(.51*side,h+.24,-.48),at(-.21*side,h*.77,.012),at(-.341*side,h*.47,.163),
      at(.16*side,h*.28,.24),at(.37*side,.36,.33),at(.81*side,.04,.74),at(1.09*side,-.17,.92)];
    wood(b,rail,.426,.089,stem,8);
    wood(b,[rail[3],at(-.31*side,.6,.38),at(-.62*side,.153,.65),at(-.89*side,-.15,1.13)],.183,.029,stem);
    wood(b,[rail[1],at(.43*side,h*.56,.31),at(.74*side,h*.416,-.26)],.137,.034,0x613543);
    // Fibras claras talladas en el relieve de la corteza.
    for(const s of [-1,0,1]){
      const ridge=rail.map(([X,Y,Z],i)=>{
        const thick=.407-.054*i;
        return [X+nx*thick*.92+s*nz*thick*.4,Y+.02,Z+nz*thick*.92-s*nx*thick*.4];
      });
      wood(b,ridge,.038,.009,s?0x532c32:0xd48749,4);
    }
    if(r()<.59){
      const high=Math.min(h*.71,3.8);
      const limb=[rail[1],at(.21,high+.71,.44),at(.8*side,high+.52,1.42),at(1.63*side,high+.93,1.66)];
      wood(b,limb,.184,.023,stem);
      for(let n=1;n<4;n++){
        for(let l=0;l<5;l++)leaflet(f,limb[n],a+2.42*l,.43+r()*.71,.33,.31-r()*.74,colors[l%3]);
      }
      if(blue||gold){
        const [X,Y,Z]=limb[2];
        wood(b,[limb[2],[X,Y-.4,Z],[X+.031,Y-.7,Z]],.018,.016,stem,4);
        const resin=new MB().lathe([[.003,-.255],[.119,-.134],[.131,-.011],[.021,.18],[.001,.196]],7,{color:()=>paint(shade)});
        lit.add(resin,M4.trs(X+.031,Y-.84,Z));
        w.lamps.push([X,Y-.81,Z,3.48]);
      }
    }
    const pt=at(-.12,.01,.47);
    sprig(f,...pt,.72+r()*.48,r,blue,7);
    if(r()<.34)bracken(f,...pt,a+side*.75,.83+.64*r(),colors[0]);
    if(r()<.48)fan(b,...at(.51,-.04,.61),.65+r()*.38,a,blue,Math.floor(r()*3));
  }
  // Hojas grandes de primer plano en el Claro, con hueco para la salida.
  if(id==='claro')for(const [x,z,a,h] of [[20.9,33.2,1.8,1.23],[27.5,33.6,-1.7,1.46],[19,19,.49,1.04],[28.6,24,-.81,.87],[13,26.8,1.4,1.57],[31,31,-1.9,1.28]]){
    for(let i=0;i<3;i++)bracken(f,x,w.hAt(x,z)-.06,z,a+(i-1)*1.21,h*(1-i*.141),colors[i]);
  }
}

// Las repisas de Malva se rompen en abanicos, tiras de hiedra y raíces.
// Los bordes bajos se dejan despejados para poder leer el salto.
function ledges(w,b,f,r){
  const high=w.def.id==='ramas',gold=high||w.def.id==='hondonada';
  const dim=gold?0x9d3e2d:0x14625b,green=gold?0xe58738:0x65b946;
  for(let j=1;j<w.H-1;j++)for(let i=1;i<w.W-1;i++){
    const k=j*w.W+i,y=w.base[k];
    if(w.wall[k]||w.vd[k]||w.water[k]||y<2.8)continue;
    for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const o=k+nx+nz*w.W;
      if(y-w.base[o]<1.4||w.vd[o]||r()>.731)continue;
      const x=2*i+1+nx,z=2*j+1+nz,a=Math.atan2(nx,nz);
      if(Math.abs(w.hAt(x-nx*.34,z-nz*.34)-y)>.29)continue;
      const at=(u,h,l)=>[x+nx*l+nz*u,y+h,z+nz*l-nx*u];
      const join=at(.08,-.14,-.27),len=Math.min(y-w.base[o]-.11,.8+2.56*r());
      if(high||r()<.36){
        wood(b,[at(.31,-.23,-.81),at(.16,-.19,.06),at(-.218,-.69,.13),
          at(-.372,-len*.84,.14),at(-.527,-len,-.41)],high?.31:.189,.036,0x6a3724);
      }
      for(let n=0;n<6;n++)leaflet(f,join,a+(r()-.5)*3.36,.55+.55*r(),.304,.587-r()*.841,n%3?green:dim);
      for(let n=0;n<2;n++){
        const d=(n-.5)*.81,L=len*(.52+r()*.45);
        const strand=[at(d,0,-.31),at(d,-.159,.27),at(d-.196,-L*.525,.203),at(d+.095,-L,.118)];
        wood(b,strand,.025,.01,dim,4);
        for(let l=0;l<6;l++){
          const q=l/6;
          const root=at(d-.16*sin(4*q),-.18-q*L,.233);
          leaflet(f,root,a+(l%2?1:-1)*1.12,.34-q*.14,.42,-.811,l%2?green:dim);
        }
      }
    }
  }
}
// La bóveda está cosida con fibras de corteza bajo las que Balanina guarda
// las bellotas. Los soportes se anclan en la pared y no ocupan el pasillo.
function nursery(w,b,lit,r){
  const straw=0xedac55,dark=0x491d29;
  for(const [z,y,wide] of [[172,3,11],[48,3,12],[12,3,10],[72,3,12]]){
    for(const s of [-1,1]){
      const point=(u,h,d)=>[44+u*s,y+h,z+(z===72?-d:d)];
      const root=point(wide,.2,-.33);
      for(let i=0;i<4;i++){
        const curve=[root,point(wide-.34-i*.47,1.43,.65),point(wide-i*.54,3.8,.87),
          point(wide-1.6-i*.63,5.67,1.44),point(5-i*.36,7.23+.46*i,1.64),point(.03,7.53+.47*i,1.94)];
        wood(b,curve,.49,.21,i%2?0x934120:dark,8);
        wood(b,curve.map(([X,Y,Z])=>[X,Y-.197,Z+(z===72?-.29:.29)]),.034,.025,straw);
      }
      const rope=[point(wide,5.8,-.4),point(wide-1.5,4.82,.81),point(wide-3,4.1,1.24),
        point(5,3.58,1.37),point(3,3.94,1.21),point(2.42,5.3,-.08)];
      wood(b,rope,.052,.045,0xffac50);
      for(let n=1;n<5;n++){
        const [X,Y,Z]=rope[n],len=.193+r()*.69,h=Y-len;
        wood(b,[rope[n],[X,h,Z]],.029,.021,straw,4);
        const seed=new MB().lathe([[.004,-.51],[.23,-.34],[.32,.014],[.246,.164],[.005,.262]],9,
          {color:(x,y,z,t,a)=>paint(0xff9424,.79+.21*sin(a*4))});
        lit.add(seed,M4.trs(X,h-.124,Z));
        const cap=new MB().lathe([[.002,-.131],[.396,-.112],[.343,.12],[.197,.242],[.01,.31]],10,
          {color:(x,y,z,t,a)=>paint(y<0?straw:0x772825,.83+.17*cos(a))});
        b.add(cap,M4.trs(X,h+.012,Z));
        for(let j=0;j<5;j++){
          const a=j*TAU/5;
          wood(b,[[X,h-.642,Z],[X+.231*sin(a),h-.501,Z+.231*cos(a)],
            [X+.339*sin(a),h-.125,Z+.339*cos(a)]],.018,.021,dark,4);
        }
        w.lamps.push([X,h-.42,Z,4.57]);
      }
      for(let n=0;n<6;n++){
        const x=wide-1.3-n*.406,h=.42+.123*n;
        wood(b,[point(x-.42,-.13,1.9+r()),point(x,h,1.09),point(x+.63,h*1.7,-.27)],.241,.188,n%2?dark:0x933b25);
      }
    }
  }
  // Anillos de crecimiento discontinuos: bajo los pies, enmarcan cada sala.
  for(const [x,z,radius] of [[44,182,7.4],[44,60,8.35],[44,25,9.3]]){
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const path=[];
      for(let k=0;k<=18;k++){
        const a=i*TAU/6+.04+k*.051,d=radius+j*.186+.17*sin(a*5)+.086*cos(8*a);
        const X=x+d*sin(a),Z=z+d*cos(a);
        path.push([X,3.015,Z]);
      }
      wood(b,path,j===1?.052:.028,.019,j===2?0xf6a43e:0x612327,4);
    }
  }
}

// El soplillo silvestre abre sus brácteas y sopla por la copa del hongo.
// El fuelle del Tocón imita el mismo gesto con tablillas y cuero plegado.
import {M4, TAU, damp, smooth} from '../engine/math.js';
import {MB} from '../engine/mesh.js';
import {carve, tint} from './carving.js';
import {tube} from './models.js';
import {hasTal} from './talismans.js';

const {sin,cos,PI}=Math;
const lacquer=col=>(x,y,z,t,a,nx,ny,nz)=>tint(col,.81+.18*ny-.08*nx+.073*nz);
function band(m,r,y,d,col,n=24){
  m.lathe([[r-d,y-d],[r+d,y-d*.5],[r+d,y+d*.6],[r-d,y+d],[r-d,y-d]],n,{color:lacquer(col)});
}
function rosette(){
  const m=new MB();
  for(let i=0;i<13;i++){
    const a=2.4*i,r=.69+.09*cos(i*4.3);
    const x=r*sin(a),z=r*cos(a);
    carve(m,'leaf',[0x135548,0x297055,0x4c883e][i%3],x,.078,z,.253,.57+.14*sin(i),.068,a,1.34+.16*sin(a*4));
    carve(m,'barb',0xb4c359,x,.148,z,.025,.423,.028,a,1.4);
  }
  return m;
}
function cup(){
  const m=new MB();
  // Costillas acanaladas y labio de dos colores. El interior queda hueco.
  m.lathe([[.25,0],[.5,.087],[.59,.23],[.5,.43],[.33,.54],[.32,.62],[.41,.7],[.46,.79],[.37,.82],[.275,.756],[.22,.58],[.005,.55]],42,{
    warp:(x,y,z,t,a)=>{
      const r=1+(.044+.034*sin(3*y))*cos(a*7);
      return [x*r,y+.023*y*sin(7*a),z*r];
    },
    color:(x,y,z,t,a,nx,ny)=>tint(t>.87?0x603233:y>.733?0xffdb76:y>.54?0xb64c2e:0xf5ab46,
      .79+.19*ny+.177*cos(a*7)+.095*nx)
  });
  for(let j=0;j<7;j++){
    const a=TAU*j/7;
    const strand=[[.49,.12],[.626,.23],[.527,.435],[.356,.54],[.34,.617]];
    tube(m,strand.map(([r,y])=>[sin(a)*r,y,cos(a)*r]),.019,4,{color:()=>tint(0xffdf8d,.96)});
  }
  return m;
}
// Las nervaduras van talladas en el pliegue. La punta queda libre para abrirse.
function bract(){
  const m=new MB();
  const ribs=[[.0,0,.13],[.19,.093,.259],[.36,.277,.236],[.49,.422,.182],[.54,.59,.109],[.493,.783,.002]];
  const mid=[];
  for(let i=0;i<ribs.length;i++){
    const [z,y,w]=ribs[i],light=i/5;
    const spine=[0,y+.031,z-.012];
    mid.push(spine);
    for(const dir of [-1,1]){
      const [a,b]=i?ribs[i-1]:[z,y];
      if(!i)continue;
      const last=[ribs[i-1][2]*dir,b-.068,a+.055],now=[w*dir,y-.068,z+.055];
      const shade=tint(i===5?0xffdf75:dir===1?0x58ccc0:0x308999,.51+light*.54);
      const rim=tint(i>=4?0xffcf5a:0xb8f1ba,.73+light*.27);
      m.quad([last,now,spine,mid[i-1]],[[0,0],[0,1],[1,1],[1,0]],[shade,shade,rim,rim]);
      if(i>1)tube(m,[last,now],i===5?.016:.011,4,{color:()=>rim});
    }
  }
  tube(m,mid,t=>.021-.012*t,5,{color:()=>tint(0xffebaa,1)});
  return m;
}
function machineBase(){
  const m=new MB();
  m.lathe([[1.2,-.18],[1.32,.07],[1.27,.17],[.97,.18]],12,{color:lacquer(0x592830)});
  band(m,1.23,.145,.05,0xb87a3d,12);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    carve(m,'gem',0xe8a04a,sin(a)*1.12,.19,cos(a)*1.12,.085,.044,.085);
  }
  return m;
}
function pleats(){
  const m=new MB(),profile=[];
  for(let j=0;j<4;j++)profile.push([.724,.13*j],[.991,.13*j+.065]);
  m.lathe([...profile,[.724,.52]],16,{color:(x,y,z,t,a,nx,ny)=>tint(0xa14132,.77+.28*ny+.12*cos(8*a))});
  for(let j=0;j<4;j++)band(m,.971,j*.13+.064,.019,0xf2a343,16);
  return m;
}
function valve(){
  const m=new MB();
  m.lathe([[1.06,0],[1.11,.078],[1.02,.16],[.73,.18],[.57,.156],[.52,.04],[.002,.04]],16,{color:lacquer(0x663124)});
  band(m,1.068,.09,.034,0xe7963e,16);band(m,.58,.161,.038,0xffd26d,16);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    carve(m,'tile',0xce8743,sin(a)*.842,.195,cos(a)*.842,.155,.16,.03,a,1.57,.29);
    carve(m,'gem',0x355360,sin(a)*.842,.231,cos(a)*.842,.054,.03,.095,a);
  }
  return m;
}
function vanes(){
  const m=new MB();
  for(let j=0;j<6;j++){
    const a=j*TAU/6;
    carve(m,'wedge',0x48b4b1,sin(a)*.315,.166,cos(a)*.315,.117,.23,.041,a+.37,1.43,.34);
  }
  carve(m,'gem',0xffdc64,0,.21,0,.192,.127,.192);
  return m;
}
function model(g,name,build){
  const cache=g.G.airParts??={};
  return cache[name]??=build().build(g.r);
}

const shades={
  helechal:[.51,1,.89], hondonada:[.61,.969,1], charca:[.73,.972,1],
  ramas:[.66,.974,1], tocon:[.42,.96,1]
};
export class Updraft{
  constructor(s,g,h=9,off=false){
    this.x=s.x;this.y=s.y;this.z=s.z;this.h=h;this.r=1.9;
    this.off=off;this.puff=0;this.open=off?0:1;this.breath=s.x*.54+s.z*.38;
    this.hue=shades[g.world.def.id]||shades.helechal;
    this.spent=0;this.seed=0;this.turn=0;
  }
  update(g,dt){
    const p=g.player,d=Math.hypot(p.x-this.x,p.z-this.z);
    const inColumn=d<this.r&&p.y<this.y+this.h&&p.y>this.y-.5;
    const lift=!this.off&&inColumn&&!p.onGround&&!p.swim&&!p.busy&&g.save.flags.leaf&&
      g.save.flags.glide&&g.input.held('jump')&&p.state==='idle';
    if(lift){
      // La altura, el empuje y la ayuda del talismán coinciden con los del mapa.
      const esp=hasTal(g.save,'espora');
      p.vy=damp(p.vy,esp?10.2:7.2,esp?7.5:6,dt);
      p.glide=true;p.airT=1;
      p.upwind=1;
      if(this.puff<.14){
        g.sfx('airCatch');
        g.input.rumble(.15,83);
        this.hum=.6;
        this.crowned=false;
        this.spent+=g.opts.still?2:6;
        this.kick=1;
      }
      // El borde superior se reconoce también desde dentro de la columna.
      if(!this.crowned && p.y>this.y+this.h-.72){
        this.crowned=true;
        g.sfx('airBreak');
        const count=g.opts.still?3:9;
        for(let i=0;i<count;i++){
          const a=TAU*i/count;
          g.fx.add(i%3?'tuft':'leaf',{x:p.x+.57*sin(a),y:p.y+.8,z:p.z+.57*cos(a),
            vx:sin(a)*2.8,vz:cos(a)*2.8,vy:1+i%3,grav:4,life:.86,
            spin:i%3?1.6:4,rot:-sin(a),size:.122,r:1,g:.93,b:.57});
        }
      }
      this.hum-=dt;
      if(!this.crowned&&this.hum<=0){g.sfx('airRise');this.hum=1.06;}
      this.puff=1;
    }else this.puff=Math.max(0,this.puff-2.45*dt);
    this.kick=Math.max(0,(this.kick||0)-dt*2);
    this.open=damp(this.open,this.off?0:1,6.6,dt);
    this.breath+=dt*(this.machine?4.8:3.37)*(1+.37*this.puff);
    this.turn+=dt*this.open*(4.4+3.1*this.puff);
    if(this.off||d>37)return;
    const quiet=g.opts.still;
    this.spent+=dt*(quiet?4:11+this.puff*7)*(1-.77*smooth(14,32,d));
    while(this.spent>=1){
      this.spent--;
      const i=this.seed++,a=i*2.39996,seed=i%4===0,leaf=i%7===1;
      const h0=this.machine?.63:.8;
      const speed=(3.86+sin(i*3.4)*.79+this.puff*2.4)*(quiet?.78:1);
      const col=leaf?[1,.68,.19]:seed?[1,.95,.74]:this.hue;
      g.fx.add(leaf?'leaf':seed?'tuft':'mote',{
        x:this.x,y:this.y+h0,z:this.z,life:(this.h-h0)/speed,
        size:leaf?.109:seed?.141:.052+(i%3)*.016,spin:leaf?4:0,rot:a,
        r:col[0],g:col[1],b:col[2],a:.95,fadeIn:.05,hold:.78,
        flow:this,phase:a,radius:.44+.36*(.5+.5*cos(i*2.1)),base:h0
      });
    }
  }
  draw(g){
    const {x,y,z,r,open,hue}=this,dist=Math.hypot(x-g.cam.eyeS[0],z-g.cam.eyeS[2]);
    if(dist>57)return;
    const kick=sin(PI*(this.kick||0)),wave=sin(this.breath),puff=this.puff;
    const underfoot=g.player.hidden?0:smooth(1.06,.22,Math.hypot(x-g.player.x,z-g.player.z))*smooth(1.17,.23,g.player.y-y);
    const squash=1-.79*underfoot;
    const glow=open*(.55+.1*wave+.18*puff)*(1-.66*underfoot);
    const base=M4.trs(x,y-.04,z,0,0,0,1,squash,1);
    const piece=(name,build,local,light=1)=>g.r.draw(model(g,name,build),g.mats.plainLit,M4.mul(base,local),{tint:[light,light,light,1]});
    let height;
    if(this.machine){
      const size=.16+open*(.72+.24*wave-.22*kick);
      piece('base',machineBase,M4.ident());
      piece('pleats',pleats,M4.trs(0,.15,0,0,0,0,1,size,1));
      height=.15+size*.52;
      piece('lip',valve,M4.trs(0,height,0));
      piece('blades',vanes,M4.trs(0,height,0,this.turn),.45+.73*open);
      height+=.28;
    }else{
      const size=.57+open*(.47+.075*wave-.22*kick+.04*puff);
      piece('rosette',rosette,M4.ident());
      piece('cup',cup,M4.trs(0,.055,0,0,0,0,1-.056*wave*open,size,1-.056*wave*open),.4+.68*open);
      height=.055+size*.8;
      for(let j=0;j<7;j++){
        const a=j*TAU/7+this.x;
        const bend=-.86+open*(1.15+.09*sin(this.breath+j*.84)+.18*puff+.28*kick);
        piece('bract',bract,M4.trs(.382*sin(a),.106,.382*cos(a),a,bend,.08*sin(a*4)),.48+.65*open);
      }
    }
    g.shadow(x,z,this.machine?1.57:1.28);
    if(open<.01)return;
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,y+height*squash+.018,z,0,0,0,.69+kick*.16),{tint:[...hue,.56*glow]});
    g.r.draw(g.G.quadXZ,g.mats.glowAdd,M4.trs(x,y+.094,z,0,0,0,r),{tint:[...hue,.29*glow]});
    if(dist<40)g.fx.currents.spiral(this,g,dist,height*squash);
  }
}

export class Bellows extends Updraft{
  constructor(s,g,h=10){
    super(s,g,h,!g.save.flags['fan_'+g.world.def.id]);
    this.machine=true;this.r=2.7;
  }
  update(g,dt){
    const pl=g.ents.find(e=>e.down!==undefined&&e.held!==undefined);
    const key='fan_'+g.world.def.id;
    if(pl?.held)g.save.flags[key]=1;
    const off=!(g.save.flags[key]||pl?.on);
    if(!off&&this.off)g.sfx('bellows');
    this.off=off;
    super.update(g,dt);
  }
}

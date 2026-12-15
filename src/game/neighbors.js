import { diction, expression, deform } from './speech.js';
import { glass } from './items.js';
// Títeres del bosque. Las partes fijas se hornean una vez. Cada gesto mueve
// sus propias articulaciones. Se usa el mismo reparto en escena y en el libro.
import { M4, TAU, clamp, smooth, lerp } from '../engine/math.js';
import { carve, inlay } from './carving.js';
import { MB } from '../engine/mesh.js';
import { sph, tube } from './models.js';
import { hex } from '../engine/tex.js';

const {sin,cos,PI,abs,pow}=Math;
const both=[-1,1],ink=0x291933,deep=0x17112a,cream=0xffebc3,milk=0xfff9db,gold=0xffb345,coral=0xf16a4e;
const T=M4.trs,at=(m,...v)=>M4.mul(m,T(...v));
function dye(c){
  const rgb=hex(c);
  return (x,y,z,t,a,nx,ny,nz)=>{
    const l=.82+.17*ny+.09*nz-.07*nx+.033*cos(a*7+t*11);
    return [rgb[0]*(l+.042),rgb[1]*l,rgb[2]*(l+.04),1];
  };
}
class Part extends MB {
  cut(form,...p){carve(this,form,...p);return this;}
  inset(...p){inlay(this,...p);return this;}
  oval(c,x,y,z,w,h,d,yaw=0,pitch=0,roll=0){
    const small=Math.max(w,h,d)<.15;
    const b=new MB().lathe(sph(1,1,small?5:10),small?9:18,{color:dye(c)});
    this.add(b,T(x,y,z,yaw,pitch,roll,w,h,d));return this;
  }
  cord(c,r,P){
    const rgb=hex(c);
    tube(this,P,r,7,{color:(t,nx,ny)=>rgb.map(k=>k*(.89+.14*ny)).concat(1)});return this;
  }
  loop(c,r,x,y,z,w,h,axis='z',start=0,end=TAU){
    return this.cord(c,r,Array.from({length:29},(_,i)=>{
      const t=lerp(start,end,i/28),a=w*cos(t),b=h*sin(t);
      return axis==='z'?[x+a,y+b,z]:axis==='x'?[x,y+b,z+a]:[x+a,y,z+b];
    }));
  }
  flower(x,y,z,k,col=milk,ry=0,rx=0){
    const b=new Part();
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      b.oval(col,.078*sin(a),.078*cos(a),0,.044,.08,.022,0,0,-a);
    }
    b.oval(0xb34725,0,0,.026,.067,.067,.026).oval(gold,0,.007,.049,.051,.05,.024);
    this.add(b,T(x,y,z,ry,rx,0,k));return this;
  }
  profile(c,pts,n=20){this.lathe(pts,n,{color:dye(c)});return this;}
}
function resource(g,key,build){
  const kits=g.G.neighbors||(g.G.neighbors={});
  if(!kits[key]){
    const b=new Part();build(b);kits[key]=b.build(g.r);
  }
  return kits[key];
}
function puppet(g,id,emit,study=false){
  const part=(key,M,build,mat='painted')=>emit(resource(g,id+'/'+key,build),g.mats[mat],M);
  part.smile=(head,a)=>emit(expression(g,id,study,a),g.mats.ink,head);
  part.croak=(head,a)=>emit(deform(g,id,study,toadFace,a.mouth,({p},rest)=>{
    // La mandíbula gira desde las comisuras. La frente y la caña no se despegan.
    for(let i=0;i<rest.length;i+=3){
      const x=rest[i],z=rest[i+2],y=rest[i+1]-.091*(x/.768)**2;
      const chin=smooth(-.06,-.095,y)*smooth(-.31,-.17,y)*smooth(.21,.62,z);
      const k=a.mouth*chin*(1-smooth(.11,.666,Math.abs(x)));
      p[i+1]=rest[i+1]-.099*k;
      p[i+2]=z-.021*k;
    }
  }),g.mats.painted,head);
  return part;
}
function blinkAt(t){
  const p=t%4.17;return Math.max(0,1-abs(p-2.67)*12,1-abs(p-2.91)*20);
}
const replies={snail:'nod',shroom:'hop',ovillo:'laugh',toad:'puff',vilano:'twirl'};
function acting(g,e,t){
  const hearing=e.listening&&!e.emote;
  const type=e.type;
  // Cada vecino interrumpe un oficio distinto cuando se acerca la bellota.
  const away=1-clamp((e.greeting||0)*2+(e.talkT||0)+(e.emote||hearing?1:0),0,1);
  const phase=(t+37)%8.4;
  const work=away*smooth(.5,1.3,phase)*(1-smooth(4.5,5.25,phase));
  const delay={toad:.21,snail:.58,ovillo:.74,vilano:1.32,shroom:1.09}[type]||1;
  t*=delay;
  const m=hearing?replies[e.type]:e.emote,u=hearing?e.listening:e.emoteT||0,talk=e.talkT||0;
  const beat=k=>sin(Math.min(PI,u*k))*Math.exp(-u*.54);
  const nod=m==='nod'?sin(u*12)*.15*Math.exp(-u*2):0;
  const laughing=m==='laugh'?1-smooth(.56,1.14,u):0;
  const laugh=abs(sin(u*11))*.079*laughing;
  const shy=m==='sad'?smooth(0,.27,u):0;
  const bounce=(m==='hop'?abs(sin(u*8))*.312*Math.exp(-u*1.52):0)+laugh;
  const lean=(m==='lean'?.21*smooth(0,.37,u):0)+nod-.064*(m==='up')+.133*shy+.046*talk*sin(t*12);
  const shake=m==='no'?sin(u*14)*.37*Math.exp(-u*1.8):.046*sin(t*1.35);
  const dl=g.ui?.dialog;
  const reading=dl&&dl.who===e;
  const line=reading?dl.text:'', age=reading?dl.t:0;
  const beatAt=(a,b)=>sin(PI*smooth(a,b,age));
  const worry=reading&&/hambre|perd[oó]n|triste|llor|miedo|culpa|vac[íi]a/i.test(line)?smooth(.12,.87,age):0;
  const ask=reading&&/[¿?]/.test(line)?beatAt(.2,1.34):0;
  const accent=reading&&/[¡!]/.test(line)?beatAt(.04,.62):0;
  const gaze=m==='point'?.21:.069*sin(t*1.47)+.14*ask-.19*worry;
  const {open,round,wide}=diction(dl,e);
  const glance=reading?-.094-.147*worry+.089*ask:.087*sin(t*1.71);
  const blink=Math.max(blinkAt(t),.93*laughing);
  const tilt=(m==='tilt'?.31:0)+.044*sin(t*2.39)+.109*shy;
  const call=hearing?.5+.47*sin(u*8):e.greeting||0;
  const mouth=clamp(open+laugh*3,0,1);
  return {m,u,t,talk,laugh,shy:Math.max(shy,worry),work,type,phase,glance,ask,worry,accent,
    bounce:.047*accent+bounce*(type==='ovillo'?.31:type==='toad'?.09:1),
    lean:lean+.157*worry-.117*ask-.076*accent+(type==='ovillo'?.18+.24*work:type==='shroom'?.14*work:0),
    shake:shake+(type==='shroom'?.38*work:type==='snail'?-.23*work:0),
    gaze:gaze+.219*work,blink:Math.max(blink,type==='ovillo'?.5*work:0),
    tilt:tilt-.143*ask+.052*accent,call,mouth,round,wide,beat,breath:sin(t*2.54),point:m==='point'?smooth(0,.23,u):0};
}
function eyes(D,H,a,x,y,z,w,h,iris,style='round'){
  for(const s of both){
    if(a.type==='toad'){
      // Pupila transversal del sapo. El párpado superior descansa sobre el iris.
      const E=at(H,x*s,y,z,s*.37,0,.097*s,w,h*(1-.95*a.blink),w);
      D('glassEye',E,b=>b.inset(ink,0,0,.12,1.15,.84,.18,.12)
        .inset(0xfbbc41,0,-.02,.315,1.028,.642,.126,.14)
        .inset(ink,0,.006,.47,.763,.196,.052,.11)
        .inset(cream,-.47,.138,.55,.084,.093,.017));
      D('eyelid',at(E,0,.596+.09*a.accent,0),b=>b.cut('scute',0x648f27,0,0,.21,1.16,.55,.207,0,.28)
        .cord(0x243923,.084,[[-1,.09,.38],[0,-.24,.49],[1,.09,.38]]));continue;
    }
    const slope=style==='stern'?.091:style==='soft'?-.109:style==='elder'?-.047:0;
    const E=at(H,x*s,y,z,s*.357,0,s*(slope-.13*a.shy));
    const k=(1-.965*a.blink)*(a.type==='ovillo'?.75:a.type==='vilano'?1.06:1), corner=style==='soft'?.19:style==='stern'?.36:.267;
    D('sclera',at(E,0,0,0,0,0,0,w*1.029,h*k*.89,w),b=>b
      .inset(ink,0,0,.146,1.08,.931,.148,corner)
      .inset(milk,0,-.045,.286,.944,.744,.102,corner));
    D('iris',at(E,w*(a.gaze-.103*s),h*k*(-.037-a.shy*.149+(a.glance||0)+.036*s*sin(a.t*2.7)),w*.436,0,0,0,w*.592,h*.625*k,w),b=>{
      b.inset(iris,0,0,0,1,.987,.049).inset(deep,0,.068,.064,.743,.827,.038);
      if(style!=='elder')b.inset(milk,-.277,.336,.117,.16,.171,.029);
    });
    const angle=s*(style==='stern'?.19:style==='soft'?-.15:-.04)-a.shy*s*.33;
    D('brow'+s,at(E,0,(1.019+.086*(a.accent||0)-.41*a.blink)*h,.012,0,0,angle,w,h*.88,w),
      b=>b.cord(style==='elder'?cream:ink,t=>.06+(style==='elder'?.235:.091)*sin(t*PI),[[-.77,-.009,0],[-.37,.175,.1],[.14,.214,.12],[.59,.138,.07],[.83,.01,0]]));
    if(a.blink>.79&&a.type!=='ovillo')D('happy',at(E,0,0,w*.91,0,0,0,w,h,w),b=>b.loop(ink,.104,0,0,0,.768,.36,'z',.15,PI-.15));
  }
}
// Dos trazos de pigmento bajo cada ojo.
function cheeks(b,x,y,z,k){
  for(const s of both)for(let i=0;i<2;i++){
    b.cut('tile',i?0xe67041:0xcb4a28,s*(x+i*.031*k),y-.003*i,z+k*(.013-.019*i),
      .011*k,(.031-.007*i)*k,.007*k,s*.59,0,-s*.55);
  }
}
// Doña Calma. Concha de castaño y jardín en miniatura. Los dos
// tentáculos se giran por separado y la cabeza tarda en seguirlos.
function snail(D,B,a){
  const {t,lean,shake,point,breath}=a;
  D('foot',B,b=>{
    const foot=new MB().lathe([[.005,-1.15],[.152,-.884],[.347,-.41],[.438,.214],
      [.407,.691],[.329,.937],[.008,1.034]],24,{
      color:(x,y,z,t,a)=>dye(z>.1?0xad512d:z>-.026?0xffdb82:0xf09739)(x,y,z,t,a,x,-z,y),
      warp:(x,y,z)=>[x,y,Math.min(.18,z*.62)-.042*Math.sin(16*y)*Math.abs(x)]
    });
    b.add(foot,T(0,.201,0,0,PI/2));
    b.oval(0xffbf60,0,.448,.541,.338,.417,.33,0,.16);
  });
  const tend=a.work*smooth(1.2,2.2,a.phase)*(1-smooth(3.9,4.5,a.phase));
  const shell=at(B,0,.811+.024*breath,-.274,0,-.046*breath,.057*sin(t*1.09)-.22*tend);
  D('house',shell,b=>{
    b.oval(0x652532,0,0,0,.568,.645,.664);
    b.add(new MB().lathe([[.46,-.321],[.62,-.272],[.667,-.078],[.668,.097],[.619,.276],[.46,.325]],32,{
      color:(x,y,z,t,a)=>dye(Math.abs(y)>.268?0xffa643:cos(8*a+.61*y)>.48?0xc95827:0x9a341e)(x,y,z,t,a,0,z,x)
    }),T(0,0,0,0,0,PI/2));
    for(const s of both){
      const path=[],rim=[];
      for(let j=0;j<=81;j++){
        const u=j/81,a=1+u*TAU*1.939,r=.032+u*.553;
        const x=s*(.555*Math.sqrt(1-r*r/.436)+.007);
        path.push([x,r*sin(a),r*cos(a)]);rim.push([x+s*.021,(r+.033)*sin(a),(r+.033)*cos(a)]);
      }
      b.cord(0xe27430,v=>.049+.033*v,path).cord(0xffcb65,.018,rim);
      b.loop(0xfaac43,.018,s*.239,0,0,.606,.589,'x');
      b.oval(gold,s*.563,0,0,.051,.079,.077);
    }
    for(let i=0;i<16;i++){
      const a=i*2.4,x=.32*cos(a),z=.276*sin(a);
      b.cut('leaf',i%2?0x84a435:0x397142,x,.566,z,.096,.233,.033,1.6-a,1.279);
    }
    b.flower(-.21,.604,.19,.68,0xffac76,-.38,-.88);
  });
  D('daisy',at(shell,.15,.691,.084,0,.123*sin(t*3),-.22*tend+.075*sin(t*2.4)),b=>b.flower(0,0,0,.96,milk,.4,-.79));
  const H=at(B,0,.69+.019*breath+a.bounce,.68,shake+.32*tend,lean*.71-.32*tend-.125*a.talk,a.tilt+.14*tend);
  D('face',H,b=>{
    b.cut('jaw',0xffca69,0,-.006,0,.347,.317,.377);
    b.cord(0xb06634,.009,[[-.18,-.088,.311],[-.125,-.108,.343],[-.091,-.117,.337]]);
    for(const side of both){
      b.cord(0x883b20,u=>.004+.007*sin(u*PI),[[side*.069,.17,.301],[side*.115,.195,.276],[side*.166,.196,.24]]);
    }
    b.cut('gem',0xd25f2b,0,.036,.367,.042,.026,.014);
    b.cut('cuff',0x2a9590,0,-.191,-.014,.389,.093,.37,0,0,-.058);
    b.loop(0xffd685,.018,0,-.163,0,.378,.359,'y');
    b.cut('tile',0x12626c,.141,-.265,.33,.111,.169,.037,.24,0,.201);
    b.flower(.143,-.235,.386,.589);
  });
  D.smile(H,a);
  for(const s of both){
    const tip=at(H,.171*s,.172,.07,0,.116+lean+.138*a.shy-(s===1?1.46*tend:0)+.09*sin(2*t+s),-s*(.23+.107*sin(t*2+s))-(s===1?.59*point+.57*a.work:-.14*a.work),1,.924+.043*sin(t*2+s)+.12*a.call-.24*a.shy+.113*(a.ask||0)+.21*tend,1);
    D('horn',tip,b=>b.cord(0xffba53,u=>.049+.02*abs(u-.48),[[0,0,0],[0,.164,0],[0,.344,.033],[0,.485,.057]])
      .cut('wedge',0xffbd59,0,.454,.057,.152,.147,.137));
    const E=at(tip,0,.46,.145,0,-.17,s*.159);
    // Cada antena lleva su pupila y una montura de cobre.
    D('rim',E,b=>b.loop(0x803229,.013,0,0,.047,.154,.132).loop(gold,.007,0,.005,.066,.148,.127));
    D('watch',at(E,0,0,.018,0,0,0,1,1-.94*a.blink,1),b=>b
      .inset(ink,0,0,.031,.138,.108,.022,.23).inset(milk,0,-.004,.054,.126,.086,.016,.23));
    const look=.014*sin(3.4*t+s*.62)+.059*a.gaze;
    D('pupil',at(E,look,.036*(a.glance||0)-.022*a.shy,.018,0,0,0,1,1-.94*a.blink,1),b=>b
      .inset(0x204653,-.012,0,.076,.062,.072,.014).inset(deep,-.012,0,.097,.05,.06,.012)
      .inset(milk,-.019,.022,.118,.016,.018,.006));
    D('lash',at(E,.086*s,.124,.011,0,0,-s*.5),b=>b.cord(0x672e24,.011,[[0,0,0],[0,.071,.016]]));
  }
}
// Níscalo lleva la caja del puesto en el delantal y ofrece una gota al pasar.
function shroom(D,B,a){
  const {t,talk,shy,breath}=a;
  const hop=a.bounce+.138*a.call;
  const M=at(B,0,hop,0,a.shake,a.lean*.38,a.tilt*.6,1,1+.029*breath,1);
  D('apron',M,b=>{
    for(const s of both)b.cut('boot',0x47212d,.173*s,.097,.088,.156,.098,.227,s*.204);
    b.cut('bell',0xffcf80,0,.48,0,.387,.347,.343).cut('bell',0x06757a,0,.381,0,.438,.218,.38);
    b.loop(0xffc246,.031,0,.493,0,.379,.337,'y').loop(0x153843,.026,0,.211,0,.43,.374,'y');
    for(let i=-5;i<=5;i++)b.oval(0xffe6a3,.396*sin(i*.228),.349,.354*cos(i*.228),.016,.031,.014,0,0,-.58);
    b.cut('cuff',0x733125,0,.364,.338,.193,.137,.047).cut('tile',0xb65824,0,.409,.384,.199,.087,.021).cut('gem',gold,0,.374,.411,.029,.041,.013);
    b.cut('cuff',0xac2624,0,.595,.013,.406,.084,.368,0,0,-.114);
    b.cut('tile',0xe2361b,-.327,.491,.159,.103,.221,.039,-.68,0,-.456);
  });
  const H=at(M,0,.828+.014*breath,.014,0,a.lean*.65,a.tilt*.63);
  D('face',H,b=>{
    b.cut('jaw',0xffdd94,0,.011,0,.391,.326,.355);
    cheeks(b,.263,-.035,.263,.93);b.cut('wedge',0xe87829,0,.015,.348,.046,.054,.034,0,-.33);
  });
  eyes(D,H,a,.154,.034,.316,.086,.107,0x8c3917,'round');
  D.smile(H,a);
  const hat=at(H,0,.164,.014,0,-.104+.054*breath+.21*a.bounce,-.13+.021*cos(t*4));
  D('cap',hat,b=>{
    b.profile(0xfbb353,[[.001,.025],[.241,-.012],[.52,-.003],[.733,.077],[.73,.102],[.001,.115]]);
    for(let i=0;i<26;i++){
      const a=i*TAU/26;
      b.cord(0x934020,.012,[[.37*sin(a),0,.37*cos(a)],[.555*sin(a),.009,.555*cos(a)],[.712*sin(a),.069,.712*cos(a)]]);
    }
    b.profile(0xe53c1c,[[.001,.056],[.72,.053],[.775,.105],[.746,.158],[.578,.339],[.32,.481],[.128,.515],[.001,.527]],27);
    b.loop(0xff8e27,.022,0,.098,0,.76,.76,'y');
    for(let i=0;i<18;i++){
      const a=i*2.397,q=i%3,r=[.675,.505,.295][q],y=[.234,.384,.48][q],s=.044+.032*(.5+.5*cos(i*27));
      b.oval(i%5?0xffefb5:0xff9d42,r*sin(a),y,r*cos(a),s,.011,s*1.31,a,[.87,.57,.37][q]);
    }
    b.cut('leaf',0x318943,.409,.354,.406,.078,.237,.024,.2,.11,-.72).flower(.46,.309,.467,.81,milk,.76,-.51);
  });
  for(const s of both){
    const wave=s===1?a.call+.43*talk+.8*a.point+1.79*a.work:.18*talk;
    // Níscalo mira la luz a través de la gota y la deja caer en la palma.
    const arm=at(M,s*.348,.554,0,.12*s,0,-s*(.49-.66*wave));
    D('hand'+s,arm,b=>b.cord(0xffce81,.058,[[0,0,0],[s*.158,-.03,.102],[s*.232,.07,.243]])
      .cut('boot',0xffdd88,s*.231,.089,.256,.087,.086,.117,s*.31,-.23,-s*.37)
      .cut('wedge',0xe68c36,s*.173,.129,.288,.042,.063,.042,0,.46,s*.12));
    if(s===1)D('dew',at(arm,.243,.294+.022*breath+a.work*.154*abs(sin(t*4.38)),.266,.314*sin(t*2.7),0,0,.636),b=>b.add(glass(false)));
  }
}
// Don Sapo. Rodillas plantadas en la orilla, voz en el buche y una
// pamela de nenúfar que cabecea con el último soplido.
function toadFace(){
  return new MB().lathe([[.003,-.301],[.618,-.244],[.852,-.156],[.922,-.096],
    [.936,-.092],[.947,-.087],[.948,-.079],[.948,-.068],[.953,-.05],
    [1,.036],[.955,.118],[.736,.245],[.4,.327],[.01,.36]],40,{
    color:(x,y,z,t,a,nx,ny,nz)=>{
      const tongue=y===-.087&&z>.89;
      const col=y<-.094?0xffbe47:tongue?0xe5614e:y<-.05?0x401527:y<.09?0x799338:0x47724a;
      return dye(col)(x,y,z,t,a,nx,ny,nz);
    },
    warp:(x,y,z)=>[x*.768,y+.091*x*x,z*.651+.041]
  });
}
function toad(D,B,a){
  const {t,lean,shake,breath,talk}=a;
  const puff=(a.m==='puff'?a.beat(3.21):0)+.36*a.mouth+.87*a.work*pow(Math.max(0,sin(a.phase*2.94-4.81)),6);
  const M=at(B,0,a.bounce,0,shake*.44,lean*.47,a.tilt*.39);
  D('knees',M,b=>{
    for(const s of both){
      b.cut('jaw',0x267451,.567*s,.293,-.135,.418,.291,.557,0,-.24,s*.12);
      b.cut('tile',0x81b636,.736*s,.427,.121,.241,.291,.147,s*.626,-.29,-s*.495);
      b.cut('boot',0x2a7254,.627*s,.107,.166,.328,.109,.424);
      b.cut('wedge',0x418c3c,.384*s,.329,.453,.124,.363,.149,0,-.42,-.19*s);
      for(let j=0;j<3;j++){
        const x=s*(.307+j*.124);
        b.cut('tile',j===1?0xffcc48:0xbecb36,x,.083,.645+.046*(j%2),.093,.204,.057,.317*s*(j-1),-1.446);
        b.cut('gem',0x276353,s*(.785+.061*j),.566-.062*j,.221,.037,.069,.021,.699*s,0,.4*s);
      }
    }
    b.cut('bell',0x438e4a,0,.461,-.129,.703,.409,.658);
  });
  const G=at(M,0,.38+.041*breath,.477,0,0,0,.407+.128*puff,.279+.214*puff,.247+.224*puff);
  D('throat',G,b=>{
    b.cut('jaw',0xffdc79,0,0,0,1.159,1.12,1);
    for(let i=0;i<3;i++){
      const r=1-.053*i;
      b.cord(0xdc893d,.021,Array.from({length:13},(_,j)=>{
        const u=(j-6)*.164;
        return [r*1.16*sin(u),-.217-.16*i+.094*u*u,r*cos(u)+.016];
      }));
    }
  });
  const H=at(M,0,.898+.054*breath+.161*puff,.122,shake,lean*.52-.142*talk,a.tilt);
  D.croak(H,a);
  D('cheeks',H,b=>{
    for(const s of both){
      b.cut('wedge',0x6a9c39,s*.366,.292,.219,.264,.272,.314,0,.087,-s*.149);
      b.cut('gem',0x60412b,s*.119,.112,.665,.026,.031,.014,0,0,-s*.286);
      b.cord(0x2a492e,.015,[[s*.39,.085,.588],[s*.55,.104,.467],[s*.71,.136,.21]]);
      for(let j=0;j<7;j++){
        const d=.083*(j%3);b.cut('gem',j%3?0x345d32:0xc2b044,s*(.432+.042*j),.18+d-.011*j,.485-.045*j,.035,.038,.033);
      }
      for(let j=0;j<3;j++)b.cut('gem',0x287a4c,s*(.693+.017*sin(j)),.136-.029*j,.328-j*.156,.059,.089,.018,s*1.4,0,-s*.441);
    }
  });
  eyes(D,H,a,.367,.319,.498,.187,.134,0xb06227,'stern');
  const hat=at(H,-.193,.556,-.02,.16,-.149,.27-.18*puff);
  D('hat',hat,b=>{
    const pad=new Part();
    pad.lathe([[.005,.074],[.48,.064],[.573,.089],[.582,.128],[.253,.148],[.001,.145]],28,{
      arc:TAU-.398,phase:.421,color:(x,y,z,t,a)=>dye(y>.108?0x279950:0x0b5544)(x,y,z,t,a,0,1,0),
      warp:(x,y,z,t,a)=>[x,y+.064*sin(3*a)*Math.hypot(x,z),z]
    });
    b.add(pad);
    for(let i=0;i<12;i++){
      const q=.43+i*.532;
      b.cord(0x9aca47,.007,[[0,.155,0],[.27*cos(q),.153+.014*sin(3*q),.27*sin(q)],[.558*cos(q),.134+.034*sin(3*q),.553*sin(q)]]);
    }
    b.cut('bell',0x105342,-.026,.191,-.027,.276,.102,.251);
    b.loop(0xffb936,.029,0,.183,0,.257,.231,'y');
    b.flower(-.204,.219,.187,1.17,0xff85a4,-.54,-.54);
  });
  // Un lado del bigote vegetal es más largo, como una brizna de junco.
  D('reed',at(H,.445,-.022,.546,.46,.085,.066+talk*.13*sin(t*11)),b=>b
    .cord(0xb99335,.013,[[0,0,0],[.13,.089,.111],[.271,.237,.153],[.348,.342,.159]])
    .oval(0x84311d,.351,.334,.172,.037,.113,.039,0,0,-.591));
}
// Tío Ovillo. Las placas siguen una circunferencia al enrollarse. La
// boina y el mostacho desaparecen dentro de la coraza antes de girar.
function ovillo(D,B,a){
  const {t,u,m,breath,lean,talk}=a;
  const w=m==='curl'?clamp(u/1.94,0,1):0;
  const curl=smooth(0,.15,w)*(1-smooth(.79,.99,w)),spin=TAU*smooth(.144,.81,w);
  const M=at(B,0,.636+a.bounce+.19*curl,0,0,spin+lean*.57,.026*breath);
  for(let i=-3;i<=3;i++){
    const f=i/3,k=f*2.771,y=lerp(.006+.058*cos(2.1*f),.489*cos(k),curl);
    const R=at(M,0,y,lerp(f*.735,.489*sin(k),curl),0,k*curl,0,1-.207*abs(f)*(1-curl),1,.992);
    D('armor'+(i%2===0?0:1),R,b=>{
      // Grebas de chapa doblada que encajan al hacerse un ovillo.
      b.add(new MB().lathe([[.005,-.197],[.89,-.177],[1,-.101],[1,.075],[.982,.116],[.957,.147],[.881,.173],[.001,.211]],16,{
        warp:(x,u,v)=>[x*.609,u-.091*Math.abs(x),v*.509],
        color:(x,u,v,t,q)=>dye(u>.06&&u<.12?0x9ec6c6:u<-.095?0x1c2041:i%2?0x425478:0x505886)(x,u,v,t,q,x,-v,u)
      }),T(0,.039,0,0,PI/2));
      for(const side of both)b.cut('gem',0xe89044,.606*side,.087,.013,.046,.069,.023,side*1.57,0,-side*.27);
    });
  }
  if(curl>.956)return;
  const S=at(M,0,0,0,0,0,0,1-curl);
  D('boots',S,b=>{
    for(const s of both)for(let k=0;k<4;k++){
      const z=-.556+.325*k;
      b.cord(ink,.057,[[s*.34,-.146,z],[s*.523,-.28,z],[s*.565,-.54,z-.06]]);
      b.cut('boot',0x54232e,s*.565,-.561,z,.091,.083,.167,s*.247);
    }
    b.oval(0x8f2624,0,.037,.645,.511,.373,.342);
    b.cut('tile',0xea4c29,-.39,.026,.825,.148,.221,.044,-.19,0,-.38);
    b.oval(gold,-.434,.098,.895,.046,.048,.038);
  });
  // Levanta la barbilla al tomar la palabra. El mostacho se abre desde
  // la raíz y deja ver los labios incluso en el plano por encima del hombro.
  const chin=.31*talk+a.laugh;
  const H=at(S,0,.225+.015*breath,.842,a.shake,lean-.083-chin,a.tilt);
  D('head',H,b=>{
    b.cut('jaw',0x2d344e,0,.02,0,.531,.474,.451)
      .cut('wedge',0x7687a5,0,.024,.133,.454,.453,.397);
    for(const s of both){
      for(let j=0;j<3;j++)b.cut('barb',j%2?0xc2ab91:0xffe6bc,s*(.305+j*.041),-.119+j*.058,.306-j*.026,.066,.192,.068,.36*s,2.77,-.44*s);
      b.cord(0x383052,.011,[[s*.103,-.021,.514],[s*.229,-.031,.476],[s*.311,.018,.411]]);
    }
    b.cut('wedge',0xdf683e,0,-.023,.537,.108,.129,.084,0,-.22);
    b.cut('tile',0xffc278,-.029,.024,.592,.023,.012,.008);
    for(const s of both)b.cord(ink,.021,[[s*.29,.267,0],[s*.481,.374,.087],[s*.54,.532,.209]])
      .oval(0xf7973f,s*.545,.539,.211,.041,.045,.055);
  });
  eyes(D,H,a,.198,.078,.45,.116,.099,0x275877,'elder');
  for(const s of both){
    D('moustache'+s,at(H,s*(.011+.028*talk),-.093+.023*a.mouth,.513,s*.21,.19,s*(.071+.149*a.mouth+.088*talk+.052*breath)),b=>{
      b.cord(cream,k=>.016+.087*pow(sin(k*PI),.64),[[0,0,0],[s*.11,-.036,.049],[s*.217,-.073,.089],
        [s*.334,-.057,.115],[s*.417,.008,.127],[s*.453,.119,.115]]);
      b.cut('crest',milk,.155*s,-.029,.111,.073,.179,.024,.12,.038,-1.377*s);
      b.cut('leaf',0xffdb9c,.259*s,-.117,.102,.042,.216,.018,.12,.099,-1.701*s);
    });
  }
  D.smile(H,a);
  D('beret',at(H,.019,.311,-.017,-.08,-.125,-.269+.019*breath-.143*a.call),b=>{
    b.profile(0x2f1426,[[.001,.01],[.402,-.046],[.429,.043],[.394,.087],[.001,.098]]);
    b.lathe([[.01,.058],[.411,.038],[.54,.086],[.553,.142],[.497,.193],[.235,.259],[.001,.26]],18,{
      color:(x,y,z,t,a,nx,ny,nz)=>dye(y>.141?0xc83a32:0x8c1f37)(x,y,z,t,a,nx,ny,nz),
      warp:(x,y,z)=>[x+.647*y,y-.062*x,.897*z-.05]
    });
    b.oval(0x612136,.159,.285,-.058,.054,.078,.052,0,.07,-.406);
    b.loop(gold,.016,0,.011,0,.417,.425,'y');
    b.oval(0xffc442,-.254,.125,.391,.061,.066,.028,-.52);
  });
}
// Vilano flota colgado de su vilano, con la bufanda y los pies a sotavento.
function vilano(D,B,a){
  const {t,m,u,breath}=a;
  const twirl=m==='twirl'?smooth(0,1.51,u):0,rise=m==='rise'?.433*a.beat(1.84):.43*sin(twirl*PI);
  const gust=pow(Math.max(0,sin(t*.83)),7)+.62*a.work;
  const float=1.169+.072*sin(t*1.72)+rise+a.bounce+.19*gust;
  const M=at(B,.14*sin(.91*t)+.43*gust,float,.061*cos(1.41*t),a.shake+TAU*twirl,a.lean-.079,a.tilt+.07*cos(1.69*t)-.35*gust);
  D('seed',M,b=>{
    b.profile(0x993c25,[[.001,-.464],[.079,-.381],[.191,-.208],[.253,-.03],[.15,.106],[.001,.16]],14);
    for(let i=0;i<12;i++){
      const n=i*TAU/12;
      b.cord(0xf2a645,.012,[[0,-.452,0],[.201*sin(n),-.207,.201*cos(n)],[.244*sin(n),-.056,.244*cos(n)]]);
    }
    b.cut('wedge',0xffc269,0,.168,.026,.337,.329,.328);
    for(let k=0;k<4;k++)for(const s of both)b.cord(0xfbf0c4,.006,[[.068*s,.155,.33],[s*(.244+k*.061),.149-k*.042,.351],[s*(.36+k*.062),.232-k*.061,.261]]);
    b.cut('cuff',0x148797,0,-.067,.012,.322,.078,.317);
    b.loop(0x69f2de,.018,0,-.084,.014,.316,.311,'y');
    b.flower(-.142,-.076,.276,.607);
    for(const s of both){
      for(let j=0;j<3;j++)
        b.cut('crest',j%2?cream:milk,s*(.168+.064*j),.407-j*.081,-.046,.102,.211-j*.009,.091,-s*.25,-.481,-s*(.446+j*.421));
    }
    b.cut('leaf',milk,-.076,.453,.142,.159,.178,.059,.03,-.31,-.85);
  });
  eyes(D,M,a,.131,.201,.306,.077,.098,0x167776,'soft');
  D.smile(M,a);
  for(const s of both){
    D('arm'+s,at(M,s*.218,-.122,.027,0,0,s*(.291+.341*breath+.3*a.call)),b=>b
      .cord(0x663425,.018,[[0,0,0],[s*.122,-.04,.046],[s*.205,.027,.063]])
      .oval(cream,s*.212,.042,.071,.054,.066,.053));
    D('leg'+s,at(M,.056*s,-.34,0,0,.44*sin(t*2.7+s),0),b=>b.cord(0x552533,.021,[[0,0,0],[.067*s,-.22,.034]])
      .cut('boot',0x58272c,.067*s,-.233,.073,.054,.052,.109,s*.323));
  }
  D('streamer',at(M,-.195,-.072,-.08,0,.2*sin(t*3),.12*sin(t*3)),b=>b.cord(0x26b1b8,u=>.055-.028*u,
    [[0,0,0],[-.239,.026,-.197],[-.37,-.06,-.296],[-.568,-.029,-.463]]));
  D('stem',M,b=>b.cord(0xd89531,.033,[[0,.441,0],[0,.792,0]]).oval(gold,0,.788,0,.134,.09,.134));
  D('crown',at(M,0,.79,0,.22*t,.067*sin(t*1.79),-.05*cos(t*1.24),1,.99+.064*breath,1),b=>{
    for(let i=0;i<27;i++){
      const u=i/26,az=i*2.4,r=.914*Math.sqrt(u+.018),y=.83*cos(u*1.26);
      const x=r*sin(az),z=r*cos(az);
      b.cord(0xffdf92,.012,[[0,0,0],[x*.36,y*.63,z*.36],[x,y,z]]);
      for(let j=0;j<6;j++){
        const f=j*TAU/6;
        b.cut('leaf',j%2?milk:0xfff2d1,x+.079*sin(f),y+.059,z+.079*cos(f),.027,.14,.012,f,.78);
      }
      b.cut('gem',0xffe5a1,x,y+.007,z,.032,.057,.032);
    }
  });
}
const cast={snail,shroom,toad,ovillo,vilano};
export function drawNeighbor(g,e){
  const t=g.time+e.x*.28;
  const a=acting(g,e,t);
  const D=puppet(g,e.type,(mesh,mat,M)=>g.r.draw(mesh,mat,M));
  const proportions={toad:[1.19,.91,1.06],shroom:[.936,1.09,.94],snail:[1,.981,1.13],vilano:[.846,1.09,.86],ovillo:[1.035,.959,1.05]};
  cast[e.type](D,T(e.x,e.y,e.z,e.yaw,0,0,...proportions[e.type]),a);
  g.shadow(e.x,e.z,e.type==='vilano'?.579:e.type==='shroom'?.782:1.28);
}

export function neighborStudy(g,id,put,time){
  if(!cast[id])return false;
  const [scale,dy]=({snail:[56,-.74],shroom:[56,-.735],ovillo:[53,-.757],toad:[49,-.902],vilano:[36,-1.621]})[id];
  const draw=(m,mat,M)=>put(m,mat,scale,dy,{m:M,lry:-.619+.296*sin(time*1.14),lrx:.14});
  cast[id](puppet(g,id,draw,true),M4.ident(),acting(g,{},time));
  return true;
}

// Las dos aves conservan el esqueleto de vuelo. El cuello se solapa con
// el babero y el pico inferior pivota bajo el superior al hablar.
export function birdDress(g,id,B,H,q,emit){
  const D=puppet(g,id,emit),jay=id==='jay',t=g.time;
  const crown=jay?0xd48058:0x242041,side=jay?0xf9bd85:0x145a76;
  const peek={t,blink:q.blink||0,gaze:.076*sin(t*2.7),mouth:q.beak||0,shy:0};
  D('breast',B,b=>{
    b.cut('jaw',jay?0xffcf9a:0xfeedd7,0,1.161,.292,.486,.536,.508,.0,-.17);
    for(const s of both){
      for(let j=0;j<4;j++)b.cut('tile',jay?(j%2?0xa64a2d:0x2a7196):(j%2?0x095360:0x20234c),
        s*(.382+j*.032),1.359-j*.092,.218-j*.083,.119,.292,.149,0,.736,-s*.174);
      if(jay)for(let j=0;j<5;j++){
        b.cut('tile',0xd3865c,s*(.081+.068*(j%3)),1.28-j*.069,.789-.099*abs(j-2)*.17,.029,.058,.016,0,.2,-s*.619);
      }
    }
    if(!jay){
      b.loop(gold,.018,0,1.477,.338,.454,.468,'y');
      b.cord(gold,.017,[[-.391,1.489,.641],[0,1.389,.837],[.391,1.489,.641]]);
      b.cut('gem',0xe0972a,0,1.313,.818,.112,.164,.035).cut('gem',0x10ccc1,0,1.311,.842,.081,.116,.032);
    }
  });
  D('head',H,b=>{
    b.cut('wedge',crown,0,-.035,-.028,.482,.455,.456);
    b.cut('jaw',jay?cream:0x1d2541,0,-.176,.09,.414,.239,.326);
    for(const s of both){
      b.cut('tile',side,.315*s,-.073,.115,.171,.267,.207,.41*s,0,-.323*s);
      b.cut('leaf',jay?0x582738:0x162338,.234*s,.049,.294,.148,.286,.087,.52*s,0,-1.31*s);
      for(let j=0;j<3;j++){
        b.cut('tile',jay?(j?0x613337:ink):0x13849a,(.281+j*.047)*s,-.144-.049*j,.304-j*.064,.069,.189,.066,.19*s,-.05,s*(.741-.094*j));

      }
    }
    if(!jay){
      b.loop(gold,.016,.218,.048,.431,.184,.198,'z');
      b.cord(gold,.012,[[.399,.047,.431],[.482,.107,.253],[.475,-.016,.098],[.516,-.241,.1]]);
      b.cut('gem',0x36d5ce,.516,-.246,.112,.048,.108,.042);
    }
  });
  eyes(D,H,peek,.218,.044,.364,.128,.143,jay?0x1688ae:0xc5791e,jay?'soft':'stern');
  const bill=at(H,0,-.084,.358,0,1.612-.058*(q.beak||0),0);
  D('beak',bill,b=>b.profile(jay?0x412835:0x112341,[[.006,-.056],[.144,.021],[.129,.129],[.091,.251],[.019,.41],[.002,.433]],12)
    .oval(jay?0x835045:0x42778a,0,.128,-.107,.023,.106,.019));
  D('jaw',at(H,0,-.131,.358,0,1.722+.524*(q.beak||0),0),b=>b
    .profile(ink,[[.001,0],[.118,.038],[.093,.204],[.019,.353],[.001,.372]],12)
    .oval(0xc5513e,0,.199,-.073,.068,.134,.027));
  const A=at(H,0,.255,-.071,0,-.391-.18*sin(t*2.43)-.33*(q.crest||0),.044*cos(t*2.1));
  D('tuft',A,b=>{
    for(let i=-3;i<=3;i++){
      const n=abs(i),w=.269-n*.034;
      b.cut('crest',jay?cream:i%2?0x105764:0x282545,.101*i,.145-.026*n,0,.101,w*1.26,.092,0,-.519,-.209*i);
      b.cut('leaf',jay?0x633535:0x2d99a1,.116*i,.179-.027*n,.081,.021,w*.72,.019,0,-.51,-.188*i);
    }
    if(!jay)b.flower(-.253,.156,.085,.872,0xff5863,-.48,-.39);
  });
}

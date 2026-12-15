// La misma llamada en el umbral y bajo tierra. Sin límite de tiempo ni pulsaciones automáticas.
export function* callHome(g, underground=false,theme=null){
  const u=g.ui, p=g.player;
  const r=g.roots={underground,n:0,waiting:0,pulse:[],alpha:0};
  if(underground)g.audio.play(null,1.3);
  while(r.alpha<1){r.alpha=Math.min(1,r.alpha+g.rawDt/(underground?1.64:.32));yield;}
  for(let i=0;i<2;i++){
    r.waiting=0;
    do {yield; r.waiting+=g.rawDt;} while(!g.input.hit('action'));
    r.n++;
    r.pulse.push(g.time);
    g.sfx(i?'tapHigh':'tapLow');g.input.rumble(.155,82);
    if(!underground){
      p.pose='tap'; p.poseAt=g.time;p.rig.capP.v-=2;
      g.ring(p.x,p.y+.12,p.z,2.4+i,[1,.74,.27]);
    }
  }
  if(underground){
    yield 1.77;
    g.sfx('reply');r.pulse.push(g.time);g.input.rumble(.08,160);
    yield 1.36;g.audio.play(theme);
    u.card='Desde muy lejos, la Encina contestó.';yield 3.5;u.card=null;
  }else yield .35;
  while(r.alpha>0){r.alpha=Math.max(0,r.alpha-g.rawDt/(underground?1.66:.2));yield;}
  g.roots=null;
}

// Tinta en el corte de una raíz. El frente de la respuesta viaja hacia la punta.
export function roots(ui,g){
  const r=g.roots;if(!r)return;
  const c=ui.x,t=g.time,s=ui.s,x=ui.W*.5,y=ui.H*.49;
  c.save();c.globalAlpha=r.alpha;
  if(r.underground){
    c.fillStyle='#100e10';c.fillRect(0,0,ui.W,ui.H);
    c.translate(x,y);c.scale(s,s);
    const halo=c.createRadialGradient(0,-46,3,0,-46,335);
    halo.addColorStop(0,'#563221');halo.addColorStop(1,'#100e10');
    c.fillStyle=halo;c.fillRect(-356,-382,712,722);
    let seed=105;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<650;i++){
      const a=rnd()*6.28,d=rnd()*330,X=Math.sin(a)*d,Y=Math.cos(a)*d;
      c.fillStyle=i%4?'#120c0d55':'#f3bf5823'; c.fillRect(X,Y,rnd()*5+1,1.3);
    }
    function root(x0,y0,dx,dy,w,depth){
      const X=x0+dx,Y=y0+dy,bend=(rnd()-.5)*Math.abs(dy)*.39;
      c.beginPath();c.moveTo(x0-w,y0);
      c.bezierCurveTo(x0+bend-w,y0+dy*.43,X-bend-w*.62,Y-dy*.27,X,Y);
      c.bezierCurveTo(X-bend+w*.68,Y-dy*.27,x0+bend+w,y0+dy*.43,x0+w,y0);
      c.fillStyle=depth===3?'#d89c51':'#c89156';c.fill();
      if(depth)for(const k of [-1,1])root(x0+dx*.5,y0+dy*.5,k*(.36+rnd()*.27)*dy,dy*(.29+rnd()*.25),w*.33,depth-1);
    }
    root(-37,-ui.H/(2*s),37,ui.H/(2*s),9,3);
    for(const [i,at] of r.pulse.entries()){
      const a=(t-at)/1.82;if(a>1)continue;
      c.globalAlpha=r.alpha*Math.sin(Math.PI*a)**.65;c.strokeStyle=i===2?'#fbf2bb':'#e19d47';c.lineWidth=1.6;
      for(let j=0;j<3;j++){c.beginPath();c.ellipse(0,0,2+(i===2?1-a:a)*(251+j*17),1+(i===2?1-a:a)*(107+j*9),-.11,0,6.29);c.stroke();}
    }
    c.globalAlpha=r.alpha;c.fillStyle='#ffe9ab';c.beginPath();c.arc(0,0,2.9+1.3*Math.sin(t*3),0,6.29);c.fill();
  }
  c.restore();
  if(r.n<2&&r.waiting>(r.underground?5:.38)){
    ui.text(ui.lbl('K')+'   ·   '+(r.n?'Otra vez':'Llamar'),x,ui.H*.8,21,{align:'center',outline:3,a:Math.min(.85,r.waiting-(r.underground?5:.38))});
  }
}

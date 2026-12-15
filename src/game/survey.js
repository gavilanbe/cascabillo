// Planta de cada región a partir de las alturas reales, incluida la crecida.
export function survey(ui,g,bx,by,bw,s,ink){
  const c=ui.x,w=g.world,p=g.player,d=w.def;
  const px=bx+230*s,py=by+235*s;
  const unit=Math.min(372*s/w.W,374*s/w.H);
  const x=px-unit*w.W/2,y=py-unit*w.H/2;
  const u=X=>x+unit*X/2,v=Z=>y+unit*Z/2;
  c.save();
  c.fillStyle='#95622b29';c.fillRect(x-4*s,y-4*s,w.W*unit+8*s,w.H*unit+8*s);
  for(let j=0;j<w.H;j++)for(let i=0;i<w.W;i++){
    const k=j*w.W+i,h=w.base[k];
    if(w.wall[k])continue;
    const wet=w.waterAt(2*i+1,2*j+1)>h;
    c.fillStyle=wet?'#508487':d.f[j][i]==='p'?'#d9ad66':h>6?'#eee0a1':h>=3?'#ac995d':'#78815c';
    c.fillRect(x+i*unit,y+j*unit,unit+.45,unit+.45);
  }
  function mark(X,Y,id){
    c.fillStyle=['#a53b22','#194c56','#562949','#13503e','#8f5819'][id];c.strokeStyle='#ffedbc';c.lineWidth=1.6*s;
    c.beginPath();
    if(id===0){c.save();c.translate(X,Y);c.rotate(-p.yaw);c.moveTo(0,10*s);c.lineTo(7*s,-7*s);c.lineTo(0,-4*s);c.lineTo(-7*s,-7*s);c.restore();}
    else if(id===1)c.rect(X-5*s,Y-5*s,10*s,10*s);
    else if(id===2){c.moveTo(X,Y-7*s);c.lineTo(X+6*s,Y);c.lineTo(X,Y+7*s);c.lineTo(X-6*s,Y);}
    else c.arc(X,Y,4.7*s,0,Math.PI*2);
    c.closePath();c.fill();c.stroke();
  }
  for(const a of d.exits){
    const X=u((a.x0+a.x1)*.5),Y=v((a.z0+a.z1)*.5);mark(X,Y,3);
  }
  for(const e of g.ents){
    const idx=e.set&&e.target!==1?1:e.kind==='chime'||e.prompt==='Girar'||e.kind==='block'||e.kind==='pillar'||e.spin!==undefined&&e.ang!==undefined?2:e.talkT!==undefined?4:-1;
    if(idx>0&&!e.dead)mark(u(e.x),v(e.z),idx);
  }
  mark(u(p.x),v(p.z),0);
  const x0=bx+498*s;
  const room=p.z>164?'Vestíbulo':p.z>115?(p.x<19?'Leñera':p.x>72?'Carillón':'Sala de la Savia'):p.z>79?'Galería del Viento':p.z>44?'Nido':'Sala de la madre';
  ink(d.name,x0,by+83*s,26,{align:'left'});
  ink(d.id==='tocon'?room:'Norte arriba',x0,by+114*s,18,{align:'left',it:true,col:'#804826'});
  ['Tu posición','Verja cerrada','Mecanismo','Salida','Vecino'].forEach((a,i)=>{
    const yy=by+(175+39*i)*s;mark(x0+7*s,yy,i);ink(a,x0+31*s,yy,18,{align:'left'});
  });
  ink('El azul indica agua o savia.',x0,by+394*s,16,{it:true,align:'left',col:'#375354'});
  c.restore();
}

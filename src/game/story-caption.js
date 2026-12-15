// Cada línea del cuento ocupa la banda inferior desde la primera sílaba.
// Se parte sólo entre palabras y se equilibra la longitud de los dos versos.
import { line, star, paint } from './lettering.js';

export function storyCaption(ui,g){
  const {x:c,W,H,plate}=ui;
  const s=Math.min(H/720,W/565);
  c.save();
  c.lineCap=c.lineJoin='round';
  c.textAlign='right';c.textBaseline='middle';c.fillStyle='#ffe2a0ba';
  c.font='600 '+Math.round(16*s)+'px Georgia, serif';
  c.fillText(g.input.usedPad?'Start  ·  Saltar':'Intro  ·  Saltar',W-31*s,H*.059);
  if(!plate){c.restore();return;}
  c.globalAlpha=plate.alpha;
  c.translate(W/2,H*.942+(1-plate.alpha)*3*s);
  const size=Math.min((g.opts.large?34:29)*H/720,W/(g.opts.large?18:20));
  const normal='500 '+size+'px Georgia, serif',accent='italic 700 '+size+'px Georgia, serif';
  const words=plate.text.split('*').flatMap((part,i)=>{
    const font=i%2?accent:normal;
    c.font=font;
    return part.match(/\S+|\s+/g)?.map(str=>({font,str,color:i%2?'#ffbf57':'#fff0cc',width:c.measureText(str).width}))||[];
  });
  const length=row=>row.reduce((sum,v)=>sum+v.width,0);
  const w=length(words);
  const rows=[words];
  if(w>W*.94 && W/H<1.38){
    let best=w;
    for(let i=1;i<words.length-1;i++)if(words[i].str===' '){
      const a=words.slice(0,i),b=words.slice(i+1),diff=Math.abs(length(a)-length(b));
      if(diff<best){rows[0]=a;rows[1]=b;best=diff;}
    }
  }
  const span=Math.max(...rows.map(length));
  const k=Math.min(1,(W-108*s)/span,H*.1/(rows.length*size*1.16));
  c.scale(k,k);c.textAlign='left';
  rows.forEach((row,i)=>{
    let x=-length(row)/2;
    const y=(i-(rows.length-1)*.5)*size*1.12;
    for(const word of row){
      c.fillStyle=word.color;c.font=word.font;c.fillText(word.str,x,y);x+=word.width;
    }
  });
  for(const side of [-1,1]){
    c.save();c.translate(side*(span*.5+22*s),0);c.scale(side*s,s);
    star(c,0,0,5,'#ffce67');
    line(c,'M8 0Q20 0 33 -5','#c18234',1.25);
    paint(c,'M10 0Q14 -9 24 -9Q19 -1 10 0M14 2Q24 1 29 6Q21 7 14 2','#e1a650');
    c.restore();
  }
  c.restore();
}

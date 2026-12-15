// La cámara, la cabecera y las partidas comparten el eje de composición.
export const splitCover=aspect=>aspect>=1.15;
export function coverLayout(W,H,menu){
  const wide=splitCover(W/H),s=H/720;
  return {
    wide, x:W/2-(wide?Math.min(.161*W,217*s):0),
    y:H*(wide ? .49-.137*menu : .273-.043*menu),
    scale:wide?Math.min(W/1990,.682*s)*(1-.29*menu)
              :Math.min(W/1349,.389*s)*(1-.234*menu),
    type:Math.min(s,W/(wide?1170:805))
  };
}

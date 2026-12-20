import type { World } from "./geometry.ts";
import type { Settings } from "./config.ts";
import type { Position } from "./pointer.ts";

export function draw(
  ctx: CanvasRenderingContext2D,
  world: World,
  c: Settings,
  dots: boolean,
  cursor?: Position,
  track = 0, legacy=false,
) {
  ctx.fillStyle = "#0e0d0d";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.lineCap = "butt";
  ctx.lineJoin = "bevel";
  ctx.fillStyle = "#ef986e";
  for (const rope of world) {
    const { points: p, weight, tone, opacity, id, tension } = rope;
    const w=c.thickness*(legacy? .9/1.4*weight : .62+.38*weight);
    const selected = track === id;
    const alpha = selected ? 1 : (legacy?opacity:.66+.33*opacity) * (track ? 0.28 : 1);
    const color = selected
      ? "#ff7952"
      : !legacy?rope.dye : tone < 0.34
        ? "#c4a58d"
        : tone < 0.69
          ? "#ead0b6"
          : "#fff0da";
    const end = p[p.length - 1],
      dense = world.length > 240 && !selected;
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    if (dense) {
      for (let i = 3; i < p.length - 1; i += 3) ctx.lineTo(p[i].x, p[i].y);
    } else
      for (let i = 1; i < p.length - 1; i++) {
        const a = p[i],
          b = p[i + 1];
        ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    ctx.lineTo(end.x, end.y);
    if (legacy && weight > 1.16 && world.length <= 240) {
      ctx.lineWidth = w * 2.6;
      ctx.strokeStyle = "#ad8664";
      ctx.globalAlpha = alpha * 0.14;
      ctx.stroke();
    }
    ctx.lineWidth = selected ? 2.6 : w;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    if (dense && id % 4 !== 0 && !dots) {
      ctx.globalAlpha = 1;
      continue;
    }
    if(!legacy){
      // The narrow, broken ply follows the local tangent and changes
      // sides with twist. Keep fibres sparse at the current scale.
      ctx.beginPath()
      const stride=dense?4:2
      for(let i=1;i<p.length;i+=stride){
        const a=p[i-1],b=p[i],d=p[Math.min(i+1,p.length-1)]
        const dx=d.x-a.x,dy=d.y-a.y
        const scale=w/(Math.sqrt(dx*dx+dy*dy)+.001)
        const nx=-dy*scale,ny=dx*scale
        const x=(a.x+b.x)/2,y=(a.y+b.y)/2
        const twist=.24+.1*b.grain
        ctx.moveTo(x+nx*twist,y+ny*twist)
        ctx.quadraticCurveTo(b.x+nx*.16,b.y+ny*.16,(b.x+d.x)/2-nx*.11,(b.y+d.y)/2-ny*.11)
        if(!dense && b.grain>.88 && c.detail>0){
          const reach=c.detail*(1-.6*tension)*2.3
          ctx.moveTo(x,y)
          ctx.quadraticCurveTo(x+nx*reach,y+ny*reach,x+nx*reach*.65-ny*1.8,y+ny*reach*.65+nx*1.8)
        }
      }
      ctx.strokeStyle=rope.indigo?"#95c3df":"#fff6e0"
      ctx.lineWidth=w*.41
      ctx.globalAlpha=alpha*(rope.indigo?.28+.53*c.detail:.1+.42*c.detail)
      ctx.stroke()
      if(!rope.suspended && c.detail){
        ctx.beginPath()
        for(let j=1;j<=3;j++){
          ctx.moveTo(end.x,end.y)
          ctx.lineTo(end.x+p[j].grain*w,end.y+w*(1+j*.7))
        }
        ctx.lineWidth=.32*w
        ctx.globalAlpha=alpha*c.detail
        ctx.strokeStyle=color
        ctx.stroke()
      }
    }else{
    // Fine split plies, flyaway fibres and a tapered brush at the cut end.
    ctx.beginPath();
    const stride = dense ? 14 : world.length > 140 ? 5 : 2;
    for (let i = 1; i < p.length; i += stride) {
      const a = p[i - 1],
        b = p[i],
        d = p[Math.min(i + 1, p.length - 1)];
      const spread = (1 - tension * 0.8) * w;
      const x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        b.x + spread * 6 * b.grain,
        b.y + spread * 5 * a.grain,
        (b.x + d.x) / 2,
        (b.y + d.y) / 2,
      );
      if (!dense && b.grain > 0.18) {
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(
          x + spread * 4 * a.grain,
          y + spread * 6 * b.grain,
          x + spread * 8 * d.grain,
          y - spread * 4 * a.grain,
          x + spread * 10 * d.grain,
          y + spread * 7 * a.grain,
        );
      }
    }
    for (let j = 1; j <= (dense ? 2 : 4); j++) {
      const g = p[j].grain;
      ctx.moveTo(end.x, end.y);
      ctx.quadraticCurveTo(
        end.x + g * 2,
        end.y + 3,
        end.x + g * 5,
        end.y + 4 + j * 1.5,
      );
    }
    ctx.strokeStyle = "#ffe1c0";
    ctx.globalAlpha = alpha * 0.65;
    ctx.lineWidth = 0.42 * w;
    ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (dots) for (const a of p) ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
  }
  if (cursor) {
    ctx.strokeStyle = "#ffffff88";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, c.radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

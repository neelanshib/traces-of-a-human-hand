import { yarn } from "./yarn";
import type { World } from "./geometry.ts";
import type { Settings } from "./config.ts";
import type { Position } from "./pointer.ts";

export function draw(
  ctx: CanvasRenderingContext2D,
  world: World,
  c: Settings,
  dots: boolean,
  cursor?: Position,
  track = 0,
  legacy = false,
) {
  ctx.fillStyle = "#0e0d0d";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.lineCap = "butt";
  ctx.lineJoin = "bevel";
  ctx.fillStyle = "#ef986e";
  const scale = ctx.getTransform().a;
  // Preserve the solver order. Wider foreground strands cross over the fine ends.
  for (const rope of [...world].sort((a, b) => a.scale - b.scale)) {
    const { points: p, weight, tone, opacity, id, tension } = rope;
    const w =
      c.thickness * (legacy ? (0.9 / 1.4) * weight : 0.62 + 0.38 * weight);
    const selected = track === id;
    const alpha = selected
      ? 1
      : (legacy
          ? opacity
          : Math.min(1, 0.15 + 0.72 * opacity + 0.37 * (rope.scale - 0.68))) *
        (track ? 0.28 : 1);
    if (!legacy && !selected) {
      ctx.globalAlpha = alpha;
      yarn(ctx, rope, c, scale);
      ctx.globalAlpha = 1;
      if (dots) for (const a of p) ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
      continue;
    }
    const color = selected
      ? "#ff7952"
      : !legacy
        ? rope.dye
        : tone < 0.34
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
    ctx.lineWidth = selected ? Math.max(3, c.thickness * 1.25) : w;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    if (dense && id % 4 !== 0 && !dots) {
      ctx.globalAlpha = 1;
      continue;
    }
    if (legacy) {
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

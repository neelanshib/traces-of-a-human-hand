import { phase, type Motion } from "./motion.ts";
import type { World } from "./geometry.ts";
import { project, closeSpan } from "./physics.ts";

function ease(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
export function arrange(
  world: World,
  progress: number,
  m?: Motion,
  width = 1000,
  depth?: number[],
) {
  for (const rope of world) {
    const timing = m && phase(rope, progress, m);
    if (depth && timing) depth[rope.id - 1] = timing.depth;
    const t = timing?.t ?? (progress - rope.delay) / (1 - rope.delay);
    const open = ease(t / (0.85 + (timing?.bend ?? 0)));
    const drop = ease((t - 0.08) / 0.92);
    const onset = 0.58 + (timing?.bend ?? 0);
    const taut = ease((t - onset) / (1 - onset));
    const drift =
      timing && m
        ? Math.max(
            (-width * m.travel) / 100,
            Math.min(
              (width * m.travel) / 100,
              (rope.warpX - rope.origin) * timing.drift * open * (1 - open),
            ),
          )
        : 0;
    rope.tension = taut;
    for (const [i, a] of rope.points.entries()) {
      const b = rope.points[i - 1];
      a.rest =
        drift +
        (1 - open) * a.looseX +
        open * (rope.warpX + a.slack * (1 - taut));
      a.restY = (1 - drop) * a.looseY + drop * a.warpY;
      if (i) a.size = Math.hypot(a.rest - b.rest, a.restY - b.restY);
      if (i && rope.awake) project(a, b);
      else {
        a.x = a.rest;
        a.y = a.restY;
      }
    }
    if (rope.awake && rope.suspended) closeSpan(rope.points);
  }
}

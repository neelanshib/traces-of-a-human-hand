import type { World } from "./physics.ts";
import type { Settings } from "./config.ts";
export type Position = { x: number; y: number; time: number };

export function disturb(
  world: World,
  c: Settings,
  start: Position,
  end: Position,
  tap = false,
) {
  const dx = end.x - start.x,
    dy = end.y - start.y,
    distance = Math.hypot(dx, dy);
  if (!distance && !tap) return;
  const speed = (1000 * distance) / Math.max(1, end.time - start.time);
  const impulse = tap
    ? 165
    : ((290 * speed) / (speed + 450)) *
      Math.min(1, distance / (0.7 * c.radius));
  for (const rope of world) {
    rope.points.forEach((p, i) => {
      if (!i || (rope.suspended && i===rope.points.length-1)) return;
      const t = distance
        ? Math.min(
            1,
            Math.max(
              0,
              ((p.x - start.x) * dx + (p.y - start.y) * dy) / distance ** 2,
            ),
          )
        : 0;
      const x = p.x - start.x - t * dx,
        y = p.y - start.y - t * dy;
      const r = Math.hypot(x, y) / c.radius;
      if (r >= 1) return;
      const direction =
        Math.sign(x + (distance ? (dx / distance) * c.radius * 0.45 : 0)) || 1;
      const dv =
        (direction *
          impulse *
          c.strength *
          (1 - 0.68 * rope.tension) *
          (1 - r * r) ** 2 *
          Math.sqrt(i / c.segments)) /
        rope.weight;
      p.v = Math.max(
        -c.maximum,
        Math.min(
          c.maximum,
          p.v + dv / (1 + (Math.max(0, direction * p.u) / 22) ** 2),
        ),
      );
      rope.awake = true;
      rope.quiet = 0;
    });
  }
}

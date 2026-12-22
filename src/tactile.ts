import type { World } from "./geometry.ts";
import type { Layers } from "./spatial.ts";
export const handling = {
  cursorSize: 24,
  detection: 6,
  pull: 52,
  elastic: 24,
  resistance: 1,
  vibration: 0.55,
  decay: 12,
  neighbours: 0.09,
  falloff: 1,
};
type Settings = typeof handling;
type XY = { x: number; y: number };
type Hit = XY & { row: number; index: number; distance: number };
export function nearest(
  world: World,
  layers: Layers,
  p: XY,
  radius: number,
  skip = -1,
) {
  let hit: Hit | undefined,
    best = Infinity;
  for (let row = 0; row < world.length; row++) {
    if (row === skip) continue;
    const pts = world[row].points,
      half = layers[row].projected / 2,
      reach = radius + half;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      if (
        p.x < Math.min(a.x, b.x) - reach ||
        p.x > Math.max(a.x, b.x) + reach ||
        p.y < Math.min(a.y, b.y) - reach ||
        p.y > Math.max(a.y, b.y) + reach
      )
        continue;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const u = Math.max(
        0,
        Math.min(
          1,
          ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      const x = a.x + dx * u,
        y = a.y + dy * u,
        distance = Math.hypot(x - p.x, y - p.y);
      if (distance > reach) continue;
      const score =
        distance - half - (distance <= half ? layers[row].z * 4 : 0);
      if (score < best) {
        best = score;
        hit = { row, index: i - 1 + u, x, y, distance };
      }
    }
  }
  return hit;
}
export function flexibility(t: number, s: Settings) {
  return 0.012 + 0.988 * Math.pow(Math.max(0, 1 - t), s.falloff * s.resistance);
}
export function isTap(
  start: XY & { time: number },
  end: XY & { time: number },
) {
  return (
    end.time - start.time < 360 &&
    Math.hypot(start.x - end.x, start.y - end.y) < 9
  );
}
export function contact(world: World, layers: Layers) {
  // The solver owns world. Only this render buffer receives temporary deflections.
  const displayed = structuredClone(world);
  function spring(hit: Hit, start: XY, t: number) {
    return {
      hit,
      start,
      t,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: 0,
      held: true,
      changed: true,
      neighbour: nearest(
        displayed,
        layers,
        hit,
        Math.max(12, layers[hit.row].projected * 3),
        hit.row,
      ),
    };
  }
  type Spring = ReturnType<typeof spring>;
  let current: Spring | undefined;
  let active: Spring[] = [];
  function release(s: Settings, soft = false) {
    if (!current) return;
    const a = current;
    a.held = false;
    a.changed = true;
    a.targetX = a.targetY = 0;
    // Retain a subpixel pluck at full tension.
    const scale = Math.min(1, layers[a.hit.row].projected / 7);
    const energy = soft ? 0 : s.vibration * scale * (.22 + .78 * flexibility(a.t, s));
    a.vx = energy * (Math.abs(a.x) < 1 ? 150 : Math.sign(a.x) * 55);
    a.vy = 0;
    current = undefined;
  }
  function hold(hit: Hit, p: XY, t: number, s: Settings) {
    release(s, true);
    current = spring(hit, p, t);
    active = active.filter((a) => a.hit.row !== hit.row).slice(-7);
    active.push(current);
  }
  function move(p: XY, s: Settings, zoom: number, width: number) {
    if (!current) return;
    const a = current,
      dx = p.x - a.start.x,
      dy = p.y - a.start.y;
    const limit = Math.min(width * 0.14, s.pull) / zoom;
    const gain =
      flexibility(a.t, s) * Math.min(1, limit / (Math.hypot(dx, dy) || 1));
    a.targetX = dx * gain;
    a.targetY = dy * gain;
    a.changed = true;
  }
  function tick(seconds: number, s: Settings, t: number) {
    let dirty = false;
    for (const a of active) {
      if (!a.changed) continue;
      dirty = true;
      let left = Math.min(0.1, seconds);
      const rate = s.elastic * (1 + 0.35 * t);
      const damping = a.held
        ? rate
        : Math.max(rate * 0.47, s.decay + (1 - s.vibration) * rate * 0.36);
      while (left > 0) {
        const dt = Math.min(left, 1 / 180);
        a.vx += ((a.targetX - a.x) * rate * rate - 2 * damping * a.vx) * dt;
        a.vy += ((a.targetY - a.y) * rate * rate - 2 * damping * a.vy) * dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        left -= dt;
      }
      if (
        Math.hypot(a.x - a.targetX, a.y - a.targetY) < 0.025 &&
        Math.hypot(a.vx, a.vy) < 0.4
      ) {
        a.changed = false;
        a.x = a.targetX;
        a.y = a.targetY;
        a.vx = a.vy = 0;
      }
    }
    active = active.filter((a) => a.changed || a.held);
    return dirty;
  }
  function render(s: Settings, t: number) {
    for (let i = 0; i < world.length; i++) {
      displayed[i].warpX = world[i].warpX;
      const src = world[i].points,
        dst = displayed[i].points;
      for (let j = 0; j < src.length; j++) {
        dst[j].x = src[j].x;
        dst[j].y = src[j].y;
        dst[j].size = src[j].size;
      }
    }
    for (const a of active) {
      const factor = Math.min(1, flexibility(t, s) / flexibility(a.t, s));
      function offset(hit: Hit, gain: number) {
        const r = displayed[hit.row],
          pts = r.points,
          n = pts.length - 1;
        const span = Math.max(2, n * (0.13 - 0.055 * t));
        for (let j = 1; j <= n; j++) {
          const pin = Math.min(1, j / 2, r.suspended ? (n - j) / 2 : 1);
          const fall =
            pin *
            gain *
            factor *
            Math.exp(-0.5 * ((j - hit.index) / span) ** 2);
          pts[j].x += a.x * fall;
          pts[j].y += a.y * fall;
        }
      }
      offset(a.hit, 1);
      if (a.neighbour) offset(a.neighbour, s.neighbours * (1 - t));
    }
  }
  return {
    displayed,
    hold,
    move,
    release,
    tick,
    render,
    get held() {
      return !!current;
    },
    clear() {
      current = undefined;
      active = [];
    },
  };
}

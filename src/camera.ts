import { assign } from "./motion.ts";
import type { World } from "./geometry.ts";
import type { Settings } from "./config.ts";
import { frameYarn, type Framing } from "./framing.ts";

export const heroDiameter = 7.85;
export const diameterAt = (width: number) =>
  Math.min(heroDiameter, Math.max(4.2, width * 0.0065 + 1.8));
export function initialCamera(width: number) {
  const finalPx = Math.max(
    2.5,
    Math.min(6, width < 1200 ? width / 240 : width > 1440 ? width / 288 : 5),
  );
  return {
    hero: Math.min(72, Math.max(22, Math.round(width * 0.064))),
    initialZoom: 1,
    endZoom: finalPx / diameterAt(width),
    midpoint: 0.5,
    finalPx,
    gap: 20,
    override: 0,
  };
}
export type Camera = ReturnType<typeof initialCamera>;

export function plan(width: number, c: Camera) {
  const target = Math.round(width / (c.finalPx * (1 + c.gap / 100)));
  const total = Math.max(c.hero + 2, Math.min(400, c.override || target));
  const pitch = width / total;
  return { total, pitch, gap: pitch - c.finalPx };
}

// Ease the field width, not the particle positions. The camera is centred
// horizontally and pinned to the top so the supports never enter the frame.
export function zoomAt(c: Camera, t: number) {
  if (t <= 0) return c.initialZoom;
  if (t >= 1) return c.endZoom;
  const u =
    (t * (1 - c.midpoint)) / (c.midpoint * (1 - t) + t * (1 - c.midpoint));
  const eased = u * u * (3 - 2 * u);
  return 1 / ((1 - eased) / c.initialZoom + eased / c.endZoom);
}

export function layoutScene(
  w: World,
  width: number,
  height: number,
  c: Settings,
  f: Framing,
  cam: Camera,
) {
  const hero = w.slice(0, cam.hero);
  frameYarn(
    hero,
    width,
    height,
    { ...c, count: hero.length, upper: f.upper },
    f,
  );
  const sideCount = w.length - hero.length;
  const left = Math.floor(sideCount / 2);
  const outer = (width * 0.5) / cam.initialZoom;
  const wide = width / cam.endZoom;
  const finalHeight = height / cam.endZoom;
  for (let i = 0; i < w.length; i++) {
    const r = w[i],
      p = r.points;
    const sideIndex = i - hero.length;
    const isLeft = sideIndex >= 0 && sideIndex < left;
    const rank = isLeft ? left - sideIndex : sideIndex - left + 1;
    const share = rank / Math.max(1, isLeft ? left : sideCount - left);
    const sign = isLeft ? -1 : 1;
    const range = Math.max(width * 0.18, wide * 0.5 - outer);
    const distance =
      24 + range * (0.86 * share + 0.14 * (0.5 + 0.5 * p[2].grain));
    const sway = Math.min(distance - 16, width * 0.086) * p[5].grain;
    const depth = height * (0.88 + 0.44 * p[3].grain);
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        u = j / (p.length - 1);
      a.warpY = -10 + (finalHeight + 20) * u;
      if (sideIndex < 0) {
        a.looseX = width / 2 + (a.looseX - width / 2) / cam.initialZoom;
        a.looseY /= cam.initialZoom;
        continue;
      }
      const bend = r.suspended ? u : u * (2 - u);
      const curl = p[7].grain * 0.14 * 4 * u * (1 - u);
      a.looseX =
        width / 2 +
        sign * (outer + distance + sway * (0.75 * bend + curl) + a.grain * 0.6);
      a.looseY = -8 + depth * (r.suspended ? 4 * u * (1 - u) * 0.46 : u);
    }
  }
  assign(w, width, cam.endZoom);
}

export function visibleCount(w: World, width: number, zoom: number) {
  const radius = width / (2 * zoom);
  return w.filter((r) =>
    r.points.some((p) => Math.abs(p.x - width * 0.5) <= radius),
  ).length;
}

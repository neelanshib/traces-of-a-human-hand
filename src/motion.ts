import type { World } from "./geometry.ts";
export const motion = {
  start: 25,
  finish: 25,
  easing: 40,
  travel: 12,
  path: 45,
  depthSpread: 38,
  straighten: 45,
};
export type Motion = typeof motion;
export function assign(w: World, width: number, zoom: number) {
  const span = width / zoom;
  const ranked = w
    .map((r) => {
      const x =
        r.points.reduce((sum, p) => sum + p.looseX, 0) / r.points.length;
      return { r, x };
    })
    .sort((a, b) => a.x - b.x || a.r.scale - b.r.scale || a.r.id - b.r.id);
  // Keep each dye in spatial order. Break up long runs only within two slots.
  let run = 0,
    previous: boolean | undefined;
  for (let i = 0; i < ranked.length; i++) {
    if (run >= 3 && ranked[i].r.indigo === previous) {
      const next = [i + 1, i + 2].find(
        (j) => ranked[j] && ranked[j].r.indigo !== previous,
      );
      if (next) ranked.splice(i, 0, ...ranked.splice(next, 1));
    }
    const { r, x } = ranked[i];
    run = r.indigo === previous ? run + 1 : 1;
    previous = r.indigo;
    r.origin = x;
    r.warpX = width / 2 + span * ((i + 0.5) / w.length - 0.5);
  }
}
export function phase(r: World[number], progress: number, m: Motion) {
  const g = (i: number) => r.points[i].grain;
  const start = (m.start * (1 + g(1))) / 200,
    end = 1 - (m.finish * (1 + g(2))) / 200;
  const u = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  const skew = (v: number) => u / (1 + v * (1 - u));
  return {
    t: skew(m.easing * 0.008 * g(3)),
    depth: skew(m.depthSpread * 0.008 * g(4)),
    bend: m.straighten * 0.002 * g(5),
    drift: m.path * 0.006 * g(6),
  };
}

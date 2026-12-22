import {cotton} from "./palette.ts";
import {warpSequence as draft} from './draft.ts'
import type { Settings } from "./config.ts";

// Warp draft in column order. Each repeat contains 6 ivory and 4 indigo ends.

export function create(width: number, height: number, c: Settings) {
  const world = Array.from({ length: c.count }, (_, index) => {
    const id = index + 1;
    const warpX = (width * (index + 0.5)) / c.count;
    let seed = (id * 48271 + 719) % 2147483647;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = () => rand() * 2 - 1;
    const weight = 0.72 + 0.55 * rand();
    const opacity = 0.25 + 0.65 * rand();
    const tone = rand();
    const delay = rand() * 0.14;
    // Advance the v3 seed past its original anchor and length samples.
    const originalTail = index % 6 === 0 || index === 167;
    const broad = index % 23 === 8 && !originalTail;
    const draws = 4 + Number(broad) + 2 * Number(index !== 0 && index !== 167);
    for (let i = 0; i < draws; i++) rand();
    const phase = rand() * 6.28;
    const texture = Array.from({ length: c.segments + 1 }, () => noise());
    const points = texture.map((grain, i) => {
      const t = i / c.segments;
      return {
        looseX: 0,
        looseY: 0,
        warpY: height * 1.04 * t - 5,
        grain,
        slack:
          Math.sin(t * 6 + phase) *
          Math.min(width, height) *
          0.014 *
          c.curvature,
        x: 0,
        y: 0,
        rest: 0,
        restY: 0,
        size: 0,
        u: 0,
        v: 0,
        old: 0,
      };
    });
    return {
      id,
      scale: guideFor(id)?.[4] ?? 0.68 + 0.58 * texture[5] ** 2,
      suspended: !!guideFor(id) || (id > 48 && id % 7 === 0),
      indigo: draft[index % draft.length] === "B",
      dye:
        draft[index % draft.length] === "B"
          ? cotton.indigo
          : tone < 0.38
            ? cotton.shadedIvory
            : cotton.ivory,
      origin:0,
      warpX,
      delay,
      points,
      weight,
      opacity,
      tone,
      awake: false,
      quiet: 0,
      tension: 0,
    };
  });
  compose(world, width, height, c);
  for (const { points } of world)
    for (const [i, a] of points.entries()) {
      a.x = a.rest = a.looseX;
      a.y = a.restY = a.looseY;
      if (i) a.size = Math.hypot(a.x - points[i - 1].x, a.y - points[i - 1].y);
    }
  return world;
}
export type World = ReturnType<typeof create>;

// Normalized supports, low point, sag and foreground scale. These are
// existing warp ends, laid out against the indigo and ivory reference.
const spans: Record<number, [number, number, number, number, number]> = {
  2: [-0.21, 0.18, 0.014, 0.53, 1.17],
  6: [-0.09, 0.157, 0.005, 0.85, 1.34],
  10: [-0.12, 0.235, 0.113, 0.6, 0.83],
  15: [-0.04, 0.205, 0.079, 0.25, 1.35],
  22: [0.103, 0.28, 0.183, 0.53, 0.85],
  26: [-0.095, 0.347, 0.172, 0.81, 1.22],
  30: [0.12, 0.38, 0.263, 0.36, 1.28],
  38: [0.06, 0.61, 0.36, 0.456, 0.74],
  42: [0.19, 0.407, 0.317, 0.73, 0.56],
  46: [0.18, 0.361, 0.26, 0.102, 1.31],
  54: [0.02, 0.91, 0.63, 0.72, 0.82],
  62: [0.26, 0.596, 0.47, 0.29, 0.92],
  66: [0.24, 0.671, 0.417, 0.161, 1.65],
  70: [0.36, 0.86, 0.6, 0.334, 1.56],
  82: [0.3, 0.44, 0.37, 0.072, 0.65],
  90: [0.45, 0.83, 0.631, 0.155, 0.72],
  101: [0.49, 0.703, 0.61, 0.08, 0.88],
  106: [0.58, 0.987, 0.77, 0.156, 0.79],
  113: [0.67, 0.949, 0.76, 0.123, 0.64],
  117: [0.12, 0.867, 0.711, 0.835, 0.51],
  122: [0.693, 0.877, 0.727, 0.391, 1.36],
  129: [0.741, 0.974, 0.848, 0.64, 0.88],
  141: [0.889, 1.135, 0.968, 0.397, 1.24],
  153: [0.82, 1.18, 0.99, 0.68, 0.91],
  161: [0.88, 1.086, 0.97, 0.39, 1.18],
};

// Keep the prominent sweeps in the 48-end foundation. Higher counts weave
// extra ends through these same bundles without moving existing roots.
const routes: Record<number, number> = {
  2: 2,
  3: 10,
  5: 6,
  6: 15,
  8: 30,
  11: 22,
  12: 26,
  14: 38,
  15: 42,
  16: 46,
  20: 54,
  21: 62,
  22: 66,
  24: 70,
  26: 82,
  28: 90,
  31: 106,
  34: 113,
  36: 117,
  37: 122,
  39: 129,
  41: 141,
  44: 153,
  46: 161,
  56: 101,
};
function guideFor(id: number) {
  return spans[routes[id]];
}

// Only rewrite loose targets. arrange() applies them at the current progress.
export function compose(
  world: World,
  width: number,
  height: number,
  c: Settings,
) {
  for (const rope of world) {
    const { points: p, id, suspended } = rope;
    // Alternating sub-bundles keep additions balanced on both sides.
    const group = (id - 1) % 12;
    const warpX = width * (id <= 48 ? (id - 0.5) / 48 : (group + 0.5) / 12);
    const left = warpX < width / 2;
    const edge = left ? 0 : width,
      sign = left ? 1 : -1;
    const r = (i: number) => (p[i].grain + 1) / 2;
    const outer = (Math.min(warpX, width - warpX) / width) * 2;
    const corridor = (100 - c.space) / 200;
    const inward = outer ** 2.45;
    const cluster = left ? 0.089 : 0.073;
    const spread = 1.69 - c.density / 100;
    const root =
      cluster +
      (r(1) - 0.5) * 0.162 * spread +
      inward * corridor * 0.54 * spread;
    const start = Math.max(0.007, root);
    const length = (c.length / 100) * (1 + (p[2].grain * c.variation) / 100);
    const long = id === 1 || id === 48 || id === 9 || id === 45;
    const upper = c.upper / 100;
    const side = c.side / 100;
    const guide = guideFor(id);
    const longSide = !suspended && outer < 0.72 && r(5) > 0.63;
    const reach = long
      ? side
      : longSide
        ? side * (0.85 + 0.4 * r(4))
        : suspended
          ? upper * (0.34 + 0.79 * r(3)) * (1 - 0.32 * inward)
          : upper * (0.47 + 0.65 * r(3)) +
            (side - upper) * r(4) ** 1.8 * (1 - inward) ** 2;
    const sag = guide
      ? ((height * guide[3] * c.length) / 100) *
        (guide[3] > 0.48 ? side / 0.97 : upper / 0.37)
      : height * (long ? c.length / 100 : length) * reach;
    const lean = (r(7) - 0.5) * 0.21 * spread;
    const tip = Math.max(0.009, Math.min(corridor, start + lean));
    const drift = Math.max(
      -sag * 0.26,
      Math.min(sag * 0.26, width * (tip - start)),
    );
    const span =
      width *
      (0.065 + 0.149 * r(6) ** 2) *
      (start > 0.19 && r(6) < 0.45 ? -1 : 1);
    const bend = c.curvature * Math.min(sag * 0.09, width * 0.044) * p[7].grain;
    let rough = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        t = i / (p.length - 1),
        arch = 4 * t * (1 - t);
      rough = 0.78 * rough + a.grain;
      const jitter = rough * c.curvature * Math.min(0.63, sag * 0.003) * arch;
      if (guide) {
        const [from, to, low] = guide;
        // Reparameterize the shoulders by their reach. Both arrive at
        // the low point horizontally, even for very asymmetric spans.
        const split = 0.25 + (0.5 * (low - from)) / (to - from);
        const v = t < split ? (split - t) / split : (t - split) / (1 - split);
        const reach = t < split ? from - low : to - low;
        const shoulder = 0.18 + 0.65 * r(8);
        const x = low + reach * v * (1 + shoulder * v * (1 - v));
        const lift = ((c.space - 46) / 100) * (guide[3] > 0.55 ? -0.4 : 1);
        a.looseX = x * width + jitter;
        a.looseY = -5 + sag * (1 - v * v) * (1 - lift);
        continue;
      }
      const shift = suspended
        ? span * t * (0.28 + 0.72 * t * (3 - 2 * t)) + bend * arch
        : drift * t * (2 - t) + bend * arch * (1 - t) * (1 + t * p[8].grain);
      a.looseX = edge + sign * (start * width + shift + jitter);
      a.looseY =
        -5 +
        sag * (suspended ? arch * (1 + 0.32 * p[9].grain * (2 * t - 1)) : t);
    }
  }
}

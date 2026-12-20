import { compose, type World } from "./geometry.ts";
import type { Settings } from "./config.ts";

export const frames = {
  "A · Organic framing": {
    width: 60,
    height: 38,
    x: 50,
    y: 51,
    left: 57,
    right: 49,
    loop: 25,
    asymmetry: 18,
    upper: 37,
  },
  "B · Asymmetrical installation": {
    width: 59,
    height: 40,
    x: 53,
    y: 52,
    left: 86,
    right: 25,
    loop: 22,
    asymmetry: 83,
    upper: 39,
  },
  "C · Immersive canopy": {
    width: 62,
    height: 36,
    x: 49,
    y: 53,
    left: 44,
    right: 51,
    loop: 31,
    asymmetry: -28,
    upper: 48,
  },
};
export type Framing = (typeof frames)[keyof typeof frames];
// Left support, right support, lowest point and relative drop. These
// spans share the original suspended IDs, colours and support constraints.
const upperSpans: Record<number, number[]> = {
  8: [0.018, 0.34, 0.215, 1.04],
  14: [0.051, 0.6, 0.28, 0.89],
  15: [0.108, 0.398, 0.24, 0.69],
  16: [0.16, 0.43, 0.312, 0.43],
  20: [0.034, 0.98, 0.6, 0.93],
  21: [0.29, 0.604, 0.444, 0.36],
  22: [0.212, 0.717, 0.424, 0.64],
  24: [0.393, 0.904, 0.734, 0.97],
  26: [0.38, 0.56, 0.451, 0.17],
  28: [0.472, 0.888, 0.705, 0.59],
  31: [0.58, 1.05, 0.858, 0.71],
  34: [0.63, 0.835, 0.768, 0.33],
  36: [0.085, 0.938, 0.32, 0.78],
  37: [0.68, 0.91, 0.79, 1.07],
  56: [0.48, 0.71, 0.605, 0.23],
};
export function frameYarn(
  w: World,
  width: number,
  height: number,
  c: Settings,
  f: Framing,
) {
  compose(w, width, height, c);
  const narrow = Math.max(0, Math.min(1, (850 - width) / 460));
  const asym = f.asymmetry / 100;
  const open = f.width / 200 + narrow * 0.012;
  const top = f.y / 100 - f.height / 200;
  const canopyMix = Math.max(0, Math.min(1, (c.upper - 37) / 11));
  for (const r of w) {
    const p = r.points,
      id = r.id;
    const rand = (i: number) => 0.5 + 0.5 * p[i].grain;
    const span = upperSpans[id];
    if (span) {
      const [from, to, low, drop] = span;
      const rel = (low - from) / (to - from);
      const split = 0.3 + 0.4 * rel;
      const depth =
        Math.min(
          f.loop / 100,
          Math.max(0.06, top - 0.025),
          ((f.loop / 100) *
            drop *
            (0.52 + (0.48 * c.upper) / 37) *
            (1 + asym * (0.5 - low) * 0.65) *
            c.length) /
            100,
        ) *
        (1 + (38 - f.height) * 0.008);
      for (let i = 0; i < p.length; i++) {
        const t = i / (p.length - 1),
          u = t < split ? (split - t) / split : (t - split) / (1 - split);
        const x =
          low + ((t < split ? from : to) - low) * u * (1 + 0.45 * u * (1 - u));
        p[i].looseX =
          width * (x + (f.x / 100 - 0.5) * (1 - u) + asym * 0.046 * (1 - u)) +
          p[i].grain * 0.48;
        p[i].looseY = height * depth * (1 - u * u) - 5;
      }
      continue;
    }
    // The widths below are bundle envelopes, never collision boundaries.
    const left =
      w.length < 40
        ? (id * 0.618034) % 1 < 0.52 + 0.12 * asym
        : (id <= 48 ? (id - 0.5) / 48 : (((id - 1) % 12) + 0.5) / 12) <
          0.5 + 0.19 * asym;
    const sign = left ? 1 : -1;
    const space = (left ? f.x : 100 - f.x) / 100 - open;
    const density = (left ? f.left : f.right) / 100;
    const band =
      Math.max(0.045, space) *
      (0.86 + 0.27 * (1 - density)) *
      (1 - 0.1 * narrow);
    const origin = left ? 0 : width;
    const root = (0.49 + (rand(1) - 0.5) * (1.34 - density * 0.61)) * band;
    const tip = (0.44 + (rand(7) - 0.5) * (1.06 - density * 0.49)) * band;
    const extra = asym * sign;
    const short = rand(4) < 0.38;
    const through = [1, 9, 18, 29, 45, 48, 52, 69].includes(id);
    const factor =
      (1 - 0.18 * narrow) *
      (c.length / 100) *
      (1 + (c.variation / 150) * p[2].grain);
    const reach = through
      ? 1.09 + 0.16 * rand(6)
      : factor *
        (1 - canopyMix * 0.43) *
        (short
          ? ((0.12 + rand(3) * 0.39) * c.upper) / 37
          : ((0.48 + rand(5) * 0.63) * c.side) / 97) *
        (1 - 0.24 * extra);
    const canopy = c.upper / 37;
    const sideLoop =
      r.suspended && [2, 3, 5, 6, 11, 12, 39, 41, 44, 46].includes(id);
    const sideDepth = sideLoop
      ? (0.24 + rand(6) * 0.58) * factor * (1 - 0.18 * extra)
      : (0.12 + 0.15 * rand(5)) * canopy;
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        t = i / (p.length - 1),
        arch = 4 * t * (1 - t);
      const kink = a.grain * 0.45 * c.curvature * arch;
      if (r.suspended) {
        const edge = id % 2 === 0;
        const start = edge ? -0.08 : root * 0.55;
        const end =
          band * (0.75 + 0.45 * rand(3)) + (sideLoop ? 0 : canopyMix * 0.34);
        const reachX = t * (0.42 + 0.58 * t * (3 - 2 * t));
        const x =
          start + (end - start) * reachX + arch * (rand(8) - 0.5) * band * 0.41;
        a.looseX = origin + sign * width * x + kink;
        a.looseY =
          height * sideDepth * arch * (1 + 0.28 * p[9].grain * (2 * t - 1)) - 5;
      } else {
        const swing = band * (0.11 + 0.19 * rand(3)) * p[8].grain * c.curvature;
        const bow = swing * arch * (1 - t);
        const x =
          root +
          (tip - root) * t * (2 - t) +
          bow +
          (short && !through ? canopyMix * 0.14 * (1 - t) ** 2 : 0);
        a.looseX = origin + sign * width * x + kink;
        a.looseY = height * reach * t - 5;
      }
    }
  }
}

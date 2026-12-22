import type { Draft } from "./draft.ts";
import { lifts, chart, design } from "./textile.ts";
export const natural = {
  enabled: true,
  depth: 10,
  amplitude: 1,
  wavelength: 1,
  direction: 13,
  asymmetry: 0.42,
  stiffness: 0.35,
  bending: 0.35,
  weight: 1,
  stretch: 0.7,
  damping: 0.85,
  duration: 850,
  tension: 0.26,
  response: 0.55,
  inertia: 0.7,
  sensitivity: 1,
  limit: 1.3,
  rest: 1,
  mesh: false,
  normals: false,
  yarns: true,
  freeze: false,
  flat: false,
  extra: 75,
  travel: 100,
  speed: 1,
  exit: 0.77,
  contraction: 1,
  pull: 0.78,
  intensity: 0.84,
  edge: 0.8,
  repeats: 0,
  responsive: 1,
};
export type Draping = typeof natural;
export const choices = {
  "Subtle Cotton": {
    amplitude: 0.54,
    depth: 5,
    response: 0.28,
    stiffness: 0.6,
  },
  "Natural Cotton": {
    amplitude: 1,
    depth: 10,
    response: 0.55,
    stiffness: 0.35,
  },
  "Expressive Textile": {
    amplitude: 1.3,
    depth: 11,
    response: 0.85,
    stiffness: 0.2,
  },
};
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function smooth(x: number) {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
}
export function extend(d: Draft, o: Draping, m = design) {
  const base = d.rows.length,
    map = chart(d.width, d.height, d.columns, base, m);
  const extra = o.repeats ? o.repeats * map.pitch : (o.extra * d.height) / 100;
  const count = Math.min(1800, base + Math.ceil(extra / d.pitch));
  const rows = [...d.rows];
  for (let i = base; i < count; i++)
    rows.push({
      ...d.rows[i % base],
      id: "pick-" + i,
      y: (i + 0.5) * d.pitch,
      seed: 37.19 * (i + 1),
      fromRight: !rows[i - 1].fromRight,
    });
  const repeat = d.figured ? lifts(map, count) : d.repeat;
  // Keep the approved picks byte-for-byte. Bind any float spanning the join.
  if (d.figured) {
    for (let j = 0; j < base; j++) repeat[j] = d.repeat[j];
    for (let j = base; j < count; j++)
      for (let i = 0; i < d.columns; i++) {
        const run = (dx: number, dy: number) => {
          for (let k = 1; k < 8; k++)
            if (repeat[j - k * dy]?.[i - k * dx] !== repeat[j][i]) return false;
          return true;
        };
        if (run(0, 1) || run(1, 0)) repeat[j][i] *= -1;
      }
  }
  return {
    ...d,
    rows,
    repeat,
    sign: (j: number, i: number) =>
      repeat[j % repeat.length][(i % d.columns) % repeat[0].length],
  };
}
export function tour(d: Draft, o: Draping, t: number, start = 2, zoom = 2) {
  const h = d.height,
    end = d.rows.length * d.pitch;
  const exit = smooth((t - o.exit) / (1 - o.exit)) ** o.contraction;
  const pull = smooth((t - o.pull) / (1 - o.pull));
  const factor = Math.max(
    1,
    start + (zoom - start) * smooth(t / 0.3) - pull * o.intensity,
  );
  const edge = o.edge + 0.05 * o.responsive * clamp(1 - d.width / h);
  const reveal = ((1 - edge) * h) / factor;
  const initial = h - h / start;
  const u = t + (o.speed - 1) * t * (1 - t);
  const path =
    initial +
    (end - h) * u * (o.travel / 100 + (1 - o.travel / 100) * smooth(t)) +
    h / start -
    h / factor;
  return { factor, top: Math.max(0, path + reveal * pull), exit, edge, end };
}
export function spring() {
  let z = 0,
    v = 0,
    previous = 0;
  return (p: number, dt: number, o: Draping, reduced: boolean) => {
    const delta = p - previous;
    previous = p;
    if (reduced || !o.enabled || !p) {
      z = v = 0;
      return 0;
    }
    if (o.freeze) return (Math.tanh(z) * o.limit) / 100;
    v +=
      Math.max(-1, Math.min(1, delta * o.sensitivity * 14)) *
      o.response *
      o.inertia *
      14;
    const w = (6300 / o.duration) * Math.sqrt((1 + o.stiffness) / o.weight);
    for (let time = Math.min(dt, 0.15); time > 0; time -= 0.005) {
      const h = Math.min(0.005, time);
      v -= h * (w * w * z + 2 * w * o.damping * v);
      z += v * h;
    }
    if (Math.abs(z) + Math.abs(v) < 0.0005) z = v = 0;
    return (Math.tanh(z) * o.limit) / 100;
  };
}
// Material coordinates in world units. A skewed ridge and two broad valleys
// exchange weight as the cloth settles. No wall-clock phase drives the shape.
export function field(
  d: Draft,
  o: Draping,
  progress: number,
  travel: number,
  motion: number,
  onset: number,
  power: number,
) {
  const span = Math.min(d.width, d.height),
    a = (o.direction * Math.PI) / 180;
  const ca = Math.cos(a),
    sa = Math.sin(a),
    size = span * o.wavelength * (0.88 + 0.35 * o.bending);
  const gain = smooth((progress - onset) / (1 - onset)) ** power;
  const depth = (span * o.depth) / 100;
  const edge =
    progress * d.height +
    travel * (d.rows.length * d.pitch - d.height) +
    span * o.tension * smooth(travel / 0.75);
  const bell = (x: number) => 1 / (1 + x * x);
  return (x: number, y: number) => {
    const free = smooth((edge - y) / (span * o.tension));
    const u = (x * ca + y * sa) / size,
      v = (y * ca - x * sa) / size;
    const bias = o.asymmetry * (0.18 * Math.sin(4 * v + 0.4) + 0.12 * v);
    const profile = (offset: number) => {
      const ridge = u - bias - 0.14 + offset * 2;
      const shape =
        0.96 * bell(6 * ridge) -
        0.73 * bell(8 * (ridge + 0.32 + 0.08 * Math.sin(3 * v))) +
        0.48 * bell(5 * (u + 0.65 + 0.2 * v)) -
        0.5 * bell(6 * (u - 0.55 + 0.1 * v)) +
        0.25 * Math.sin(4 * v + u);
      return (
        gain *
        free *
        depth *
        Math.tanh(
          (shape * o.amplitude * o.rest * o.weight ** 0.3 +
            offset * 14 * bell(3 * (ridge + 0.15))) /
            (1 + o.stiffness),
        )
      );
    };
    const rest = profile(0),
      limit = (span * o.limit) / 100;
    return motion
      ? rest + Math.max(-limit, Math.min(limit, profile(motion) - rest))
      : rest;
  };
}

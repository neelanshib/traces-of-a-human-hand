import type { Draft, Options } from "./draft.ts";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
// Hermite knots keep the rate continuous across the four narrative beats.
export function rhythm(t: number, n: number, acceleration: number) {
  const x = [0, 0.15, 0.5, 0.9, 1],
    y = [0, Math.min(3 / n, 0.055), 0.31, 0.925, 1];
  const m = [0.04, Math.min(0.32, y[1] * 10), 1.14, 1.25, 0];
  const i = t < 0.15 ? 0 : t < 0.5 ? 1 : t < 0.9 ? 2 : 3;
  const h = x[i + 1] - x[i],
    u = clamp((t - x[i]) / h);
  const paced =
    y[i] +
    (y[i + 1] - y[i]) * ease(u) +
    h * u * (1 - u) * ((1 - u) * m[i] - u * m[i + 1]);
  return clamp(t + (paced - t) * acceleration);
}
export function beat(t: number, d: Draft, o: Options) {
  const n = d.rows.length,
    v = rhythm(t, n, o.acceleration) * n;
  const index = Math.min(n - 1, Math.floor(v)),
    insert = o.insertion / o.speed;
  const clock = (v - index) * (o.opening + insert + o.closing + o.packing);
  const open = ease(clock / o.opening),
    u = clamp((clock - o.opening) / insert);
  const close = ease((clock - o.opening - insert) / o.closing);
  const pack = ease((clock - o.opening - insert - o.closing) / o.packing);
  const travel = u * 0.76 + 0.24 * ease(u);
  return {
    index,
    open,
    close,
    pack,
    travel,
    shift: Math.min(0.44 * d.pitch, o.pack * d.diameter) * (1 - pack),
    done: Math.floor(v),
  };
}
export type Beat = ReturnType<typeof beat>;
export function crossing(
  d: Draft,
  b: Beat,
  o: Options,
  row: number,
  col: number,
  warpDiameter: number,
) {
  const tip = row === b.index;
  const distance = (warpDiameter + d.rows[row].diameter) * 0.5 * o.depth;
  const lift = d.sign(row, col) * distance;
  const gap = tip ? o.shed * (1 - b.close) : 0;
  return { warp: -lift * (0.5 + gap) * (tip ? b.open : 1), weft: 0.5 * lift };
}

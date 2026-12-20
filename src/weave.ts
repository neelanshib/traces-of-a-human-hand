import { pace } from "./tempo.ts";
import type { Draft, Options } from "./draft.ts";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
export function rhythm(
  t: number,
  _rows: number,
  acceleration: number,
  timing?: { initialSpeed?: number; exponent?: number },
) {
  if (t <= 0 || t >= 1) return clamp(t);
  return clamp(
    t + acceleration * (pace(t, timing?.initialSpeed, timing?.exponent) - t),
  );
}
export function beat(t: number, d: Draft, o: Options) {
  const n = d.rows.length,
    v = rhythm(t, n, o.acceleration, o) * n;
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

import type { Draft, Options } from "./draft.ts";
import { rhythm, type Beat } from "./weave.ts";

export const choreography = {
  wave: true,
  curve: true,
  zoom: true,
  tension: {
    amplitude: 0.28,
    radius: 5,
    lateral: 0.1,
    nearby: 0.78,
    damping: 1.25,
    lead: 1.1,
    trail: 1.45,
  },
  surface: {
    height: 6,
    direction: 1,
    asymmetry: 0.36,
    onset: 0.15,
    power: 1.05,
    softness: 0.34,
  },
  lens: {
    start: 1,
    end: 2,
    onset: 0.08,
    power: 1.34,
    responsive: 0.7,
    focal: 0.5,
    tracking: 1,
  },
};
export type Choreography = typeof choreography;
function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
// Distance is in warp pitches, matching the shader's cut from knot 0 to N+1.
export function response(
  d: Draft,
  b: Beat,
  col: number,
  p: number,
  c?: Choreography,
) {
  if (!c?.wave || !b.open || b.close === 1) return 0;
  const s = c.tension;
  const rank = d.rows[b.index].fromRight ? d.columns - col : col + 1;
  const delta = rank - b.travel * (d.columns + 1);
  const range = s.radius * (delta >= 0 ? s.lead : s.trail);
  const envelope =
    (1 - smooth(Math.abs(delta) / range)) ** (delta >= 0 ? 1 : s.damping);
  const weight =
    s.nearby + (1 - s.nearby) * (1 - smooth(Math.abs(delta) / 1.5));
  return (
    s.amplitude *
    envelope *
    weight *
    (0.38 + 0.62 * smooth((p - 0.08) / 0.34)) *
    b.open *
    (1 - b.close)
  );
}
export function framing(d: Draft, o: Options, p: number, c?: Choreography) {
  const edge = rhythm(p, d.rows.length, o.acceleration, o);
  const { surface: s, lens: l } = c ?? choreography;
  const short = Math.min(d.width, d.height);
  const softness = short * s.softness;
  const rise = smooth((edge - s.onset) / (1 - s.onset)) ** s.power;
  const height = c?.curve
    ? s.direction * Math.min(s.height / 100, 0.31 * s.softness) * short * rise
    : 0;
  const progress = smooth((p - l.onset) / (1 - l.onset)) ** l.power;
  const start = 1 + (l.start - 1) * smooth(p / 0.05);
  const factor = c?.zoom ? start + (l.end - start) * progress : 1;
  // Keep the active row in view as the window contracts. Bias portrait framing
  // towards the unwoven side, returning to the bottom edge at completion.
  const portrait = smooth(1 - d.width / d.height);
  // Anchor the visible band using continuous pick progress. Anticipate
  // packing near the bottom so the last insertion remains in the window.
  const tracked =
    edge + (1 - edge) * smooth(edge) * (0.68 + 0.17 * portrait * l.responsive);
  const bias = (l.focal - 0.5) * 4 * edge * (1 - edge);
  const anchor = Math.max(
    0,
    Math.min(1, l.focal * (1 - l.tracking) + (tracked + bias) * l.tracking),
  );
  const top = d.height * (1 - 1 / factor) * anchor;
  return {
    height,
    edge: edge * d.height,
    softness,
    asymmetry: s.asymmetry,
    factor,
    top,
  };
}

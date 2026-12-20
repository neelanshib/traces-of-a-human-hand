export const tempo = {
  distance: 292.5,
  multiplier: 1,
  initialSpeed: 0.2,
  exponent: 2.4,
};
export const alignment = 1.3;
export function positionAt(y: number, h: number, max: number) {
  const split = h * alignment;
  return y <= split
    ? Math.max(0, (100 * y) / split)
    : 100 + 500 * Math.min(1, (y - split) / Math.max(1, max - split));
}
export function scrollAt(v: number, h: number, max: number) {
  const split = h * alignment;
  return v <= 100
    ? (split * v) / 100
    : split + ((max - split) * (v - 100)) / 500;
}
export function pace(
  t: number,
  initialSpeed = tempo.initialSpeed,
  exponent = tempo.exponent,
) {
  if (t >= 1) return 1;
  const x = Math.max(0, Math.min(1, t));
  // Decelerate to rest over only the last two percent. Match position
  // and first derivative at the join and preserve the exact endpoint.
  const u = Math.max(0, (x - 0.98) / 0.02);
  const p = Math.min(1, x + 0.02 * u * u * (1 - u));
  return p === 1 ? 1 : initialSpeed * p + (1 - initialSpeed) * p ** exponent;
}

export const lensDefaults = {
  enabled: true,
  onset: 80,
  threshold: 85,
  expand: 500,
  collapse: 360,
  diameter: 300,
  responsive: true,
  magnification: 3.5,
  border: 1,
  color: "#efe4d2",
  shadow: 0.16,
  damping: 15,
  resolution: 8,
  fibres: 1,
  scale: 1,
  bias: 1,
  contact: 1,
  adaptive: true,
  hold: 400,
  mobile: 160,
  offset: 106,
  slop: 10,
  explore: true,
  distance: 100,
  zoom: 2,
  compare: false,
  freeze: false,
};
export type Lens = typeof lensDefaults;
export function diameter(o: Lens, w: number, h: number, touch: boolean) {
  const d =
    w < 700
      ? o.mobile
      : o.diameter *
        (!o.responsive ? 1 : w >= 1600 ? 1.2 : w <= 1024 ? 0.8 : 1);
  return Math.min(d, Math.min(w, h) * (touch || w < 700 ? 0.48 : 0.82));
}
export function available(o: Lens, completion: number) {
  if (!o.enabled || completion <= 0) return 0;
  const start = Math.min(o.onset, o.threshold - 0.01);
  const a = Math.min(
    1,
    Math.max(0, (100 * completion - start) / (o.threshold - start)),
  );
  return a * a * (3 - 2 * a);
}
export function textilePoint(
  x: number,
  y: number,
  w: number,
  zoom: number,
  top: number,
) {
  return { x: w / 2 + (x - w / 2) / zoom, y: top + y / zoom };
}
export function region(
  center: number,
  radius: number,
  pitch: number,
  count: number,
) {
  const start = Math.max(0, Math.floor((center - radius) / pitch) - 3);
  const end = Math.min(count, Math.ceil((center + radius) / pitch) + 3);
  return { start, count: Math.max(0, end - start) };
}
export function weaveEnd(max: number, h: number, o: Lens) {
  return max - (o.explore ? Math.round((h * o.distance) / 100) : 0);
}

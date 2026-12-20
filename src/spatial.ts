import type { World } from "./geometry.ts";
export const initial = {
  diameter: 9,
  variation: 2.5,
  twist: 1,
  plies: 3,
  density: 55,
  fuzz: 1,
  roughness: 0.88,
  detail: 0.8,
  blue: 55,
  front: 0.21,
  back: 0.26,
  range: 1,
  perspective: 1,
  zoom: 1,
  convergence: 1,
  normalise: 1,
  timing: 0.5,
  final: 1,
  spacing: 1,
  tension: 1,
  direction: 35,
  power: 2.25,
  ambient: 1.02,
  shadow: 0.6,
};
export type Parameters = typeof initial;
export function identify(w: World) {
  return w.map((r) => ({
    id: r.id,
    seed: r.id * 137.51,
    colour: r.dye,
    twist: 1 + r.points[6].grain * 0.062,
    grain: r.points[4].grain,
    layer: Math.min(
      1,
      Math.max(-1, (r.scale - 0.93) * 1.8 + r.points[8].grain * 0.48),
    ),
    physical: 0,
    projected: 0,
    initialZ: 0,
    z: 0,
    targetZ: 0,
  }));
}
export type Layers = ReturnType<typeof identify>;
export function projectLayers(
  layers: Layers,
  s: Parameters,
  progress: number,
  phases?: number[],
) {
  for (const a of layers) {
    const progressLocal = phases?.[a.id - 1] ?? progress;
    const t =
      progressLocal < s.timing
        ? (0.5 * progressLocal) / s.timing
        : 0.5 + (0.5 * (progressLocal - s.timing)) / (1 - s.timing);
    const smooth = t * t * (3 - 2 * t);

    a.initialZ = a.layer * (a.layer > 0 ? s.front : s.back) * s.range;
    a.z = a.targetZ + (a.initialZ - a.targetZ) * (1 - smooth) ** s.convergence;
    a.physical = s.diameter * (1 + s.variation * 0.01 * a.grain);
    const lens =
      s.perspective * a.z * (1 - smooth) ** Math.max(0, s.normalise - 1);
    a.projected = (a.physical * (1 + (s.final - 1) * smooth)) / (1 - lens);
  }
}

export const defaults = {
  count: 168,
  length: 100,
  upper: 37,
  side: 97,
  space: 46,
  brightness: 62,
  density: 65,
  variation: 23,
  detail: 0.8,
  thickness: 3.6,
  segments: 42,
  curvature: 1,
  gravity: 850,
  damping: 7,
  bend: 0.22,
  stiffness: 30,
  radius: 90,
  strength: 1,
  maximum: 320,
  iterations: 5,
  threshold: 0.12,
};
export type Settings = typeof defaults;
export const presets = {
  "Lightweight yarn": defaults,
  "Soft flexible thread": {
    ...defaults,
    gravity: 500,
    bend: 0.07,
    damping: 7.6,
    stiffness: 28,
    strength: 1.2,
  },
  "Heavier cord": {
    ...defaults,
    gravity: 1300,
    bend: 0.52,
    damping: 8,
    stiffness: 36,
    strength: 0.65,
  },
};
export const visuals = {
  "Fine yarn": { thickness: 2.2, detail: 0.6 },
  "Medium yarn": { thickness: 3.6, detail: 0.8 },
  "Close-up yarn": { thickness: 4.8, detail: 0.95 },
};

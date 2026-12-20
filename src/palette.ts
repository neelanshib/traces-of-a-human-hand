import type { Color } from "three";

export const cotton = {
  indigo: "#284B80",
  ivory: "#DCD0B8",
  shadedIvory: "#C5B79F",
} as const;

export type DyeOverride = { indigo?: string; ivory?: string };

// Set diffuse reflectance in linear space before depth, twist and fibre shading.
// The panel's default brightness (55) leaves the selected dye unchanged.
export function applyDye(
  target: Color,
  indigo: boolean,
  original: string,
  settings: DyeOverride & { blue: number },
) {
  if (!indigo) return target.set(settings.ivory ?? original);
  return target
    .set(settings.indigo ?? cotton.indigo)
    .multiplyScalar(2 ** ((settings.blue - 55) / 80));
}

import { chart, design, figured, lifts } from "./textile.ts";
// +1 places the weft towards the viewer. Repeat dimensions are independent of the camera.
export const plain = [
  [1, -1],
  [-1, 1],
];
export const patterns = {
  [figured]: { matrix: plain, weft: "B" },
  "Plain · indigo bands": { matrix: plain, weft: "IIIIIBIBIIIIIBBB" },
  "Plain · ivory": { matrix: plain, weft: "I" },
  "Twill · test": {
    matrix: [
      [1, 1, -1, -1],
      [-1, 1, 1, -1],
      [-1, -1, 1, 1],
      [1, -1, -1, 1],
    ],
    weft: "IB",
  },
};
export const warpSequence = "IIBBIIIBIB";
export const loom = {
  rows: 0,
  diameter: 1,
  spacing: 1.075,
  shed: 0.22,
  depth: 1.04,
  speed: 1,
  pack: 0.23,
  opening: 14,
  insertion: 60,
  closing: 14,
  packing: 12,
  acceleration: 1,
  detail: 1,
};
export type Options = typeof loom & {initialSpeed?:number,exponent?:number};
export function draft(
  width: number,
  height: number,
  warp: string[],
  diameter: number,
  o: Options,
  preset: keyof typeof patterns,
  right: boolean,
  motif = design,
) {
  const pattern = patterns[preset],
    columns = warp.length;
  const yarn = diameter * o.diameter;
  const count = Math.max(
    2,
    Math.min(
      600,
      Math.floor(height / (1.06 * yarn)),
      o.rows || Math.ceil(height / (yarn * o.spacing)),
    ),
  );
  const pitch = height / count;
  const rows = Array.from({ length: count }, (_, i) => ({
    id: "pick-" + i,
    y: (i + 0.5) * pitch,
    fromRight: Boolean(i % 2) !== right,
    indigo: pattern.weft[i % pattern.weft.length] === "B",
    seed: 37.19 * (i + 1),
    diameter: yarn,
  }));
  const grid =
    preset === figured ? chart(width, height, columns, count, motif) : null;
  const repeat = grid ? lifts(grid, count) : pattern.matrix;
  return {
    figured: !!grid,
    rows,
    columns,
    warp,
    width,
    height,
    pitch,
    diameter,
    step: width / columns,
    repeat,
    sign: (row: number, col: number) =>
      repeat[row % repeat.length][col % repeat[0].length],
  };
}
export type Draft = ReturnType<typeof draft>;

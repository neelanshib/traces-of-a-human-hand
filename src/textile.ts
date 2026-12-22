// Dimensioned from indigo_textile_pattern.svg (1000 × 1400). Coordinates
// describe the motif skeleton only. Each crossing is resolved into a lift.
export const figured = "Indigo diamonds";
export const design = {
  primary: 1,
  secondary: 1,
  spacing: 1,
  panel: 1,
  border: 1,
  repeats: 0,
};
export type Design = typeof design;
const bands = [
  [0, 12],
  [20, 23],
  [43, 48],
  [154, 159],
  [170, 173],
  [194, 206],
  [214, 217],
];
const rings = [
  [206, 161, 5],
  [185, 144, 2],
  [164, 127, 12],
  [127, 98, 3],
  [99, 76, 5],
];
function folded(x: number, period: number) {
  return Math.abs(x - period * Math.round(x / period));
}
function diamond(x: number, y: number, w: number, h: number) {
  return (x * h + y * w - w * h) / Math.hypot(w, h);
}
export function chart(
  width: number,
  height: number,
  columns: number,
  count: number,
  s: Design,
) {
  const dx = width / columns,
    dy = height / count;
  // One uniform scale in both axes. Phone framing favours the central
  // field. Extra ground remains beyond the final camera on wide screens.
  const portrait = Math.min(1, Math.max(0, (1.06 - width / height) / 0.57));
  const unit = s.repeats
    ? (height * 0.8) / (s.repeats * 350 * s.spacing)
    : Math.min(
        (width * (0.794 + 0.49 * portrait)) / 1000,
        (height * 0.8) / 350,
      );
  const cell = dx / unit;
  const pitch = 350 * s.spacing;
  const phase =
    (Math.max(1, Math.round((0.8 * height) / unit / pitch)) % 2 === 0
      ? 0.5
      : 0) * pitch;
  // The camera finishes pinned to the bottom, so centre the repeat in
  // the last 80% of the field. No resampling when progress changes.
  const xAt = (i: number) => Math.abs((i + 0.5 - columns / 2) * cell);
  const border = (x: number) =>
    bands.some(
      ([lo, hi]) =>
        Math.abs(500 - x - (lo + hi) / 2) <=
        Math.max(0.502 * cell, ((hi - lo) * s.border) / 2),
    );
  const inside = (x: number) =>
    x <= 220 * s.primary ||
    Math.abs(x - 250) < 12 * s.secondary ||
    Math.abs(x - 398) < 48 * s.panel ||
    border(x) ||
    Math.abs(x - 466) <= 8;
  const blue = Array.from({ length: columns }, (_, i) => {
    const x = xAt(i);
    return (
      !inside(x) || (x < 202 * s.primary && Math.round(x / cell) % 12 === 9)
    );
  });
  function motif(i: number, j: number) {
    const x = xAt(i),
      y = ((j + 0.5) * dy - height * 0.6) / unit + phase;
    if (border(x)) return true;
    const half = Math.max(0.65 * cell, (0.63 * dy) / unit);
    if (Math.abs(x - 466) <= 8)
      return Math.abs(folded(y, 24) - 0.75 * (474 - x)) <= Math.max(1.56, half);
    const side = Math.abs(x - 398) / s.panel;
    if (side <= 48) {
      const v = folded(y, 100 * s.panel) / s.panel;
      return (
        Math.abs(diamond(side, v, 41, 45)) <= Math.max(2, half / s.panel) ||
        Math.abs(diamond(side, v, 29, 32)) <= Math.max(1, half / s.panel) ||
        (diamond(side, v, 17, 19) <= 0 && diamond(side, v, 6, 7) > 0)
      );
    }
    const small = Math.abs(x - 250) / s.secondary;
    if (small <= 12) {
      const v = folded(y, 70) / s.secondary;
      return (
        diamond(small, v, 10, 11) <= Math.max(0, half - 3) &&
        diamond(small, v, 4, 5) > 0
      );
    }
    const u = x / s.primary,
      v = folded(y, pitch) / s.primary;
    if (u > 220) return false;
    if ((220 - u) / 30 + (pitch / (2 * s.primary) - v) / 24 <= 1) return true;
    if (
      rings.some(
        ([w, h, line]) =>
          Math.abs(diamond(u, v, w, h)) <= Math.max(line / 2, half / s.primary),
      )
    )
      return true;
    return (
      diamond(u, v, 66, 51) <= 0 &&
      (diamond(u, v, 42, 32) > 0 || diamond(u, v, 18, 14) <= 0)
    );
  }
  return { blue, motif, pitch: pitch * unit, unit };
}
export function lifts(map: ReturnType<typeof chart>, count: number) {
  // Eight-end satin binding with a step of three. Each row and column
  // contains both tie directions, limiting floats on either face to seven.
  const desired = Array.from({ length: count }, (_, j) =>
    map.blue.map((blue, i) =>
      blue ? ((i + j) % 2 ? 1 : -1) : map.motif(i, j) ? -1 : 1,
    ),
  );
  const result = desired.map((line, j) =>
    line.map((sign, i) => {
      const tie = (j + 3 * i) % 8;
      if (tie === 0) return -1;
      if (tie === 4) return 1;
      return sign;
    }),
  );
  // Restore design crossings where adjacent interlacements already bind the yarn.
  for (let j = 0; j < count; j++)
    for (let i = 0; i < map.blue.length; i++) {
      const sign = desired[j][i];
      if (result[j][i] === sign) continue;
      function run(dx: number, dy: number) {
        let length = 1;
        for (const dir of [-1, 1])
          for (
            let k = 1;
            k <= 7 && result[j + k * dy * dir]?.[i + k * dx * dir] === sign;
            k++
          )
            length++;
        return length;
      }
      if (run(1, 0) <= 7 && run(0, 1) <= 7) result[j][i] = sign;
    }
  return result;
}

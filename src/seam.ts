import type { Draft } from "./draft.ts";
// The tension wave reaches six picks below the shed. Join at the next
// untouched knot and resume the aligned grid strictly below that point.
export function seamAt(
  d: Draft,
  active: number,
  steps: number,
  progress: number,
) {
  if (progress === 0) return { last: -1, first: 0 };
  const last = Math.min(d.rows.length + 1, active + 8);
  const y = (last - 0.5) * d.pitch;
  const first = Math.min(
    steps,
    1 + Math.floor((steps * (y + 10)) / (d.height + 20)),
  );
  return { last, first };
}

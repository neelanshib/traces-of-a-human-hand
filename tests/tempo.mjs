import assert from "node:assert/strict";
import test from "node:test";
import { positionAt, scrollAt, tempo, pace } from "../src/tempo.ts";
import { rhythm } from "../src/weave.ts";

test("55% shorter weave preserves alignment and reversible scroll", () => {
  for (const h of [720, 844, 1080]) {
    const max = h * (1.3 + (tempo.distance * tempo.multiplier) / 100);
    assert.ok(Math.abs((max - 1.3 * h) / (6.5 * h) - 0.45) < 1e-10);
    assert.equal(positionAt(h * 1.3, h, max), 100);
    for (let v = 600; v >= 0; v--)
      assert.ok(Math.abs(positionAt(scrollAt(v, h, max), h, max) - v) < 1e-9);
  }
});
test("default pace and linear comparison", () => {
  for (const t of [0, 0.15, 0.35, 0.6, 0.85, 0.98, 1]) {
    assert.ok(Math.abs(rhythm(t, 232, 1) - (0.2 * t + 0.8 * t ** 2.4)) < 1e-10);
    assert.equal(rhythm(t, 232, 0), t);
  }
});
test("settling stays continuous and progresses through the final pick", () => {
  for (const speed of [0.05, 0.2, 0.8])
    for (const exponent of [1, 2.4, 4]) {
      let last = 0;
      for (let i = 1; i <= 10000; i++) {
        const p = pace(i / 10000, speed, exponent);
        assert.ok(p > last && p - last < 0.001);
        last = p;
      }
      assert.equal(last, 1);
    }
});

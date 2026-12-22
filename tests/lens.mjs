import test from "node:test";
import assert from "node:assert/strict";
import {
  lensDefaults as o,
  available,
  region,
  diameter,
  textilePoint,
  weaveEnd,
} from "../src/lens.ts";
import { positionAt } from "../src/tempo.ts";
import { beat } from "../src/weave.ts";
import { loom, draft } from "../src/draft.ts";
import { figured } from "../src/textile.ts";
import { framing, choreography } from "../src/choreography.ts";
test("lens unlocks on actual completed picks in both directions", () => {
  const values = [0.79, 0.8, 0.825, 0.85, 0.9, 0.95, 1];
  for (const f of [...values, ...values.reverse()])
    assert.ok(
      Math.abs(available(o, f) - (f <= 0.8 ? 0 : f >= 0.85 ? 1 : 0.5)) < 1e-10,
    );
  assert.equal(available({ ...o, enabled: false }, 1), 0);
});
for (const [width, height, n] of [
  [390, 844, 174],
  [820, 1080, 330],
  [1280, 720, 330],
  [1920, 1080, 358],
]) {
  test("registered crop through accelerated weaving at " + width, () => {
    const d = draft(
      width,
      height,
      Array(n).fill("I"),
      width / n / 1.12,
      loom,
      figured,
      false,
    );
    let prev = 0;
    for (let i = 790; i <= 1000; i++) {
      const q = i / 1000,
        b = beat(q, d, loom),
        f = framing(d, loom, q, choreography);
      const strength = available(o, b.done / d.rows.length);
      assert.ok(strength >= prev);
      if (i === 850) assert.equal(strength, 0);
      if (i === 1000) assert.equal(strength, 1);
      prev = strength;
      for (const x of [0, width * 0.27, width / 2, width])
        for (const y of [0, height / 2, height]) {
          const p = textilePoint(x, y, width, f.factor, f.top);
          assert.ok(
            Math.abs((p.x - width / 2) * f.factor + width / 2 - x) < 1e-8,
          );
          assert.ok(Math.abs((p.y - f.top) * f.factor - y) < 1e-8);
          const radius =
            diameter(o, width, height, false) /
            (2 * f.factor * o.magnification);
          for (const [center, pitch, count] of [
            [p.x, d.step, n],
            [p.y, d.pitch, d.rows.length],
          ]) {
            const band = region(center, radius, pitch, count);
            assert.ok(band.start * pitch <= Math.max(0, center - radius));
            assert.ok(
              (band.start + band.count) * pitch >=
                Math.min(count * pitch, center + radius) - 1e-8,
            );
            assert.ok(band.count < count);
          }
        }
    }
  });
  test(
    "exploration preserves duration and holds final frame at " + width,
    () => {
      const end = Math.round(height * 4.225);
      assert.equal(weaveEnd(end + Math.round(1.5*height), height, o), end);
      assert.equal(weaveEnd(end, height, { ...o, explore: false }), end);
      assert.equal(positionAt(end + height, height, end), 600);
      assert.equal(positionAt(end, height, end), 600);
    },
  );
}
test("responsive lens diameters", () => {
  assert.deepEqual(
    [390, 820, 1280, 1920].map((w) => diameter(o, w, 850, w < 1000)),
    [160, 240, 300, 360],
  );
});

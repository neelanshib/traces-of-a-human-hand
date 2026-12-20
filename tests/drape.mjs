import test from "node:test";
import assert from "node:assert/strict";
import { field, natural, spring, extend, tour } from "../src/drape.ts";
import { draft, loom } from "../src/draft.ts";
import { figured } from "../src/textile.ts";
const o = natural;
test("scroll impulses settle exactly after abrupt stops in either direction", () => {
  const advance = spring();
  for (const p of [0.15, 0.35, 0.6, 0.85, 1, 1.5, 2, 1.3, 0.75, 0.15]) {
    let z = advance(p, 1 / 60, o, false);
    assert.ok(Math.abs(z) > 0 && Math.abs(z) <= o.limit / 100);
    for (let i = 0; i < 200; i++) z = advance(p, 1 / 60, o, false);
    assert.equal(z, 0);
  }
  assert.equal(advance(1, 0.01, o, true), 0);
});
for (const [w, h, n] of [
  [1280, 720, 330],
  [820, 1024, 330],
  [390, 844, 174],
]) {
  const d = draft(w, h, Array(n).fill("I"), w / n / 1.12, loom, figured, false);
  const e = extend(d, o);
  test("continuous binding and pick identity " + w, () => {
    assert.equal(e.warp, d.warp);
    assert.ok(e.rows.length > d.rows.length);
    for (let j = 0; j < e.rows.length; j++) {
      if (j < d.rows.length) {
        assert.equal(e.rows[j], d.rows[j]);
        assert.deepEqual(e.repeat[j], d.repeat[j]);
      }
      if (j) assert.notEqual(e.rows[j].fromRight, e.rows[j - 1].fromRight);
      assert.equal(e.rows[j].y, (j + 0.5) * d.pitch);
      for (let i = 0; i < n; i++) {
        if (j >= 7 && e.sign(j, i) === e.sign(j - 1, i))
          assert.ok(
            [2, 3, 4, 5, 6, 7].some((k) => e.sign(j - k, i) !== e.sign(j, i)),
            "float at " + j + "," + i,
          );
      }
    }
  });
  test("cohesive folds confined to the finished region " + w, () => {
    for (const q of [0, 0.15, 0.35, 0.6, 0.85, 1]) {
      const z = field(d, o, q, 0, 0, 0.15, 1.05);
      assert.ok(Math.abs(z(0, h * q)) === 0);
      assert.ok(Math.abs(z(0, h)) === 0);
      const points = Array.from({ length: 100 }, (_, i) =>
        z(w * (i / 100 - 0.5), (q * h) / 2),
      );
      assert.ok(Math.max(...points) <= (Math.min(w, h) * o.depth) / 100);
      assert.equal(Math.max(...points) > Math.min(...points), q > 0.15);
    }
  });
  test("finite exploration camera reversible and aligned " + w, () => {
    const frames = Array.from({ length: 101 }, (_, i) => tour(e, o, i / 100));
    assert.equal(frames[0].top, h / 2);
    assert.equal(frames[77].exit, 0);
    assert.equal(frames[75].factor, 2);
    assert.equal(frames[100].exit, 1);
    assert.ok(
      Math.abs(
        ((frames[100].end - frames[100].top) * frames[100].factor) / h -
          frames[100].edge,
      ) < 1e-9,
    );
    for (let i = 100; i >= 0; i--)
      assert.deepEqual(tour(e, o, i / 100), frames[i]);
  });
}

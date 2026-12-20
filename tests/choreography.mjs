import test from "node:test";
import assert from "node:assert/strict";
import { choreography as c, framing, response } from "../src/choreography.ts";
import { draft, loom } from "../src/draft.ts";
import { beat } from "../src/weave.ts";
const sample = (w, h, n) =>
  draft(
    w,
    h,
    Array(n).fill("I"),
    w / n / 1.2,
    loom,
    "Plain · indigo bands",
    false,
  );
test("response mirrors the shuttle-free tip, dies away and stays local", () => {
  const d = sample(1338, 901, 223);
  const b = {
    ...beat(0.5, d, loom),
    index: 0,
    travel: 0.25,
    open: 1,
    close: 0,
  };
  for (let i = 0; i < d.columns; i++) {
    const force = response(d, b, i, 0.5, c);
    assert.equal(
      force,
      response(d, { ...b, index: 1 }, d.columns - 1 - i, 0.5, c),
    );
    if (Math.abs(i - 55) > 8) assert.equal(force, 0);
  }
  assert.ok(response(d, b, 55, 0.5, c) > response(d, b, 53, 0.5, c));
  assert.equal(response(d, { ...b, close: 1 }, 55, 0.5, c), 0);
  assert.equal(response(d, b, 55, 0.5, { ...c, wave: false }), 0);
});
for (const [w, h, n] of [
  [1338, 901, 223],
  [768, 1024, 200],
  [390, 844, 130],
])
  test("continuous framing and stable boundary " + w, () => {
    const d = sample(w, h, n);
    let last = 1;
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000;
      const f = framing(d, loom, t, c),
        b = beat(t, d, loom);
      const row = (d.rows[b.index].y + b.shift - f.top) * f.factor;
      assert.ok(row >= 0 && row <= h);
      assert.ok(f.factor >= last && f.factor - last < 0.001);
      assert.ok(f.top >= 0 && f.top + h / f.factor <= h + 0.0001);
      if (t <= 0.15) assert.equal(f.height, 0);
      last = f.factor;
    }
    assert.equal(last, 1.25);
    assert.ok(Math.abs(framing(d, loom, 0.5, c).factor - 1.1) < 0.015);
    assert.equal(framing(d, loom, 1, { ...c, curve: false }).height, 0);
    assert.equal(framing(d, loom, 1, { ...c, zoom: false }).factor, 1);
    assert.equal(framing(d, loom, 1).height, 0);
    assert.equal(framing(d, loom, 1).factor, 1);
  });

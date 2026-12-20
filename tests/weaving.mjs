import test from "node:test";
import { choreography } from "../src/choreography.ts";
import assert from "node:assert/strict";
import { initialCamera, plan, layoutScene, diameterAt } from "../src/camera.ts";
import { create } from "../src/geometry.ts";
import { frames } from "../src/framing.ts";
import { defaults } from "../src/config.ts";
import { contact } from "../src/tactile.ts";
import { handling } from "../src/tactile.ts";
import { initial, identify, projectLayers } from "../src/spatial.ts";
import { arrange } from "../src/transform.ts";
import { motion } from "../src/motion.ts";
import { loom, draft } from "../src/draft.ts";
import { beat, rhythm, crossing } from "../src/weave.ts";
import { cloth } from "../src/cloth.ts";
test("plain weave shoulders leave clearance between crossing centres", () => {
  // Sample the interpolated 4-segment mesh against elliptical cotton envelopes.
  for (const pitch of [1.06, 1.12, 1.2]) {
    const compact = Math.min(0.55, Math.max(0.32, 0.32 + 1.6 * (1.12 - pitch)));
    for (let j = 0; j <= 100; j++) {
      const x = j / 200,
        k = (x * 4) / pitch,
        i = Math.floor(k);
      function knot(n) {
        const u = Math.min(1, Math.max(0, (n / 4 - 0.17) / 0.66));
        return 1 - 2 * u * u * (3 - 2 * u);
      }
      const lift = knot(i) + (k - i) * (knot(i + 1) - knot(i));
      assert.ok(lift * loom.depth > Math.sqrt(1 - 4 * x * x) * (1 - compact));
    }
  }
});
test("four phases, packing and alternate directions", () => {
  const d = draft(
    120,
    120,
    Array(10).fill("I"),
    10,
    { ...loom, rows: 10 },
    "Plain · ivory",
    false,
  );
  const at = (x) => beat(x / 10, d, { ...loom, acceleration: 0 });
  assert.ok(at(0.07).open > 0 && at(0.07).travel === 0);
  assert.ok(at(0.45).travel > 0.45 && at(0.45).travel < 0.55);
  assert.ok(at(0.81).close > 0 && at(0.81).travel === 1);
  assert.ok(at(0.94).shift < at(0.81).shift);
  assert.equal(at(1).index, 1);
  assert.equal(d.rows[0].fromRight, false);
  assert.equal(d.rows[1].fromRight, true);
  assert.deepEqual(
    [d.sign(0, 0), d.sign(0, 1), d.sign(1, 0), d.sign(1, 1)],
    [1, -1, -1, 1],
  );
  for (const rows of [2, 60, 160, 300, 600]) {
    let last = 0;
    for (let k = 0; k <= 10000; k++) {
      const p = rhythm(k / 10000, rows, 1);
      assert.ok(p >= last);
      last = p;
    }
    assert.equal(last, 1);
  }
});
for (const [width, height] of [
  [1338, 901],
  [1920, 1080],
  [768, 1024],
  [390, 844],
])
  test(
    "persistent aligned endpoints and reversible crossing buffers " + width,
    () => {
      const cam = initialCamera(width),
        count = plan(width, cam).total;
      const w = create(width, height, { ...defaults, count }),
        layers = identify(w),
        a = contact(w, layers);
      layoutScene(w, width, height, defaults, Object.values(frames)[0], cam);
      arrange(w, 1, motion, width);
      projectLayers(layers, { ...initial, diameter: diameterAt(width) }, 1);
      a.render(handling, 1);
      const ordered = w.slice().sort((x, y) => x.warpX - y.warpX);
      const d = draft(
        width / cam.endZoom,
        height / cam.endZoom,
        ordered.map((r) => r.dye),
        diameterAt(width),
        loom,
        "Plain · indigo bands",
        false,
      );
      const view = cloth(a.displayed, layers);
      const history = new Map();
      for (const progress of [
        0, 0.1, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0.1, 0,
      ]) {
        const b = beat(progress, d, loom);
        const frame = view.update(
          { draft: d, settings: loom, progress, debug: false, camera: "Front", motion: choreography },
          initial,
          width,
        );
        const stride = frame.n + 3,
          buf = frame.texture.image.data.subarray(0, frame.count * stride * 4);
        if (history.has(progress))
          assert.ok(
            history
              .get(progress)
              .equals(Buffer.from(buf.buffer, 0, buf.byteLength)),
          );
        else history.set(progress, Buffer.from(buf.slice().buffer));
        for (let c = 0; c < count; c++) {
          assert.ok(
            Math.abs(buf[c * stride * 4] - ordered[c].points[0].x) < 0.001,
          );
          for (let r = 0; r < b.done; r++) {
            const warp = buf[4 * (c * stride + r + 1) + 2],
              weft = buf[4 * ((r + count) * stride + c + 1) + 2];
            const required =
              (layers[ordered[c].id - 1].projected + d.rows[r].diameter) / 2;
            assert.ok((weft - warp) * d.sign(r, c) >= required);
            assert.deepEqual(
              crossing(d, b, loom, r, c, required),
              crossing(d, beat(1, d, loom), loom, r, c, required),
            );
          }
        }
        if (progress === 1) {
          assert.equal(frame.count, count + d.rows.length);
          assert.ok(Math.abs(d.pitch * d.rows.length - d.height) < 1e-6);
        }
      }
      view.dispose();
    },
  );

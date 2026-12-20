import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/geometry.ts";
import { defaults } from "../src/config.ts";
import { identify, initial, projectLayers } from "../src/spatial.ts";
import { arrange } from "../src/transform.ts";
import { disturb } from "../src/pointer.ts";
import { step } from "../src/physics.ts";

const foundation = create(1338, 901, { ...defaults, count: 96 });
const all = identify(foundation);
projectLayers(all, initial, 0);
for (const count of [48, 60, 72, 84, 96])
  test(count + " ends keep the same material and a reversible warp", () => {
    const c = { ...defaults, count };
    const w = create(1338, 901, c),
      refs = w.slice();
    const layers = identify(w);
    projectLayers(layers, initial, 0);
    assert.deepEqual(layers, all.slice(0, count));
    const loose = structuredClone(w);
    for (const [i, r] of w.entries()) {
      assert.deepEqual(r.points, foundation[i].points);
      assert.ok(layers[i].projected >= 7 && layers[i].projected < 11.55);
    }
    for (const progress of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) {
      projectLayers(layers, initial, progress);
      arrange(w, progress);
      for (const [i, r] of w.entries()) {
        assert.equal(r, refs[i]);
        assert.equal(r.dye, all[i].colour);
        if (progress === 1) {
          assert.equal(layers[i].z, 0);
          assert.ok(Math.abs(layers[i].projected - 9) < 0.25);
          for (const p of r.points)
            assert.ok(Math.abs(p.x - (1338 * (i + 0.5)) / count) < 1e-8);
        }
      }
    }
    assert.deepEqual(w, loose);
    disturb(w, c, { x: 0, y: 160, time: 0 }, { x: 1000, y: 160, time: 300 });
    assert.ok(w.some((r) => r.awake));
    for (let i = 0; i < 360; i++) step(w, c);
    assert.deepEqual(w, loose);
  });

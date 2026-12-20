import test from "node:test";
import assert from "node:assert/strict";
import { frames, frameYarn } from "../src/framing.ts";
import { defaults } from "../src/config.ts";
import { create } from "../src/geometry.ts";
import { arrange } from "../src/transform.ts";
import { identify, initial, projectLayers } from "../src/spatial.ts";
import { step } from "../src/physics.ts";
import { disturb } from "../src/pointer.ts";
for (const [name, f] of Object.entries(frames))
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
  ]) {
    test(name + " " + width, () => {
      const c = { ...defaults, count: 72, upper: f.upper };
      const w = create(width, height, c),
        refs = w.slice(),
        layers = identify(w);
      const before = structuredClone(layers);
      frameYarn(w, width, height, c, f);
      arrange(w, 0);
      const loose = structuredClone(w);
      const clearance = () => {
        let min = Infinity;
        for (const r of w)
          for (const a of r.points) {
            const dx =
              Math.abs(a.x - (width * f.x) / 100) -
              width * (width < 700 ? 0.275 : 0.25);
            const dy =
              Math.abs(a.y - (height * f.y) / 100) -
              Math.min(height * 0.157, width * 0.135 + (width < 700 ? 32 : 0));
            min = Math.min(min, Math.max(dx, dy));
          }
        return min;
      };
      const rest = clearance();
      let nearest = rest;
      const y = (height * f.y) / 100;
      for (let i = 0; i < 360; i++) {
        if (i < 30)
          disturb(
            w,
            c,
            { x: (width * i) / 30, y, time: i * 8 },
            { x: (width * (i + 1)) / 30, y, time: (i + 1) * 8 },
          );
        step(w, c);
        nearest = Math.min(nearest, clearance());
      }
      console.log(
        name,
        width,
        "clearance",
        rest.toFixed(1),
        nearest.toFixed(1),
      );
      assert.ok(rest > 6 && nearest > 6);
      assert.deepEqual(w, loose);
      for (const t of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) {
        arrange(w, t);
        projectLayers(layers, initial, t);
        w.forEach((r, i) => {
          assert.equal(r, refs[i]);
          assert.equal(r.dye, before[i].colour);
          assert.equal(r.warpX, (width * (i + 0.5)) / 72);
          for (const a of r.points) assert.ok(Number.isFinite(a.x + a.y));
          if (t === 1) {
            assert.equal(layers[i].z, 0);
            assert.ok(Math.abs(layers[i].projected - 9) < 0.25);
            for (const p of r.points) assert.equal(p.x, r.warpX);
          }
        });
      }
      assert.deepEqual(w, loose);
    });
  }

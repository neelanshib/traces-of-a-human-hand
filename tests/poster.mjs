import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/physics.ts";
import { defaults } from "../src/config.ts";
import { frames } from "../src/framing.ts";
import {
  initialCamera,
  diameterAt,
  layoutScene,
  plan,
  zoomAt,
  visibleCount,
} from "../src/camera.ts";
import { arrange } from "../src/transform.ts";
import { motion } from "../src/motion.ts";
import { identify, initial, projectLayers } from "../src/spatial.ts";
for (const [width, h] of [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [430, 932],
  [390, 844],
  [360, 800],
])
  test("poster " + width, () => {
    const cam = initialCamera(width),
      { total, pitch } = plan(width, cam);
    const w = create(width, h, { ...defaults, count: total }),
      layers = identify(w);
    layoutScene(w, width, h, defaults, Object.values(frames)[0], cam);
    const ids = w.map((r) => [r.id, r.dye, r.warpX]);
    assert.equal(new Set(w.map((r) => r.id)).size, total);
    const checkpoints = new Map();
    for (const t of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) {
      const phases = [];
      arrange(w, t, motion, width, phases);
      projectLayers(
        layers,
        { ...initial, diameter: diameterAt(width) },
        t,
        phases,
      );
      const zoom = zoomAt(cam, t),
        count = visibleCount(w, width, zoom);
      assert.deepEqual(
        w.map((r) => [r.id, r.dye, r.warpX]),
        ids,
      );
      const snapshot = JSON.stringify(
        w.map((r) => r.points.map((a) => [a.x, a.y])),
      );
      if (checkpoints.has(t)) assert.ok(checkpoints.get(t) === snapshot);
      checkpoints.set(t, snapshot);
      if (!t) assert.equal(count, cam.hero);
      if (t === 0.5) assert.ok(new Set(phases).size > total * 0.9);
      if (t === 1) {
        assert.equal(count, total);
        assert.ok(
          layers.every(
            (l) =>
              l.z === 0 &&
              Math.abs((l.projected * zoom) / cam.finalPx - 1) < 0.026,
          ),
        );
        assert.ok(pitch / cam.finalPx > 1.1 && pitch / cam.finalPx < 1.3);
        w.slice()
          .sort((a, b) => a.warpX - b.warpX)
          .forEach((r, i) => {
            assert.ok(r.points.every((a) => Math.abs(a.x - r.warpX) < 1e-6));
            assert.ok(
              Math.abs(
                width / 2 + (r.warpX - width / 2) * zoom - pitch * (i + 0.5),
              ) < 1e-6,
            );
            assert.ok(r.points[0].y < 0 && r.points.at(-1).y * zoom > h);
          });
      }
    }
  });

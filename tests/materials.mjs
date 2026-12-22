import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/geometry.ts";
import { defaults } from "../src/config.ts";
import { initial, identify, projectLayers } from "../src/spatial.ts";
import { arrange } from "../src/transform.ts";
import { step } from "../src/physics.ts";
import { disturb } from "../src/pointer.ts";
for (const count of [12, 168])
  test("depth and diameter, " + count, () => {
    const c = { ...defaults, count },
      s = { ...initial, diameter: count === 12 ? 9 : 3.6 };
    const world = create(1280, 720, c),
      layers = identify(world);
    projectLayers(layers, s, 0);
    const rest = structuredClone(layers);
    let spread = Infinity;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      arrange(world, t);
      projectLayers(layers, s, t);
      const diameters = layers.map((l) => l.projected);
      const lo = Math.min(...diameters),
        hi = Math.max(...diameters);
      console.log(count, t, lo.toFixed(3), hi.toFixed(3));
      assert.ok(hi - lo < spread);
      spread = hi - lo;
      layers.forEach((l, i) => {
        assert.equal(l.physical, rest[i].physical);
        assert.equal(l.colour, rest[i].colour);
        assert.equal(l.id, rest[i].id);
        assert.equal(l.twist, rest[i].twist);
        if (t === 1) {
          assert.equal(l.z, 0);
          assert.ok(Math.abs(l.projected / s.diameter - 1) < 0.05);
          for (const p of world[i].points)
            assert.equal(p.x, (1280 * (i + 0.5)) / count);
        }
      });
    }
    for (let frame = 0; frame <= 120; frame++) {
      const t = 1 - frame / 120;
      projectLayers(layers, s, t);
      arrange(world, t);
      if (frame % 12 === 0)
        disturb(
          world,
          c,
          { x: 0, y: 130, time: 0 },
          { x: 680, y: 130, time: 180 },
        );
      step(world, c);
      for (const r of world)
        for (const a of r.points) assert.ok(Number.isFinite(a.x + a.y));
    }
    assert.deepEqual(layers, rest);
  });

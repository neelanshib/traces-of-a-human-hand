import test from "node:test";
import assert from "node:assert/strict";
import { contact, nearest, isTap, handling } from "../src/tactile.ts";
import { create } from "../src/geometry.ts";
import { defaults } from "../src/config.ts";
import { identify } from "../src/spatial.ts";
const world = create(900, 900, { ...defaults, count: 2 });
const layers = identify(world);
world.forEach((r, i) => {
  layers[i].projected = 7;
  r.points.forEach((p, j) => {
    p.x = 100 + i * 12;
    p.y = 20 * j;
  });
});
const start = { x: 101, y: 410 };
test("segment picking between samples and missed pick", () => {
  assert.equal(nearest(world, layers, start, 1).index, 20.5);
  assert.equal(nearest(world, layers, { x: 70, y: 410 }, 6), undefined);
});
for (const t of [0, 0.25, 0.5, 0.75, 1])
  test("bounded transient pull and exact return " + t, () => {
    const original = JSON.stringify(world);
    const layer = contact(world, layers),
      s = handling;
    const hit = nearest(world, layers, start, 6);
    for (let i = 0; i < 3; i++) {
      layer.hold(hit, start, t, s);
      layer.move({ x: 401, y: 410 }, s, 1, 900);
      for (let j = 0; j < 60; j++) layer.tick(1 / 60, s, t);
      layer.render(s, t);
      const dx = layer.displayed[0].points[20].x - 100;
      assert.ok(dx > 0 && dx <= (t === 1 ? 1 : s.pull));
      if (t === 0) assert.ok(layer.displayed[1].points[20].x > 112);
      layer.release(s, i === 1);
      assert.ok(!layer.held);
      for (let j = 0; j < 100; j++) layer.tick(1 / 60, s, t);
      layer.render(s, t);
      assert.ok(JSON.stringify(layer.displayed) === original);
      assert.ok(JSON.stringify(world) === original);
    }
  });
test("tap threshold and pluck without drag", () => {
  assert.ok(isTap({ ...start, time: 0 }, { ...start, time: 160 }));
  assert.ok(!isTap({ ...start, time: 0 }, { ...start, y: 430, time: 160 }));
  assert.ok(!isTap({ ...start, time: 0 }, { ...start, time: 500 }));
  const a = contact(world, layers);
  a.hold(nearest(world, layers, start, 6), start, 0, handling);
  a.release(handling);
  a.tick(0.05, handling, 0);
  a.render(handling, 0);
  assert.ok(a.displayed[0].points[20].x > 100);
});

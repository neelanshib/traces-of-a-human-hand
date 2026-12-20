import test from "node:test";
import assert from "node:assert/strict";
import { defaults as c, presets } from "../src/config.ts";
import { create, step, clock, dt } from "../src/physics.ts";
import { disturb } from "../src/pointer.ts";

function sweep(w, s, speed = 1500) {
  for (let x = 0; x < 360; x += 10)
    disturb(
      w,
      s,
      { x, y: 110, time: 0 },
      { x: x + 10, y: 110, time: 10000 / speed },
    );
}
function run(
  s,
  speed,
  frames = 120,
  width = 390,
  height = 844,
  repeat = false,
) {
  const w = create(width, height, s);
  sweep(w, s, speed);
  let peak = 0,
    time = 0,
    error = 0,
    velocity = 0;
  const advance = clock();
  for (let f = 0; f < frames * 7; f++) {
    if (repeat && f < frames * 3 && f % 4 === 0) sweep(w, s);
    advance(1 / frames, () => {
      step(w, s);
      time += dt;
      for (const { points: p } of w) {
        assert.equal(p[0].x, p[0].rest);
        assert.equal(p[0].y, p[0].restY);
        for (let i = 1; i < p.length; i++) {
          const a = p[i],
            b = p[i - 1];
          peak = Math.max(peak, Math.abs(a.u));
          velocity = Math.max(velocity, Math.abs(a.v));
          error = Math.max(
            error,
            Math.abs(Math.hypot(a.x - b.x, a.y - b.y) / a.size - 1),
          );
        }
      }
    });
    if (!w.some((r) => r.awake)) break;
  }
  console.log(width, height, speed, { peak, time, error, velocity });
  assert.ok(error < 1e-8 && velocity <= s.maximum + 1e-6 && peak < 100);
  assert.ok(!w.some((r) => r.awake));
  return { time, peak };
}
test("idle and stationary pointer", () => {
  const w = create(390, 844, c),
    original = structuredClone(w);
  const p = { x: 30, y: 115, time: 0 };
  for (let i = 0; i < 240; i++) {
    disturb(w, c, p, p);
    step(w, c);
  }
  assert.deepEqual(w, original);
  disturb(w, c, p, p, true);
  assert.ok(w.some((r) => r.awake) && w.some((r) => !r.awake));
  for (let i = 0; i < 240; i++) {
    disturb(w, c, p, p);
    step(w, c);
  }
  assert.deepEqual(w, original);
});
for (const [name, s] of Object.entries(presets))
  test(name, () => {
    const slow = run(s, 80),
      fast = run(s, 1500);
    assert.ok(fast.peak > slow.peak && fast.time >= 0.9 && fast.time <= 2.1);
  });
test("frame rates", () => {
  const peaks = [30, 60, 144].map((f) => run(c, 1200, f, 1440, 900).peak);
  assert.equal(new Set(peaks).size, 1);
});
test("repeated sweeps", () => run(c, 2000, 60, 844, 390, true));

test("timed cursor passes with physics between events", () => {
  function pass(speed) {
    const w = create(390, 844, c);
    let peak = 0;
    const point = (i) => ({ x: i * speed * dt, y: 350, time: i * dt * 1000 });
    for (let i = 1; point(i).x <= 390; i++) {
      disturb(w, c, point(i - 1), point(i));
      step(w, c);
      for (const r of w)
        for (const p of r.points) peak = Math.max(peak, Math.abs(p.u));
    }
    let ticks = 0;
    while (ticks < 240 && w.some((r) => r.awake)) {
      step(w, c);
      ticks++;
    }
    console.log("timed", speed, peak, ticks * dt);
    assert.ok(ticks < 240);
    return peak;
  }
  const slow = pass(80),
    fast = pass(1500);
  assert.ok(slow > 0 && slow < fast && fast < 50);
});

import { arrange } from "../src/transform.ts";
test("persistent geometry, reversible checkpoints and warp coverage", () => {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    const w = create(width, height, c),
      refs = w.slice(),
      original = structuredClone(w);
    assert.equal(new Set(w.map((r) => r.id)).size, c.count);
    assert.deepEqual(w, create(width, height, c));
    for (const t of [0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) {
      arrange(w, t);
      w.forEach((r, i) => {
        assert.equal(r, refs[i]);
        assert.equal(r.id, i + 1);
        assert.equal(r.opacity, original[i].opacity);
        assert.equal(r.weight, original[i].weight);
        for (const a of r.points) {
          assert.ok(Number.isFinite(a.x + a.y));
          if (t === 1) assert.equal(a.x, (width * (i + 0.5)) / c.count);
        }
        if (t === 1) assert.ok(r.points[0].y < 0 && r.points.at(-1).y > height);
      });
    }
    assert.deepEqual(w, original);
  }
});
test("touch while opening and closing preserves current segment lengths", () => {
  const w = create(844, 390, c);
  for (let i = 0; i <= 240; i++) {
    arrange(w, 1 - Math.abs(i - 120) / 120);
    if (i % 20 === 0) sweep(w, c);
    step(w, c);
    for (const { points: p } of w) {
      assert.equal(p[0].x, p[0].rest);
      for (let j = 1; j < p.length; j++) {
        const a = p[j],
          b = p[j - 1];
        assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - a.size) < 1e-8);
      }
    }
  }
  for (let i = 0; i < 360; i++) step(w, c);
  assert.deepEqual(w, create(844, 390, c));
});

import { compose } from "../src/geometry.ts";
import { visuals } from "../src/config.ts";
test("live composition edits preserve particles, velocity and warp columns", () => {
  const w = create(1440, 900, c);
  const initial = structuredClone(w);
  const refs = w.map((r) => r.points.slice());
  sweep(w, c);
  step(w, c);
  const speeds = w.map((r) => r.points.map((a) => a.v));
  assert.ok(speeds.some((row) => row.some((v) => v !== 0)));
  for (const key of ["length", "space", "upper", "side", "density"]) {
    compose(w, 1440, 900, { ...c, [key]: c[key] - 10 });
    assert.ok(
      w.some((r, i) =>
        r.points.some(
          (a, j) =>
            a.looseX !== initial[i].points[j].looseX ||
            a.looseY !== initial[i].points[j].looseY,
        ),
      ),
    );
    for (const t of [0, 0.25, 0.5, 0.75, 1, 0]) {
      arrange(w, t);
      w.forEach((r, i) => {
        assert.equal(r.dye, initial[i].dye);
        assert.equal(r.warpX, initial[i].warpX);
        r.points.forEach((a, j) => {
          assert.equal(a, refs[i][j]);
          assert.equal(a.v, speeds[i][j]);
          assert.ok(Number.isFinite(a.x + a.y));
          if (t === 1) assert.equal(a.rest, r.warpX);
        });
      });
    }
  }
});
test("visual presets leave both supports and the solver intact", () => {
  const original = create(1280, 720, c);
  for (const preset of Object.values(visuals))
    assert.deepEqual(create(1280, 720, { ...c, ...preset }), original);
  const w = structuredClone(original);
  sweep(w, c);
  for (let i = 0; i < 360; i++) {
    step(w, c);
    for (const r of w)
      if (r.suspended) {
        const end = r.points.at(-1);
        assert.equal(end.x, end.rest);
        assert.equal(end.y, end.restY);
      }
  }
  assert.deepEqual(w, original);
});

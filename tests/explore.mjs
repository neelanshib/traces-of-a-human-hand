import test from "node:test";
import assert from "node:assert/strict";
import { explorer } from "../src/explore.ts";
import { lensDefaults } from "../src/lens.ts";
test("touch exploration ignores swipes, tracks a deliberate hold and releases on cancellation", () => {
  const listeners = {},
    el = {
      addEventListener: (name, cb) => (listeners[name] = cb),
      removeEventListener() {},
      style: {},
    };
  const ring = {
      dataset: {},
      style: { setProperty() {} },
      removeAttribute() {},
    },
    canvas = {};
  let callback, hit;
  globalThis.innerWidth = 390;
  globalThis.innerHeight = 844;
  globalThis.window = {
    ...el,
    setTimeout(fn, ms) {
      assert.equal(ms, 400);
      callback = fn;
      return 1;
    },
  };
  const original = globalThis.clearTimeout;
  globalThis.clearTimeout = () => (callback = undefined);
  const input = explorer(el, ring, canvas, () => lensDefaults);
  const view = {
    sample: (x, y) => ({ x, y, completion: 1, inside: y < 700 }),
    magnify: (_, x, y, size, mag) => (hit = [x, y, size, mag]),
  };
  const tick = () => input.tick(100, view, true, true, true, 24, null);
  const event = (clientY) => ({
    touches: [{ clientX: 133, clientY }],
    cancelable: true,
    preventDefault() {
      this.blocked = true;
    },
  });
  try {
    tick();
    listeners.touchstart(event(200));
    const swipe = event(270);
    listeners.touchmove(swipe);
    assert.equal(swipe.blocked, undefined);
    assert.equal(callback, undefined);
    listeners.touchstart(event(714));
    assert.equal(callback, undefined);
    listeners.touchstart(event(400));
    callback();
    const drag = event(444);
    listeners.touchmove(drag);
    tick();
    assert.ok(drag.blocked);
    assert.deepEqual(hit, [133, 444, 160, 3.5]);
    assert.ok(ring.style.transform.includes("338px"));
    listeners.touchcancel();
    tick();
    assert.equal(canvas.hidden, true);
    listeners.touchstart(event(300));
    listeners.touchmove({ touches: [{}, {}] });
    assert.equal(callback, undefined);
  } finally {
    input.dispose();
    globalThis.clearTimeout = original;
    delete globalThis.window;
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
  }
});

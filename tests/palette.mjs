import test from "node:test";
import assert from "node:assert/strict";
import { Color } from "three";
import { applyDye, cotton } from "../src/palette.ts";
import { initial } from "../src/spatial.ts";
import { create } from "../src/geometry.ts";
import { defaults } from "../src/config.ts";

test("all indigo yarns use the shared base dye at default brightness", () => {
  const world = create(1338, 901, defaults);
  const blue = world.filter((r) => r.indigo);
  assert.ok(blue.length > 0);
  assert.ok(blue.every((r) => r.dye === "#284B80"));
  assert.equal(
    applyDye(new Color(), true, cotton.indigo, initial).getHexString(),
    "284b80",
  );
});
test("the live dye control leaves both ivory shades unchanged", () => {
  const control = { ...initial, indigo: "#203653" };
  const target = new Color();
  assert.equal(
    applyDye(target, true, cotton.indigo, control).getHexString(),
    "203653",
  );
  for (const ivory of ["#DCD0B8", "#C5B79F"])
    assert.equal(
      applyDye(target, false, ivory, control).getHexString(),
      ivory.slice(1).toLowerCase(),
    );
});

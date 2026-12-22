import test from "node:test";
import assert from "node:assert/strict";
import { seamAt } from "../src/seam.ts";
import { beat } from "../src/weave.ts";
import { draft, loom } from "../src/draft.ts";
import { figured } from "../src/textile.ts";
import { choreography, framing } from "../src/choreography.ts";
for (const steps of [192, 240, 384])
  test("Unwoven ring continuity at " + steps + " steps", () => {
    const d = draft(
      2600,
      1600,
      Array(330).fill("I"),
      7.2,
      loom,
      figured,
      false,
    );
    const checkpoints = [0, 0.001, 0.005, 0.01, 0.02, 0.05];
    for (const p of [...checkpoints, ...checkpoints.reverse()]) {
      const b = beat(p, d, loom),
        f = framing(d, loom, p, choreography);
      assert.equal(f.factor, 1);
      assert.equal(f.top, 0);
      assert.equal(f.height, 0);
      const { last, first } = seamAt(d, b.index, steps, p);
      if (!p) {
        assert.equal(first, 0);
        assert.equal(last, -1);
        continue;
      }
      assert.ok(last > b.index + 7);
      const dy = (d.height + 20) / steps;
      assert.ok(first * dy - 10 > (last - 0.5) * d.pitch);
      assert.ok((first - 1) * dy - 10 <= (last - 0.5) * d.pitch);
      assert.ok(first < steps * 0.1);
    }
  });

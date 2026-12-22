import test from "node:test";
import assert from "node:assert/strict";
import { chart, design, figured } from "../src/textile.ts";
import { draft, loom } from "../src/draft.ts";
import { cotton } from "../src/palette.ts";
for (const [w, h, n] of [
  [1338, 901, 330],
  [390, 844, 174],
  [768, 1024, 330],
]) {
  test("Figured cotton " + w, () => {
    const map = chart(w, h, n, 1, design);
    const warp = map.blue.map((x) => (x ? cotton.indigo : cotton.ivory));
    assert.deepEqual(warp, warp.slice().reverse());
    const d = draft(w, h, warp, w / n / 1.12, loom, figured, false, design);
    const face = d.repeat;
    function check(line) {
      let run = 0,
        prior;
      for (const v of line) {
        run = prior === v ? run + 1 : 1;
        assert.ok(run <= 7);
        prior = v;
      }
    }
    face.forEach(check);
    for (let i = 0; i < n; i++) check(face.map((line) => line[i]));
    for (const zoom of [1.25, 2]) {
      let ivory = 0,
        total = 0;
      for (
        let j = Math.floor(face.length * (1 - 1 / zoom));
        j < face.length;
        j++
      )
        for (let i = 0; i < n; i++) {
          if (Math.abs(i + 0.5 - n / 2) > n / zoom / 2) continue;
          total++;
          if (!map.blue[i] && d.sign(j, i) < 0) ivory++;
        }
      console.log(
        w,
        zoom,
        face.length,
        Math.round((100 * ivory) / total) + "% ivory",
      );
      assert.ok(ivory / total > 0.12 && ivory / total < 0.55);
    }
  });
}

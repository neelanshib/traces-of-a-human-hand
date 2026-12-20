import { response, type Choreography } from "./choreography.ts";
import { applyDye, cotton, type DyeOverride } from "./palette.ts";
import * as T from "three";
import type { World } from "./geometry";
import type { Layers, Parameters } from "./spatial";
import type { Draft, Options } from "./draft";
import { beat, crossing } from "./weave.ts";
export type Stage = {
  motion?: Choreography;
  draft: Draft;
  settings: Options;
  progress: number;
  debug: boolean;
  camera: string;
};
// Only crossing knots are uploaded. Subdivision, ply twist and shading live in
// the same GPU material as the opening scene. The last two texels hold yarn data.
export function cloth(world: World, layers: Layers) {
  let tex: T.DataTexture | undefined,
    order: number[] = [],
    last: Draft | undefined;
  let column: number[] = [];
  const dye = new T.Color();
  function update(stage: Stage, s: Parameters & DyeOverride, width: number) {
    const { draft: d, settings: o } = stage,
      b = beat(stage.progress, d, o);
    // Buffer dimensions belong to the draft and stay fixed under scrubbing.
    const tails = d.rows.length * d.pitch > d.height + 0.01 ? 16 : 0;
    const n = Math.max(d.columns, d.rows.length + tails) + 2,
      stride = n + 3;
    if (last !== d) {
      last = d;
      order = world
        .map((_, i) => i)
        .sort((a, b) => world[a].warpX - world[b].warpX);
      order.forEach((id, i) => (column[id] = i));
      tex?.dispose();
      tex = new T.DataTexture(
        new Float32Array(stride * (world.length + d.rows.length) * 4),
        stride,
        world.length + d.rows.length,
        T.RGBAFormat,
        T.FloatType,
      );
    }
    const data = tex!.image.data as unknown as Float32Array;
    const left = width / 2 - d.width / 2;
    const count = d.columns + b.index + Number(b.travel > 0);
    function write(row: number, col: number, z: number) {
      data[4 * (row * stride + col) + 2] = z;
    }
    for (let j = 0; j < count; j++) {
      const horizontal = j >= d.columns,
        k = j - d.columns;
      const id = order[j],
        r = horizontal ? d.rows[k] : null;
      const y = r ? r.y + (k === b.index ? b.shift : 0) : 0;
      const layer = layers[id];
      const size = r ? r.diameter : layer.projected;
      const seed = r ? r.seed : layer.seed;
      const indigo = r ? r.indigo : world[id].indigo;
      applyDye(dye, indigo, r ? cotton.ivory : layer.colour, s);
      if (stage.debug && stage.progress < 1 && k === b.index)
        dye.set("#f78346");
      const tip = r && k === b.index ? b.travel : 1;
      let q = j * stride * 4;
      for (let i = 0; i <= n; i++) {
        const x = (i - 0.5) * d.step;
        const h =
          (i - 0.5) * d.pitch + (i === b.index + 1 ? b.shift * b.open : 0);
        data[q++] = r ? left + x : world[id].warpX;
        data[q++] = r ? -y : -h;
        data[q++] = 0;
        data[q++] = r ? (r.fromRight ? d.width - x : x) : h + 10;
      }
      data[q++] = size;
      data[q++] = seed;
      data[q++] =
        (Math.PI * 2 * (r ? 1 + 0.04 * Math.sin(seed) : layer.twist)) /
        Math.max(8, (r ? size : layer.physical) * 4.2);
      data[q++] = r ? (r.fromRight ? -1 : 1) * tip : 0;
      data[q++] = dye.r;
      data[q++] = dye.g;
      data[q++] = dye.b;
      data[q++] = r ? d.columns : -1 - id;
    }
    for (let col = 0; col < d.columns; col++) {
      const size = layers[order[col]].projected;
      for (let row = 0; row <= b.index; row++) {
        const z = crossing(d, b, o, row, col, size);
        if (row === b.index && stage.motion?.wave) {
          const force = response(d, b, col, stage.progress, stage.motion);
          if (force > 0) {
            // Expand the active shed outwards only. Keep lateral play below the pick.
            const side = d.rows[row].fromRight ? -1 : 1;
            const lift = -d.sign(row, col) * force * size;
            z.warp += lift;
            const sway =
              side *
              Math.min(
                force * stage.motion.tension.lateral * size,
                0.3 * Math.max(0, d.step - size),
              );
            for (let k = 1; k <= 6 && row + k < d.rows.length; k++) {
              const q = 4 * (col * stride + row + k + 1),
                u = k / 7;
              const fall = (1 - u) ** 2 * (1 + 2 * u);
              data[q + 2] += lift * fall;
              data[q] += sway * fall * Math.min(1, k / 2);
            }
          }
        }
        write(col, row + 1, z.warp);
        if (row === 0) write(col, 0, z.warp);
        if (row === d.rows.length - 1) write(col, row + 2, z.warp);
        if (row + d.columns < count) {
          write(d.columns + row, col + 1, z.weft);
          if (!col) write(d.columns + row, 0, z.weft);
          if (col === d.columns - 1) write(d.columns + row, col + 2, z.weft);
        }
      }
    }
    tex!.needsUpdate = true;
    return {
      texture: tex!,
      n,
      count,
      column,
      active: b.index,
      focus: d.rows[b.index].y,
    };
  }
  return { update, dispose: () => tex?.dispose() };
}

import type { World } from "./geometry";
import type { Settings } from "./config";

// A narrow strip in local fibre coordinates. The circular cross
// section shades the body. Oblique ridges describe the two spun plies.
const strips = new Map<string, HTMLCanvasElement>();
let last = "";
function strip(rope: World[number], c: Settings) {
  const key = c.detail + ":" + c.brightness;
  if (key !== last) {
    last = key;
    strips.clear();
  }
  const existing = strips.get(rope.dye);
  if (existing) return existing;
  const tile = document.createElement("canvas");
  tile.width = 16;
  tile.height = 1024;
  const ctx = tile.getContext("2d")!;
  const pixels = ctx.createImageData(tile.width, tile.height);
  const rgb = [1, 3, 5].map((i) => parseInt(rope.dye.slice(i, i + 2), 16));
  let seed = 139;
  for (let y = 0; y < tile.height; y++) {
    const phase = (y * Math.PI) / 5;
    for (let x = 0; x < 16; x++) {
      seed = (seed * 16807) % 2147483647;
      const grain = seed / 2147483647 - 0.5;
      const u = (x - 7.5) / 8;
      const angle = Math.asin(u);
      const ridge = Math.cos(phase + angle * 2.6);
      const soft = Math.sqrt(1 - u * u);
      const relief =
        0.59 +
        0.43 * soft -
        0.12 * u +
        c.detail *
          (0.12 * ridge + 0.24 * grain - 0.12 * Math.max(0, -ridge) ** 4);
      const offset = (y * 16 + x) * 4;
      for (let j = 0; j < 3; j++) {
        const light = rope.indigo ? c.brightness * (0.42 + 0.115 * j) : 0;
        pixels.data[offset + j] = (rgb[j] + light) * relief;
      }
      pixels.data[offset + 3] =
        255 * Math.min(1, (1 - Math.abs(u)) * (5 + ridge + grain));
    }
  }
  ctx.putImageData(pixels, 0, 0);
  strips.set(rope.dye, tile);
  return tile;
}

export function yarn(
  ctx: CanvasRenderingContext2D,
  r: World[number],
  c: Settings,
  scale: number,
) {
  const p = r.points;
  const tile = strip(r, c);
  const width = c.thickness * (0.46 + 0.54 * r.weight) * r.scale;
  // Use reference lengths so a passing hand never slides the texture.
  let length = 0;
  for (const a of p) length += a.size;
  const rows = Math.min(860, Math.max(48, (length * 6) / width));
  let row = (r.id * 37) % 120;
  // A straight column needs just one continuous strip. Avoid accumulating
  // translucent joins at identical heights across the entire warp.
  const straight =
    r.tension > 0.96 && p.every((a) => Math.abs(a.x - r.warpX) < 0.15);
  if (straight) {
    ctx.drawImage(
      tile,
      0,
      row,
      16,
      rows,
      r.warpX - width / 2,
      p[0].y,
      width,
      p[p.length - 1].y - p[0].y,
    );
  } else
    for (let i = 1; i < p.length; i++) {
      const start = i - 1,
        a = p[start];
      let arc = p[i].size;
      // Merge nearly collinear texture strips within a subpixel error.
      // Reject folds, even when they project onto the same line.
      while (i + 1 < p.length) {
        const next = p[i + 1];
        const x = next.x - a.x,
          y = next.y - a.y;
        const span2 = x * x + y * y;
        if (span2 < (arc + next.size) ** 2 * 0.97) break;
        let flat = true;
        for (let j = start + 1; j <= i; j++) {
          const cross = x * (p[j].y - a.y) - y * (p[j].x - a.x);
          if (cross * cross > span2 * 0.26) {
            flat = false;
            break;
          }
        }
        if (!flat) break;
        arc += next.size;
        i++;
      }
      const b = p[i];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const count = (rows * arc) / Math.max(0.001, length);
      if (d > 0.001) {
        const sx = (scale * dx) / d,
          sy = (scale * dy) / d;
        const w = width * (1 + 0.025 * b.grain * (1 - r.tension));
        ctx.setTransform(sy, -sx, sx, sy, a.x * scale, a.y * scale);
        ctx.drawImage(
          tile,
          0,
          row,
          16,
          Math.max(0.1, count),
          -w / 2,
          -0.45,
          w,
          d + 0.9,
        );
      }
      row += count;
    }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (c.detail === 0) return;
  ctx.beginPath();
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i];
    if (b.grain < 0.38) continue;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const shift =
      (width * (0.83 + 0.72 * c.detail) * (a.grain < 0 ? -1 : 1)) /
      Math.max(0.01, b.size);
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(
      a.x + dx * 0.35 + dy * shift,
      a.y + dy * 0.35 - dx * shift,
      b.x + dy * shift * 0.46,
      b.y - dx * shift * 0.46,
    );
  }
  if (!r.suspended) {
    const tip = p[p.length - 1];
    for (let j = 1; j <= 6; j++) {
      const x = tip.x + width * p[j].grain * 0.39;
      ctx.moveTo(x, tip.y - 0.5);
      ctx.lineTo(
        x + width * p[j + 1].grain * 0.36,
        tip.y + width * (0.4 + j * 0.25),
      );
    }
  }
  ctx.lineWidth = 0.53;
  ctx.strokeStyle = r.indigo ? "#a9c4d4" : "#fff6dd";
  ctx.globalAlpha *= 0.62 * c.detail;
  ctx.stroke();
}

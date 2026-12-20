import type { Settings } from "./config.ts";

// Warp draft in column order. Each repeat contains 6 ivory and 4 indigo ends.
const draft = "IIBBIIIBIB"
export function create(width: number, height: number, c: Settings) {
  return Array.from({ length: c.count }, (_, index) => {
    const id = index + 1;
    const warpX = (width * (index + 0.5)) / c.count;
    let seed = (id * 48271 + 719) % 2147483647;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = () => rand() * 2 - 1;
    const side = warpX < width / 2 ? 1 : -1;
    const edge = side === 1 ? 0 : 1;
    const origin = side === 1 ? 0.076 : 0.962;
    const weight = 0.72 + 0.55 * rand();
    const opacity = 0.25 + 0.65 * rand();
    const tone = rand();
    const delay = rand() * 0.14;
    // Loose bundles around two gathering points, with sparse longer swags.
    const local = Math.min(warpX / width, 1 - warpX / width) * 2;
    const tail = index % 6 === 0;
    const long = index === 0 || index === c.count - 1;
    const hanging = tail || long;
    const spread = local ** 3;
    const start = origin + side * (noise() * 0.068 + spread * 0.22);
    const finish = hanging
      ? edge + side * (long ? 0.035 : 0.018 + rand() ** 2 * 0.2)
      : origin + side * (noise() * 0.1 + spread * 0.31);
    const broad = index % 23 === 8;
    const end =
      broad && !hanging ? edge + side * (0.34 + rand() * 0.26) : finish;
    const depth = long
      ? 0.91
      : hanging
        ? 0.14 + 0.5 * rand() ** 2
        : broad
          ? 0.045 + 0.14 * rand()
          : 0.035 + 0.14 * rand() ** 2 + (index % 19 === 2 ? 0.16 : 0);
    const reach = ((1 + (noise() * c.variation) / 100) * c.length) / 78;
    const skew = noise() * 0.012;
    const pull = noise() * 0.006;
    const phase = rand() * 6.28;
    const texture = Array.from({ length: c.segments + 1 }, () => noise());
    let rough = 0;
    const points = texture.map((grain, i) => {
      const t = i / c.segments;
      const arch = 4 * t * (1 - t);
      rough = 0.76 * rough + grain;
      const span = (end-start)*width
      const sag = depth*height*reach
      const jitter = rough*c.curvature*Math.min(0.45,sag*.003)*arch
      // A hanging tip loses its lateral slope. A suspended span has
      // vertical shoulders and a single low point between its supports.
      const drift=Math.max(-sag*.27,Math.min(sag*.27,span))
      const looseX = hanging ?
       start*width + drift*t*(2-t)+arch*(1-t)*c.curvature*(skew+pull*t)*Math.min(width,sag*5)+jitter :
       start*width+span*t*(.32+.68*t*(3-2*t))+jitter*.4
      const looseY = -5 + (hanging ? sag*t : sag*arch*(1+skew*10*(2*t-1)))
      return {
        looseX,
        looseY,
        warpY: height * 1.04 * t - 5,
        grain,
        slack:
          Math.sin(t * 6 + phase) *
          Math.min(width, height) *
          0.014 *
          c.curvature,
        x: looseX,
        y: looseY,
        rest: looseX,
        restY: looseY,
        size: 0,
        u: 0,
        v: 0,
        old: 0,
      };
    });
    for (let i = 1; i < points.length; i++) {
      const a = points[i],
        b = points[i - 1];
      a.size = Math.hypot(a.x - b.x, a.y - b.y);
    }
    return {
      id,
      suspended: !hanging,
      indigo: draft[index%draft.length]==="B",
      dye: draft[index%draft.length]==="B" ? (tone<.38?"#203348":"#304760") : (tone<.38?"#C5B79F":"#E3D9C5"),
      warpX,
      delay,
      points,
      weight,
      opacity,
      tone,
      awake: false,
      quiet: 0,
      tension: 0,
    };
  });
}
export type World = ReturnType<typeof create>;

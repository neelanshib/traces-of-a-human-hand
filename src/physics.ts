import type { Settings } from "./config.ts";

export const dt = 1 / 120;
const clamp = (x: number, limit: number) =>
  Math.max(-limit, Math.min(limit, x));

import type { World } from "./geometry.ts";
export { create, type World } from "./geometry.ts";
type Particle = World[number]["points"][number];

// Rotate each rest link by the local displacement gradient. The vertical
// component can change sign freely as a loop opens. Never divide by zero.
export function project(a: Particle, b: Particle) {
  const dx = a.rest - b.rest,
    dy = a.restY - b.restY;
  const theta = clamp(((a.u - b.u) * dy) / (a.size * a.size + 0.01), 0.65);
  const cos = Math.cos(theta),
    sin = Math.sin(theta);
  a.x = b.x + dx * cos + dy * sin;
  a.y = b.y + dy * cos - dx * sin;
}

// Distribute endpoint error over rotations of the links. The 2x2
// normal matrix is the sum of the outer products of their normals.
// Each correction is a rotation so it preserves every segment length.
export function closeSpan(p:Particle[]){
 const end=p[p.length-1]
 for(let pass=0;pass<10;pass++){
   const ex=end.rest-end.x,ey=end.restY-end.y
   if(Math.abs(ex)+Math.abs(ey)<1e-10){
     end.x=end.rest;end.y=end.restY
     return
   }
   let xx=0,xy=0,yy=0
   for(let i=1;i<p.length;i++){
     const nx=p[i-1].y-p[i].y, ny=p[i].x-p[i-1].x
     xx+=nx*nx;xy+=nx*ny;yy+=ny*ny
   }
   const det=xx*yy-xy*xy
   if(det<=1e-16)break
   const u=(yy*ex-xy*ey)/det,v=(xx*ey-xy*ex)/det
   let x=p[0].x,y=p[0].y
   for(let i=1;i<p.length;i++){
     const a=p[i],b=p[i-1],dx=a.x-x,dy=a.y-y
     x=a.x;y=a.y
     const angle=clamp(dx*v-dy*u,.4)
     const cos=Math.cos(angle),sin=Math.sin(angle)
     a.x=b.x+dx*cos-dy*sin
     a.y=b.y+dx*sin+dy*cos
   }
 }
 // A fully straight span has no slack for transverse displacement.
 for(const a of p){a.x=a.rest;a.y=a.restY}
}

export function step(world: World, c: Settings) {
  for (const rope of world) {
    if (!rope.awake) continue;
    const p = rope.points,
      n = p.length - 1;
    for (let i = 1; i <= n; i++) {
      const a = p[i];
      a.old = a.u;
      a.v = clamp(
        (a.v - dt * (1 + 3 * rope.tension) * c.stiffness * a.u) *
          Math.exp(-dt * (1 + rope.tension) * c.damping),
        c.maximum,
      );
      a.u += dt * a.v;
    }
    // Implicit gravity tension: each edge carries the weight of all points below it.
    // The second difference of displacement penalizes changes to the rest curvature.
    for (let k = 0; k < c.iterations; k++) {
      for (let j = 1; j <= n; j++) {
        const i = k % 2 ? n + 1 - j : j;
        const a = p[i],
          b = p[i - 1];
        const t =
          (c.gravity * dt * dt * (n + 1 - i)) /
          Math.max(0.5, a.size) /
          c.iterations;
        const correction = ((a.u - b.u) * t) / (1 + (i === 1 ? 1 : 2) * t);
        a.u -= correction;
        if (i > 1) b.u += correction;
        if (i < n) {
          const d = p[i + 1];
          const bend = ((b.u - 2 * a.u + d.u) * c.bend) / (6 * c.iterations);
          if (i > 1) b.u -= bend;
          a.u += 2 * bend;
          d.u -= bend;
        }
      }
    }
    let peak = 0;
    for (let i = 1; i <= n; i++) {
      const a = p[i],
        b = p[i - 1];
      a.u = a.old + clamp(a.u - a.old, c.maximum * dt);
      project(a, b);
      a.v = (a.u - a.old) / dt;
      peak = Math.max(peak, Math.abs(a.u), Math.abs(a.v) / 6);
    }
    if(rope.suspended)closeSpan(p)
    // Keep small impulses alive between slow pointer samples.
    rope.quiet = peak < c.threshold ? rope.quiet + dt : 0;
    if (rope.quiet >= 0.05) {
      rope.quiet = 0;
      rope.awake = false;
      for (const a of p) {
        a.x = a.rest;
        a.u = a.v = a.old = 0;
        a.y = a.restY;
      }
    }
  }
}

export function clock() {
  let remainder = 0;
  return (seconds: number, tick: () => void) => {
    remainder += Math.min(seconds, 0.1);
    while (remainder >= dt - 1e-10) {
      tick();
      remainder -= dt;
    }
  };
}

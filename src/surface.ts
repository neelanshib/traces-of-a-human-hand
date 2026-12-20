import * as T from "three";
import { field, type Draping } from "./drape";
import type { Stage } from "./cloth";
import { rhythm } from "./weave";
export const deform = `
uniform sampler2D relief;
uniform vec4 bounds;
uniform vec3 shear;
vec3 bendCotton(vec3 p,inout vec3 normal,inout vec3 albedo){
 if(bounds.w==0.)return p;
 vec2 uv=vec2((p.x-bounds.x)/bounds.y+.5,-p.y/bounds.z);
 vec2 tex=vec2(textureSize(relief,0));
 vec4 data=texture2D(relief,(uv*(tex-1.)+.5)/tex);
 albedo*=1.-data.w;
 vec3 slope=vec3(data.yz,0.);
 normal=normalize(normal-slope*dot(shear,normal)/max(.5,1.+dot(slope,shear)));
 return p+shear*data.x;
}
`;
export function surface(scene: T.Scene) {
  const w = 65,
    h = 177,
    values = new Float32Array(w * h),
    pixels = new Uint16Array(w * h * 4);
  const texture = new T.DataTexture(
    pixels,
    w,
    h,
    T.RGBAFormat,
    T.HalfFloatType,
  );
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const bounds = new T.Vector4(0, 1, 1, 0),
    shear = new T.Vector3();
  const uniforms = {
    relief: { value: texture },
    bounds: { value: bounds },
    shear: { value: shear },
  };
  const geo = new T.BufferGeometry(),
    material = new T.LineBasicMaterial({
      vertexColors: true,
      depthTest: false,
    });
  const grid = new T.LineSegments(geo, material);
  grid.frustumCulled = false;
  grid.renderOrder = 10;
  grid.visible = false;
  scene.add(grid);
  const xyz = new T.BufferAttribute(new Float32Array(w * h * 18), 3),
    rgb = new T.BufferAttribute(new Float32Array(w * h * 18), 3);
  geo.setAttribute("position", xyz);
  geo.setAttribute("color", rgb);
  let frozen = false;
  function update(
    stage: Stage,
    o: Draping,
    t: number,
    delta: number,
    width: number,
  ) {
    const d = stage.draft,
      extent = d.rows.length * d.pitch,
      dx = d.width / (w - 1),
      dy = extent / (h - 1);
    const m = stage.motion?.surface;
    const on = o.enabled && !o.flat && !!stage.motion?.curve;
    grid.visible = o.mesh || o.normals;
    bounds.set(width / 2, d.width, extent, on ? 1 : 0);
    if (!on && !grid.visible) return;
    const q = rhythm(
      stage.progress,
      d.rows.length,
      stage.settings.acceleration,
      stage.settings,
    );
    const z = field(d, o, q, t, delta, m?.onset ?? 0.15, m?.power ?? 1);
    if (!frozen || !o.freeze) {
      shear.set(0.26 * (1 - o.stretch), -0.19, 1);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++)
          values[j * w + i] = on
            ? (z(i * dx - d.width / 2, j * dy) *
                (m?.direction ?? 1) *
                (m?.height ?? 6)) /
              6
            : 0;
    }
    frozen = o.freeze;
    let n = 0;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i,
          v = values[k];
        const sx =
          (values[k + Number(i < w - 1)] - values[k - Number(i > 0)]) /
          (2 * dx);
        const sy =
          (values[k - w * Number(j > 0)] - values[k + w * Number(j < h - 1)]) /
          (2 * dy);
        pixels[k * 4] = T.DataUtils.toHalfFloat(v);
        pixels[k * 4 + 1] = T.DataUtils.toHalfFloat(sx);
        pixels[k * 4 + 2] = T.DataUtils.toHalfFloat(sy);
        // Approximate the sky occluded by neighbouring ridges across the fold.
        const radius = Math.max(
          2,
          Math.round((Math.min(d.height, d.width) * 0.17) / dx),
        );
        const left = values[k - Math.min(i, radius)],
          right = values[k + Math.min(w - 1 - i, radius)];
        const horizon = Math.max(0, (left + right - 2 * v) / (radius * dx));
        pixels[k * 4 + 3] = T.DataUtils.toHalfFloat(
          0.44 * Math.tanh(horizon * 1.35),
        );
        if (!grid.visible || i % 2 || j % 2 || j * dy > q * extent) continue;
        function point(a: number, b: number, len = 0, normal = false) {
          const depth = values[b * w + a];
          xyz.setXYZ(
            n,
            (width - d.width) / 2 + a * dx + shear.x * depth - sx * len,
            -b * dy + shear.y * depth - sy * len,
            depth + len,
          );
          rgb.setXYZ(
            n++,
            normal ? 1 : 0.12,
            normal ? 0.28 : 0.85,
            normal ? 0.08 : 1,
          );
        }
        if (o.mesh) {
          if (i > 0) {
            point(i, j);
            point(i - 2, j);
          }
          if (j > 0) {
            point(i, j);
            point(i, j - 2);
          }
        }
        if (o.normals && i % 4 === 0 && j % 4 === 0) {
          point(i, j, 0, true);
          point(i, j, dx * 2, true);
        }
      }
    texture.needsUpdate = true;
    if (grid.visible) {
      geo.setDrawRange(0, n);
      rgb.needsUpdate = xyz.needsUpdate = true;
    }
  }
  return {
    uniforms,
    update,
    clear() {
      bounds.w = 0;
      grid.visible = false;
    },
    dispose() {
      texture.dispose();
      geo.dispose();
      material.dispose();
    },
  };
}

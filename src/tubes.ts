import { framing } from "./choreography";
import { applyDye, type DyeOverride } from "./palette.ts";
import { cloth, type Stage } from "./cloth";
import * as T from "three";
import type { World } from "./geometry";
import type { Layers, Parameters } from "./spatial";

// Each row contains a yarn's projected centreline and cumulative rest length.
// gl_InstanceID selects a row and a helical ply. Only the texture is streamed.
const vertex = `
uniform highp sampler2D paths;
uniform float twist,detail;uniform bool woven;
uniform int plies,n;
uniform vec4 roll;
uniform vec3 field;uniform bool figured;
varying vec3 dye;
varying vec4 fibre;
vec4 path(int row,int i){return texelFetch(paths,ivec2(clamp(i,0,n),row),0);}
vec4 dataAt(int row,int i){return texelFetch(paths,ivec2(n+i,row),0);}
`;
const bend = `
 int row=gl_InstanceID/plies;
 vec4 spec=dataAt(row,1);
 float index=position.y*float(n);
 if(woven){
 float lengthInKnots=dataAt(row,2).w;
 index=min(index,lengthInKnots+1.);
 if(spec.w!=0.){
 float cut=abs(spec.w)*(lengthInKnots+1.);
 index=spec.w>0.?min(index,cut):max(index,lengthInKnots+1.-cut);
 }
 }
 int i=min(n-1,int(index));
 float t=index-float(i);
 vec4 a=path(row,i),b=path(row,i+1);
 vec4 center=mix(a,b,t);
 vec2 dir=mix(b.xy-path(row,i-1).xy,path(row,i+2).xy-a.xy,t);
 if(woven){
 center.z=mix(a.z,b.z,smoothstep(.17,.83,t));
 dir=spec.w==0.?vec2(0.,-1.):vec2(1.,0.);
 }
 vec3 axis=normalize(vec3(-dir.y,dir.x,0.)+vec3(.00001,0,0));
 vec3 eye=vec3(0,0,1);
 dye=dataAt(row,2).rgb;
 float phase=spec.y+center.w*spec.z*twist+6.2831853*float(gl_InstanceID%plies)/float(plies);
 float angle=position.x;
 vec3 radial=axis*cos(angle)+eye*sin(angle);
 vec3 arm=axis*cos(phase)+eye*sin(phase);
 float split=plies==1?0.:.37+float(plies)*.034;
 float R=spec.x*.5;
 float rough=1.+.009*detail*sin(center.w*.69+spec.y);
 vec3 yarnPosition=center.xyz+R*(arm*split+radial*(1.-split)*rough);
 vec3 objectNormal=radial;
 if(woven){
 // Compress the cross section through the cloth thickness at contact.
 float pressure=smoothstep(0.,R*.75,max(abs(a.z),abs(b.z)));
 // Compact denser picks more, leaving the apparent width unchanged.
 float pitch=length(b.xy-a.xy);
 float compact=clamp(.32+1.6*(1.12-pitch/spec.x),.32,.55);
 yarnPosition.z=mix(yarnPosition.z,center.z,compact*pressure);
 float slope=(b.z-a.z)/max(.001,length(b.xy-a.xy));
 float u=clamp((t-.17)/.66,0.,1.);
 objectNormal=normalize(radial-vec3(dir,0.)*radial.z*slope*6.*u*(1.-u)/.66);
 dye*=1.-.3*smoothstep(0.,R,-center.z);
 if(figured){
 // Cotton compresses into the available pitch. Shade the underside and
 // recess single binding points between neighbouring longer floats.
 yarnPosition.xy+=(yarnPosition.xy-center.xy)*pressure*(spec.w==0.?.075:.06);
 float before=path(row,i-1).z,after=path(row,i+2).z;
 float bind=mix(min(-before,-b.z),min(-a.z,-after),t);
 dye*=1.-.58*smoothstep(0.,R,-center.z);
 dye*=1.-.44*smoothstep(0.,R,bind)*smoothstep(0.,R,center.z);
 }
 // Shared spatial shear F(x,y,z) = (x,y,z+h(x,y)). Equal XY receives
 // exactly the same lift. Transform normals by the inverse transpose.
 if(roll.x!=0.){
   float x=(yarnPosition.x-field.x)/field.y;
   float y=-yarnPosition.y/field.z;
   float a=roll.w;
   float r=x-a*(.38-.54*y);
   float shape=.85-.74*r*r+.12*x*y-.18*y*y;
   float v=clamp((roll.y+yarnPosition.y)/roll.z,0.,1.);
   float fade=v*v*(3.-2.*v);
   float dx=(-1.48*r+.12*y)/field.y;
   float dy=(1.48*r*a*.54-.12*x+.36*y)/field.z;
   vec2 slopeXY=roll.x*(fade*vec2(dx,dy)+vec2(0.,shape*6.*v*(1.-v)/roll.z));
   yarnPosition.z+=roll.x*shape*fade;
   objectNormal=normalize(vec3(objectNormal.xy-objectNormal.z*slopeXY,objectNormal.z));
 }
 }
 fibre=vec4(center.w,angle,phase,plies==1?1.:dot(arm,radial));
`;
const shade = `
varying vec3 dye;
varying vec4 fibre;
uniform float shadowAmount,detail,fuzziness;
float hashY(vec2 pos){return fract(sin(dot(pos,vec2(41.73,93.1)))*14237.31);}
`;
const surface = `
 float cavity=1.-smoothstep(-.72,.36,fibre.w);
 float fibers=fibre.y*12.-fibre.x*.67+fibre.z*1.7;
 float strand=fibre.y*31.-fibre.x*.85+fibre.z*2.4;
 float attenuation=1.-smoothstep(.4,3.2,fwidth(fibers));
 float hair=sin(fibers+sin(fibre.x*.23))*attenuation
   +sin(strand+sin(fibers*.5))*(1.-smoothstep(.5,3.,fwidth(strand)));
 float fleck=hashY(floor(vec2(fibre.x*1.7,fibre.y*25.)))-.5;
 diffuseColor.rgb=dye*(1.-shadowAmount*.65*cavity)*(1.+detail*(.06*fleck+fuzziness*(.13*hair+.21*fleck)));
`;
function grid(steps: number, sides: number, full = false) {
  const g = new T.InstancedBufferGeometry();
  const vertices = [],
    indices = [];
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= sides; j++) {
      vertices.push((j / sides) * Math.PI * (full ? 2 : 1), i / steps, 0);
      if (i < steps && j < sides) {
        const k = i * (sides + 1) + j,
          m = k + sides + 1;
        indices.push(k, k + 1, m, m, k + 1, m + 1);
      }
    }
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  return g;
}

export function tubes(canvas: HTMLCanvasElement, world: World, layers: Layers) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const width = innerWidth,
    height = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, width < 700 ? 1.25 : 1.5));
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x101010, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, width, 0, -height, 1, 5000);
  camera.position.z = 2200;
  const key = new T.DirectionalLight(0xfff6eb),
    fill = new T.AmbientLight(0xf4f7ff);
  scene.add(key, fill);
  const n = world[0].points.length - 1;
  const array = new Float32Array((n + 3) * world.length * 4);
  const paths = new T.DataTexture(
    array,
    n + 3,
    world.length,
    T.RGBAFormat,
    T.FloatType,
  );
  const fabric = cloth(world, layers);
  let sheet: ReturnType<typeof grid> | undefined,
    stamp = "";
  const uniforms = {
    woven: { value: false },
    figured: { value: false },
    roll: { value: new T.Vector4() },
    field: { value: new T.Vector3() },
    paths: { value: paths },
    twist: { value: 1 },
    detail: { value: 1 },
    plies: { value: 3 },
    n: { value: n },
    shadowAmount: { value: 0.5 },
    fuzziness: { value: 1 },
  };
  const material = new T.MeshStandardMaterial({
    roughness: 0.9,
    metalness: 0,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      vertex +
      shader.vertexShader
        .replace("#include <beginnormal_vertex>", bend)
        .replace("#include <begin_vertex>", "vec3 transformed=yarnPosition;");
    shader.fragmentShader =
      shade +
      shader.fragmentShader.replace("#include <color_fragment>", surface);
  };

  // Orthographic view sees only the front half of each ply.
  const geometry = grid(384, 6),
    distant = grid(width < 700 ? 192 : 240, 4);
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const lint = new T.BufferGeometry();
  const strand = new T.LineBasicMaterial({
    transparent: true,
    opacity: 0.35,
    vertexColors: true,
    depthWrite: false,
  });
  const coords = new T.BufferAttribute(
    new Float32Array(world.length * (3 * n + 12) * 36),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(
    new Float32Array(coords.array.length),
    3,
  );
  lint.setAttribute("position", coords);
  lint.setAttribute("color", colors);
  const lines = new T.LineSegments(lint, strand);
  lines.frustumCulled = false;
  scene.add(lines);
  const color = new T.Color();
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  return {
    flush() {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    },
    dispose() {
      fabric.dispose();
      sheet?.dispose();
      geometry.dispose();
      distant.dispose();
      material.dispose();
      paths.dispose();
      lint.dispose();
      strand.dispose();
      renderer.dispose();
    },
    draw(
      s: Parameters & DyeOverride,
      mode: number,
      track: number,
      depth: boolean,
      stage?: Stage,
    ) {
      camera.zoom = s.zoom;
      // OrthographicCamera zooms about the frustum centre. Keep that X,
      // translating only Y to keep the top supports above the frame.
      camera.position.set(0, height * (1 - 1 / s.zoom) * 0.5, 2200);
      camera.updateProjectionMatrix();
      key.intensity = s.power;
      fill.intensity = s.ambient;
      const phi = (s.direction * Math.PI) / 180;
      key.position.set(-Math.cos(phi), Math.sin(phi), 0.81);
      const plies = mode === 0 ? 1 : s.plies;
      let submitted = 0;
      const margin = 80,
        half = width / (2 * s.zoom) + margin;
      uniforms.plies.value = plies;
      uniforms.twist.value = s.twist;
      uniforms.detail.value = s.detail;
      uniforms.shadowAmount.value = s.shadow;
      uniforms.fuzziness.value = mode === 2 ? s.density / 55 : 0;
      material.roughness = s.roughness;
      uniforms.woven.value = !!stage;
      if (stage) {
        const {
          texture,
          n: knots,
          count,
          focus,
        } = fabric.update(stage, s, width);
        uniforms.figured.value = stage.draft.figured;
        const diag = stage.camera !== "Front";
        const f = framing(
          stage.draft,
          stage.settings,
          stage.progress,
          stage.motion,
        );
        uniforms.roll.value.set(f.height, f.edge, f.softness, f.asymmetry);
        uniforms.field.value.set(
          width / 2,
          stage.draft.width / 2,
          stage.draft.height,
        );
        if (!diag) {
          camera.zoom = s.zoom * f.factor;
          camera.position.y = height * (1 - 1 / camera.zoom) * 0.5 - f.top;
          camera.updateProjectionMatrix();
        }
        const level = stage.settings.detail;
        const quality = diag ? 8 : level === 2 ? 8 : 4;
        const code = [knots, quality, level, diag].join();
        if (code !== stamp) {
          sheet?.dispose();
          sheet = grid(
            knots * quality,
            diag ? 12 : level === 2 ? 5 : level === 0 ? 2 : 3,
            diag,
          );
          stamp = code;
        }
        mesh.geometry = sheet!;
        sheet!.instanceCount = count * plies;
        uniforms.paths.value = texture;
        uniforms.n.value = knots;
        lines.visible = false;
        let selected = camera;
        if (diag) {
          const factor =
            stage.camera === "Macro" ? 12 : stage.camera === "Top" ? 5 : 2;
          const w = width / (s.zoom * factor),
            h = height / (s.zoom * factor);
          selected = new T.OrthographicCamera(
            -w / 2,
            w / 2,
            h / 2,
            -h / 2,
            0.1,
            20000,
          );
          const at = new T.Vector3(width / 2, -focus, 0);
          const angle =
            stage.camera === "Top"
              ? 1.48
              : stage.camera === "Macro"
                ? 0.37
                : 0.88;
          selected.position
            .copy(at)
            .add(
              new T.Vector3(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(
                8000,
              ),
            );
          selected.lookAt(at);
        }
        renderer.render(scene, selected);
        return;
      }
      lines.visible = true;
      uniforms.paths.value = paths;
      uniforms.n.value = n;
      let v = 0;
      for (let j = 0; j < world.length; j++) {
        const r = world[j],
          p = r.points,
          l = layers[j];
        if (
          r.points.every((a) => a.x < width / 2 - half) ||
          r.points.every((a) => a.x > width / 2 + half)
        )
          continue;
        const z = l.z * 900;
        applyDye(color, r.indigo, l.colour, s);
        color.multiplyScalar(Math.max(0.32, 1 + l.z * 0.68));
        if (depth) color.setHSL(0.54 - l.z * 0.66, 0.62, 0.55);
        if (track)
          track === r.id ? color.set("#ff7542") : color.multiplyScalar(0.19);
        let offset = submitted++ * (n + 3) * 4,
          arc = 0;
        for (let i = 0; i <= n; i++) {
          const a = p[i];
          arc += a.size;
          array[offset++] = a.x;
          array[offset++] = -a.y;
          array[offset++] = z;
          array[offset++] = arc;
          if (mode !== 2) continue;
          const end = !r.suspended && i === n;
          const density = end
            ? Math.ceil(s.density * 0.12)
            : Math.floor(s.density * 0.029 + (a.grain + 1) * 0.49);
          const b = p[i + 1] ?? p[i - 1],
            dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const tx = ((b.x - a.x) / dist) * (end ? -1 : 1),
            ty = ((b.y - a.y) / dist) * (end ? -1 : 1);
          for (let f = 0; f < density; f++) {
            const h = Math.sin(l.seed + f * 213 + i * 9);
            const side = h > 0 ? 1 : -1;
            const d = l.projected,
              along = end ? 0 : dist * (0.5 + 0.4 * h);
            const x = a.x + tx * along,
              y = a.y + ty * along;
            const point = (u: number, bend: number) => {
              const off =
                side * d * (end ? 0.31 * Math.abs(h) : 0.35) +
                bend * d * s.fuzz * h;
              coords.setXYZ(
                v,
                x + tx * u - ty * off,
                -y - ty * u - tx * off,
                z + d * 0.2,
              );
              colors.setXYZ(v++, color.r, color.g, color.b);
            };
            const size = d * s.fuzz * (0.46 + Math.abs(h));
            const steps = end ? 6 : s.zoom * s.diameter < 6.5 ? 2 : 4;
            for (let k = 0; k < steps; k++) {
              for (let j = k; j <= k + 1; j++) {
                const t = j / steps;
                point(
                  size * t,
                  end ? 0.29 * t * t : t * (1 - t) * 1.15 + 0.12 * t,
                );
              }
            }
          }
        }
        array[offset++] = l.projected;
        array[offset++] = l.seed;
        array[offset++] =
          (Math.PI * 2 * l.twist) / Math.max(8, l.physical * 4.2);
        array[offset++] = 0;
        array[offset++] = color.r;
        array[offset++] = color.g;
        array[offset++] = color.b;
        array[offset++] = 1;
      }
      const active =
        s.zoom * s.diameter < 7.2 || width < 700 ? distant : geometry;
      mesh.geometry = active;
      active.instanceCount = submitted * plies;
      paths.needsUpdate = true;
      strand.opacity = 0.68 * s.detail * Math.min(1, (s.zoom * s.diameter) / 6);
      lint.setDrawRange(0, v);
      for (const attribute of [coords, colors]) {
        attribute.clearUpdateRanges();
        if (v) attribute.addUpdateRange(0, v * 3);
      }
      coords.needsUpdate = true;
      colors.needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
}

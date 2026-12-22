import {referenceLens} from './referenceLens'
import {cottonPass} from './photographic'
import {ending,framingEnd,type Ending} from "./ending"
import {winding} from "./winding"
import { region, textilePoint, type Lens } from "./lens.ts";
import { beat } from "./weave.ts";
import { deform, surface as createSurface } from "./surface";
import { tour, natural, type Draping } from "./drape";
import { seamAt } from "./seam.ts";
import { framing } from "./choreography";
import { applyDye, type DyeOverride } from "./palette.ts";
import { cloth, type Stage } from "./cloth";
import * as T from "three";
import type { World } from "./geometry";
import type { Layers, Parameters } from "./spatial";

// Each row contains a yarn's projected centreline and cumulative rest length.
// gl_InstanceID selects a row and a helical ply. Only the texture is streamed.
const vertex =
  deform +
  `
uniform highp sampler2D paths,alignedPaths;
uniform vec4 localRows,localGrid;uniform float contactBias;
uniform vec4 seam; // last crossing knot, subdivisions, first aligned ring, total rings
uniform int alignedN,alignedSteps;uniform bool windingPass;uniform mat4 clothPose,clothInverse;uniform highp sampler2D transport;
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
 bool macroPass=localGrid.x>0.;
 bool warpBand=float(row)<localRows.y;
 if(macroPass) row=warpBand?row+int(localRows.x):row+int(localRows.z-localRows.y);
 vec4 spec=dataAt(row,1);
 float index=position.y*float(n);
 bool tail=false;
 if(woven){
 float lengthInKnots=dataAt(row,2).w;
 if(macroPass){
   index=(warpBand?localGrid.y:localRows.x)+floor(position.y*localGrid.x+.5)/localGrid.z;
   index=min(index,warpBand?localGrid.w-localRows.w*(.5+.5*sin(spec.y)):lengthInKnots+1.);
 }
 if(spec.w==0.&&!macroPass){
   float ring=floor(position.y*seam.w+.5);
   float start=max(0.,seam.x*seam.y+1.);
   tail=ring>=start&&seam.x!=-2.;
   index=tail ? min(float(alignedSteps),seam.z+ring-start)/float(alignedSteps)*float(alignedN) : (seam.x==-2.?min(ring/seam.y,seam.z):ring/seam.y);
 }else{
 if(!macroPass)index=min(floor(position.y*seam.w+.5)/seam.y,lengthInKnots+1.);
 if(spec.w!=0.){
 float cut=abs(spec.w)*(lengthInKnots+1.);
 index=spec.w>0.?min(index,cut):max(index,lengthInKnots+1.-cut);
 }
 }
 }
 int i=min((tail?alignedN:n)-1,int(index));
 float t=index-float(i);
 vec4 a=path(row,i),b=path(row,i+1);
 if(tail){
   int id=int(-dataAt(row,2).w)-1;
   a=texelFetch(alignedPaths,ivec2(i,id),0);
   b=texelFetch(alignedPaths,ivec2(i+1,id),0);
 }
 vec4 center=mix(a,b,t);
 vec2 dir=mix(b.xy-path(row,i-1).xy,path(row,i+2).xy-a.xy,t);
 if(tail)dir=vec2(0.,-1.);
 if(woven&&!tail){
 center.z=mix(a.z,b.z,smoothstep(.17,.83,t));
 dir=spec.w==0.?vec2(0.,-1.):vec2(1.,0.);
 }
 vec3 axis=normalize(vec3(-dir.y,dir.x,0.)+vec3(.00001,0,0));
 vec3 eye=vec3(0,0,1);
 dye=dataAt(row,2).rgb;
 if(windingPass){
 vec4 frameA=texelFetch(transport,ivec2(i,row),0);
 vec4 frameB=texelFetch(transport,ivec2(i+1,row),0);
 vec4 transported=mix(frameA,frameB,t);
 axis=normalize(transported.xyz);
 eye=normalize(cross(normalize(b.xyz-a.xyz+vec3(0.,-.00001,0.)),axis));
 dye*=transported.w;
 }
 float phase=spec.y+center.w*spec.z*twist+6.2831853*float(gl_InstanceID%plies)/float(plies);
 float angle=position.x;
 vec3 radial=axis*cos(angle)+eye*sin(angle);
 vec3 arm=axis*cos(phase)+eye*sin(phase);
 float split=plies==1?0.:.37+float(plies)*.034;
 float R=spec.x*.5;
 float rough=1.+.009*detail*sin(center.w*.69+spec.y);
 vec3 yarnPosition=center.xyz+R*(arm*split+radial*(1.-split)*rough);
 vec3 objectNormal=radial;
 if(woven&&!tail){
 // Compress the cross section through the cloth thickness at contact.
 float pressure=smoothstep(0.,R*.75,max(abs(a.z),abs(b.z)));
 // Compact denser picks more, leaving the apparent width unchanged.
 float pitch=length(b.xy-a.xy);
 float compact=clamp(.32+1.6*(1.12-pitch/spec.x),.32,.55);
 yarnPosition.z=mix(yarnPosition.z,center.z,compact*pressure);
 float slope=(b.z-a.z)/max(.001,length(b.xy-a.xy));
 float u=clamp((t-.17)/.66,0.,1.);
 objectNormal=normalize(radial-vec3(dir,0.)*radial.z*slope*6.*u*(1.-u)/.66);
 dye*=1.-.3*contactBias*smoothstep(0.,R,-center.z);
 if(figured){
 // Cotton compresses into the available pitch. Shade the underside and
 // recess single binding points between neighbouring longer floats.
 yarnPosition.xy+=(yarnPosition.xy-center.xy)*pressure*(spec.w==0.?.075:.06);
 float before=path(row,i-1).z,after=path(row,i+2).z;
 float bind=mix(min(-before,-b.z),min(-a.z,-after),t);
 dye*=1.-.58*smoothstep(0.,R,-center.z);
 dye*=1.-.44*smoothstep(0.,R,bind)*smoothstep(0.,R,center.z);
 }
 yarnPosition=bendCotton(yarnPosition,objectNormal,dye);
 }
 if(windingPass&&dataAt(row,2).w>0.){
 float attachWeight=dataAt(row,2).w*(1.-smoothstep(0.,.16,position.y));
 vec3 n0=objectNormal,d0=dye;
 // Sample the moving hem in cloth coordinates, then rotate its offset back.
 vec3 localPoint=(clothInverse*vec4(yarnPosition,1.)).xyz;
 vec3 bent=(clothPose*vec4(bendCotton(localPoint,objectNormal,dye),1.)).xyz;
 yarnPosition=mix(yarnPosition,bent,attachWeight);
 objectNormal=normalize(mix(n0,objectNormal,attachWeight));dye=mix(d0,dye,attachWeight);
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
  const clothSurface = createSurface(scene);
  const uniforms = {
    clothPose:{value:new T.Matrix4()},clothInverse:{value:new T.Matrix4()},
    windingPass:{value:false},transport:{value:paths},...clothSurface.uniforms,
    localRows: { value: new T.Vector4() },
    localGrid: { value: new T.Vector4(0, 0, 0, 0) },
    contactBias: { value: 1 },
    alignedPaths: { value: paths },
    alignedN: { value: n },
    alignedSteps: { value: 240 },
    seam: { value: new T.Vector4() },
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
  const cotton=cottonPass(material,uniforms,vertex,bend,shade,surface,key,fill)
  scene.add(cotton.fill)
  const lensMaterial=referenceLens(material)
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
  const hem={value:1e9}
  strand.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      ...clothSurface.uniforms,
      roll: uniforms.roll,
      field: uniforms.field,
      woven: uniforms.woven,hem,
    });
    shader.vertexShader =
      deform +
      "uniform vec4 roll;uniform vec3 field;uniform bool woven;uniform float hem;varying float pastHem;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 vec3 transformed=position;pastHem=woven?-position.y-hem:-1.;
 if(woven){vec3 normalCotton=vec3(0.,0.,1.); vec3 tint=vec3(1.);transformed=bendCotton(transformed,normalCotton,tint); }`,
      );
    shader.fragmentShader="varying float pastHem;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nif(pastHem>0.)discard;")
  };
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
  const samples=width<700?192:256
  const balls=winding(world,layers,material,grid(samples,8,true),samples,strand)
  const lamp=key.clone(),ambient=fill.clone()
  const ballFill=cotton.fill.clone()
  balls.scene.add(lamp,ambient,ballFill)
  const gl = renderer.getContext();
  let local: T.WebGLRenderer | undefined,
    patch: ReturnType<typeof grid> | undefined,
    patchKey = "",
    frame:
      | {
          stage: Stage;
          total: number;
          top: number;
          completion: number;
          relative: number;
        }
      | undefined;
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  let repaint: ((t: number, m: number,p:number) => void) | undefined;
  let exit = 0;
  const pixel = new Uint8Array(4);
  return {
    settle(t: number, m: number,p:number) {
      repaint?.(t, m,p);
    },
    sample(x: number, y: number) {
      if (!frame) return;
      const d = frame.stage.draft,
        p = textilePoint(x, y, width, camera.zoom, frame.top);
      return {
        ...p,
        exit,
        completion: frame.completion,
        relative: frame.relative,
        inside:
          Math.abs(p.x - width / 2) <= d.width / 2 &&
          p.y >= 0 &&
          p.y <= frame.completion * d.rows.length * d.pitch,
      };
    },
    magnify(
      canvas: HTMLCanvasElement,
      x: number,
      y: number,
      size: number,
      mag: number,
      o: Lens,
      diameter: number,
    ) {
      if (!frame) return;
      const d = frame.stage.draft,
        p = textilePoint(x, y, width, camera.zoom, frame.top);
      const radius = size / (2 * camera.zoom * mag);
      const cols = region(
        p.x - width / 2 + d.width / 2,
        radius,
        d.step,
        d.columns,
      );
      const rows = region(p.y, radius, d.pitch, d.rows.length);
      const wefts = Math.max(
        0,
        Math.min(rows.count, frame.total - d.columns - rows.start),
      );
      const pixels = Math.min(
        1024,
        Math.round(diameter * o.scale * Math.min(2, devicePixelRatio)),
      );
      if (!local)
        local = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
      if (canvas.width !== pixels) local.setSize(pixels, pixels, false);
      eye.position.set(p.x, -p.y, 2200);
      eye.zoom = 1 / radius;
      eye.updateProjectionMatrix();
      const quality = Math.round(o.resolution);
      const sides = o.adaptive
        ? Math.max(
            4,
            Math.min(
              quality,
              // Use final projected size throughout the approach to avoid
              // changing facet count as the lens or camera expands.
              Math.ceil(
                d.diameter *
                  (width / d.width) *
                  (frame.stage.motion?.lens.end ?? 1) *
                  o.magnification *
                  0.6,
              ),
            ),
          )
        : quality;
      // Round capacity up to avoid allocating fresh buffers for every pixel moved.
      const steps =
        Math.ceil((Math.max(cols.count, rows.count) + 2) / 16) * 16 * quality;
      const key = [steps, sides].join();
      if (key !== patchKey) {
        patch?.dispose();
        patch = grid(steps, sides);
        patchKey = key;
      }
      const original = mesh.geometry,
        detail = uniforms.detail.value,
        fuzz = uniforms.fuzziness.value;
      try {
        mesh.geometry = patch!;
        patch!.instanceCount = (cols.count + wefts) * uniforms.plies.value;
        uniforms.localRows.value.set(
          cols.start,
          cols.count,
          d.columns + rows.start,
          0,
        );
        uniforms.localGrid.value.set(
          steps,
          rows.start,
          quality,
          d.rows.length + 1,
        );
        uniforms.contactBias.value = o.contact;
        uniforms.detail.value = detail * o.bias;
        uniforms.fuzziness.value = fuzz * o.fibres;
        mesh.material=lensMaterial.forPatch(d,width,local)
        cotton.render(local,scene,eye,mesh,d.diameter);
      } finally {
        mesh.material=material
        mesh.geometry = original;
        uniforms.localGrid.value.x = 0;
        uniforms.detail.value = detail;
        uniforms.fuzziness.value = fuzz;
        uniforms.contactBias.value = 1;
      }
      return sides + " sides / " + quality + " steps · " + pixels + " px";
    },
    flush() {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    },
    dispose() {balls.dispose();cotton.dispose();lensMaterial.dispose();
      patch?.dispose();
      clothSurface.dispose();
      local?.dispose();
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
      stage?: Stage & {
        finale?:Ending;endProgress?:number;cloth?: Draping;
        travel?: number;
        delta?: number;
        zoom?: number;
        reduced?: boolean;
      },
      diagnostics?: { full: boolean; lock: boolean; info: HTMLElement | null },
    ) {
      repaint = undefined;
      clothSurface.clear();
      mesh.visible = true;
      exit = 0;
      frame = undefined;
      camera.zoom = s.zoom;
      // OrthographicCamera zooms about the frustum centre. Keep that X,
      // translating only Y to keep the top supports above the frame.
      camera.position.set(0, height * (1 - 1 / s.zoom) * 0.5, 2200);
      camera.updateProjectionMatrix();
      const plies = mode === 0 ? 1 : s.plies;
      let submitted = 0;
      const margin = 80,
        half = width / (2 * s.zoom) + margin;
      uniforms.plies.value = plies;
      uniforms.twist.value = s.twist;
      uniforms.detail.value = s.detail;
      cotton.controls(s)
      uniforms.shadowAmount.value = s.shadow;
      uniforms.fuzziness.value = mode === 2 ? s.density / 55 : 0;

      uniforms.woven.value = !!stage;
      const full =
        diagnostics?.full ||
        (s.zoom * s.diameter >= 7.2 && width >= 700 && !diagnostics?.lock);
      const steps = full ? 384 : width < 700 ? 192 : 240,
        sides = full ? 6 : 4;
      const active = full ? geometry : distant;
      uniforms.alignedSteps.value = steps;
      const clothData = stage ? fabric.update(stage, s, width) : undefined;
      const knotsData = clothData?.texture.image.data as
        Float32Array | undefined;
      const report = (rings: number, facets: number, total: number) => {
        if (diagnostics?.info)
          diagnostics.info.textContent =
            world.length +
            " warp + " +
            (total - world.length) +
            " weft | " +
            plies +
            " plies | " +
            (full ? "Full" : "Distance") +
            " LOD | " +
            steps +
            " x " +
            sides +
            " aligned | " +
            (stage
              ? "Local crossings " + rings + " x " + facets
              : "Aligned paths") +
            " | Instanced cotton + " +
            v / 2 +
            " fibre segments";
      };
      let v = 0;
      for (let j = 0; j < world.length; j++) {
        const r = world[j],
          p = r.points,
          l = layers[j];
        if (
          !stage &&
          (r.points.every((a) => a.x < width / 2 - half) ||
            r.points.every((a) => a.x > width / 2 + half))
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
        const extended =
          stage && stage.progress === 1
            ? Math.max(
                0,
                (stage.draft.rows.length * stage.draft.pitch) /
                  stage.draft.height -
                  1,
              )
            : 0;
        const extra = Math.min(n, Math.floor(n * extended));
        const strideY = (p[n].y - p[0].y) / n;
        for (let i = 0; i <= n + extra; i++) {
          const a =
            i <= n
              ? p[i]
              : { ...p[i - n], x: r.warpX, y: p[n].y + (i - n) * strideY };
          if (i <= n) {
            arc += a.size;
            array[offset++] = a.x;
            array[offset++] = -a.y;
            array[offset++] = z;
            array[offset++] = arc;
          }
          if (mode !== 2) continue;
          const end = !r.suspended && i === n && !extended;
          const density = end
            ? Math.ceil(s.density * 0.12)
            : Math.floor(s.density * 0.029 + (a.grain + 1) * 0.49);
          const b =
              i >= n && extended
                ? { x: a.x, y: a.y + strideY }
                : (p[i + 1] ?? p[i - 1]),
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
            // Carry each loose fibre with its own warp into the shed.
            let dx = 0,
              dz = 0;
            if (stage && clothData && knotsData) {
              const knot = Math.max(
                0,
                Math.min(
                  stage.draft.rows.length + 1,
                  y / stage.draft.pitch + 0.5,
                ),
              );
              const k = Math.floor(knot),
                f = knot - k;
              const at = 4 * (clothData.column[j] * (clothData.n + 3) + k);
              dx =
                knotsData[at] -
                r.warpX +
                f * (knotsData[at + 4] - knotsData[at]);
              dz =
                knotsData[at + 2] + f * (knotsData[at + 6] - knotsData[at + 2]);
            }
            if (v + 12 > coords.count) continue;
            const point = (u: number, bend: number) => {
              const off =
                side * d * (end ? 0.31 * Math.abs(h) : 0.35) +
                bend * d * s.fuzz * h;
              coords.setXYZ(
                v,
                x + tx * u - ty * off + dx,
                -y - ty * u - tx * off,
                z + d * 0.2 + dz,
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
      paths.needsUpdate = true;
      strand.opacity = 0.68 * s.detail * Math.min(1, (s.zoom * s.diameter) / 6);
      lint.setDrawRange(0, v);
      for (const attribute of [coords, colors]) {
        attribute.clearUpdateRanges();
        if (v) attribute.addUpdateRange(0, v * 3);
      }
      coords.needsUpdate = true;
      colors.needsUpdate = true;

      if (stage) {
        const { texture, n: knots, count, focus } = clothData!;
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
          const completed = beat(
            stage.progress,
            stage.draft,
            stage.settings,
          ).done;
          frame = {
            stage,
            total: count,
            top: f.top,
            relative: f.factor,
            completion: completed / stage.draft.rows.length,
          };
          camera.zoom = s.zoom * f.factor;
          camera.position.y = height * (1 - 1 / camera.zoom) * 0.5 - f.top;
          camera.updateProjectionMatrix();
        }
        const level = stage.settings.detail;
        const quality =
          diag || diagnostics?.full
            ? 8
            : diagnostics?.lock
              ? 4
              : level === 2
                ? 8
                : level === 0
                  ? 3
                  : 4;
        const facets = diag ? 12 : sides;
        // Only refine the crossed picks and the six-row tension envelope.
        // Remaining rings use the original path texture and original sampling.
        const join = seamAt(
          stage.draft,
          clothData!.active,
          steps,
          stage.progress,
        );
        const rings =
          stage.progress === 1
            ? (Math.max(stage.draft.rows.length, stage.draft.columns) + 18) *
              quality
            : Math.max(
                count > world.length ? (stage.draft.columns + 1) * quality : 0,
                Math.max(0, join.last * quality + 1) + steps - join.first,
              );
        uniforms.seam.value.set(join.last, quality, join.first, rings);
        if (stage.progress === 1) {
          uniforms.seam.value.x = -2;
          uniforms.seam.value.z = stage.draft.rows.length + 1;
        }
        const code = [rings, facets, diag].join();
        if (code !== stamp) {
          sheet?.dispose();
          sheet = grid(rings, facets, diag);
          stamp = code;
        }
        report(rings, facets, count);
        mesh.geometry = sheet!;
        sheet!.instanceCount = count * plies;
        uniforms.paths.value = texture;
        uniforms.n.value = knots;
        lines.visible = mode === 2;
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
        const d = stage.draft,
          o = stage.cloth ?? natural;
        const finished =
          stage.progress === 1 && d.rows.length * d.pitch > d.height + 0.01;
        const basic = sheet!;
        const finish=stage.finale??ending
        const plan=finished&&!diag?balls.prepare(d.width,d.height,finish,width/2):undefined
        repaint = (t, delta,p) => {
          let shot:ReturnType<typeof framingEnd>|undefined
          clothSurface.update(stage, o, t, delta, width);
          mesh.visible = o.yarns;
          lines.visible = o.yarns && mode === 2;
          if (finished && !diag && frame) {
            const v = tour(
              d,
              o,
              t,
              f.factor,
              stage.motion?.zoom ? stage.zoom : f.factor,
            );
            if(plan&&v.top+d.height/v.factor>=v.end-.04*d.height){
            shot=framingEnd(plan,p,finish,v.end+d.pitch*.5,v.top,v.factor)
            v.factor=shot.zoom;v.top=shot.top
            }
            exit = v.exit;
            frame.top = v.top;
            frame.relative = v.factor;
            camera.zoom = s.zoom * v.factor;
            camera.position.y = height * (1 - 1 / camera.zoom) * 0.5 - v.top;
            camera.updateProjectionMatrix();
            // Draw a moving window of the fixed draft. Keep a guard band
            // for displaced yarns and the same terminal warp beyond the fell.
            const first = Math.max(
              0,
              Math.floor((v.top - 0.04 * d.height) / d.pitch) - 3,
            );
            const last = Math.min(
              d.rows.length,
              Math.ceil(
                (v.top + d.height / v.factor + 0.04 * d.height) / d.pitch,
              ) + 3,
            );
            const ends = Math.min(14, Math.ceil((0.05 * d.height) / d.pitch));
            const stop = d.rows.length + 1;
            uniforms.localRows.value.set(
              0,
              d.columns,
              d.columns + first,
              0,
            );
            uniforms.localGrid.value.set(rings, first, quality, stop);
            basic.instanceCount =
              (d.columns + Math.max(0, last - first)) * plies;
            basic.setDrawRange(
              0,
              Math.min(
                rings,
                quality * Math.max(d.columns + 1, last - first + ends + 2),
              ) *
                facets *
                6,
            );
          }
          hem.value=shot?shot.edge:1e9
          if(shot?.editorial){
            const {left,corner,angle,edge}=shot
            mesh.rotation.z=angle
            mesh.position.set(corner-left*Math.cos(angle)-edge*Math.sin(angle),
              -edge-left*Math.sin(angle)+edge*Math.cos(angle),0)
            lines.rotation.copy(mesh.rotation)
            lines.position.copy(mesh.position)
          }
          if(shot){
            mesh.updateMatrix()
            uniforms.clothPose.value.copy(mesh.matrix)
            uniforms.clothInverse.value.copy(mesh.matrix).invert()
          }
          cotton.render(renderer,scene,selected,mesh,d.diameter)
          if(shot?.editorial){
            mesh.rotation.z=lines.rotation.z=0
            mesh.position.set(0,0,0)
            lines.position.set(0,0,0)
          }

          if(shot&&plan&&o.yarns){
            lamp.copy(key);ambient.copy(fill);ballFill.copy(cotton.fill)
            balls.update(plan,p,finish,shot,s,plies,mode===2)
            uniforms.paths.value=balls.paths;uniforms.transport.value=balls.frames
            uniforms.n.value=samples;uniforms.woven.value=false;uniforms.windingPass.value=true
            renderer.autoClear=false
            cotton.render(renderer,balls.scene,selected,balls.mesh,d.diameter)
            renderer.autoClear=true
            uniforms.n.value=knots;uniforms.paths.value=texture
            uniforms.woven.value=true;uniforms.windingPass.value=false
          }
          uniforms.localGrid.value.x = 0;
          basic.setDrawRange(0, Infinity);
        };
        repaint(stage.travel ?? 0, stage.delta ?? 0, stage.endProgress??0);
        return;
      }
      lines.visible = mode === 2;
      report(steps, sides, world.length);
      mesh.geometry = active;
      active.instanceCount = submitted * plies;
      uniforms.paths.value = paths;
      uniforms.n.value = n;
      cotton.render(renderer,scene,camera,mesh,s.diameter);
    },
  };
}

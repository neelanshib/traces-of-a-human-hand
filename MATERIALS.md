# Isolated material study 01

Branch experiment/materials, based on lab/v4-baseline. Use Node 24, npm ci, npm run dev -- --port 5185, npm test and npm run build. WebGL 2 required. V4 remains independent. No weaving, scroll integration or pattern changes.

Open / for 12 specimens or /?count=168 for the V4 curtain. Append mode=A or mode=B as a query parameter to choose a different initial material. The count button swaps datasets and nominal diameters. Switch materials within a dataset to compare identical particles without resetting motion. The small specimen layout separates the same solver's strands for inspection. The 168-strand test uses the original layout.

A uses instanced cylinder surfaces with a rough nonmetallic Three.js standard material. B offsets the tube centres helically about each path, with a stable per-ID frequency and contact shading. C adds derivative-filtered shader detail and a batched set of short fibre curves and ends. Each instance reads a shared floating-point path texture. Full-count meshes use a coarser grid. Opaque depth testing resolves coverage, while local darkening approximates shadows between plies. No global shadow maps or individual fibre scattering. High twists at low diameter can alias. Individual fibres are illustrative, not measured cotton samples.

The original 2D particle positions are projected centre coordinates. An orthographic camera maintains pointer registration. The vertex path uses actual Z offsets and an equivalent perspective factor on radius. Each thread has a separate physical diameter, initial Z, target Z, current Z and projected diameter. Per-point position texture Z can support later over-under offsets. Depth colours and Highlight ID expose depth and nominal projected width. Reset clears displacement, Restore defaults also resets parameters. Spacing and final diameter ratios deliberately allow departures from the default edge-to-edge warp.

## Checks

13 Node tests passed including 12 and 168 thread identity and reversibility. Default projected diameter ranges for 168 strands at 0/25/50/75/100 percent were 2.422–5.404, 2.546–5.034, 2.868–4.375, 3.283–3.868 and 3.513–3.689 CSS px. These are envelope calculations. Twist, antialiasing and protruding fibres affect the visible silhouette.

Benchmark advances 61 frames from loose to taut, reads back a pixel at completion, then restores the slider. Two in-app browser runs per material at 1280 × 720, without simultaneous pointer movement, gave the following fps. Results vary with hardware and scheduling.

| Mode | 12 | 168 |
|---|---|---|
| A | 117.0, 109.0 | 89.0, 73.4 |
| B | 116.3, 116.0 | 92.9, 79.0 |
| C | 77.5, 74.8 | 54.9, 50.9 |

## References and licence

- [Three.js](https://github.com/mrdoob/three.js), [TubeGeometry](https://threejs.org/docs/pages/TubeGeometry.html) and [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html). Three.js is installed under MIT, see public/THREE-LICENSE.txt. A reusable grid avoids rebuilding extrusions during pointer movement.
- [Three Custom Shader Material](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) and its [demo](https://farazzshaikh.github.io/THREE-CustomShaderMaterial/) were reviewed. The MIT extension is unnecessary here because the standard material's compile hook suffices. Check shader chunks before upgrading Three.js.
- [Yarn rendering](https://github.com/anthonymansur/yarn-rendering) is an MIT OpenGL reference for hierarchical ply paths. [Real-time Fiber-level Cloth Rendering](https://people.csail.mit.edu/kuiwu/rtfr.html) informed selective fibre detail. No source or assets from these projects were incorporated.

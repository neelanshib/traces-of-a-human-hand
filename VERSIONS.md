# Thread Physics Lab history

Run `node history.mjs` from the main checkout and visit http://127.0.0.1:5180/ for two independent playgrounds. The menus follow design chronology, not Git ancestry. Direct links use /v2/ and /v3/ etc. Live development stays on its own server. The viewer serves only saved builds and has no write endpoints.

| Tag under lab/ | Commit | Change | Recorded JS asset suffix |
|---|---|---|---|
| Initial repository | a85bc25 | README and ignore rules only | None |
| v1a | c7b2fe5 | First 52-thread model, 1.5 px, threshold 0.35. Repeated input could build up. | BdVhTt46 |
| v1b | 9d0cc26 | Threshold 0.12 and diminishing impulses. Tiny slow inputs could sleep immediately. | Bp2_9nQy |
| v1 | db543cb | 50 ms quiet period preserves slow input. Three presets. | BpJjyO5E |
| v2a | f2ce132 | 168 ivory threads, 0.9 px, persistent IDs, interactive warp and fibre detail. | DYU0PEFJ |
| v2b | ec87b8c | Soft damping 7.6, stiffness 28, diagonal cleanup and dense drawing simplification. | Unverified reconstruction |
| v2 | d8d3d60 | Opaque canvas, capped resolution and fewer dense-path samples. Single pinned end even on returning curves. | BL5uzLwV |
| v3 | 40b1096 | 1.4 px ivory and indigo, fibre detail 0.65, hanging tips and second support on sagging spans. | wteucGWd |
| v3-baseline | dd0e281 | Pre-refinement checkpoint. Identical playground to V3, with history tooling. Use the V3 preview. | wteucGWd |
| v4 | 5f3a0c9 | Reference-guided curtain, shaded cotton plies, live layout controls and three visual presets. | BbBQLwvr |
| v4-baseline | d5145b1 | Unchanged V4 source before the isolated rendering study. | BbBQLwvr |
| materials | a744a2a | Isolated WebGL 2 comparison of matte tubes, twisted plies and cotton fibres. See MATERIALS.md in the experiment worktree. 13 tests passed. | ucxk8KGO |
| materials-baseline | f93478a | Unchanged 12/168 material checkpoint before the density study. | ucxk8KGO |
| density | 7daece9 | 72 yarns by default, five 9 px presets, full sample mesh detail. 18 tests passed. See .lab-versions/density/DENSITY.md for timings and warp gaps. | IQG8MarZ |
| density-baseline | ba3c11f | Approved 72-yarn checkpoint before the hero study. | IQG8MarZ |
| hero | 1d70eb1 | Three responsive arrangements around temporary HTML type, adjustable atmosphere and reversible scroll to warp. 27 tests passed. | CRHnEh2V |
| hero-baseline | d4efb0a | Approved hero preserved before camera work. Same rendering as hero. | CRHnEh2V |
| pullback | 24ff1bb | 7.85 px cotton, 72 opening yarns, responsive pullback and 12/20/28% gap presets. Balanced at 1338 × 901 revealed 223 yarns at 6 px pitch. Browser sweep averaged 17.3 fps. | CifRjMkL |
| poster | 78ff1fa | Melodrama Medium and Satoshi Regular, charcoal paper, spatially sorted warp, seeded timing, adaptive ply mesh and mobile framing. 35 tests passed. | BG9txVIp |
| poster-baseline | ee2262c | Approved poster checkpoint before tactile changes. | BG9txVIp |
| tactile | 9668577 | Temporary spring displacement, segment picking, hover cursor, touch plucks and fixed supplied charcoal texture. 42 tests passed. | CvP2di0_ |
| tactile-baseline | 40558be | Approved tactile checkpoint before Stage 03. | CvP2di0_ |
| weave | 1469b83 | Repetition. Deterministic three-dimensional sheds, alternating picks and packing on the existing warp. 48 tests passed. | Crw9pL49 |
| weave-baseline | a9030f2 | Stage 03 before the dye and typography changes. | Crw9pL49 |
| indigo | 5945d68 | Shared #284B80 cotton dye with neutral brightness at 55. Removed the caption overlay. Inspected hero, warp and macro weave. 50 tests passed. | DBg9w1vX |
| indigo-baseline | b69a04d | Approved deep indigo before weaving choreography. | DBg9w1vX |
| choreography | 03b5438 | Travelling shed tension, shared cloth curvature and frontal camera approach. 54 tests passed. | BA0YEbe9 |
| choreography-baseline | ac2a3a6 | Saved before introducing the geometric pattern. | BA0YEbe9 |
| textile | e58000b | Indigo diamonds formed by individual crossings with eight-end satin binding. 57 tests passed. | BuzBBD_X |
| tempo | ed70836 | Same textile with 55% less weaving scroll and a 2× frontal approach. 60 tests passed. | DrsF6tSN |
| continuity | add26dc | Keeps aligned warp samples and surface fibres below the local tension wave. 63 tests passed. | C352yfit |
| lens | 5639221 | Within the Weave adds a registered detail camera and optional exploration. 74 tests passed. | CK9tlUvV |
| drape | a910079 | Natural Cotton adds shared folds, damped settling, finite picks and reversible edge reveal. 84 tests passed. | CHH_onEr |
| cotton-c | 5803cfe | Isolated comparison and benchmark fixture from drape. | BIpmW2C7 |
| cotton-d | 495c1b0 | Initial migration shader. Failed browser compilation, retained for provenance. | Byk5WZfE |
| cotton-e | 942e53c | Initial directional shader. Same compilation issue. | DK6SJo1f |
| cotton-f | 2e58599 | Corrected shader separator and introduced ribbon flyaways and fraying. | DnGQXs9L |
| cotton-d-preview | 63c3192 | Corrected D shader separator. Served under cotton-d. | BBBwVuJX |
| cotton-e-preview | fde5510 | Corrected E shader separator. Served under cotton-e. | CKlS9BPL |
| cotton-g | 1a8ce80 | Higher local fibre detail, crossing shadows, calibrated lint, lens and benchmark. | C-Hz8KZ_ |
| cotton-photo | b54af46 | Photographic Magnification in the isolated lab. 330 ends × 378 picks, 3745 × 4096 pattern and neutral render, 2048 square detail, registration controls and local image lens. 86 tests passed. All exported crossing centres matched. | CWnq06gP |
| cotton-atlas | b747caa | Generated 1254 square diamond sample and full 3745 × 4096 texture bake. Matched all 124,740 crossing centres. 87 tests passed. | C1KgViw3 |
| cotton-light | 7604d1a | Two-dye A/B/C lighting comparison, measured swatches, depth contacts, matched photo lens and drape controls. 87 tests passed. | 1F05xzpi |
| cotton-hybrid | a620f9f | Live yarn relief, deformable reference, progressive weaving and paired lens. 87 tests passed. | DmqhzOEP |
| narrative-original | 1551501 | Complete experiment/ending snapshot from a910079 plus the four working ending files. Original framing retained. 84 tests passed. | NPz5qKAg |
| narrative-hybrid | a23d7a5 | Hybrid Photographic Narrative. 87 tests passed including three responsive registration tests. | BJT-mSK5 |
| narrative-navigation | 8b98ed4 | Hybrid Photographic Narrative with frame-synchronised jumps. 87 tests passed. Verified repeated jumps from winding to hero, balls, folds, warp and hero. | B_lxRSqh |
| narrative-cotton | 384fe5f | B · Approved 1551501 with cotton-light preset 2 and model 4 on live yarns. 84 tests passed. | CXUWy5HE |
| narrative-photo-lens | 2bf2dae | C · Lab diamond section registered in the original local camera only. 87 tests passed. | aI3M8k0e |
| narrative-cotton-controls | fb0ec3f | Final C · Material controls and existing lint use lab defaults. 87 tests passed. | BZRztr4z |
| narrative-winding | 86393f4 | Connected winding from fb0ec3f. Held textile edge, curved colour gathering, two tangent feeds and progressive cross-winding. 93 tests passed. | CvcIZ-6O |
| narrative-sequential | 468d05b | Individual curved ends wind from the outside of each cluster inward. Two original ends stay attached. Unchanged src/ending.ts control defaults and material, no overrides. 94 tests passed including half-percent sampling and reverse checks at six sizes. | DsJE2-NP |
| narrative-early | 9b85bcd | Winding begins at 21% with shorter loops only near take-up. No overrides. 94 tests passed. Start and end samples matched 468d05b for 115 and 330 yarns. | DFiz9e09 |
| narrative-direct | 0c7b57f | Direct cubic paths from distributed hem ends with 2.9–4.1% take-up intervals by wound volume. No overrides. 94 tests passed. Sampled connectors and final geometry matched 9b85bcd for 115 and 330 yarns. | TU6lnvEe |
| narrative-editorial | 8acb46f | Variable slack, posed live textile and responsive editorial framing from 74% of the ending. Existing winding and materials. 94 tests passed. | DDKKFNwQ |
| narrative-focus | b442695 | Timed 2s focus, 0.9s dissolve, 120ms reduced motion. Completed-weave cue dismisses on lens exploration. Closing starts at 94.7%. 95 tests passed. Desktop, tablet and mobile captures in .lab-versions/editorial-review. No overrides. | BesT7C58 |
| narrative-reading | 3685f7b | Intermediate glyph shadows and warm glow. 800ms focus, 4s reading window within stage, alignment from 15%, exploration through 92%. Mouse dismissal requires over 12px travel. No overrides. 96 tests passed and stationary scroll verified. | a_du5wpH |
| narrative-timed | ef369ff | Alignment from 30% after hero exit. Five focused seconds per intermediate caption, 900ms dissolve or 240ms stage handoff, soft black glyph shadows. No overrides. 99 tests passed. Browser verified non-overlap and stationary dismissal. | BykQzlri |
| narrative-glow | f92fef3 | Intermediate captions add diffuse black shadows at 7px and 12px. Timing and materials unchanged. No overrides. 99 tests passed and alignment checked in browser. | BxfCqQEQ |

Open http://127.0.0.1:5180/narrative-winding/?ending=0 to scroll the last two viewport heights or use http://127.0.0.1:5180/winding-review/ for matched captures. The saved ending defaults are in src/ending.ts. Reveal and grouping onset 15%, winding from 35%, acceleration 1.45, outer layers complete at 95%, final framing through 100%. Desktop targets are 36% and 64%. No custom control overrides. Forward and reverse checks covered six simulated aspect ratios and three browser sizes. Earlier material and lens modules are unchanged.

The ending uses original procedural code. The approach draws on Three.js [curve sampling](https://threejs.org/docs/pages/Curve.html), [Catmull-Rom](https://threejs.org/docs/pages/CatmullRomCurve3.html), [tube frames](https://threejs.org/docs/pages/TubeGeometry.html), [Trois dynamic buffer updates](https://github.com/troisjs/trois/blob/master/src/geometries/TubeGeometry.ts), [parallel transport](https://gist.github.com/roxlu/2859605), [path deformation](https://github.com/zz85/threejs-path-flow), [sphere winding](https://www.cadfil.com/sphere.html) and [point trails](https://sidefxlabs.artstation.com/projects/NyR86D). The existing Three.js dependency is MIT licensed. No third-party implementation was copied. Scroll determines the visible turns and the rolling frame. The gathers are an artistic consolidation without collision or strict length constraints.

The approved foundation is narrative-original. The rejected hybrid remains separate. The new checkpoints use saved build directories and immutable tags without additional worktrees. The pre-winding preview is http://127.0.0.1:5180/narrative-cotton-controls/ and the matched captures are at http://127.0.0.1:5180/cotton-review/.

The three preset modules come from lab/cotton-light. Indigo #2b3e54, ivory #e5d1b0, key 3.25 at 46° and 34° elevation, ambient 0.69, fill 0.42, exposure 1.08, saturation 1.04, roughness 0.92, micro 1.38, ply 0.76, scatter 0.88, occlusion 0.85, contact 0.86, softness 0.62 and tone 1. The original geometry detail stays separate. No extra lab exterior ribbons. No non-default control values were requested.

All 124,740 exported crossing classes matched. The source crop repeats outside its footprint. The lens uses undeformed coordinates on the moving patch. Browser captures at 1338 × 901 covered the hero, weaving, settled cloth, centred lens and winding. The original final camera crops most of the blue ball at this size.

Open http://127.0.0.1:5180/narrative-hybrid/ or http://127.0.0.1:5180/narrative-original/ for the full scroll. H toggles controls. Use ?clean for the unobstructed hybrid or ?edit for the original development tools. No approved non-default values were supplied. All photographic options default on. The original camera, timing and physics parameters remain in the snapshot. The hybrid translates the ending centres from draft to viewport coordinates to keep both balls in frame.

The lab diamond crop supplies yarn relief and an atlas for settled crossings. Live picks acquire the atlas 1.5 to 8.5 rows behind the reed. The original cloth and lens share the same rest coordinates. A check against the exported 330 × 378 draft found zero mismatched crossing classes. Browser checks covered the hero, weaving, magnified folds and winding result. Reused fibres, baked micro-shadows, lens softness and visible winding cores remain experimental. Mobile performance was not measured.

Open http://127.0.0.1:5180/cotton-hybrid/?hybrid for the matched material tests. See COTTON.md in cotton-hybrid for the 7× measurements and registration limits.

Open http://127.0.0.1:5180/cotton-light/?tones for the lighting study and http://127.0.0.1:5180/cotton-light/?photo for generated magnification. Browser checks covered key isolation, reference switching, loose yarn, ball, fold scrolling and lens calibration. See COTTON.md in cotton-light for registration limitations.

Open http://127.0.0.1:5180/cotton-photo/?photo to load a photograph locally. The reference exports, shader defaults and registration instructions are in the cotton-photo worktree. Lens C stays unavailable until import. No user photograph or alignment overrides are saved.

Open http://127.0.0.1:5180/?cotton for the two historical endpoints or /cotton-g/ for all five models in the same calibrated scene. Each preview passed 84 inherited tests and built locally. The initial D and E tags are archival only. To recreate the D and E previews use their -preview tags in the cotton-d and cotton-e directories. Build C through F with npm run build -- --base=./ for relative photo URLs. G sets the relative base automatically. See COTTON.md in G for reference credits, defaults and measured browser costs. The fixed frame is a lab fixture and leaves drape and ending independent.

The viewer pairs .lab-versions/lens and .lab-versions/drape on their respective experiment branches. Use Open for full width. H or double tap toggles controls. Highlight ID shows the original curve, midpoint path, target and horizontal displacement. The clean view hides diagnostics. Reduced motion switches directly to warp at the midpoint, then to half and full cloth.

Natural Cotton uses a 65 × 177 surface sampled by both cameras. Fold depth starts at 15% fabric completion. A damped spring settles into a deterministic shape. Defaults and presets are in src/drape.ts. Exploration runs for 150vh and adds 75% of the initial fabric height rounded up to a full pick. Lens contraction starts at 77% and camera pull-back at 78%, ending at 1.16×. The final warp ends remain unbound. Use Textile Exploration to jump between states and Cloth Physics to inspect the mesh. Browser checks covered desktop, tablet and phone layouts. Physical mobile hardware remains untested.

Continuity fixes the abrupt change from four to three sides per distant ply and the loss of loose fibres. The first pick now keeps the original aligned samples below the six-row tension envelope. Transition diagnostics compare aligned, zero, 0.1, 0.5, 1, 2 and 5 percent with independent overrides. At 1280 × 720 the default view kept 330 warp ends and 55,338 surface fibre segments through these stops.

Within the Weave uses completed rows to expand from 80% to 85%. A second orthographic camera renders nearby crossings with the same paths, curvature, dyes and lighting. Defaults in src/lens.ts include 3.5× local zoom, 500 ms expansion, 360 ms collapse, 400 ms touch hold and 100 vh exploration. Hover, hold and drag, or use M, arrows and Escape. Responsive browser checks and simulated touch tests passed. Physical touchscreen performance remains unverified.

Tempo keeps alignment at 1.3 viewport heights and reduces weaving from 6.5 to 2.925. The distance multiplier defaults to 1. The panel previews the curve from src/tempo.ts with initial speed 0.2, exponent 2.4 and a smooth stop over the final 2%. Camera tracking follows the active edge as zoom increases from 1× to 2×. The tighter crop excludes some outer borders. Use the linear toggle to compare timing independently of framing.

Choreography defaults are saved in src/choreography.ts. The active shed lifts by up to 0.28 diameters around the weft tip with a nominal five-end radius. A shared depth displacement begins at 15% and reaches up to 6% of the short dimension. Frontal magnification runs from 1× to 1.25× relative to the aligned warp. All three effects can be disabled separately and are off for reduced motion. Tests include mirrored tension, forward and reverse buffers and active row visibility at 1,001 progress points on three layouts. Browser checks included the front and top cameras and a 390×844 viewport.

Stage 03 starts at full alignment and uses the same ordered warp positions. Separate weft rows alternate starting sides with ends beyond the frame. The initial draft uses plain weave with indigo test bands. Defaults in src/draft.ts use equal nominal diameters, pitch 1.13×, depth 1.04×, shed 0.22× and packing 0.23×. Phase weights are 14/60/14/12. The minimum pitch is 1.06× and the row limit is 600. Controls offer alternate drafts and inspection cameras. The rendering uses crossing knots and compressed cotton cross sections, without a general collision solver.

Forward and reverse buffer tests cover 0, 10, 25, 50, 75 and 100 percent on four layouts. Browser sweeps at 1338×901 and 390×844 reached 223×160 and 130×299 ends by picks. Desktop measured 35.5–41.7 fps. The phone-sized desktop viewport measured 60.4 fps during development. These are local measurements.

Tactile defaults are a 24 px ring, 6 px pick tolerance, 52 px maximum pull, elasticity 24, tension 1, release vibration 0.55, damping 12, neighbour influence 0.09 and scroll resistance 1. Scroll releases the active hold. Reduced motion disables handling. The tests cover segment selection, tap thresholds and repeated recovery at five warp positions. Touch hardware remains untested.

Poster defaults use 0–25% starts and 75–100% finishes. Camera and count respond to viewport width. At 390 px, 25 opening yarns expand to 130 with a nominal 2.5 px diameter. At 1338 px, 72 expand to 223 at 5 px. Both use a 20% nominal gap. Automatic counts round to whole ends. Manual counts override spacing. The gravity and interaction solver is unchanged.

Automated forward and reverse checkpoints at 0, 25, 50, 75 and 100% covered 1920×1080, 1440×900, 1280×800, 1024×768, 768×1024, 430×932, 390×844 and 360×800. Browser layout checks covered those dimensions. Two balanced desktop sweeps at 1338×901 measured 26.0 and 29.1 fps. Phone checks used viewport emulation.

V4 preserves all 168 default IDs, dyes, weights, tones, opacity values, timing offsets, grain samples and warp columns from V3. The default Medium preset uses 3.6 px nominal thickness and 0.8 detail. Upper depth is 37, side depth 97, space 46, density 65 and indigo brightness 62. The two depth controls scale the main arcs and hanging bundles. Density adjusts gathering independently of count. The original motion settings are unchanged.

V4 passed 11 tests including composition edits with live velocity and fixed supports. Browser review covered 0%, 25%, 50%, 75% and 100% warp. The 90-frame run averaged 48 fps at 1280 x 720 with 168 strands. The comparison viewer runs two separate canvases, so timings there may differ.

V1 and V2 families were reconstructed from conversation source snapshots and patches. Listed JS hashes match recorded Vite outputs where available. These are local recovery commits, not original commits. Drafts share their family's later regression tests and may fail them. V3 is the exact working checkout saved before recovery. Previous material in V3 only changes rendering. Use V2 for the original geometry as well. Default gravity 850, damping 7, bending 0.22 and rest stiffness 30 stayed unchanged. Each tag stores parameters in src/config.ts and the associated solver and renderer. Unsaved live slider settings are not recoverable.

## Local workflow

Keep /.lab-versions/ in the main checkout's .git/info/exclude. Use Git on PATH. To recreate a missing worktree, run `git worktree add --detach .lab-versions/v2 lab/v2` substituting its own tag. In that worktree run `npm ci` and `npm run build`. Current builds share the root locked dependencies. Repeat for missing versions before starting the viewer. Never rebuild in a worktree with unsaved changes.

For each new snapshot save all relevant project files and defaults, run the tests and build, commit locally with a descriptive name and add a new immutable lab/ tag. Add a row above and an option in history.mjs, build a detached worktree as described, and restart the viewer. Do not move old tags or push without explicit permission.

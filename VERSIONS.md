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

The viewer pairs .lab-versions/density on experiment/cotton-density with .lab-versions/hero on experiment/hero. Use npm ci in each worktree before rebuilding. Use Open to review full-width framing and scroll. See .lab-versions/hero/HERO.md for keyboard controls and validation.

V4 preserves all 168 default IDs, dyes, weights, tones, opacity values, timing offsets, grain samples and warp columns from V3. The default Medium preset uses 3.6 px nominal thickness and 0.8 detail. Upper depth is 37, side depth 97, space 46, density 65 and indigo brightness 62. The two depth controls scale the main arcs and hanging bundles. Density adjusts gathering independently of count. The original motion settings are unchanged.

V4 passed 11 tests including composition edits with live velocity and fixed supports. Browser review covered 0%, 25%, 50%, 75% and 100% warp. The 90-frame run averaged 48 fps at 1280 x 720 with 168 strands. The comparison viewer runs two separate canvases, so timings there may differ.

V1 and V2 families were reconstructed from conversation source snapshots and patches. Listed JS hashes match recorded Vite outputs where available. These are local recovery commits, not original commits. Drafts share their family's later regression tests and may fail them. V3 is the exact working checkout saved before recovery. Previous material in V3 only changes rendering. Use V2 for the original geometry as well. Default gravity 850, damping 7, bending 0.22 and rest stiffness 30 stayed unchanged. Each tag stores parameters in src/config.ts and the associated solver and renderer. Unsaved live slider settings are not recoverable.

## Local workflow

Keep /.lab-versions/ in the main checkout's .git/info/exclude. Use Git on PATH. To recreate a missing worktree, run `git worktree add --detach .lab-versions/v2 lab/v2` substituting its own tag. In that worktree run `npm ci` and `npm run build`. Current builds share the root locked dependencies. Repeat for missing versions before starting the viewer. Never rebuild in a worktree with unsaved changes.

For each new snapshot save all relevant project files and defaults, run the tests and build, commit locally with a descriptive name and add a new immutable lab/ tag. Add a row above and an option in history.mjs, build a detached worktree as described, and restart the viewer. Do not move old tags or push without explicit permission.

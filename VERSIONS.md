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

V1 and V2 families were reconstructed from conversation source snapshots and patches. Listed JS hashes match recorded Vite outputs where available. These are local recovery commits, not original commits. Drafts share their family's later regression tests and may fail them. V3 is the exact working checkout saved before recovery. Previous material in V3 only changes rendering. Use V2 for the original geometry as well. Default gravity 850, damping 7, bending 0.22 and rest stiffness 30 stayed unchanged. Each tag stores parameters in src/config.ts and the associated solver and renderer. Unsaved live slider settings are not recoverable.

## Local workflow

Keep /.lab-versions/ in the main checkout's .git/info/exclude. Use Git on PATH. To recreate a missing worktree, run `git worktree add --detach .lab-versions/v2 lab/v2` substituting its own tag. In that worktree run `npm ci` and `npm run build`. Current builds share the root locked dependencies. Repeat for missing versions before starting the viewer. Never rebuild in a worktree with unsaved changes.

For each new snapshot save all relevant project files and defaults, run the tests and build, commit locally with a descriptive name and add a new immutable lab/ tag. Add a row above and an option in history.mjs, build a detached worktree as described, and restart the viewer. Do not move old tags or push without explicit permission.

# Cotton density study

Local branch experiment/cotton-density, based on the material checkpoint f93478a. Run npm ci, npm test, npm run build and npm run dev -- --port 5186. Open the root or use ?count=48, 60, 72, 84 or 96. WebGL 2 is required. This study supersedes the count-specific settings documented in MATERIALS.md for the previous version.

The earlier count toggle also reset diameter and used lower mesh resolution for the curtain. Every preset now uses the original small sample's 9 px nominal diameter, 384 longitudinal divisions, 12 radial divisions and six fibre segments. A narrower depth range keeps the apparent diameter near the target. Changing the number of yarns preserves the other settings. The 48-end foundation contains the prominent suspended spans and long outer ends. Further groups add shorter overlapping ends on both sides. Shared IDs retain their initial geometry and material seeds. Changing count resets transient motion and redistributes the warp columns. Each column is fixed throughout that preset's transformation.

## Browser measurements

Approach C, 1338 × 901 CSS pixels, default settings. Three 61-frame warp sweeps per count with a final pixel readback. Pitch is width/count. Gaps use 9 px nominal diameter and exclude fibres. All five presets were visually checked at both endpoints. Projected diameter envelopes were 7.09–11.46 px and 8.78–9.21 px respectively.

| Count | FPS runs | Median fps | Pitch px | Gap px | Nominal coverage |
|---|---|---|---|---|---|
| 48 | 69.4, 69.6, 68.8 | 69.4 | 27.88 | 18.88 | 32% |
| 60 | 67.6, 68.1, 63.6 | 67.6 | 22.30 | 13.30 | 40% |
| 72 | 61.2, 59.3, 62.7 | 61.2 | 18.58 | 9.58 | 48% |
| 84 | 59.8, 60.9, 60.0 | 60.0 | 15.93 | 6.93 | 57% |
| 96 | 57.6, 57.4, 58.5 | 57.6 | 13.94 | 4.94 | 65% |

72 balances the opening and the measured frame rate. 84 or 96 provides smaller gaps and more warp columns for a later pattern. At narrower widths the 9 px yarns can overlap when the viewport is narrower than count × 9 px. No automatic thinning or extra warp ends are applied. Fabric coverage after interlacing remains untested.

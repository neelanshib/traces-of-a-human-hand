# traces-of-a-human-hand
An experimental interactive web experience exploring handloom weaving, materiality and human presence through creative coding.


## Experiment 01 - Thread Physics Lab

Use Node 24. Run `npm ci`, then `npm run dev` and visit the URL printed by Vite. Run `npm test` for numerical tests and `npm run build` for type checking and a production build.

Sweep or tap near the yarn. Drag Warp from 0% (loose) through 25% (opening), 50% (redistribution), 75% (loose verticals) to 100% (taut). In Controls, enable Highlight thread and select a numeric ID. Collapse the panel to keep tracking it. Pause stops physics while leaving manual progress available. Reduced motion disables pointer impulses. Reset clears movement. Restore defaults also resets progress and debug options.

## Architecture

- src/geometry.ts assigns each ID a warp column first. A seeded generator creates its corner bundle, sag, loose ends, surface variation and timing. Resizing or changing geometry settings rebuilds the layout deterministically. Length scales the initial composition relative to viewport height.
- src/transform.ts derives the current rest pose directly from progress, staggering opening, extension and tension. It mutates existing points in either direction without replacing strands. This is the future scroll input boundary.
- src/physics.ts advances relative displacement at 120 Hz with damping, gravity tension and bending constraints. A local rotation projects each link at its current rest length, allowing upward curves. Progress changes rest lengths deliberately. The velocity limit applies to the displacement coordinate. This is a visual approximation without knot or collision simulation.
- src/pointer.ts applies swept impulses or a single tap. Taut yarn responds less and settles faster. The solver sleeps after 50 ms below threshold.
- src/render.ts draws Canvas 2D curves, secondary plies, flyaways and frayed tips from the moving points. Above 240 strands it samples fewer points and limits fibre accents. Pixel ratio is capped at 1.25. No background photograph is used.
- src/main.tsx connects controls, input and drawing. Weaving and camera stages are deferred.

The original solver was informed by the MIT-licensed [Verlet rope demo](https://github.com/guerrillacontra/html5-es6-physics-rope) and [Box2D rope constraints](https://github.com/erincatto/box2d/blob/v2.4.1/src/rope/b2_rope.cpp). No reference code was copied.

## Measurements

Nine tests passed, including exact restoration at rest, persistent object identity, warp coverage, concurrent input and transformation, idle and stationary behavior, repeated input, three presets and 30/60/144 Hz stepping. Simulated viewports include 390 x 844, 844 x 390 and 1440 x 900. Timed passes at 80 and 1500 px/s peaked at 1.36 and 14.83 px of solver displacement and settled in 0.62 and 1.70 seconds. Screen displacement depends on link orientation.

Append `?bench=168` or `?bench=320` to the local URL for a 90-frame transformation benchmark. Read the average in the tab title. The in-app browser at 1280 x 720 measured 40.8 and 29.6 fps respectively. This measures animation frame cadence without simultaneous pointer input. Device performance varies. Physical touch hardware has not been tested.

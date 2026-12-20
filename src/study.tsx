import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { defaults, presets, visuals, type Settings } from "./config";
import { clock, create, step } from "./physics";
import { disturb, type Position } from "./pointer";
import { tubes } from "./tubes";
import { initial, identify, projectLayers, type Parameters } from "./spatial";
import "./style.css";
import { compose } from "./geometry";
import { arrange } from "./transform";
const sliders: Record<keyof Settings, [string, number, number, number]> = {
  thickness: ["Yarn thickness (px)", 0.5, 6, 0.1],
  detail: ["Material detail", 0, 1, 0.05],
  length: ["Average length (%)", 40, 130, 1],
  upper: ["Upper cluster depth", 15, 60, 1],
  side: ["Side cluster depth", 45, 120, 1],
  space: ["Central space (%)", 20, 80, 1],
  brightness: ["Indigo brightness", 0, 100, 1],
  density: ["Thread density", 0, 100, 1],
  count: ["Thread count", 1, 360, 1],
  variation: ["Length variation (%)", 0, 45, 1],
  segments: ["Segments", 10, 80, 1],
  curvature: ["Resting curvature", 0, 2, 0.05],
  gravity: ["Gravity", 0, 2200, 10],
  damping: ["Damping", 4, 14, 0.1],
  bend: ["Bending stiffness", 0, 1, 0.01],
  stiffness: ["Rest-shape stiffness", 12, 80, 1],
  radius: ["Interaction radius (px)", 20, 240, 1],
  strength: ["Interaction strength", 0.1, 2, 0.05],
  maximum: ["Max velocity (px/s)", 50, 500, 10],
  iterations: ["Constraint iterations", 1, 12, 1],
  threshold: ["Settling threshold", 0.05, 1, 0.05],
};

const options: Record<keyof Parameters, [string, number, number, number]> = {
  diameter: ["Nominal diameter", 1, 20, 0.1],
  variation: ["Diameter variation %", 0, 4, 0.5],
  twist: ["Twist frequency", 0.25, 2, 0.05],
  plies: ["Plies", 2, 5, 1],
  density: ["Fibre density", 0, 100, 1],
  fuzz: ["Fibre length", 0, 3, 0.05],
  roughness: ["Roughness", 0.55, 1, 0.01],
  detail: ["Material detail", 0, 1, 0.05],
  blue: ["Indigo brightness", 0, 100, 1],
  front: ["Foreground depth", 0, 0.45, 0.01],
  back: ["Background depth", 0, 0.8, 0.01],
  range: ["Depth range", 0, 1.25, 0.05],
  perspective: ["Perspective", 0, 1.3, 0.05],
  zoom: ["Zoom", 1, 5, 0.1],
  convergence: ["Depth convergence", 0.5, 3, 0.05],
  normalise: ["Thickness normalisation", 1, 3, 0.05],
  timing: ["Timing midpoint", 0.15, 0.85, 0.05],
  final: ["Final diameter ratio", 0.4, 1.6, 0.05],
  spacing: ["Warp spacing ratio", 0.6, 1.4, 0.01],
  tension: ["Warp tension", 0.5, 1.4, 0.05],
  direction: ["Light direction", -180, 180, 1],
  power: ["Light intensity", 0, 5, 0.05],
  ambient: ["Ambient light", 0.1, 3, 0.05],
  shadow: ["Ply shadows", 0, 1, 0.05],
};
const query = new URLSearchParams(location.search);
const count = query.get("count") === "168" ? 168 : 12;
const start = { ...defaults, count };
const baselines = { ...initial, diameter: count === 12 ? 9 : 3.6 };
function Lab() {
  const ref = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null),
    readout = useRef<HTMLSpanElement>(null),
    meter = useRef<HTMLSpanElement>(null);
  const [c, set] = useState(start),
    [s, adjust] = useState(baselines);
  const [mode, choose] = useState(
    query.get("mode") === "A" ? 0 : query.get("mode") === "B" ? 1 : 2,
  );
  const [progress, slide] = useState(0),
    [track, highlight] = useState(0),
    [version, reset] = useState(0);
  const [paused, pause] = useState(false),
    [dots, showDots] = useState(false),
    [ring, showRing] = useState(false),
    [depth, map] = useState(false);
  const [run, measure] = useState(0);
  const state = useRef({
    c,
    s,
    progress,
    mode,
    track,
    paused,
    dots,
    ring,
    depth,
    run,
    dirty: true,
  });
  useEffect(() => {
    state.current = {
      c,
      s,
      progress,
      mode,
      track,
      paused,
      dots,
      ring,
      depth,
      run,
      dirty: true,
    };
  });
  useEffect(() => {
    const el = ref.current!,
      hud = overlay.current!,
      ctx = hud.getContext("2d")!;
    let w: ReturnType<typeof create>,
      layers: ReturnType<typeof identify>,
      view: ReturnType<typeof tubes>;
    let cursor: Position | undefined,
      frame = 0,
      last = performance.now(),
      layout = "",
      prev = -1,
      bench = state.current.run,
      iteration = -1,
      started = 0;
    const advance = clock(),
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function resize() {
      view?.dispose();
      hud.width = innerWidth;
      hud.height = innerHeight;
      w = create(innerWidth, innerHeight, state.current.c);
      layers = identify(w);
      view = tubes(el, w, layers);
      prev = -1;
      layout = "";
      iteration = -1;
      meter.current!.textContent = "";
      state.current.dirty = true;
    }
    function input(e: PointerEvent) {
      const a = state.current;
      const next = {
        x: innerWidth / 2 + (e.clientX - innerWidth / 2) / a.s.zoom,
        y: innerHeight / 2 + (e.clientY - innerHeight / 2) / a.s.zoom,
        time: e.timeStamp,
      };
      const tap = e.type === "pointerdown" && e.pointerType === "touch";
      if (
        !reduced.matches &&
        !a.paused &&
        e.isPrimary &&
        (tap || (cursor && e.type === "pointermove"))
      )
        disturb(w, a.c, tap ? next : cursor!, next, tap);
      cursor = next;
      if (a.ring) a.dirty = true;
    }
    function loop(now: number) {
      const a = state.current,
        { c, s } = a;
      let t = a.progress / 100;
      if (a.run !== bench) {
        bench = a.run;
        iteration = 0;
        started = performance.now();
        meter.current!.textContent = "Measuring…";
      }
      if (iteration >= 0) {
        t = iteration / 60;
        iteration++;
      }
      if (a.dirty) {
        const key = [
          c.length,
          c.upper,
          c.side,
          c.space,
          c.density,
          c.variation,
          s.spacing,
          s.tension,
        ].join();
        if (key !== layout) {
          layout = key;
          prev = -1;
          compose(w, innerWidth, innerHeight, c);
          w.forEach((r, i) => {
            const x = (i + 0.5) / w.length;
            r.warpX = innerWidth * (0.5 + (x - 0.5) * s.spacing);
            if (c.count === 12) {
              // Spread the swatches for comparison. Preserve support types and rest sag.
              const origin = r.points[0].looseX;
              for (const [j, p] of r.points.entries()) {
                const u = j / c.segments;
                p.looseX =
                  innerWidth * (0.5 + ((x - 0.5) * c.density) / 72) +
                  (p.looseX - origin) * 0.52;
                if (!r.suspended)
                  p.looseY +=
                    (innerHeight * u * (0.41 + r.tone * 0.13) * c.side) / 97;
              }
            }
          });
        }
      }
      if (prev !== t) {
        arrange(w, t);
        for (const r of w) r.tension = Math.min(1.4, r.tension * s.tension);
        prev = t;
        a.dirty = true;
      }
      if (!a.paused && w.some((r) => r.awake)) {
        advance((now - last) / 1000, () => step(w, c));
        a.dirty = true;
      }
      last = now;
      if (a.dirty) {
        projectLayers(layers, s, t);
        view.draw(s, a.mode, a.track, a.depth);
        if (iteration === 61) {
          view.flush();
          const msg =
            (61000 / (performance.now() - started)).toFixed(1) +
            " fps · " +
            innerWidth +
            "×" +
            innerHeight;
          meter.current!.textContent = msg;
          document.title = msg;
          iteration = -1;
        }
        ctx.clearRect(0, 0, hud.width, hud.height);
        ctx.save();
        ctx.translate(innerWidth / 2, innerHeight / 2);
        ctx.scale(s.zoom, s.zoom);
        ctx.translate(-innerWidth / 2, -innerHeight / 2);
        ctx.fillStyle = "#fc814e";
        ctx.strokeStyle = "#ffffff88";
        if (a.dots)
          for (const r of w)
            for (const p of r.points) ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        if (a.ring && cursor) {
          ctx.beginPath();
          ctx.arc(cursor.x, cursor.y, c.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        const widths = layers.map((r) => r.projected * s.zoom);
        const picked = layers[a.track - 1];
        readout.current!.textContent = picked
          ? "#" +
            a.track +
            " · Z " +
            picked.z.toFixed(3) +
            " · " +
            widths[a.track - 1].toFixed(2) +
            " px"
          : Math.min(...widths).toFixed(2) +
            "–" +
            Math.max(...widths).toFixed(2) +
            " px";
        a.dirty = false;
      }
      frame = requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener("resize", resize);
    el.onpointerenter = el.onpointermove = el.onpointerdown = input;
    el.onpointerleave = el.onpointercancel = () => {
      cursor = undefined;
      state.current.dirty = true;
    };
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
      view.dispose();
    };
  }, [version, c.count, c.segments, c.curvature]);
  function fields<K extends string>(
    spec: Record<K, [string, number, number, number]>,
    values: Record<K, number>,
    change: (v: Record<K, number>) => void,
  ) {
    return (Object.keys(spec) as K[]).map((k) => {
      const [name, min, max, step] = spec[k];
      if (
        ["thickness", "brightness", "detail"].includes(k) &&
        Object.is(spec, sliders)
      )
        return null;
      return (
        <label key={k}>
          {name}
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={values[k]}
            onChange={(e) => {
              change({ ...values, [k]: e.target.valueAsNumber });
              if (k === "count") highlight(0);
            }}
          />
          <output>{values[k]}</output>
        </label>
      );
    });
  }
  return (
    <>
      <canvas ref={ref} aria-label="3D cotton yarn" />
      <canvas
        ref={overlay}
        style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
      />
      <aside>
        <select
          aria-label="Material approach"
          value={mode}
          onChange={(e) => choose(+e.target.value)}
        >
          {["A · Matte tube", "B · Twisted plies", "C · Cotton fibres"].map(
            (text, i) => (
              <option key={text} value={i}>
                {text}
              </option>
            ),
          )}
        </select>
        <button
          onClick={() => {
            const small = c.count !== 12;
            set({ ...c, count: small ? 12 : 168 });
            adjust({ ...s, diameter: small ? 9 : 3.6 });
            highlight(0);
          }}
        >
          {c.count} yarns ⇄
        </button>
        <button
          aria-label="Zoom out"
          onClick={() =>
            adjust({
              ...s,
              zoom: Math.max(1, Math.round((s.zoom - 0.5) * 10) / 10),
            })
          }
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          onClick={() =>
            adjust({
              ...s,
              zoom: Math.min(5, Math.round((s.zoom + 0.5) * 10) / 10),
            })
          }
        >
          +
        </button>
        <span ref={readout} />
        <button onClick={() => measure(run + 1)}>Benchmark</button>
        <span ref={meter} />
      </aside>
      <label className="progress">
        Warp
        <input
          aria-label="Warp progress"
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={(e) => slide(+e.target.value)}
        />
        <output>{progress}%</output>
      </label>
      <details>
        <summary>Controls</summary>
        <section>
          <div>
            <button onClick={() => pause(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button onClick={() => reset(version + 1)}>Reset</button>
            <button
              onClick={() => {
                set(start);
                adjust(baselines);
                slide(0);
                choose(2);
                pause(false);
                highlight(0);
                map(false);
                showDots(false);
                showRing(false);
                reset(version + 1);
              }}
            >
              Restore defaults
            </button>
          </div>
          <label>
            Depth colours
            <input
              type="checkbox"
              checked={depth}
              onChange={() => map(!depth)}
            />
          </label>
          <label>
            Highlight ID
            <input
              type="range"
              min="0"
              max={c.count}
              value={track}
              onChange={(e) => highlight(+e.target.value)}
            />
            <output>{track || "Off"}</output>
          </label>
          <label>
            Particles
            <input
              type="checkbox"
              checked={dots}
              onChange={() => showDots(!dots)}
            />
          </label>
          <label>
            Interaction radius
            <input
              type="checkbox"
              checked={ring}
              onChange={() => showRing(!ring)}
            />
          </label>
          <select
            aria-label="Visual preset"
            value=""
            onChange={(e) => {
              const v = visuals[e.target.value as keyof typeof visuals];
              adjust({ ...s, diameter: v.thickness, detail: v.detail });
            }}
          >
            <option value="" disabled>
              Visual preset
            </option>
            {Object.keys(visuals).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {fields(options, s, adjust)}
          <select
            aria-label="Movement preset"
            value=""
            onChange={(e) => {
              const { gravity, bend, damping, stiffness, strength } =
                presets[e.target.value as keyof typeof presets];
              set({ ...c, gravity, bend, damping, stiffness, strength });
            }}
          >
            <option value="" disabled>
              Movement preset
            </option>
            {Object.keys(presets).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {fields(sliders, c, set)}
        </section>
      </details>
      <style>
        {
          "aside{position:fixed;left:12px;top:12px;right:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}aside>*{pointer-events:auto;background:#191919ed;flex:none}aside select{width:auto}aside span:not(:empty){border-radius:4px;padding:8px}details[open]{max-height:calc(100dvh - 155px)}"
        }
      </style>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Lab />);

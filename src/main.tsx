import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { defaults, presets, visuals, type Settings } from "./config";
import { clock, create, step } from "./physics";
import { disturb, type Position } from "./pointer";
import { draw } from "./render";
import "./style.css";
import { compose } from "./geometry";
import { arrange } from "./transform";
const bench =
  Number(new URLSearchParams(location.search).get("bench")) === 320
    ? 320
    : new URLSearchParams(location.search).has("bench")
      ? 168
      : 0;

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

function Lab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [c, set] = useState(bench ? { ...defaults, count: bench } : defaults);
  const [paused, pause] = useState(false),
    [dots, showDots] = useState(false),
    [ring, showRing] = useState(false);
  const [version, reset] = useState(0);
  const [progress, slide] = useState(0),
    [track, highlight] = useState(0);
  const [legacy, compare] = useState(false);
  const state = useRef({
    c,
    paused,
    dots,
    ring,
    legacy,
    progress,
    track,
    dirty: true,
  });
  useEffect(() => {
    state.current = {
      c,
      paused,
      dots,
      ring,
      legacy,
      progress,
      track,
      dirty: true,
    };
  }, [c, paused, dots, ring, legacy, progress, track]);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d", { alpha: false })!;
    let world: ReturnType<typeof create>, cursor: Position | undefined;
    let frame = 0,
      last = performance.now();
    const advance = clock();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let layout = "";
    let previous = -1,
      samples: number[] = [];
    let started = 0;
    function resize() {
      const scale = Math.min(1.25, devicePixelRatio);
      el.width = innerWidth * scale;
      el.height = innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      world = create(innerWidth, innerHeight, state.current.c);
      previous = -1;
      state.current.dirty = true;
      cursor = undefined;
    }
    function input(e: PointerEvent) {
      const next = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      const s = state.current;
      const tap = e.type === "pointerdown" && e.pointerType === "touch";
      if (
        !reduced.matches &&
        !s.paused &&
        e.isPrimary &&
        (tap || (cursor && e.type === "pointermove"))
      )
        disturb(world, s.c, tap ? next : cursor!, next, tap);
      cursor = next;
      if (s.ring) s.dirty = true;
    }
    function leave() {
      cursor = undefined;
      state.current.dirty = true;
    }
    function loop(now: number) {
      const s = state.current;
      let value = s.progress / 100;
      if (bench && samples.length < 91) {
        value = samples.length / 90;
        if (!started) started = now;
        samples.push(now);
        if (samples.length === 91)
          document.title =
            bench +
            " threads / " +
            (90000 / (now - started)).toFixed(1) +
            " fps / " +
            innerWidth +
            "x" +
            innerHeight;
      }
      if (s.dirty) {
        const { length, upper, side, space, density, variation } = s.c;
        const key = [length, upper, side, space, density, variation].join();
        if (key !== layout) {
          compose(world, innerWidth, innerHeight, s.c);
          layout = key;
          previous = -1;
        }
      }
      if (previous !== value) {
        arrange(world, value);
        previous = value;
        s.dirty = true;
      }
      if (!s.paused && world.some((r) => r.awake)) {
        advance((now - last) / 1000, () => step(world, s.c));
        s.dirty = true;
      }
      last = now;
      if (s.dirty)
        draw(
          ctx,
          world,
          s.c,
          s.dots,
          s.ring ? cursor : undefined,
          s.track,
          s.legacy,
        );
      s.dirty = false;
      frame = requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener("resize", resize);
    el.onpointerdown = el.onpointermove = el.onpointerenter = input;
    el.onpointerleave = el.onpointercancel = leave;
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [version, c.count, c.segments, c.curvature]);
  return (
    <>
      <canvas ref={canvas} aria-label="Suspended threads" />
      <label className="progress">
        Warp
        <input
          aria-label="Warp progress"
          type="range"
          min="0"
          max="100"
          step="0.5"
          value={progress}
          onChange={(e) => slide(e.target.valueAsNumber)}
        />
        <output>{Math.round(progress)}%</output>
      </label>
      <details>
        <summary>Controls</summary>
        <section>
          <select
            aria-label="Visual preset"
            value={
              Object.entries(visuals).find(
                ([, v]) => v.thickness === c.thickness && v.detail === c.detail,
              )?.[0] ?? ""
            }
            onChange={(e) => {
              set({ ...c, ...visuals[e.target.value as keyof typeof visuals] });
              compare(false);
            }}
          >
            <option value="" disabled>
              Custom appearance
            </option>
            {Object.keys(visuals).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <label>
            Previous material
            <input
              type="checkbox"
              checked={legacy}
              onChange={(e) => compare(e.target.checked)}
            />
          </label>
          <label>
            Highlight thread
            <input
              type="checkbox"
              checked={track > 0}
              onChange={(e) => highlight(e.target.checked ? 1 : 0)}
            />
          </label>
          {track > 0 && (
            <label>
              Thread ID
              <input
                type="range"
                min={1}
                max={c.count}
                value={track}
                onChange={(e) => highlight(e.target.valueAsNumber)}
              />
              <output>{track}</output>
            </label>
          )}
          <select
            aria-label="Movement preset"
            value={
              Object.entries(presets).find(
                ([, v]) =>
                  v.gravity === c.gravity &&
                  v.bend === c.bend &&
                  v.stiffness === c.stiffness &&
                  v.damping === c.damping &&
                  v.strength === c.strength,
              )?.[0] ?? ""
            }
            onChange={(e) => {
              const { gravity, bend, stiffness, damping, strength } =
                presets[e.target.value as keyof typeof presets];
              set({ ...c, gravity, bend, stiffness, damping, strength });
            }}
          >
            <option value="" disabled>
              Custom
            </option>
            {Object.keys(presets).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <div>
            <button onClick={() => pause(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button onClick={() => reset(version + 1)}>Reset</button>
            <button
              onClick={() => {
                set(defaults);
                slide(0);
                highlight(0);
                compare(false);
                showDots(false);
                showRing(false);
                pause(false);
                reset(version + 1);
              }}
            >
              Restore defaults
            </button>
          </div>
          {(Object.keys(sliders) as (keyof Settings)[]).map((k) => {
            const [name, min, max, step] = sliders[k];
            return (
              <label key={k}>
                {name}
                <input
                  type="range"
                  {...{ min, max, step }}
                  value={c[k]}
                  onChange={(e) => {
                    if (k === "count")
                      highlight(Math.min(track, e.target.valueAsNumber));
                    set({ ...c, [k]: e.target.valueAsNumber });
                  }}
                />
                <output>{c[k]}</output>
              </label>
            );
          })}
          <label>
            Show particle positions
            <input
              type="checkbox"
              checked={dots}
              onChange={() => showDots(!dots)}
            />
          </label>
          <label>
            Show interaction radius
            <input
              type="checkbox"
              checked={ring}
              onChange={() => showRing(!ring)}
            />
          </label>
        </section>
      </details>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Lab />);

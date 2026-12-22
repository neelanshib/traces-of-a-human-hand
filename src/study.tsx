import {standard as cottonLight} from './light'
import {ending} from "./ending";
import { choices, extend, natural, spring, clamp } from "./drape";
import { rhythm } from "./weave";
import { lensDefaults, weaveEnd } from "./lens";
import { explorer } from "./explore";
import { tempo, alignment, pace, positionAt, scrollAt } from "./tempo";
import { chart, design, figured } from "./textile";
import { choreography, framing as weaveFraming } from "./choreography";
import { cotton } from "./palette.ts";
import { draft, loom, patterns, type Draft } from "./draft";
import { beat } from "./weave";
import { contact, nearest, handling, flexibility, isTap } from "./tactile";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { defaults, presets, visuals, type Settings } from "./config";
import { clock, create, step } from "./physics";
import { disturb, type Position } from "./pointer";
import { tubes } from "./tubes";
import { initial, identify, projectLayers, type Parameters } from "./spatial";
import "./style.css";
import { frames, type Framing } from "./framing";
import "./hero.css";
import {copy,cues,narrative} from "./narrative";
import "./narrative.css";
const frameFields: Record<keyof Framing, [string, number, number, number]> = {
  width: ["Clear width (%)", 40, 76, 1],
  height: ["Clear height (%)", 24, 54, 1],
  x: ["Focal X (%)", 43, 57, 1],
  y: ["Focal Y (%)", 44, 60, 1],
  upper: ["Upper cluster depth", 20, 55, 1],
  loop: ["Max central sag (%)", 10, 36, 1],
  left: ["Left density", 0, 100, 1],
  right: ["Right density", 0, 100, 1],
  asymmetry: ["Asymmetry", -100, 100, 1],
};
const names = Object.keys(frames) as (keyof typeof frames)[];
import { arrange } from "./transform";
const sliders: Record<keyof Settings, [string, number, number, number]> = {
  thickness: ["Yarn thickness (px)", 0.5, 6, 0.1],
  detail: ["Material detail", 0, 1, 0.05],
  length: ["Average length (%)", 40, 130, 1],
  upper: ["Upper cluster depth", 15, 60, 1],
  side: ["Side cluster depth", 45, 120, 1],
  space: ["Central space (%)", 20, 80, 1],
  brightness: ["Indigo brightness", 0, 100, 1],
  density: ["Composition density", 0, 100, 1],
  count: ["Yarn count", 1, 360, 1],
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
  final: ["Final thickness ×", 0.4, 1.6, 0.05],
  spacing: ["Warp spacing ×", 0.6, 1.4, 0.01],
  tension: ["Warp tension", 0.5, 1.4, 0.05],
  direction: ["Light direction", -180, 180, 1],
  power: ["Light intensity", 0, 5, 0.05],
  ambient: ["Ambient light", 0.1, 3, 0.05],
  shadow: ["Ply shadows", 0, 1, 0.05],
};
const query = new URLSearchParams(location.search);
import { motion } from "./motion";
import {
  diameterAt,
  initialCamera,
  plan,
  layoutScene,
  zoomAt,
  visibleCount,
  type Camera,
} from "./camera";
const counts = [48, 60, 72, 84, 96];
const requested = Number(query.get("count"));
const count = counts.includes(requested)
  ? requested
  : fabricCamera(innerWidth).hero;
const start = { ...defaults, count };
const baselines = { ...initial, roughness:cottonLight.roughness, direction:cottonLight.angle, power:cottonLight.key, ambient:cottonLight.ambient, shadow:cottonLight.ply, diameter: diameterAt(innerWidth) };
const gaps = [12, 20, 28];
const cameraFields: Record<keyof Camera, [string, number, number, number]> = {
  hero: ["Hero yarn count", 16, 96, 1],
  initialZoom: ["Initial zoom", 0.75, 1.4, 0.01],
  endZoom: ["Final zoom", 0.25, 0.95, 0.001],
  midpoint: ["Zoom midpoint", 0.18, 0.82, 0.01],
  finalPx: ["Final diameter (px)", 2, 8, 0.05],
  gap: ["Gap (% diameter)", 5, 45, 1],
  override: ["Total (0 = auto)", 0, 400, 1],
};
const typeDefaults = {
  weight: 500,
  size: 100,
  leading: 96,
  tracking: -2,
  subtitle: 100,
};
const paperDefaults = { scale: 100, edge: 32 };
function fabricCamera(w: number) {
  const base = initialCamera(w);
  const finalPx = Math.max(2, Math.min(4.8, w / 370));
  return { ...base, finalPx, endZoom: finalPx / diameterAt(w), gap: 12 };
}
function Lab() {
  const [type, setType] = useState(typeDefaults),
    [paper, setPaper] = useState(paperDefaults),
    [ambient, tint] = useState("#302720"),
    [movement, setMotion] = useState(motion);
  const title = useRef<HTMLElement>(null);
  const [box, setBox] = useState([0, 0]);
  const [simple, simplify] = useState(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => simplify(q.matches);
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);

  const [width, setWidth] = useState(innerWidth);
  const [cam, setCam] = useState({ ...fabricCamera(innerWidth), hero: count });
  const sizing = plan(width, cam);
  const total = sizing.total;
  const live = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    function resizeScene() {
      if (innerWidth === width) return;
      const next = fabricCamera(innerWidth),
        last = fabricCamera(width);
      adjust((v) =>
        v.diameter === diameterAt(width)
          ? { ...v, diameter: diameterAt(innerWidth) }
          : v,
      );
      setCam((v) => ({
        ...v,
        hero: v.hero === last.hero ? next.hero : v.hero,
        finalPx: v.finalPx === last.finalPx ? next.finalPx : v.finalPx,
        endZoom: v.endZoom === last.endZoom ? next.endZoom : v.endZoom,
      }));
      setWidth(innerWidth);
    }
    window.addEventListener("resize", resizeScene);
    return () => window.removeEventListener("resize", resizeScene);
  }, [width]);
  const [f, frameSet] = useState(
    frames[
      names[query.get("frame") === "B" ? 1 : query.get("frame") === "C" ? 2 : 0]
    ],
  );
  const [clean, hide] = useState(!query.has("edit"));
  const [textOn, letter] = useState(true);
  const [bg, back] = useState("#191613");
  const [air, lighting] = useState(52),
    [grain, noise] = useState(4);
  const [timing, setTiming] = useState(tempo);
  const [cloth, changeCloth] = useState(natural);
  const clothRef = useRef(cloth);
  clothRef.current = cloth;
  const stats = useRef<HTMLDivElement>(null);
  const travelRef = useRef(0);
 const [finish,setFinish]=useState(ending)
 const finishRef=useRef(finish);finishRef.current=finish
 const story=useRef<HTMLDivElement>(null),cue=useRef(narrative())
 const endRef=useRef(0),progressBar=useRef<HTMLInputElement>(null),endText=useRef<HTMLOutputElement>(null)
 const endPixels=()=>Math.round(innerHeight*finishRef.current.distance/100)
 const endingStart=()=>document.documentElement.scrollHeight-innerHeight-endPixels()
 const seekEnd=(u:number)=>{scrub(null);window.scrollTo(0,endingStart()+endPixels()*u)}

  const [glass, setGlass] = useState(lensDefaults);
  const glassRef = useRef(glass);
  glassRef.current = glass;
  const macro = useRef<HTMLCanvasElement>(null),
    readLens = useRef<HTMLDivElement>(null);
  const scrollLimit = () =>
    weaveEnd(
      endingStart(),
      innerHeight,
      glassRef.current,
    );
  const go = (v: number) => {
    scrub(null);
    slide(v);
    window.scrollTo(0, scrollAt(v, innerHeight, scrollLimit()));
  };
  useEffect(() => {
    let size = innerWidth + ":" + innerHeight;
    let priorY = scrollY;
    function scroll() {
      if (scrollY !== priorY) scrub(null);
      priorY = scrollY;
      if (size !== innerWidth + ":" + innerHeight) return;
      slide(positionAt(scrollY, innerHeight, scrollLimit()));
    }
    function keys(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key.toLowerCase() === "h") hide((x) => !x);
      if (e.key === "Escape" && !pointer.current?.dataset.lens) hide(true);
      if (
        ["a", "b", "c"].includes(e.key.toLowerCase()) &&
        !(e.target instanceof HTMLSelectElement)
      )
        frameSet(frames[names["abc".indexOf(e.key.toLowerCase())]]);
    }
    let touch: PointerEvent | undefined;
    function tap(e: PointerEvent) {
      if (e.pointerType !== "touch") return;
      if (
        touch &&
        e.timeStamp - touch.timeStamp < 340 &&
        Math.hypot(touch.clientX - e.clientX, touch.clientY - e.clientY) < 30
      ) {
        hide((x) => !x);
        touch = undefined;
      } else touch = e;
    }
    function dbl(e: MouseEvent) {
      if (
        e.target instanceof HTMLCanvasElement &&
        !matchMedia("(pointer: coarse)").matches
      )
        hide((x) => !x);
    }
    const canvas = ref.current!;
    canvas.addEventListener("pointerup", tap);
    scroll();
    const retain = () => {
      size = innerWidth + ":" + innerHeight;
      if(endRef.current>0)seekEnd(endRef.current);else if (state.current.position >= 600 && glassRef.current.explore)
        window.scrollTo(
          0,
          scrollLimit() +
            (travelRef.current * innerHeight * glassRef.current.distance) / 100,
        );
      else go(state.current.position);
    };
    window.addEventListener("resize", retain);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("keydown", keys);
    window.addEventListener("dblclick", dbl);
    return () => {
      canvas.removeEventListener("pointerup", tap);
      window.removeEventListener("resize", retain);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("dblclick", dbl);
    };
  }, []);
  const ref = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null),
    readout = useRef<HTMLSpanElement>(null),
    meter = useRef<HTMLSpanElement>(null);
  const [c, set] = useState(start),
    [s, adjust] = useState(baselines);
  const [indigo, setIndigo] = useState<string>(cottonLight.indigo);
  const [mode, choose] = useState(
    query.get("mode") === "A" ? 0 : query.get("mode") === "B" ? 1 : 2,
  );
  const [position, slide] = useState(0),
    [track, highlight] = useState(0),
    [version, reset] = useState(0);
  const [paused, pause] = useState(false),
    [dots, showDots] = useState(false),
    [ring, showRing] = useState(false),
    [depth, map] = useState(false);
  const [run, measure] = useState(0);
  useEffect(() => {
    if (!title.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setBox([entry.contentRect.width, entry.contentRect.height]),
    );
    observer.observe(title.current);
    return () => observer.disconnect();
  }, [textOn]);
  const framing = {
    ...f,
    width: Math.min(78, Math.max(f.width, (100 * box[0]) / width + 6)),
    height: Math.max(f.height, (100 * box[1]) / innerHeight + 5),
  };
  const pointer = useRef<HTMLDivElement>(null);
  const [feel, setFeel] = useState(handling),
    [enabled, enable] = useState(true);
  const resolution = useRef<HTMLDivElement>(null);
  const [probe, setProbe] = useState({
    lock: false,
    material: false,
    full: false,
    light: false,
    entry: false,
  });
  const frozen = useRef(s);
  const frozenMode = useRef(mode);
  const [exact, scrub] = useState<number | null>(null);
  const diagnostic = clean ? null : exact;
  const aligned =
    diagnostic !== null
      ? diagnostic < 0
        ? 100 + diagnostic
        : 100 + 5 * diagnostic
      : Math.abs(position - 100) < 0.1
        ? 100
        : position;
  const progress = Math.min(100, aligned),
    weaving = Math.max(0, (aligned - 100) / 5);
  React.useLayoutEffect(() => {
    document.body.style.setProperty(
      "--weaving-distance",
      finish.distance+timing.distance * timing.multiplier +
        (glass.explore ? glass.distance : 0) +
        "dvh",
    );
    if(endRef.current>0)seekEnd(endRef.current);else if (position >= 600 && glass.explore)
      window.scrollTo(
        0,
        scrollLimit() +
          (travelRef.current * innerHeight * glass.distance) / 100,
      );
    else if (position > 100) go(position);
  }, [timing.distance, timing.multiplier, glass.distance, glass.explore,finish.distance]);
  useEffect(()=>{
    if(!query.has("ending")) return
    const fraction=Number(query.get("ending"))/100
    if(!Number.isFinite(fraction))return
    const frame=requestAnimationFrame(()=>seekEnd(clamp(fraction)))
    return ()=>cancelAnimationFrame(frame)
  },[])
  const [settings, configure] = useState(loom),
    [preset, selectDraft] = useState<keyof typeof patterns>(figured),
    [right, reverse] = useState(false),
    [debug, inspect] = useState(false),
    [camera, look] = useState("Front");
  const mobileMeter = useRef<HTMLSpanElement>(null);
  const report = useRef<HTMLDivElement>(null);
  const [effects, setEffects] = useState(choreography);
  const [motif, setMotif] = useState(design),
    [ivory, setIvory] = useState<string>(cottonLight.ivory),
    [flat, flatten] = useState(false),
    [preview, showPreview] = useState(false);
  const draftCanvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    probe,
    motif,
    ivory,
    flat,
    preview,
    effects,
    indigo,
    position,
    weaving,
    settings: { ...settings, ...timing },
    preset: preset as keyof typeof patterns,
    right,
    debug,
    camera,
    feel,
    enabled,
    cam,
    movement,
    clean,
    simple,
    f,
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
      probe,
      motif,
      ivory,
      flat,
      preview,
      effects,
      indigo,
      position,
      weaving,
      settings: { ...settings, ...timing },
      preset,
      right,
      debug,
      camera,
      feel,
      enabled,
      cam,
      movement,
      clean,
      simple,
      f: framing,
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
    const dynamics = spring();
    let previousTravel = -1,
      lastDelta = 0,
      stamp = 0;
    let extended: Draft | undefined;
    let textile: Draft | undefined,
      signature = "";
    let touchLayer: ReturnType<typeof contact>;
    const icon = pointer.current!;
    const lensInput = explorer(
      el,
      icon,
      macro.current!,
      () => glassRef.current,
    );
    let down: Position | undefined, owner: number | undefined;
    let cursor: Position | undefined,
      frame = 0,
      last = performance.now(),
      layout = "",
      prev = -1,
      bench = state.current.run,
      testingCloth = false,
      restore = false,
      iteration = -1,
      started = 0;
    let original: { dye: string; indigo: boolean }[] = [];
    const phases: number[] = [];
    const advance = clock(),
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function resize() {
      signature = "";
      view?.dispose();
      hud.width = innerWidth;
      hud.height = innerHeight;
      w = create(innerWidth, innerHeight, { ...state.current.c, count: total });
      original = w.map(({ dye, indigo }) => ({ dye, indigo }));
      layers = identify(w);
      cancel();
      touchLayer = contact(w, layers);
      view = tubes(el, touchLayer.displayed, layers);
      prev = -1;
      layout = "";
      iteration = -1;
      document.body.classList.remove("measuring");
      meter.current!.textContent = "";
      mobileMeter.current!.textContent = "";
      state.current.dirty = true;
    }

    function cancel() {
      down = undefined;
      touchLayer?.release(state.current.feel, true);
      if (owner !== undefined && el.hasPointerCapture(owner))
        el.releasePointerCapture(owner);
      owner = undefined;
      cursor = undefined;
      if (icon.dataset.lens) return;
      icon.hidden = true;
      el.style.cursor = "";
    }
    function input(e: PointerEvent) {
      const a = state.current;
      if (
        !e.isPrimary ||
        !a.enabled ||
        a.progress >= 98.5 ||
        a.paused ||
        reduced.matches ||
        iteration >= 0
      ) {
        cancel();
        return;
      }
      const t = a.progress / 100,
        zoom = zoomAt(a.cam, t),
        mobile = e.pointerType === "touch";
      const screen = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      const next = {
        x: innerWidth / 2 + (screen.x - innerWidth / 2) / zoom,
        y: screen.y / zoom,
        time: screen.time,
      };
      const radius =
        (a.feel.detection *
          (mobile ? 1.7 : 1) *
          Math.min(1, innerWidth / 520 + 0.32)) /
        zoom;
      if (mobile) {
        icon.hidden = true;
        el.style.cursor = "";
        if (e.type === "pointerdown") down = screen;
        if (down && !isTap(down, screen)) down = undefined;
        if (e.type === "pointerup" && down) {
          const hit = nearest(touchLayer.displayed, layers, next, radius);
          if (hit) {
            touchLayer.hold(hit, next, t, a.feel);
            touchLayer.release(a.feel);
          }
          down = undefined;
        }
        return;
      }
      const hit = touchLayer.held
        ? undefined
        : nearest(touchLayer.displayed, layers, next, radius);
      if (e.type === "pointerdown" && e.button === 0 && hit) {
        owner = e.pointerId;
        el.setPointerCapture(owner);
        touchLayer.hold(hit, next, t, a.feel);
      } else if (e.type === "pointerup" && owner === e.pointerId) {
        owner = undefined;
        touchLayer.release(a.feel);
      } else if (e.type === "pointermove") {
        if (touchLayer.held) touchLayer.move(next, a.feel, zoom, innerWidth);
        else if (cursor && !e.buttons && t < 1)
          disturb(
            w,
            { ...a.c, strength: a.c.strength * flexibility(t, a.feel) },
            cursor,
            next,
          );
      }
      cursor = next;
      icon.hidden = false;
      el.style.cursor = "none";
      icon.style.transform =
        "translate3d(" + screen.x + "px," + screen.y + "px,0)";
      icon.style.setProperty("--diameter", a.feel.cursorSize + "px");
      icon.dataset.mode = touchLayer.held ? "held" : hit ? "near" : "free";
      if (a.ring) a.dirty = true;
    }
    function loop(now: number) {
      const a = state.current,
        { c, s } = a;
      let t = a.simple ? Number(a.progress >= 50) : a.progress / 100;
      if (t >= 0.985 && touchLayer.held) touchLayer.release(a.feel, true);
      if (t >= 1 || !a.enabled || a.simple || a.paused || a.run !== bench) {
        cancel();
        touchLayer.clear();
      }
      if (a.run !== bench) {
        bench = a.run;
        document.body.classList.add("measuring");
        testingCloth = a.position >= 99.94;
        iteration = 0;
        started = performance.now();
        meter.current!.textContent = "Measuring…";
      }
      if (iteration >= 0) {
        t = testingCloth ? 1 : iteration / 60;
        a.dirty = true;
        iteration++;
      }
      const zoom = zoomAt(a.cam, t);
      if (a.dirty) {
        const key = [
          a.preset,
          ...Object.values(a.motif),
          ...Object.values(a.movement),
          ...Object.values(a.f),
          ...Object.values(a.cam),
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
          w.forEach((r, i) => Object.assign(r, original[i]));
          layoutScene(w, innerWidth, innerHeight, c, a.f, a.cam);
          // Resolve the whole warp once before drawing the hero. Keep the original
          // distance-based slot assignment. Nothing here depends on scroll position.
          const blue =
            a.preset === figured
              ? chart(innerWidth, innerHeight, w.length, 1, a.motif).blue
              : null;
          w.slice()
            .sort((x, y) => x.warpX - y.warpX)
            .forEach((r, col) => {
              const id = r.id - 1;
              if (blue) {
                r.indigo = blue[col];
                r.dye = r.indigo ? cotton.indigo : cotton.ivory;
              }
              layers[id].colour = r.dye;
              const copy = touchLayer.displayed[id];
              copy.indigo = r.indigo;
              copy.dye = r.dye;
            });
        }
      }
      if (prev !== t) {
        if (t === 1)
          for (const r of w) {
            r.awake = false;
            for (const p of r.points) p.u = p.old = p.v = 0;
          }
        arrange(w, t, a.movement, innerWidth, phases);
        for (const r of w) r.tension = Math.min(1.4, r.tension * s.tension);
        prev = t;
        a.dirty = true;
      }
      if (!a.paused && w.some((r) => r.awake)) {
        advance((now - last) / 1000, () => step(w, c));
        a.dirty = true;
      }
      if (touchLayer.tick((now - last) / 1000, a.feel, t)) a.dirty = true;
      last = now;
      const o = clothRef.current,
        g = glassRef.current;
      const travel =
        g.explore && a.weaving >= 100
          ? clamp(
              (scrollY - scrollLimit()) /
                Math.max(1, Math.round((innerHeight * g.distance) / 100)),
            )
          : 0;
      travelRef.current = travel;
 const rawEnd=a.weaving>=100?clamp((scrollY-endingStart())/Math.max(1,endPixels())):0
 const endProgress=a.simple?Math.round(rawEnd*4)/4:rawEnd
 const advancing=endRef.current!==rawEnd
 endRef.current=rawEnd
 if((advancing||a.dirty)&&progressBar.current&&endText.current){
 progressBar.current.value=String(rawEnd*100)
 endText.current.value=(100*rawEnd).toFixed(1)+"%"
 }
      const completion = rhythm(
        a.weaving / 100,
        0,
        a.settings.acceleration,
        a.settings,
      );
      const delta = dynamics(
        completion + travel,
        (now - stamp) / 1000,
        o,
        a.simple || iteration >= 0,
      );
      const moving = advancing||travel !== previousTravel || delta !== lastDelta;
      const changed = a.dirty || moving;
      const dt = now - stamp;
      stamp = now;
      previousTravel = travel;
      lastDelta = delta;
      if (moving && !a.dirty) view.settle(travel, delta,endProgress);
      if (changed && stats.current)
        stats.current.textContent =
          (completion * 100).toFixed(1) +
          "% woven | " +
          (travel * 100).toFixed(1) +
          "% travel | " +
          Math.round(dt) +
          " ms frame | " +
          (delta * 100).toFixed(2) +
          "% motion";

      if (a.dirty) {
        const lens = {
          indigo: a.indigo,
          ivory: a.ivory,
          ...s,
          ...(!a.clean && a.probe.light
            ? {
                ambient: frozen.current.ambient,
                power: frozen.current.power,
                direction: frozen.current.direction,
              }
            : {}),
          ...(!a.clean && a.probe.material
            ? {
                detail: frozen.current.detail,
                roughness: frozen.current.roughness,
                density: frozen.current.density,
                fuzz: frozen.current.fuzz,
                shadow: frozen.current.shadow,
                twist: frozen.current.twist,
                plies: frozen.current.plies,
              }
            : {}),
          zoom,
          final: a.cam.finalPx / (s.diameter * a.cam.endZoom),
        };
        projectLayers(layers, lens, t, phases);
        touchLayer.render(a.feel, t);
        const q =
          testingCloth && iteration >= 0
            ? (iteration - 1) / 60
            : a.simple
              ? a.weaving >= 85
                ? 1
                : a.weaving >= 25
                  ? 0.5
                  : 0
              : a.weaving / 100;
        if ((t === 1 || a.preview) && (iteration < 0 || testingCloth)) {
          const key = [
            a.preset,
            a.right,
            innerHeight,
            innerWidth,
            a.cam.finalPx,
            a.cam.endZoom,
            a.ivory,
            a.indigo,
            o.extra,
            o.repeats,
            g.explore,
            a.settings.spacing,
            a.settings.rows,
            a.settings.diameter,
            layout,
          ].join();
          if (key !== signature) {
            signature = key;
            const colors = w
              .slice()
              .sort((x, y) => x.warpX - y.warpX)
              .map((r) => r.dye);
            textile = draft(
              innerWidth / a.cam.endZoom,
              innerHeight / a.cam.endZoom,
              colors,
              a.cam.finalPx / a.cam.endZoom,
              a.settings,
              a.preset,
              a.right,
              a.motif,
            );
            extended = g.explore ? extend(textile, o, a.motif) : undefined;
            if (draftCanvas.current) {
              const tile = draftCanvas.current;
              tile.width = textile.columns;
              tile.height = textile.rows.length;
              const brush = tile.getContext("2d")!;
              const d = textile;
              d.rows.forEach((r, j) =>
                d.warp.forEach((dye, i) => {
                  const top =
                    d.sign(j, i) > 0 ? r.indigo : dye === cotton.indigo;
                  brush.fillStyle = top ? a.indigo : a.ivory;
                  brush.fillRect(i, j, 1, 1);
                }),
              );
              tile.style.aspectRatio = String(d.width / d.height);
            }
          }
        }
        const stage =
          t === 1 &&
          (q > 0 || (!a.clean && (a.probe.entry || a.camera !== "Front"))) &&
          (iteration < 0 || testingCloth) &&
          textile
            ? {
                finale:finishRef.current,endProgress,cloth: a.simple ? { ...o, amplitude: 0.42 } : o,
                travel,
                delta,
                zoom: g.zoom,
                motion: a.simple
                  ? { ...a.effects, zoom: false, wave: false, curve: true }
                  : a.flat && !a.clean
                    ? { ...a.effects, zoom: false, curve: false }
                    : a.effects,
                draft: q === 1 && extended ? extended : textile,
                settings: a.settings,
                progress: q,
                debug: a.debug && !a.clean,
                camera: a.clean || a.flat ? "Front" : a.camera,
              }
            : undefined;
        view.draw(
          lens,
          !a.clean && a.probe.material ? frozenMode.current : a.mode,
          a.clean ? 0 : a.track,
          !a.clean && a.depth,
          stage,
          a.clean ? undefined : { ...a.probe, info: resolution.current },
        );
        if (report.current) {
          const b = stage && beat(q, stage.draft, a.settings);
          report.current.textContent =
            b && stage
              ? "Row " +
                (b.index + 1) +
                " / " +
                stage.draft.rows.length +
                " · " +
                (stage.draft.rows[b.index].fromRight ? "←" : "→") +
                " · " +
                (q === 1
                  ? "Complete"
                  : b.open < 1
                    ? "Open"
                    : b.travel < 1
                      ? "Insert"
                      : b.close < 1
                        ? "Close"
                        : "Pack") +
                " · " +
                Array.from({ length: 10 }, (_, i) =>
                  stage.draft.sign(b.index, i) > 0 ? "↑" : "↓",
                ).join(" ")
              : "";
        }
        if (iteration === 61) {
          view.flush();
          const msg =
            (61000 / (performance.now() - started)).toFixed(1) +
            " fps · " +
            innerWidth +
            "×" +
            innerHeight;
          meter.current!.textContent = msg;
          mobileMeter.current!.textContent = msg;
          document.title = "Traces of a Human Hand";
          document.body.classList.remove("measuring");
          iteration = -1;
          restore = true;
        }
        ctx.clearRect(0, 0, hud.width, hud.height);
        ctx.save();
        const frameView =
          stage && stage.camera === "Front"
            ? weaveFraming(stage.draft, stage.settings, q, stage.motion)
            : undefined;
        const screenZoom = zoom * (frameView?.factor ?? 1);
        ctx.translate(innerWidth / 2, -(frameView?.top ?? 0) * screenZoom);
        ctx.scale(screenZoom, screenZoom);
        ctx.translate(-innerWidth / 2, 0);
        ctx.fillStyle = "#fc814e";
        ctx.strokeStyle = "#ffffff88";
        if (!a.clean && a.dots)
          for (const r of w)
            for (const p of r.points) ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        if (!a.clean && a.track && w[a.track - 1]) {
          const r = w[a.track - 1],
            mid = r.points[Math.floor(r.points.length / 2)];
          ctx.lineWidth = 1.5 / zoom;
          ctx.strokeStyle = "#ffb68a";
          ctx.beginPath();
          for (const p of r.points) ctx.lineTo(p.looseX, p.looseY);
          ctx.stroke();
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(r.warpX, 0);
          ctx.lineTo(r.warpX, innerHeight / zoom);
          ctx.stroke();
          ctx.setLineDash([]);
          // Sample the same reversible rest path without disturbing live particles.
          const sample = structuredClone(r);
          sample.awake = false;
          ctx.strokeStyle = "#9ce3e1";
          ctx.beginPath();
          for (let i = 0; i <= 32; i++) {
            arrange([sample], i / 32, a.movement, innerWidth);
            const point = sample.points[Math.floor(sample.points.length / 2)];
            ctx.lineTo(point.x, point.y);
          }
          ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.font = 14 / zoom + "px Satoshi";
          ctx.fillText(
            "#" + r.id + " · Δ " + Math.round(r.warpX - r.origin) + " px",
            mid.x,
            mid.y,
          );
        }
        if (!a.clean && a.ring && cursor) {
          ctx.beginPath();
          ctx.arc(cursor.x, cursor.y, c.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        live.current!.textContent =
          visibleCount(w, innerWidth, screenZoom) +
          " / " +
          total +
          " yarns · " +
          screenZoom.toFixed(2) +
          "×";
        const widths = layers
          .filter((_, i) =>
            w[i].points.some(
              (p) =>
                Math.abs(p.x - innerWidth / 2) <= innerWidth / (2 * screenZoom),
            ),
          )
          .map((r) => r.projected * screenZoom);
        const picked = layers[a.track - 1];
        readout.current!.textContent = picked
          ? "#" +
            a.track +
            " · Z " +
            picked.z.toFixed(3) +
            " · " +
            (picked.projected * screenZoom).toFixed(2) +
            " px"
          : Math.min(...widths).toFixed(2) +
            "–" +
            Math.max(...widths).toFixed(2) +
            " px";
        a.dirty = restore;
        restore = false;
      }
      lensInput.tick(
        now,
        view,
        t >= 0.985 && iteration < 0,
        changed,
        a.simple,
        a.feel.cursorSize,
        readLens.current,
      );
      const cueState=cue.current(a.progress,a.weaving,travel,rawEnd,lensInput.exploring(),g.enabled,now,a.simple)
      const node=story.current
      if(node){
        if(node.dataset.act!==cueState.active)node.dataset.act=cueState.active
        if(node.dataset.leaving!==cueState.leaving){
          node.style.setProperty("--out",(a.simple?cues.reducedMs:cueState.quick?cues.quickMs:cues.fadeMs)+"ms")
          node.dataset.leaving=cueState.leaving
        }
      }
      frame = requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener("resize", resize);

    el.onpointerenter =
      el.onpointermove =
      el.onpointerdown =
      el.onpointerup =
        input;
    el.onpointerleave = () => {
      if (owner === undefined) cancel();
    };
    el.onlostpointercapture = () => {
      if (owner !== undefined) cancel();
    };
    el.onpointercancel = cancel;
    function scrolling() {
      down = undefined;
      if (owner !== undefined) {
        touchLayer.release(state.current.feel, true);
        if (el.hasPointerCapture(owner)) el.releasePointerCapture(owner);
        owner = undefined;
      }
      cursor = undefined;
      icon.dataset.mode = "free";
    }
    window.addEventListener("scroll", scrolling, { passive: true });
    window.addEventListener("blur", cancel);
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scrolling);
      window.removeEventListener("blur", cancel);
      cancel();
      lensInput.dispose();
      cancelAnimationFrame(frame);
      view.dispose();
    };
  }, [version, total, c.segments, c.curvature]);
  function fields<K extends string>(
    spec: Record<K, [string, number, number, number]>,
    values: Record<NoInfer<K>, number>,
    change: (v: Record<K, number>) => void,
  ) {
    return (Object.keys(spec) as K[]).map((k) => {
      const [name, min, max, step] = spec[k];
      if (
        (Object.is(spec, frameFields) && ["x", "y"].includes(k)) ||
        (Object.is(spec, options) &&
          ["zoom", "final", "spacing", "diameter"].includes(k)) ||
        (Object.is(spec, sliders) && k === "count") ||
        (Object.is(spec, cameraFields) && k === "override")
      )
        return null;
      if (
        [
          "thickness",
          "brightness",
          "detail",
          "upper",
          "space",
          "density",
        ].includes(k) &&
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
      <div
        className="atmosphere"
        style={{
          background: `radial-gradient(ellipse 90% 84% at 47% 46%, transparent 24%, rgba(0,0,0,${paper.edge / 100})),radial-gradient(ellipse 68% 66% at 43% 40%, ${ambient}${Math.round(
            air * 2.55,
          )
            .toString(16)
            .padStart(2, "0")},transparent),${bg}`,
        }}
      >
        <div
          className="grain"
          style={{
            opacity: Math.min(1, grain / 9),
            transform: "scale(" + (1 + (paper.scale - 50) / 500) + ")",
          }}
        />
      </div>
      <div ref={pointer} hidden className="touch-cursor" aria-hidden="true">
        <canvas hidden ref={macro} />
      </div>
      <canvas
        ref={ref}
        tabIndex={0}
        aria-keyshortcuts="M ArrowLeft ArrowRight ArrowUp ArrowDown Escape"
        aria-label="3D cotton yarn. On woven cloth press M for magnification, arrow keys to move and Escape to dismiss."
      />
      <canvas
        ref={overlay}
        style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
      />
      {textOn && <div ref={story} className="story" data-reduced={simple} style={{"--caption-in":cues.focusMs+"ms","--caption-delay":cues.detailDelayMs+"ms"} as React.CSSProperties}>
        <main
          ref={title}
          className="hero"
          style={{
            top: f.y + "%",
            left: f.x + "%",

          }}
        >
          <h1
            style={{
              fontWeight: type.weight,
              fontSize: "calc(var(--heading) * " + type.size / 100 + ")",
              lineHeight: type.leading / 100,
              letterSpacing: type.tracking / 100 + "em",
            }}
          >
            {copy.hero[0]}<br />{copy.hero[1]}
          </h1>
          <p
            style={{
              fontSize: "calc(var(--subtitle) * " + type.subtitle / 100 + ")",
            }}
          >
            {copy.hero[2]}
          </p>
        </main>
        <div className="whisper gesture"><p>{copy.gesture}</p></div>
        <div className="whisper detail"><h2>{copy.detail[0]}</h2><p>{copy.detail[1]}</p></div>
        <section className="closing">
          <small>{copy.ending[0]}</small>
          <h2><span>{copy.ending[1]}</span><br/><span>{copy.ending[2]}</span></h2>
          <p>{copy.ending[3]}</p>
        </section>
      </div>}
      {progress < 9 && (
        <a
          className="cue"
          href="#warp"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({
              top: innerHeight * alignment,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
          style={{ opacity: 1 - progress / 9 }}
        >
          Scroll
          <svg aria-hidden="true" viewBox="0 0 16 36">
            <path
              d="M8 0V34M2 28L8 34L14 28"
              stroke="currentColor"
              fill="none"
            />
          </svg>
        </a>
      )}
      <div id="warp" />
      <div ref={report} hidden={clean || !debug} className="sequence" />
      <div className="tools" hidden={clean}>
        <aside>
          <select
            aria-label="Composition preset"
            value={names.find((n) => frames[n] === f) ?? ""}
            onChange={(e) =>
              frameSet(frames[e.target.value as keyof typeof frames])
            }
          >
            <option value="" disabled>
              Custom framing
            </option>
            {names.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <button onClick={() => hide(true)}>Hide controls · H</button>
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
          <select
            aria-label="Warp density"
            value={cam.override || !gaps.includes(cam.gap) ? "" : cam.gap}
            onChange={(e) =>
              setCam({ ...cam, gap: +e.target.value, override: 0 })
            }
          >
            <option value="" disabled>
              Custom density
            </option>
            {gaps.map((v, i) => (
              <option value={v} key={v}>
                {["Tight", "Balanced", "Open"][i]} · {v}% gap
              </option>
            ))}
          </select>
          <span ref={live} />
          <span ref={readout} />
          <span title="Centre-to-centre spacing at full warp">
            {sizing.pitch.toFixed(2)} px pitch
          </span>
          <button onClick={() => measure(run + 1)}>
            {progress === 100 ? "Benchmark weave" : "Benchmark"}
          </button>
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
            onChange={(e) => go(+e.target.value)}
          />
          <output>{Math.round(progress)}%</output>
        </label>
        <label className="progress picks">
          Weave
          <input
            aria-label="Weaving progress"
            type="range"
            min="0"
            max="100"
            step=".01"
            value={weaving}
            onChange={(e) => go(100 + 5 * Number(e.target.value))}
          />
          <output>{Math.round(weaving)}%</output>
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
                  setCam(fabricCamera(innerWidth));
                  adjust({ ...baselines, diameter: diameterAt(innerWidth) });
                  go(0);
                  frameSet(frames[names[0]]);
                  letter(true);
                  back("#191613");
                  lighting(52);
                  setType(typeDefaults);
                  setMotion(motion);
                  configure(loom);
                  setTiming(tempo);
                  setEffects(choreography);
                  setFinish(ending);changeCloth(natural);
                  setGlass(lensDefaults);
                  setProbe({
                    lock: false,
                    material: false,
                    full: false,
                    light: false,
                    entry: false,
                  });
                  scrub(null);
                  selectDraft(figured);
                  setMotif(design);
                  setIvory(cottonLight.ivory);
                  flatten(false);
                  showPreview(false);
                  look("Front");
                  reverse(false);
                  inspect(false);
                  setFeel(handling);
                  setIndigo(cottonLight.indigo);
                  enable(true);
                  setPaper(paperDefaults);
                  tint("#302720");
                  noise(4);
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
              Hero typography
              <input
                type="checkbox"
                checked={textOn}
                onChange={() => letter(!textOn)}
              />
            </label>
            <h3>Ending Sequence</h3>
<label>Ending progress<input ref={progressBar} type="range" min="0" max="100" step=".1" onChange={e=>seekEnd(+e.target.value/100)}/><output ref={endText}/></label>
<div>{[0,25,50,75,90,100].map(v=><button key={v} onClick={()=>seekEnd(v/100)}>{v}% ending</button>)}<button onClick={()=>setFinish(ending)}>Reset ending</button></div>
{fields({
distance:["Ending distance (vh)",80,400,5],reveal:["Edge reveal duration",.08,.25,.01],
length:["Loose length",1,2,.02],variation:["Length variation",0,.4,.01],gravity:["Gravity",.5,2,.05],sag:["Sag",0,2,.05],spacing:["Initial spacing",.8,1.2,.01],tension:["Tension",0,1,.05],depth:["Depth variation",0,2,.05],
onset:["Segregation onset",.09,.22,.01],separation:["Group separation",.8,1.3,.01],timing:["Movement timing",.6,1.4,.02],curve:["Trajectory curvature",0,2,.05],crossing:["Depth separation",0,2,.05],stagger:["Movement stagger",0,.16,.01],
wind:["Winding onset",.27,.52,.01],speed:["Winding speed",.55,1.8,.05],acceleration:["Winding acceleration",.7,2,.05],core:["Core radius",.06,.25,.01],angle:["Angle variation",.3,1.6,.05],density:["Layer density",.35,.85,.01],irregular:["Shape irregularity",0,.075,.005],tail:["Trailing length",.1,.38,.01],
ivoryX:["Ivory X",.24,.45,.005],ivoryY:["Ivory Y",.45,.8,.005],blueX:["Indigo X",.55,.76,.005],blueY:["Indigo Y",.45,.8,.005],size:["Relative size",.85,1.15,.01],offset:["Depth offset",0,1,.05],framing:["Camera framing",.7,1.25,.01],settle:["Settling duration",.06,.18,.01]
},finish,setFinish)}
            <h3>Cloth Physics</h3>
            <div ref={stats} />
            <div>
              {Object.entries(choices).map(([name, p]) => (
                <button
                  key={name}
                  onClick={() => changeCloth({ ...cloth, ...p })}
                >
                  {name}
                </button>
              ))}
            </div>
            {(
              [
                ["enabled", "Enable cloth physics"],
                ["mesh", "Surface mesh"],
                ["normals", "Surface normals"],
                ["yarns", "Render yarns"],
                ["freeze", "Freeze surface"],
                ["flat", "Compare flat"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  type="checkbox"
                  checked={cloth[k]}
                  onChange={(e) =>
                    changeCloth({ ...cloth, [k]: e.target.checked })
                  }
                />
              </label>
            ))}
            <div>
              {["Front", "Oblique"].map((v) => (
                <button key={v} onClick={() => look(v)}>
                  {v}
                </button>
              ))}
            </div>
            {fields(
              {
                depth: ["Maximum depth (%)", 0, 14, 0.5],
                amplitude: ["Fold amplitude", 0, 2, 0.05],
                wavelength: ["Wavelength", 0.65, 2, 0.05],
                direction: ["Fold direction", -65, 65, 1],
                asymmetry: ["Fold asymmetry", 0, 1, 0.05],
                stiffness: ["Stiffness", 0, 1, 0.05],
                bending: ["Bending resistance", 0, 1, 0.05],
                weight: ["Weight", 0.5, 2, 0.05],
                stretch: ["Stretch resistance", 0, 1, 0.05],
                damping: ["Damping", 0.6, 1.2, 0.05],
                duration: ["Settling (ms)", 350, 1700, 25],
                tension: ["Boundary tension", 0.15, 0.6, 0.01],
                response: ["Scroll response", 0, 1, 0.05],
                inertia: ["Inertia", 0, 1, 0.05],
                sensitivity: ["Sensitivity", 0.1, 2, 0.05],
                limit: ["Dynamic limit (%)", 0, 3, 0.1],
                rest: ["Rest shape", 0, 1.5, 0.05],
              },
              cloth,
              (v) => changeCloth({ ...cloth, ...v }),
            )}
            <label>
              Curvature onset
              <input
                type="range"
                min="0"
                max=".8"
                step=".01"
                value={effects.surface.onset}
                onChange={(e) =>
                  setEffects({
                    ...effects,
                    surface: { ...effects.surface, onset: +e.target.value },
                  })
                }
              />
            </label>
            <label>
              Curvature progression
              <input
                type="range"
                min=".7"
                max="2"
                step=".05"
                value={effects.surface.power}
                onChange={(e) =>
                  setEffects({
                    ...effects,
                    surface: { ...effects.surface, power: +e.target.value },
                  })
                }
              />
            </label>
            <h3>Textile Exploration</h3>
            <div>
              {(
                [
                  ["Completed", 0],
                  ["Explore", 0.5],
                  ["Lens exit", cloth.exit + 0.06],
                  ["Pull back", cloth.pull + 0.1],
                  ["Lower edge", 1],
                ] as const
              ).map(([label, v]) => (
                <button
                  key={label}
                  onClick={() => {
                    scrub(null);
                    window.scrollTo(
                      0,
                      scrollLimit() +
                        ((innerHeight * glass.distance) / 100) * v,
                    );
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <label>
              Distance (vh)
              <input
                type="range"
                min="10"
                max="300"
                step="5"
                value={glass.distance}
                onChange={(e) =>
                  setGlass({ ...glass, distance: +e.target.value })
                }
              />
              <output>{glass.distance}</output>
            </label>
            {fields(
              {
                extra: ["Additional length (%)", 35, 140, 5],
                travel: ["Vertical travel (%)", 70, 110, 1],
                speed: ["Travel speed", 0.55, 1.45, 0.05],
                exit: ["Lens exit onset", 0.55, 0.92, 0.01],
                contraction: ["Lens contraction", 0.65, 2, 0.05],
                pull: ["Pull-back onset", 0.55, 0.9, 0.01],
                intensity: ["Pull-back intensity", 0, 1, 0.05],
                edge: ["Lower edge position", 0.6, 0.94, 0.01],
                repeats: ["Pattern repeats (0 auto)", 0, 6, 1],
                responsive: ["Responsive framing", 0, 1, 0.05],
              },
              cloth,
              (v) => changeCloth({ ...cloth, ...v }),
            )}
            <h3>Magnification</h3>
            <div ref={readLens}>
              M to inspect · Arrow keys to move · Esc to dismiss
            </div>
            {(
              [
                ["enabled", "Enable magnification"],
                ["responsive", "Responsive diameter"],
                ["adaptive", "Adaptive LOD"],
                ["explore", "Exploration stage"],
                ["compare", "Compare normal view"],
                ["freeze", "Freeze lens position"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  type="checkbox"
                  checked={glass[k]}
                  onChange={(e) =>
                    setGlass({ ...glass, [k]: e.target.checked })
                  }
                />
              </label>
            ))}
            <label>
              Border colour
              <input
                type="color"
                value={glass.color}
                onChange={(e) => setGlass({ ...glass, color: e.target.value })}
              />
            </label>
            {(
              [
                ["onset", "Expansion onset (%)", 0, 99, 1],
                ["threshold", "Full activation (%)", 1, 100, 1],
                ["expand", "Activation (ms)", 0, 1000, 10],
                ["collapse", "Deactivation (ms)", 0, 1000, 10],
                ["diameter", "Lens diameter", 100, 500, 5],
                ["magnification", "Local magnification", 1, 6, 0.1],
                ["border", "Border thickness", 0, 3, 0.25],
                ["shadow", "Border shadow", 0, 0.6, 0.01],
                ["damping", "Tracking damping (ms)", 0, 100, 1],
                ["resolution", "Macro geometry resolution", 4, 14, 1],
                ["fibres", "Fibre detail", 0, 1.5, 0.05],
                ["scale", "Local render resolution", 0.5, 2, 0.1],
                ["bias", "Material detail bias", 0.5, 1.5, 0.05],
                ["contact", "Contact shadow intensity", 0, 1.5, 0.05],
                ["hold", "Touch hold (ms)", 200, 800, 10],
                ["mobile", "Mobile diameter", 100, 220, 5],
                ["offset", "Touch offset", 0, 180, 2],
                ["slop", "Touch movement threshold", 3, 30, 1],

                ["zoom", "Exploration zoom", 1, 3, 0.05],
              ] as const
            ).map(([k, label, min, max, step]) => (
              <label key={k}>
                {label}
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={glass[k]}
                  onChange={(e) => setGlass({ ...glass, [k]: +e.target.value })}
                />
                <output>{glass[k]}</output>
              </label>
            ))}
            <h3>Transition diagnostics</h3>
            <div ref={resolution} />
            <label>
              Boundary{" "}
              {(
                diagnostic ?? (progress < 100 ? progress - 100 : weaving)
              ).toFixed(2)}
              %
              <input
                aria-label="Boundary"
                type="range"
                min="-1"
                max="5"
                step=".01"
                value={
                  diagnostic ??
                  Math.min(
                    5,
                    Math.max(-1, progress < 100 ? progress - 100 : weaving),
                  )
                }
                onChange={(e) => scrub(+e.target.value)}
              />
            </label>
            <div>
              {[0, 0.1, 0.5, 1, 2, 5].map((v) => (
                <button
                  key={v}
                  onClick={() => {
                    setProbe({ ...probe, entry: true });
                    scrub(v);
                  }}
                >
                  {v}%
                </button>
              ))}
              <button
                onClick={() => {
                  setProbe({ ...probe, entry: false });
                  scrub(0);
                }}
              >
                Aligned
              </button>
              <button onClick={() => scrub(null)}>Follow scroll</button>
            </div>
            {(
              [
                ["lock", "Lock geometry detail (distance)"],
                ["material", "Lock material detail"],
                ["full", "Disable geometry simplification"],
                ["light", "Freeze lighting"],
                ["entry", "Weaving at zero"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  type="checkbox"
                  checked={probe[k]}
                  onChange={(e) => {
                    if (e.target.checked && k === "material") {
                      frozenMode.current = mode;
                      const { ambient, power, direction } = frozen.current;
                      frozen.current = { ...s, ambient, power, direction };
                    }
                    if (e.target.checked && k === "light")
                      frozen.current = {
                        ...frozen.current,
                        ambient: s.ambient,
                        power: s.power,
                        direction: s.direction,
                      };
                    setProbe({ ...probe, [k]: e.target.checked });
                  }}
                />
              </label>
            ))}
            {(
              [
                ["zoom", "Disable camera animation"],
                ["curve", "Disable curvature"],
                ["wave", "Disable travelling tension"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="checkbox"
                  checked={!effects[key]}
                  onChange={(e) =>
                    setEffects({ ...effects, [key]: !e.target.checked })
                  }
                />
              </label>
            ))}
            <h3>Scroll and weaving speed</h3>
            <label>
              Accelerated weaving
              <input
                type="checkbox"
                checked={!!settings.acceleration}
                onChange={(e) =>
                  configure({ ...settings, acceleration: +e.target.checked })
                }
              />
            </label>
            {fields(
              {
                distance: ["Weaving distance (vh)", 100, 800, 2.5],
                multiplier: ["Scroll multiplier", 0.5, 2, 0.05],
                initialSpeed: ["Initial speed", 0.05, 1, 0.01],
                exponent: ["Acceleration exponent", 1, 4, 0.05],
              },
              timing,
              setTiming,
            )}
            <svg
              viewBox="0 0 300 90"
              role="img"
              aria-label="Scroll to woven rows progression curve"
              style={{ width: "100%", background: "#191613", borderRadius: 6 }}
            >
              <path d="M5 85 L295 5" stroke="#73695d" strokeDasharray="4 4" />
              <polyline
                fill="none"
                stroke="#DCD0B8"
                strokeWidth="2"
                points={Array.from({ length: 101 }, (_, i) => {
                  const t = i / 100;
                  return [
                    5 + 290 * t,
                    85 -
                      80 *
                        (t +
                          settings.acceleration *
                            (pace(t, timing.initialSpeed, timing.exponent) -
                              t)),
                  ].join(",");
                }).join(" ")}
              />
              <circle
                cx={5 + 2.9 * weaving}
                cy={
                  85 -
                  80 *
                    (weaving / 100 +
                      settings.acceleration *
                        (pace(
                          weaving / 100,
                          timing.initialSpeed,
                          timing.exponent,
                        ) -
                          weaving / 100))
                }
                r="4"
                fill="#DCD0B8"
              />
            </svg>
            <p>
              {((timing.distance * timing.multiplier) / 100).toFixed(3)}{" "}
              viewport heights ·{" "}
              {Math.round(
                weaving +
                  settings.acceleration *
                    (100 *
                      pace(
                        weaving / 100,
                        timing.initialSpeed,
                        timing.exponent,
                      ) -
                      weaving),
              )}
              % woven
            </p>
            <h3>Textile Pattern</h3>
            <label>
              Pattern preset
              <select
                value={preset}
                onChange={(e) =>
                  selectDraft(e.target.value as keyof typeof patterns)
                }
              >
                {Object.keys(patterns).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Flat frontal view
              <input
                type="checkbox"
                checked={flat}
                onChange={(e) => {
                  flatten(e.target.checked);
                  if (e.target.checked) go(600);
                }}
              />
            </label>
            <label>
              Weave-draft preview
              <input
                type="checkbox"
                checked={preview}
                onChange={(e) => showPreview(e.target.checked)}
              />
            </label>
            <canvas
              ref={draftCanvas}
              hidden={!preview}
              aria-label="Draft face by intersection"
              style={{
                position: "static",
                width: "100%",
                height: "auto",
                maxHeight: "32dvh",
                objectFit: "contain",
                imageRendering: "pixelated",
              }}
            />
            <label>
              Intersection debug
              <input
                type="checkbox"
                checked={debug}
                onChange={(e) => inspect(e.target.checked)}
              />
            </label>
            {fields(
              {
                primary: ["Primary scale", 0.75, 1.08, 0.01],
                secondary: ["Secondary scale", 0.7, 1.35, 0.01],
                spacing: ["Repeat spacing", 0.95, 1.4, 0.01],
                panel: ["Side panel width", 0.7, 1.08, 0.01],
                border: ["Border width", 0.6, 1.6, 0.05],
                repeats: ["Repeats (0 auto)", 0, 7, 1],
              },
              motif,
              setMotif,
            )}
            <label>
              Indigo dye
              <input
                type="color"
                value={indigo}
                onChange={(e) => setIndigo(e.target.value)}
              />
            </label>
            <label>
              Ivory dye
              <input
                type="color"
                value={ivory}
                onChange={(e) => setIvory(e.target.value)}
              />
            </label>
            <label>
              Warp density
              <input
                type="range"
                min={cam.hero + 2}
                max={400}
                value={total}
                onChange={(e) =>
                  setCam({
                    ...cam,
                    override: +e.target.value,
                    finalPx: width / (1.2 * +e.target.value),
                  })
                }
              />
              <output>{total}</output>
            </label>
            <label>
              Weft density
              <input
                type="range"
                min="0"
                max="600"
                value={settings.rows}
                onChange={(e) =>
                  configure({ ...settings, rows: +e.target.value })
                }
              />
              <output>{settings.rows || "Auto"}</output>
            </label>
            <label>
              Yarn diameter
              <input
                type="range"
                min="2"
                max="8"
                step=".05"
                value={cam.finalPx}
                onChange={(e) =>
                  setCam({ ...cam, finalPx: +e.target.value, override: 0 })
                }
              />
              <output>{cam.finalPx.toFixed(2)}</output>
            </label>
            <label>
              Interlacing depth
              <input
                type="range"
                min="1"
                max="1.3"
                step=".01"
                value={settings.depth}
                onChange={(e) =>
                  configure({ ...settings, depth: +e.target.value })
                }
              />
              <output>{settings.depth}</output>
            </label>
            <h3>Weaving</h3>
            <p>
              Set Weave above 0% to inspect crossings. ↑ weft above · ↓ warp
              above
            </p>
            <button className="phone-test" onClick={() => measure(run + 1)}>
              Benchmark
            </button>
            <span className="phone-test" ref={mobileMeter} />
            <label>
              Camera
              <select value={camera} onChange={(e) => look(e.target.value)}>
                {["Front", "Oblique", "Top", "Macro"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Draft
              <select
                value={preset}
                onChange={(e) =>
                  selectDraft(e.target.value as keyof typeof patterns)
                }
              >
                {Object.keys(patterns).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Start from right
              <input
                type="checkbox"
                checked={right}
                onChange={(e) => reverse(e.target.checked)}
              />
            </label>
            <label>
              Show row and crossings
              <input
                type="checkbox"
                checked={debug}
                onChange={(e) => inspect(e.target.checked)}
              />
            </label>
            {fields(
              { gap: ["Warp gap (%)", 10, 30, 1] },
              { gap: cam.gap },
              (v) => setCam({ ...cam, ...v, override: 0 }),
            )}
            {fields(
              {
                rows: ["Weft rows (0 auto)", 0, 600, 1],
                diameter: ["Weft diameter ×", 0.7, 1.3, 0.01],
                spacing: ["Weft pitch ×", 1.05, 1.6, 0.01],
                shed: ["Shed amplitude", 0, 0.6, 0.01],
                depth: ["Crossing depth", 1, 1.3, 0.01],
                speed: ["Insertion speed", 0.3, 3, 0.05],
                pack: ["Packing distance", 0, 0.5, 0.01],
                opening: ["Opening weight", 1, 40, 1],
                insertion: ["Insertion weight", 10, 90, 1],
                closing: ["Closing weight", 1, 40, 1],
                packing: ["Packing weight", 1, 40, 1],
                acceleration: ["Acceleration blend", 0, 1, 0.01],
                detail: ["Material detail", 0, 2, 1],
              },
              settings,
              (v) =>
                configure({
                  ...v,
                  rows: v.spacing === settings.spacing ? v.rows : 0,
                }),
            )}
            <h3>Travelling tension</h3>
            <label>
              Enable tension wave
              <input
                type="checkbox"
                checked={effects.wave}
                onChange={(e) =>
                  setEffects({ ...effects, wave: e.target.checked })
                }
              />
            </label>
            {fields(
              {
                amplitude: ["Lift × diameter", 0, 0.5, 0.01],
                radius: ["Radius in ends", 2, 10, 0.5],
                lateral: ["Lateral share", 0, 0.35, 0.01],
                nearby: ["Neighbour influence", 0, 1, 0.01],
                damping: ["Settling damping", 1, 3, 0.05],
                lead: ["Leading extent", 0.4, 2, 0.05],
                trail: ["Trailing extent", 0.4, 3, 0.05],
              },
              effects.tension,
              (tension) => setEffects({ ...effects, tension }),
            )}
            <h3>Fabric curvature</h3>
            <label>
              Enable curvature
              <input
                type="checkbox"
                checked={effects.curve}
                onChange={(e) =>
                  setEffects({ ...effects, curve: e.target.checked })
                }
              />
            </label>
            {fields(
              {
                height: ["Maximum rise (%)", 0, 9, 0.25],
                direction: ["Direction", -1, 1, 2],
                asymmetry: ["Asymmetry", -1, 1, 0.02],
                onset: ["Curvature onset", 0, 0.8, 0.01],
                power: ["Progression", 0.7, 2, 0.05],
                softness: ["Boundary softness", 0.2, 0.65, 0.01],
              },
              effects.surface,
              (surface) => setEffects({ ...effects, surface }),
            )}
            <h3>Weaving camera</h3>
            <label>
              Progressive zoom
              <input
                type="checkbox"
                checked={effects.zoom}
                onChange={(e) =>
                  setEffects({ ...effects, zoom: e.target.checked })
                }
              />
            </label>
            {fields(
              {
                start: ["Starting zoom", 1, 1.12, 0.01],
                end: ["Maximum zoom", 1, 2.4, 0.01],
                focal: ["Vertical focal point", 0, 1, 0.01],
                tracking: ["Boundary tracking", 0, 1, 0.01],
                onset: ["Zoom onset", 0, 0.6, 0.01],
                power: ["Progression curve", 0.7, 2, 0.01],
                responsive: ["Portrait framing", 0, 1, 0.05],
              },
              effects.lens,
              (lens) => setEffects({ ...effects, lens }),
            )}
            <h3>Touch and pull</h3>
            <label>
              Enable interaction
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => enable(e.target.checked)}
              />
            </label>
            {fields(
              {
                cursorSize: ["Cursor size (px)", 14, 40, 1],
                detection: ["Detection radius", 1, 18, 1],
                pull: ["Maximum pull (px)", 5, 96, 1],
                elastic: ["Elasticity", 16, 38, 1],
                resistance: ["Pull tension", 0.5, 2, 0.05],
                vibration: ["Release vibration", 0, 1, 0.05],
                decay: ["Release damping", 8, 28, 1],
                neighbours: ["Neighbour influence", 0, 0.3, 0.01],
                falloff: ["Scroll resistance", 0.5, 2, 0.05],
              },
              feel,
              setFeel,
            )}
            <h3>Typography</h3>
            {fields(
              {
                weight: ["Heading weight", 300, 700, 10],
                size: ["Heading size (%)", 75, 115, 1],
                leading: ["Line height (%)", 86, 120, 1],
                tracking: ["Tracking (em × 100)", -5, 3, 0.5],
                subtitle: ["Subtitle size (%)", 80, 125, 1],
              },
              type,
              setType,
            )}
            {fields(
              { x: frameFields.x, y: frameFields.y },
              { x: f.x, y: f.y },
              (v) => frameSet({ ...f, ...v }),
            )}
            <h3>Yarn choreography</h3>
            {fields(
              {
                start: ["Start spread (%)", 0, 40, 1],
                finish: ["Finish spread (%)", 0, 40, 1],
                easing: ["Easing variation", 0, 100, 1],
                travel: ["Lateral drift limit (%)", 0, 20, 1],
                path: ["Path variation", 0, 100, 1],
                depthSpread: ["Depth variation", 0, 100, 1],
                straighten: ["Straightening", 0, 75, 1],
              },
              movement,
              setMotion,
            )}
            <h3>Responsive composition</h3>
            <label>
              Auto-fit warp count
              <input
                type="checkbox"
                checked={!cam.override}
                onChange={(e) =>
                  setCam({ ...cam, override: e.target.checked ? 0 : total })
                }
              />
            </label>
            <label>
              Total scene yarns
              <input
                type="range"
                min={cam.hero + 2}
                max={400}
                value={total}
                onChange={(e) => setCam({ ...cam, override: +e.target.value })}
              />
              <output>{total}</output>
            </label>
            <label>
              Hero diameter (px)
              <input
                type="range"
                min="3"
                max="12"
                step=".05"
                value={s.diameter}
                onChange={(e) => adjust({ ...s, diameter: +e.target.value })}
              />
              <output>{s.diameter}</output>
            </label>
            {fields(cameraFields, cam, (v) =>
              setCam({ ...v, override: v.gap !== cam.gap ? 0 : v.override }),
            )}
            <p>
              Warp pitch {sizing.pitch.toFixed(2)} px · gap{" "}
              {sizing.gap.toFixed(2)} px (
              {Math.round((100 * sizing.gap) / cam.finalPx)}%)
            </p>
            {fields(frameFields, f, frameSet)}
            <h3>Background</h3>
            <label>
              Ambient colour
              <input
                type="color"
                value={ambient}
                onChange={(e) => tint(e.target.value)}
              />
            </label>
            {fields(
              {
                scale: ["Grain scale (%)", 50, 200, 1],
                edge: ["Edge darkening", 0, 80, 1],
              },
              paper,
              setPaper,
            )}
            <label>
              Charcoal
              <input
                type="color"
                value={bg}
                onChange={(e) => back(e.target.value)}
              />
            </label>
            <label>
              Illumination
              <input
                type="range"
                min="0"
                max="100"
                value={air}
                onChange={(e) => lighting(+e.target.value)}
              />
              <output>{air}</output>
            </label>
            <label>
              Grain
              <input
                type="range"
                min="0"
                max="13"
                value={grain}
                onChange={(e) => noise(+e.target.value)}
              />
              <output>{grain}</output>
            </label>
            <h3>Diagnostics and material</h3>
            <label>
              Indigo colour
              <input
                type="color"
                value={indigo}
                onChange={(e) => setIndigo(e.target.value)}
              />
              <output style={{ width: "auto" }}>{indigo.toUpperCase()}</output>
            </label>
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
                max={total}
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
      </div>
      <style>
        {
          "aside{position:fixed;left:12px;top:12px;right:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}aside>*{pointer-events:auto;background:#191919ed;flex:none}aside select{width:auto}aside span:not(:empty){border-radius:4px;padding:8px}details[open]{max-height:calc(100dvh - 155px)}"
        }
      </style>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Lab />);

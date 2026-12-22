import { available, diameter, type Lens } from "./lens.ts";
import type { tubes } from "./tubes";
type View = ReturnType<typeof tubes>;
export function explorer(
  el: HTMLCanvasElement,
  ring: HTMLElement,
  canvas: HTMLCanvasElement,
  settings: () => Lens,
) {
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    hover = false,
    key = false,
    touch = false,
    held = false,
    muted = false;
  let timer = 0,
    last = 0,
    target = 0,
    from = 0,
    start = 0,
    amount = 0,
    prior = "",
    owned = false,
    placed = false;
  const clear = () => {
    clearTimeout(timer);
    held = false;
    key = false;
    hover = false;
  };
  let moved=false,readingX=NaN,readingY=NaN
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" || !e.isPrimary) return;
    if (settings().freeze && placed) return;
    // A wheel event can dispatch a stationary pointermove. Only count
    // deliberate lens travel towards dismissal, including slow movement.
    if(!Number.isFinite(readingX)||e.type==="pointerenter"){
      readingX=e.clientX
      readingY=e.clientY
    }else if(Math.hypot(e.clientX-readingX,e.clientY-readingY)>12){
      moved=true
      readingX=e.clientX
      readingY=e.clientY
    }
    placed = true;
    if (e.type === "pointermove") muted = false;
    if (!hover || touch) {
      x = e.clientX;
      y = e.clientY;
    }
    key = touch = false;
    hover = true;
    tx = e.clientX;
    ty = e.clientY;
  };
  const leave = () => {
    if (!key && !touch && !settings().freeze) hover = false;
  };
  let view: View | undefined;
  function begin(e: TouchEvent) {
    clear();
    touch = true;
    if (e.touches.length !== 1 || !view) return;
    const p = e.touches[0];
    tx = x = p.clientX;
    ty = y = p.clientY;
    const point = view.sample(x, y);
    if (
      !point?.inside ||
      point.exit === 1 ||
      !available(settings(), point.completion)
    )
      return;
    timer = window.setTimeout(() => {
      held = true;
      muted = false;
      hover = true;
    }, settings().hold);
  }
  function drag(e: TouchEvent) {
    if (e.touches.length !== 1) {
      clear();
      return;
    }
    const p = e.touches[0];
    if (!held) {
      if (Math.hypot(p.clientX - tx, p.clientY - ty) > settings().slop)
        clearTimeout(timer);
      return;
    }
    if (e.cancelable) e.preventDefault();
    tx = p.clientX;
    ty = p.clientY;
  }
  function context(e: Event) {
    if (held) e.preventDefault();
  }
  function keys(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" || (key && e.key.toLowerCase() === "m")) {
      clear();
      muted = true;
      return;
    }
    if (
      e.target instanceof HTMLElement &&
      e.target.closest(
        "input,button,select,a,summary,textarea,[contenteditable]",
      )
    )
      return;
    if (!view || !settings().enabled) return;
    if (e.key.toLowerCase() === "m" && !e.repeat) {
      const point = view.sample(innerWidth / 2, 0);
      if (!point || !available(settings(), point.completion)) return;
      touch = muted = false;
      hover = key = placed = true;
      x = tx = innerWidth / 2;
      y = ty = innerHeight / 2;
      while (ty > 0 && !view.sample(tx, ty)?.inside)
        y = ty = Math.max(0, ty - 10);
      el.focus({ preventScroll: true });
      e.preventDefault();
    } else if (key && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const step = e.shiftKey ? 48 : 12;
      tx = Math.max(
        0,
        Math.min(
          innerWidth,
          tx +
            step *
              (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")),
        ),
      );
      ty = Math.max(
        0,
        Math.min(
          innerHeight,
          ty +
            step *
              (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")),
        ),
      );
    }
  }
  const events = {
    pointermove: move,
    pointerenter: move,
    pointerleave: leave,
    touchstart: begin,
    touchmove: drag,
    touchend: clear,
    touchcancel: clear,
    contextmenu: context,
    blur: clear,
  };
  for (const [name, fn] of Object.entries(events))
    el.addEventListener(name, fn as EventListener, {
      passive: name !== "touchmove" && name !== "contextmenu",
    });
  window.addEventListener("keydown", keys);
  window.addEventListener("blur", clear);
  function reset() {
    if (!owned) return;
    owned = false;
    amount = target = 0;
    prior = "";
    ring.hidden = true;
    canvas.hidden = true;
    ring.removeAttribute("style");
    delete ring.dataset.lens;
    el.style.cursor = "";
  }
  return {
    exploring(){
      const active=target>0&&(held||key||moved)
      moved=false
      return active
    },
    dispose() {
      reset();
      clear();
      for (const [name, fn] of Object.entries(events))
        el.removeEventListener(name, fn as EventListener);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("blur", clear);
    },
    tick(
      now: number,
      current: View,
      aligned: boolean,
      changed: boolean,
      reduced: boolean,
      small: number,
      report: HTMLElement | null,
    ) {
      view = current;
      if (!aligned) {
        if (owned) {
          key = false;
          held = false;
          clearTimeout(timer);
        }
        reset();
        return;
      }
      owned = true;
      const o = settings(),
        dt = now - last;
      last = now;
      const k = reduced || !o.damping ? 1 : 1 - Math.exp(-dt / o.damping);
      x += (tx - x) * k;
      y += (ty - y) * k;
      const p = view.sample(x, y);
      const pinned = o.freeze && placed && !touch && !muted;
      const goal =
        !muted && (hover || pinned) && p?.inside
          ? available(o, p.completion)
          : 0;
      if (goal !== target) {
        start = now;
        from = amount;
        target = goal;
      }
      const duration = target > from ? o.expand : o.collapse;
      const t =
        reduced || !duration ? 1 : Math.min(1, (now - start) / duration);
      amount = target + (from - target) * (1 - t) ** 3;
      const strength = amount * (1 - (p?.exit ?? 0));
      const visible = pinned || (hover && (!touch || held)) || strength > 0.001;
      if (!visible) {
        ring.hidden = canvas.hidden = true;
        delete ring.dataset.lens;
        el.style.cursor = "";
        prior = "";
        return;
      }
      const d = diameter(o, innerWidth, innerHeight, touch);
      const size = small + (d - small) * strength,
        mag = 1 + strength * (o.magnification - 1);
      const cy = touch ? Math.max(size / 2, y - strength * o.offset) : y;
      const stamp = [
        x.toFixed(2),
        y.toFixed(2),
        strength.toFixed(5),
        cy.toFixed(2),
        touch,
        key,
        hover,
      ].join();
      if (prior === stamp && !changed) return;
      prior = stamp;
      ring.hidden = false;
      ring.dataset.lens = "on";
      ring.dataset.mode = "free";
      el.style.cursor = touch || !hover ? "" : "none";
      ring.style.transform = "translate3d(" + x + "px," + cy + "px,0)";
      ring.style.setProperty("--diameter", size + "px");
      ring.style.setProperty("--dot", String(touch ? 0 : 1 - strength));
      ring.style.setProperty("--stroke", 1 + (o.border - 1) * amount + "px");
      ring.style.setProperty("--shade", String(o.shadow * amount));
      ring.style.color = o.color;
      canvas.hidden = !p || strength < 0.001 || o.compare;
      if (!canvas.hidden && p) {
        const info = view.magnify(canvas, x, y, size, mag, o, d);
        if (report)
          report.textContent =
            "Sample " +
            p.x.toFixed(1) +
            ", " +
            p.y.toFixed(1) +
            " · " +
            (p.relative * mag).toFixed(2) +
            "× · " +
            info +
            " · " +
            Math.round(dt) +
            " ms between frames";
      } else if (report)
        report.textContent = o.compare ? "Normal view" : "Lens inactive";
    },
  };
}

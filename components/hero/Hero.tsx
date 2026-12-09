"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Brackets } from "@/components/motion/Brackets";
import { STAGES } from "./targets";
import type { Field, FieldInput } from "./engine";
import { useVision, useVisionFrames } from "@/components/vision/VisionProvider";
import { useInView } from "@/lib/hooks/useInView";
import { readHand, type HeroGesture } from "@/lib/vision/gesture";

const NAV_H = 56;

/** Scroll through the pinned hero → morph progress 0..2, with a short hold on each shape. */
function progressFrom(raw: number) {
  const stops: [number, number][] = [[0, 0], [0.12, 0], [0.42, 1], [0.58, 1], [0.88, 2], [1, 2]];
  for (let i = 1; i < stops.length; i++) {
    const [x0, y0] = stops[i - 1];
    const [x1, y1] = stops[i];
    if (raw <= x1) return y0 + ((y1 - y0) * (raw - x0)) / (x1 - x0 || 1);
  }
  return 2;
}

/**
 * Home hero. With motion on, the section is ~220svh tall and its inner frame is sticky, so scrolling
 * morphs the particles hand → bottle → voice ring before the page moves on. Without motion (reduced
 * motion, no JS) it's a normal one-screen hero with the static poster.
 */
export function Hero({ poster, children }: { poster: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<FieldInput>({ progress: 0, mouse: null, force: null });
  const [gesture, setGesture] = useState<HeroGesture | null>(null);
  const reticle = useRef<HTMLSpanElement>(null);

  // Vision mode: the hand drives the particles while the hero is on screen.
  const vision = useVision();
  const heroInView = useInView(track, "0px");
  const handsOn = vision.enabled && heroInView && ready;
  useVisionFrames(
    { hands: true },
    (f) => {
      const h = f.hands[0];
      if (!h) {
        input.current.force = null;
        setGesture(null);
        return;
      }
      const g = readHand(h);
      // Mirrored, and the central 2/3 of the camera frame spans the whole figure and a bit beyond.
      const fx = (0.5 - g.x) * 3;
      const fy = (0.5 - g.y) * 3;
      input.current.force = { kind: g.kind, x: fx, y: fy };
      // Reticle on the tracked point, in stage-box percentages (figure unit = half the box).
      reticle.current?.style.setProperty("translate", `${50 + fx * 50}cqw ${50 - fy * 50}cqh`);
      setGesture(g.kind);
    },
    { active: handsOn },
  );
  useEffect(() => {
    if (!handsOn) input.current.force = null;
  }, [handsOn]);

  useEffect(() => {
    if (!document.documentElement.classList.contains("motion")) return;
    const trackEl = track.current!;
    const canvasEl = canvas.current!;
    const stageEl = stage.current!;

    const state = input.current;
    let field: Field | null = null;
    let visible = true;
    let cancelled = false;
    let stageIdx = 0;

    const readScroll = () => {
      const r = trackEl.getBoundingClientRect();
      const total = r.height - (innerHeight - NAV_H);
      const raw = total > 0 ? Math.min(1, Math.max(0, (NAV_H - r.top) / total)) : 0;
      state.progress = progressFrom(raw);
      const idx = Math.round(state.progress);
      if (idx !== stageIdx) {
        stageIdx = idx;
        setActive(idx);
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const c = canvasEl.getBoundingClientRect();
      state.mouse = [((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2];
    };
    const onLeave = () => (state.mouse = null);
    const sync = () => (visible && !document.hidden ? field?.start() : field?.stop());

    const colors = () => {
      const cs = getComputedStyle(document.documentElement);
      field?.setColors(cs.getPropertyValue("--text-muted"), cs.getPropertyValue("--accent-text"));
    };
    const themeObs = new MutationObserver(colors);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const ro = new ResizeObserver(() => field?.layout());

    readScroll();
    addEventListener("scroll", readScroll, { passive: true });
    addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", sync);

    // Load the engine after the page is interactive; the poster covers the gap.
    const boot = async () => {
      const { createField } = await import("./engine");
      if (cancelled) return;
      const small = !matchMedia("(pointer: fine)").matches || innerWidth < 1024 || (navigator.hardwareConcurrency ?? 8) <= 4;
      field = createField(canvasEl, stageEl, small ? 8000 : 20000, () => state, () => setReady(true));
      if (!field) return; // no WebGL2: keep the poster
      colors();
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      io.observe(trackEl);
      ro.observe(canvasEl);
      ro.observe(stageEl);
      canvasEl.addEventListener("webglcontextlost", () => {
        field?.stop();
        setReady(false);
      });
      sync();
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    const idleId = idle(() => void boot(), { timeout: 1200 });

    return () => {
      cancelled = true;
      (window.cancelIdleCallback ?? clearTimeout)(idleId as number);
      removeEventListener("scroll", readScroll);
      removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", sync);
      themeObs.disconnect();
      io.disconnect();
      ro.disconnect();
      field?.destroy();
    };
  }, []);

  const s = STAGES[active];

  return (
    <section ref={track} className="hero-track relative" aria-label="Introduction">
      <div className="hero-pin relative h-[calc(100svh-56px)] min-h-[560px] overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="container-page relative h-full">
            <div
              ref={stage}
              className="absolute top-6 left-1/2 aspect-square w-[min(78vw,42svh)] -translate-x-1/2 lg:top-1/2 lg:right-6 lg:left-auto lg:w-[min(40vw,520px,68svh)] lg:translate-x-0 lg:-translate-y-1/2"
            >
              <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>{poster}</div>
              <Brackets key={s.id} label={`${s.label} · ${s.caption}`} on />
              {handsOn && gesture && (
                <span className="absolute inset-0 [container-type:size]" aria-hidden>
                  <span
                    ref={reticle}
                    className={`absolute top-0 left-0 -mt-3 -ml-3 block size-6 rounded-full border border-accent transition-[translate,scale] duration-100 ease-out ${
                      gesture === "grab" ? "scale-50 bg-accent/40" : gesture === "scatter" ? "scale-150 opacity-60" : ""
                    }`}
                  />
                </span>
              )}
              {handsOn && vision.status === "on" && (
                <p className="type-label absolute top-full right-0 left-0 mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 lg:justify-start" aria-live="polite">
                  {(
                    [
                      ["point", "point → attract"],
                      ["grab", "pinch → grab"],
                      ["scatter", "open palm → scatter"],
                    ] as const
                  ).map(([k, t]) => (
                    <span key={k} className={gesture === k ? "text-accent-text" : "text-dim"}>
                      {t}
                    </span>
                  ))}
                  {!gesture && <span className="text-muted">· show a hand</span>}
                </p>
              )}
            </div>
          </div>
        </div>
        <canvas
          ref={canvas}
          aria-hidden
          className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div className="container-page relative flex h-full flex-col justify-end pb-10 lg:justify-center lg:pb-0">{children}</div>
        <ol className="hero-index type-label absolute right-0 bottom-6 left-0 hidden" aria-hidden>
          <li className="container-page flex items-center justify-end gap-4">
            {STAGES.map((st, i) => (
              <span key={st.id} className={`transition-colors duration-300 ${i === active ? "text-text" : "text-dim"}`}>
                {String(i + 1).padStart(2, "0")} {st.label}
              </span>
            ))}
            <span className="text-dim">· scroll ↓</span>
          </li>
        </ol>
      </div>
    </section>
  );
}

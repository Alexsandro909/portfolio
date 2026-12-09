"use client";

import { useEffect, useRef, useState } from "react";
import { CameraStage } from "@/components/vision/CameraStage";
import { SentenceBuilder, sltFeatures, T, type SltLabels } from "@/lib/demos/slt";
import { coverMapper, drawHand, drawPose, readColors } from "@/lib/vision/draw";
import type { VisionFrame } from "@/lib/vision/types";
import { CameraGate, DemoBox, Loading, useCameraDemo } from "./shared";

const SIGNS = ["hello", "me", "mother", "father", "yes", "no"];
const SAMPLE_MS = 1000 / 30; // the original buffered every camera frame at ~30 fps
const PREDICT_MS = 100;
const HISTORY = 20; // 20 predictions ≈ 2 s, close to the original loop (50 ms sleep + inference)
const FACE_DOTS = [1, 61, 291, 52, 282];

/** Sign Language Translator, live: a Transformer reads the last 45 frames and confirmed words join a sentence. */
export function SltDemo({ slug, title, label }: { slug: string; title: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef<VisionFrame | null>(null);
  const builder = useRef<SentenceBuilder | null>(null);
  const [model, setModel] = useState<SltLabels | null>(null);
  const worker = useRef<Worker | null>(null);
  const [now, setNow] = useState<string | null>(null);
  const [words, setWords] = useState<string[]>([]);
  const [speak, setSpeak] = useState(false);
  const [ref, setRef] = useState<string | null>(null);
  const speakRef = useRef(speak);
  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  const demo = useCameraDemo({ hands: true, pose: true, face: true }, (f) => {
    latest.current = f;
    const c = canvas.current;
    if (!c) return;
    const { ctx, map } = coverMapper(c, f.width, f.height);
    const col = readColors(c);
    if (f.pose) drawPose(ctx, map, f.pose, { line: col.muted, joint: col.text, width: 1.5, r: 2 });
    for (const h of f.hands) drawHand(ctx, map, h, { line: col.accent, joint: col.text, width: 2, r: 2 });
    if (f.face) {
      ctx.fillStyle = col.accent;
      for (const i of FACE_DOTS) {
        const [x, y] = map(f.face[i]);
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // The Transformer runs in a worker so the camera overlay stays smooth.
  useEffect(() => {
    if (!demo.live) return;
    const w = new Worker(new URL("../../lib/demos/slt.worker.ts", import.meta.url), { type: "module" });
    w.addEventListener("message", (e) => {
      if (e.data.type === "ready") setModel(e.data);
    });
    w.postMessage({ type: "load", base: `${location.origin}/models/slt` });
    worker.current = w;
    return () => {
      w.terminate();
      worker.current = null;
      builder.current = null;
      setModel(null);
    };
  }, [demo.live]);

  // Sample features at a steady 30 fps and predict every 100 ms while the demo is live.
  useEffect(() => {
    if (!demo.modelReady || !model) return;
    const buf: Float32Array[] = [];
    const b = (builder.current ??= new SentenceBuilder(model, HISTORY));
    const sample = window.setInterval(() => {
      const f = latest.current;
      buf.push(f && performance.now() - f.t < 400 ? sltFeatures(f.pose, f.face, f.hands) : new Float32Array(159).fill(NaN));
      if (buf.length > T) buf.shift();
    }, SAMPLE_MS);
    const w = worker.current;
    let busy = false;
    const onProbs = (e: MessageEvent) => {
      if (e.data.type !== "probs") return;
      busy = false;
      const r = b.push(e.data.p);
      setNow(r.showing);
      if (r.added) {
        setWords([...b.words]);
        if (speakRef.current && "speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(r.added));
      }
    };
    w?.addEventListener("message", onProbs);
    const predict = window.setInterval(() => {
      if (busy || !w || buf.length < 10) return;
      busy = true;
      w.postMessage({ type: "predict", frames: buf.slice() });
    }, PREDICT_MS);
    return () => {
      clearInterval(sample);
      clearInterval(predict);
      w?.removeEventListener("message", onProbs);
    };
  }, [demo.modelReady, model]);

  const clear = () => {
    builder.current?.clear();
    setWords([]);
    setNow(null);
  };

  return (
    <div>
      <DemoBox boxRef={demo.box}>
        {demo.live ? (
          <CameraStage canvas={canvas}>
            {(!demo.modelReady || !model) && <Loading what="pose, face + hand models" />}
            {ref && <SltReference sign={ref} onClose={() => setRef(null)} />}
            <div className="absolute inset-x-3 bottom-3 rounded-sm bg-black/75 p-2.5 font-mono text-[11px] tracking-wide text-white" aria-live="polite">
              <p className="flex items-center gap-2">
                <span className="text-white/60">NOW</span>
                <span className={now ? "text-base text-accent" : "text-white/50"}>{now ?? "—"}</span>
                <span className="ml-auto flex gap-3">
                  <button type="button" onClick={() => setSpeak(!speak)} aria-pressed={speak} className={speak ? "text-accent" : "text-white/70 hover:text-white"}>
                    {speak ? "◉ speaking" : "○ speak"}
                  </button>
                  <button type="button" onClick={clear} className="text-white/70 hover:text-white">
                    clear
                  </button>
                </span>
              </p>
              <p className="mt-1.5 min-h-6 text-sm normal-case">
                {words.length ? words.join(" ") : <span className="text-white/50">Sign one word, lower your hands, then the next.</span>}
              </p>
            </div>
          </CameraStage>
        ) : (
          <CameraGate slug={slug} title={title} label={label} status={demo.status} enable={demo.enable} />
        )}
      </DemoBox>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="type-label mr-1">Knows</span>
        {SIGNS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setRef(ref === s ? null : s)}
            aria-pressed={ref === s}
            disabled={!demo.live}
            title={demo.live ? `Show how to sign “${s}”` : "Turn on the camera to see reference signs"}
            className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] ${ref === s ? "border-accent text-text" : "border-line text-muted hover:text-text"} disabled:hover:text-muted`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

type Ref = Record<string, (number | null)[][]>;
let refP: Promise<Ref> | null = null;
const BODY: [number, number][] = [[0, 1], [0, 2], [2, 4], [1, 3], [3, 5]];
const HAND: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

/** A training take of the sign, replayed as keypoints (already in the mirrored, selfie view). */
function SltReference({ sign, onClose }: { sign: string; onClose(): void }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let raf = 0;
    let stop = false;
    (refP ??= fetch("/models/slt/reference.json").then((r) => r.json())).then((all) => {
      const frames = all[sign];
      const el = svg.current;
      if (!frames || !el || stop) return;
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const f of frames)
        for (let i = 0; i < f.length; i += 2) {
          const x = f[i], y = f[i + 1];
          if (x === null || y === null) continue;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      const pad = 0.25;
      el.setAttribute("viewBox", `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`);
      const t0 = performance.now();
      const draw = (now: number) => {
        if (stop) return;
        const f = frames[Math.floor((Math.max(0, now - t0) / 1000) * 30) % frames.length];
        const pt = (i: number) => (f[i * 2] === null ? null : ([f[i * 2], f[i * 2 + 1]] as [number, number]));
        const seg = (edges: [number, number][], off: number) =>
          edges
            .map(([a, b]) => {
              const p = pt(off + a), q = pt(off + b);
              return p && q ? `M${p[0]} ${p[1]}L${q[0]} ${q[1]}` : "";
            })
            .join("");
        el.querySelector("#slt-body")!.setAttribute("d", seg(BODY, 0));
        el.querySelector("#slt-hands")!.setAttribute("d", seg(HAND, 11) + seg(HAND, 32));
        el.querySelector("#slt-face")!.setAttribute("d", [6, 7, 8, 9, 10].map((i) => pt(i)).filter(Boolean).map((p) => `M${p![0]} ${p![1]}h0`).join(""));
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    });
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
    };
  }, [sign]);
  return (
    <figure className="absolute top-3 left-3 w-[38%] max-w-56 overflow-hidden rounded-sm border border-white/20 bg-black/85">
      <svg ref={svg} className="block aspect-[4/3] w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
        <path id="slt-body" fill="none" stroke="rgb(255 255 255 / 0.5)" strokeWidth={0.06} strokeLinecap="round" />
        <path id="slt-face" fill="none" stroke="rgb(255 255 255 / 0.7)" strokeWidth={0.08} strokeLinecap="round" />
        <path id="slt-hands" fill="none" stroke="var(--accent)" strokeWidth={0.035} strokeLinecap="round" />
      </svg>
      <figcaption className="flex items-center justify-between px-2 py-1 font-mono text-[10px] text-white/80">
        <span>how to sign “{sign}”</span>
        <button type="button" onClick={onClose} aria-label="Close reference" className="hover:text-white">
          ×
        </button>
      </figcaption>
    </figure>
  );
}

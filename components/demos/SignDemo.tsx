"use client";

import { useEffect, useRef, useState } from "react";
import { CameraStage } from "@/components/vision/CameraStage";
import { FPS, frameFeatures, loadSignModel, SEQ, type SignModel } from "@/lib/demos/sign";
import { coverMapper, drawHand, drawPose, readColors } from "@/lib/vision/draw";
import type { VisionFrame } from "@/lib/vision/types";
import { CameraGate, DemoBox, Loading, useCameraDemo } from "./shared";

type Phase = { kind: "idle" } | { kind: "countdown"; n: number } | { kind: "recording"; frames: number } | { kind: "result"; top: { label: string; p: number }[]; sure: boolean; idle: boolean } | { kind: "lost" };

const SIGNS = ["hello", "thank you", "please", "help", "happy", "eat", "drink", "today", "where"];
const MISSING_TOLERANCE = 25;

/** HandLingo's GRU, live: record ~1.3 s of signing, get the top predictions with calibrated confidence. */
export function SignDemo({ slug, title, label }: { slug: string; title: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef<VisionFrame | null>(null);
  const model = useRef<Promise<SignModel> | null>(null);
  const timer = useRef<number | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [ref, setRef] = useState<string | null>(null);

  const demo = useCameraDemo({ hands: true, pose: true }, (f) => {
    latest.current = f;
    const c = canvas.current;
    if (!c) return;
    const { ctx, map } = coverMapper(c, f.width, f.height);
    const col = readColors(c);
    if (f.pose) drawPose(ctx, map, f.pose, { line: col.muted, joint: col.text, width: 1.5, r: 2 });
    for (const h of f.hands) drawHand(ctx, map, h, { line: col.accent, joint: col.text, width: 2, r: 2 });
  });

  useEffect(() => {
    if (demo.live) model.current ??= loadSignModel();
  }, [demo.live]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const record = () => {
    if (timer.current) clearTimeout(timer.current);
    let n = 3;
    setPhase({ kind: "countdown", n });
    const count = () => {
      n--;
      if (n > 0) {
        setPhase({ kind: "countdown", n });
        timer.current = window.setTimeout(count, 700);
      } else capture();
    };
    timer.current = window.setTimeout(count, 700);
  };

  const capture = () =>
    captureSequence(latest, timer, (n) => setPhase({ kind: "recording", frames: n }), (seq) => {
      if (seq) void finish(seq);
      else setPhase({ kind: "lost" });
    });

  const finish = async (seq: Float32Array[]) => {
    const m = await (model.current ??= loadSignModel());
    const p = m.predict(seq);
    const order = p.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
    const idle = order[0][1] === m.idle;
    const top = order.filter(([, i]) => i !== m.idle).slice(0, 3).map(([v, i]) => ({ label: m.labels[i], p: v }));
    setPhase({ kind: "result", top, idle, sure: !idle && order[0][0] >= m.threshold });
  };

  const busy = phase.kind === "countdown" || phase.kind === "recording";

  return (
    <div>
      <DemoBox boxRef={demo.box}>
        {demo.live ? (
          <CameraStage canvas={canvas}>
            {!demo.modelReady && <Loading what="hand + pose models" />}
            {ref && <SignReference sign={ref} onClose={() => setRef(null)} />}
            {phase.kind === "countdown" && (
              <p className="absolute inset-0 flex items-center justify-center font-mono text-7xl text-white tabular-nums" aria-live="assertive">
                {phase.n}
              </p>
            )}
            <div className="absolute inset-x-3 bottom-3 rounded-sm bg-black/75 p-2.5 font-mono text-[11px] tracking-wide text-white" aria-live="polite">
              {phase.kind === "recording" ? (
                <>
                  <span className="text-bad">● REC</span> sign now · {phase.frames}/{SEQ}
                  <div className="mt-2 h-1 bg-white/15" aria-hidden>
                    <div className="h-full bg-bad" style={{ width: `${(phase.frames / SEQ) * 100}%` }} />
                  </div>
                </>
              ) : phase.kind === "result" ? (
                <ResultLine phase={phase} />
              ) : phase.kind === "lost" ? (
                <span className="text-bad">LOST TRACKING — keep your upper body and hands in frame</span>
              ) : (
                <span className="text-white/70">Upper body and both hands in frame, then press record.</span>
              )}
            </div>
            <button
              type="button"
              onClick={record}
              disabled={busy || !demo.modelReady}
              className="absolute top-3 right-3 inline-flex h-9 items-center gap-2 rounded-sm bg-black/75 px-3 font-mono text-xs tracking-wide text-white uppercase hover:bg-black disabled:opacity-50"
            >
              <span className="inline-block size-2 rounded-full bg-bad" aria-hidden />
              {phase.kind === "result" || phase.kind === "lost" ? "Again" : "Record"}
            </button>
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

/**
 * Fixed 30 fps capture, as in training: ~1.33 s whatever the model's frame rate. Frames with nothing
 * tracked repeat the previous one, up to HandLingo's tolerance of 25.
 */
function captureSequence(
  latest: React.RefObject<VisionFrame | null>,
  timer: React.RefObject<number | null>,
  progress: (n: number) => void,
  done: (seq: Float32Array[] | null) => void,
) {
  const seq: Float32Array[] = [];
  let missing = 0;
  const start = performance.now();
  const tick = () => {
    const f = latest.current;
    const feat = f && performance.now() - f.t < 400 ? frameFeatures(f.pose, f.hands) : null;
    if (!feat) {
      if (++missing > MISSING_TOLERANCE) return done(null);
      seq.push(seq.length ? new Float32Array(seq[seq.length - 1]) : new Float32Array(162));
    } else {
      missing = 0;
      seq.push(feat);
    }
    progress(seq.length);
    if (seq.length >= SEQ) return done(seq);
    timer.current = window.setTimeout(tick, Math.max(0, start + (seq.length * 1000) / FPS - performance.now()));
  };
  tick();
}

function ResultLine({ phase }: { phase: Extract<Phase, { kind: "result" }> }) {
  if (phase.idle) return <span className="text-white/80">No sign detected — try a bigger, clearer movement.</span>;
  return (
    <div>
      <p>
        {phase.sure ? "SIGNED" : "NOT SURE · CLOSEST"} <span className="text-base text-accent">{phase.top[0].label}</span>
      </p>
      <ul className="mt-1.5 space-y-1">
        {phase.top.map((t) => (
          <li key={t.label} className="flex items-center gap-2">
            <span className="w-20 truncate text-white/70">{t.label}</span>
            <span className="h-1 flex-1 bg-white/15">
              <span className="block h-full bg-accent" style={{ width: `${t.p * 100}%` }} />
            </span>
            <span className="w-10 text-right tabular-nums">{Math.round(t.p * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type RefFrame = { p?: [number, number][]; l?: [number, number][]; r?: [number, number][] };
type RefData = Record<string, { aspect: number; fps: number; frames: RefFrame[] }>;
let refData: Promise<RefData> | null = null;

const REF_POSE_EDGES: [number, number][] = [[1, 2], [1, 3], [3, 5], [2, 4], [4, 6], [1, 7], [2, 8], [7, 8]];
const HAND: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

/** The sign as performed in the team's reference video, replayed as landmarks only (no footage). */
function SignReference({ sign, onClose }: { sign: string; onClose(): void }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let raf = 0;
    let stop = false;
    (refData ??= fetch("/models/sign/reference.json").then((r) => r.json())).then((all) => {
      const d = all[sign];
      const el = svg.current;
      if (!d || !el || stop) return;
      const t0 = performance.now();
      const draw = (now: number) => {
        if (stop) return;
        const f = d.frames[Math.floor((Math.max(0, now - t0) / 1000) * d.fps) % d.frames.length];
        const seg = (pts: [number, number][] | undefined, edges: [number, number][]) =>
          pts ? edges.map(([a, b]) => `M${(pts[a][0] * d.aspect).toFixed(3)} ${pts[a][1]}L${(pts[b][0] * d.aspect).toFixed(3)} ${pts[b][1]}`).join("") : "";
        el.querySelector("#ref-body")!.setAttribute("d", seg(f.p, REF_POSE_EDGES));
        el.querySelector("#ref-hands")!.setAttribute("d", seg(f.l, HAND) + seg(f.r, HAND));
        raf = requestAnimationFrame(draw);
      };
      // Frame the signer: head, arms and hands across the whole clip (hips are often off-frame), padded.
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const fr of d.frames)
        for (const pts of [fr.p?.slice(0, 7), fr.l, fr.r])
          for (const [x, y] of pts ?? []) {
            if (y < 0 || y > 1) continue;
            x0 = Math.min(x0, x * d.aspect);
            x1 = Math.max(x1, x * d.aspect);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
      const pad = 0.08;
      el.setAttribute("viewBox", `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`);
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
        <path id="ref-body" fill="none" stroke="rgb(255 255 255 / 0.5)" strokeWidth={0.012} strokeLinecap="round" />
        <path id="ref-hands" fill="none" stroke="var(--accent)" strokeWidth={0.008} strokeLinecap="round" />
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

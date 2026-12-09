"use client";

import { useRef, useState } from "react";
import { CameraStage } from "@/components/vision/CameraStage";
import { EXERCISES, RepCounter, type ExerciseId, type RepState } from "@/lib/demos/exercise";
import { coverMapper, drawPose, drawSkeleton, readColors } from "@/lib/vision/draw";
import { CameraGate, DemoBox, Loading, useCameraDemo } from "./shared";

/** PermaFit's rep counter, live: good vs bad reps from joint angles and tempo. */
export function PoseDemo({ slug, title, label }: { slug: string; title: string; label: string }) {
  const [exercise, setExercise] = useState<ExerciseId>("squat");
  const counter = useRef(new RepCounter("squat"));
  const canvas = useRef<HTMLCanvasElement>(null);
  const [s, setS] = useState<RepState | null>(null);

  const pick = (id: ExerciseId) => {
    setExercise(id);
    counter.current = new RepCounter(id);
    setS(null);
  };

  const demo = useCameraDemo({ pose: true }, (f) => {
    const c = canvas.current;
    if (!c) return;
    const { ctx, map } = coverMapper(c, f.width, f.height);
    const col = readColors(c);
    if (!f.pose) {
      setS((prev) => (prev ? { ...prev, prompt: "STEP INTO THE FRAME" } : prev));
      return;
    }
    const next = counter.current.update(f.pose, f.width / f.height, f.t);
    drawPose(ctx, map, f.pose, { line: col.muted, joint: col.text, width: 2, r: 2.5 });
    // The joint that's being measured, highlighted.
    const [a, b, cc] = EXERCISES[exercise].lm;
    const ok = next.form === "GOOD";
    drawSkeleton(ctx, map, f.pose, [[a, b], [b, cc]], { line: ok ? col.accent : col.bad, joint: ok ? col.accent : col.bad, width: 4, r: 4 }, 0.5, [a, b, cc]);
    setS(next);
  });

  const formOk = s?.form === "GOOD" || s?.form === "START";
  const speedTone =
    s?.speed === "GOOD REP!" ? "text-accent" : ["TOO FAST", "TOO SLOW", "REP RESET", "HOLD AT TOP", "BAD TIMING"].includes(s?.speed ?? "") ? "text-bad" : "text-white";

  return (
    <div>
      <DemoBox boxRef={demo.box}>
        {demo.live ? (
          <CameraStage canvas={canvas}>
            {!demo.modelReady && <Loading what="pose model" />}
            <div className="absolute top-3 left-3 flex gap-1" role="group" aria-label="Exercise">
              {(Object.keys(EXERCISES) as ExerciseId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => pick(id)}
                  aria-pressed={exercise === id}
                  className={`rounded-sm px-2.5 py-1 font-mono text-[11px] tracking-wide uppercase ${
                    exercise === id ? "bg-accent text-accent-ink" : "bg-black/60 text-white/80 hover:text-white"
                  }`}
                >
                  {EXERCISES[id].label}
                </button>
              ))}
            </div>
            <dl className="absolute top-3 right-3 flex gap-px overflow-hidden rounded-sm bg-white/10 font-mono text-white">
              <div className="bg-black/70 px-3 py-1.5 text-center">
                <dt className="text-[10px] tracking-widest text-white/60">GOOD</dt>
                <dd className="text-2xl text-accent tabular-nums">{String(s?.good ?? 0).padStart(2, "0")}</dd>
              </div>
              <div className="bg-black/70 px-3 py-1.5 text-center">
                <dt className="text-[10px] tracking-widest text-white/60">BAD</dt>
                <dd className="text-2xl text-bad tabular-nums">{String(s?.bad ?? 0).padStart(2, "0")}</dd>
              </div>
            </dl>
            {s?.prompt && demo.modelReady && (
              <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 text-center">
                <p className="inline-block rounded-sm bg-black/75 px-3 py-2 font-mono text-xs tracking-wide text-white">{s.prompt}</p>
                <p className="mt-2 text-xs text-white/70">{EXERCISES[exercise].hint}</p>
              </div>
            )}
            <div className="absolute inset-x-3 bottom-3 rounded-sm bg-black/70 p-2.5 font-mono text-[11px] tracking-wide text-white">
              <div className="flex justify-between gap-3">
                <span>
                  FORM <span className={formOk ? "text-accent" : "text-bad"}>{s?.form ?? "—"}</span>
                </span>
                <span>
                  TEMPO <span className={speedTone}>{s?.speed ?? "—"}</span>
                </span>
              </div>
              <div className="mt-2 h-1 bg-white/15" aria-hidden>
                <div className={`h-full ${formOk ? "bg-accent" : "bg-bad"}`} style={{ width: `${s?.per ?? 0}%` }} />
              </div>
            </div>
          </CameraStage>
        ) : (
          <CameraGate slug={slug} title={title} label={label} status={demo.status} enable={demo.enable} />
        )}
      </DemoBox>
      <p className="mt-2 text-xs text-muted">
        {EXERCISES[exercise].hint}. A rep counts as good only if form holds and the tempo matches (
        {EXERCISES[exercise].timing.concentric}s up · {EXERCISES[exercise].timing.hold}s hold · {EXERCISES[exercise].timing.eccentric}s down).
      </p>
    </div>
  );
}

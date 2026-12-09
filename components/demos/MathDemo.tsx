"use client";

import { useRef, useState } from "react";
import { CameraStage } from "@/components/vision/CameraStage";
import { countFingers, FingerStabilizer, generateQuestion, HoldDetector, type Question } from "@/lib/demos/fingers";
import { coverMapper, drawHand, readColors } from "@/lib/vision/draw";
import { CameraGate, DemoBox, Loading, useCameraDemo } from "./shared";

type Live = { count: number | null; progress: number; flash: { kind: "right" | "wrong"; n: number } | null };

/** Math Gesture's core loop: solve the sum, hold up the answer with your fingers (both hands, 0–10). */
export function MathDemo({ slug, title, label }: { slug: string; title: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stab = useRef([new FingerStabilizer(5, 1), new FingerStabilizer(5, 1)]);
  const hold = useRef(new HoldDetector(1000));
  const cooldown = useRef(0);
  const [q, setQ] = useState<Question>({ display: "3 + 4", answer: 7 });
  const qRef = useRef(q);
  const [score, setScore] = useState(0);
  const [live, setLive] = useState<Live>({ count: null, progress: 0, flash: null });

  const demo = useCameraDemo({ hands: true }, (f) => {
    const c = canvas.current;
    if (!c) return;
    const { ctx, map } = coverMapper(c, f.width, f.height);
    const col = readColors(c);
    for (const h of f.hands) drawHand(ctx, map, h, { line: col.accent, joint: col.text, width: 2, r: 2.5 });

    if (f.t < cooldown.current) return;
    if (!f.hands.length) {
      stab.current.forEach((s) => s.reset());
      hold.current.reset();
      setLive((l) => ({ ...l, count: null, progress: 0 }));
      return;
    }
    let total = 0;
    let stable = 0;
    f.hands.forEach((h, i) => {
      const v = stab.current[i]?.update(countFingers(h));
      if (v != null) {
        total += v;
        stable++;
      }
    });
    const count = stable ? total : null;
    const h = hold.current.update(count, f.t);
    if (h.locked && count !== null) {
      hold.current.reset();
      cooldown.current = f.t + 900;
      const right = count === qRef.current.answer;
      setLive({ count, progress: 1, flash: { kind: right ? "right" : "wrong", n: count } });
      if (right) {
        setScore((s) => s + 1);
        setTimeout(() => {
          const nq = generateQuestion(qRef.current.answer);
          qRef.current = nq;
          setQ(nq);
          setLive({ count: null, progress: 0, flash: null });
        }, 900);
      } else {
        setTimeout(() => setLive((l) => ({ ...l, flash: null })), 900);
      }
      return;
    }
    setLive((l) => ({ ...l, count, progress: h.progress }));
  });

  return (
    <div>
      <DemoBox boxRef={demo.box}>
        {demo.live ? (
          <CameraStage canvas={canvas}>
            {!demo.modelReady && <Loading what="hand model" />}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-sm bg-black/70 px-4 py-2 text-center font-mono text-white">
              <span className="text-3xl tabular-nums md:text-4xl">{q.display} = ?</span>
            </div>
            <p className="absolute top-3 right-3 rounded-sm bg-black/70 px-2.5 py-1 font-mono text-xs text-white">
              ✓ <span className="text-accent tabular-nums">{score}</span>
            </p>
            {live.flash && (
              <p
                role="status"
                className={`absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-mono text-2xl tracking-wide ${live.flash.kind === "right" ? "text-accent" : "text-bad"}`}
              >
                <span className="rounded-sm bg-black/75 px-3 py-1.5">{live.flash.kind === "right" ? `${live.flash.n} — correct` : `${live.flash.n}? try again`}</span>
              </p>
            )}
            <div className="absolute inset-x-3 bottom-3 rounded-sm bg-black/70 p-2.5 font-mono text-[11px] tracking-wide text-white">
              <div className="flex justify-between">
                <span>
                  SHOWING <span className="text-base text-accent tabular-nums">{live.count ?? "—"}</span>
                </span>
                <span className="text-white/60">hold 1s to answer</span>
              </div>
              <div className="mt-2 h-1 bg-white/15" aria-hidden>
                <div className="h-full bg-accent" style={{ width: `${live.progress * 100}%` }} />
              </div>
            </div>
          </CameraStage>
        ) : (
          <CameraGate slug={slug} title={title} label={label} status={demo.status} enable={demo.enable} />
        )}
      </DemoBox>
      <p className="mt-2 text-xs text-muted">Palms toward the camera, fingers up. Use both hands for answers above 5.</p>
    </div>
  );
}

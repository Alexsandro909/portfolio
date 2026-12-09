"use client";

import { useState } from "react";
import samples from "@/lib/data/bebas.json";

const RESIN: Record<string, string> = {
  PET: "1 · PET",
  HDPE: "2 · HDPE",
  PVC: "3 · PVC",
  LDPE: "4 · LDPE",
  PP: "5 · PP",
  PS: "6 · PS",
  OTHER: "7 · Other",
};

// 0.996 reads as 99.6%, never a rounded-up 100%.
const pct = (p: number) => (p >= 0.995 ? `${(Math.floor(p * 1000) / 10).toFixed(1)}%` : `${Math.round(p * 100)}%`);

/** BebasAI's real YOLO → ResNet-18 output on photos from the team's dataset, precomputed. */
export function DetectionsDemo() {
  const [i, setI] = useState(0);
  const [boxes, setBoxes] = useState(true);
  const [labels, setLabels] = useState(true);
  const s = samples[i];
  const d = s.dets[0];

  return (
    <div className="overflow-hidden rounded-sm border border-line bg-surface md:grid md:grid-cols-[1.6fr_1fr]">
      <div className="border-b border-line md:border-r md:border-b-0">
        <div className="relative aspect-[4/3] bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt={`${s.label.cond} ${s.label.type} item on a green mat`} width={960} height={720} className="absolute inset-0 size-full object-cover" />
          {s.dets.map((g, k) => {
            const [x1, y1, x2, y2] = g.box;
            const dirty = g.cond === "Dirty";
            return (
              <div
                key={`${s.id}-${k}`}
                className={`absolute transition-opacity duration-200 ${boxes ? "opacity-100" : "opacity-0"}`}
                style={{ left: `${x1 * 100}%`, top: `${y1 * 100}%`, width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` }}
              >
                <span className={`absolute inset-0 border-2 ${dirty ? "border-bad" : "border-accent"}`} />
                {labels && (
                  <span
                    className={`absolute -top-px left-[-2px] -translate-y-full px-1.5 py-0.5 font-mono text-[11px] leading-4 whitespace-nowrap ${dirty ? "bg-bad text-white" : "bg-accent text-accent-ink"}`}
                  >
                    {g.type} · {g.cond.toLowerCase()} {pct(g.pType)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex gap-px overflow-x-auto border-t border-line bg-line">
          {samples.map((x, k) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setI(k)}
              aria-pressed={k === i}
              aria-label={`Sample ${k + 1}: ${x.label.cond} ${x.label.type}`}
              className={`relative aspect-[4/3] w-1/6 min-w-16 shrink-0 bg-bg ${k === i ? "" : "opacity-50 hover:opacity-100"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.src} alt="" loading="lazy" width={160} height={120} className="size-full object-cover" />
              {k === i && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col p-5">
        <div className="flex gap-4 font-mono text-[11px]">
          {(
            [
              ["boxes", boxes, setBoxes],
              ["labels", labels, setLabels],
            ] as const
          ).map(([k, v, set]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 text-muted hover:text-text">
              <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="accent-[var(--accent)]" />
              {k}
            </label>
          ))}
        </div>

        <dl className="mt-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 gap-y-3 text-sm">
          <dt className="type-label">Stage</dt>
          <dd className="type-label">Output</dd>
          <dd className="type-label text-right">Conf.</dd>

          <dt className="font-mono text-xs text-muted">YOLO</dt>
          <dd>plastic item found</dd>
          <dd className="text-right font-mono tabular-nums">{pct(d.det)}</dd>

          <dt className="font-mono text-xs text-muted">Head 1</dt>
          <dd>resin {RESIN[d.type]}</dd>
          <dd className="text-right font-mono tabular-nums">{pct(d.pType)}</dd>

          <dt className="font-mono text-xs text-muted">Head 2</dt>
          <dd className={d.cond === "Dirty" ? "text-bad" : ""}>{d.cond === "Dirty" ? "dirty — clean it first" : "clean — ready to recycle"}</dd>
          <dd className="text-right font-mono tabular-nums">{pct(d.pCond)}</dd>
        </dl>

        <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
          Labelled:{" "}
          <span className="text-text">
            {RESIN[s.label.type]} · {s.label.cond.toLowerCase()}
          </span>
          {d.type === s.label.type && d.cond === s.label.cond ? " — both heads match." : " — the model got this one wrong."}
        </p>

        <p className="mt-auto pt-6 text-[11px] leading-4 text-dim">
          Real output of the shipped weights: YOLO finds the item, the crop grows 15% and is padded square, then one ResNet-18 pass feeds both heads.
          Photos are from the team&apos;s own dataset, so the model has seen these items — this shows the pipeline, not held-out accuracy.
        </p>
      </div>
    </div>
  );
}

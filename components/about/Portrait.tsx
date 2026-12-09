"use client";

import { useState } from "react";
import lm from "@/lib/data/portrait-landmarks.json";

/**
 * Portrait with the real face-landmark output (MediaPipe Face Landmarker, precomputed offline).
 * Hover/focus on desktop, tap on touch. No model runs in the browser.
 */
export function Portrait() {
  const [on, setOn] = useState(false);
  const W = 100;
  const H = W / lm.aspect;
  const P = lm.points.map(([x, y]) => [x * W, y * H] as const);
  const total = lm.points.length;

  return (
    <figure className="relative">
      <button
        type="button"
        aria-pressed={on}
        aria-label={on ? "Hide face landmarks" : "Show face landmarks"}
        onClick={() => setOn((v) => !v)}
        onMouseEnter={() => setOn(true)}
        onMouseLeave={() => setOn(false)}
        className="group relative block w-full overflow-hidden rounded-sm border border-line bg-surface"
        style={{ aspectRatio: `${lm.aspect}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-optimised webp */}
        <img
          src="/media/about/portrait.webp"
          alt="Portrait of Alexsandro"
          width={900}
          height={1125}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${on ? "opacity-60" : "opacity-100"}`}
        />
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <g className={`transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}>
            {Object.values(lm.lines).flatMap((edges, gi) =>
              edges.map(([a, b], i) => (
                <line
                  key={`${gi}-${i}`}
                  x1={P[a][0]}
                  y1={P[a][1]}
                  x2={P[b][0]}
                  y2={P[b][1]}
                  stroke="var(--accent)"
                  strokeWidth={0.18}
                  strokeOpacity={0.7}
                />
              )),
            )}
            {P.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={0.32} fill="var(--accent)" />
            ))}
          </g>
        </svg>
      </button>
      <figcaption className="type-label mt-3 flex justify-between">
        <span>{on ? `face · ${total} landmarks` : "hover or tap — see what a model sees"}</span>
        <span className="hidden sm:inline">mediapipe</span>
      </figcaption>
    </figure>
  );
}

"use client";

import { useRef } from "react";
import { coverMapper, drawHand, drawPose, readColors } from "@/lib/vision/draw";
import { CameraStage } from "./CameraStage";
import { useVision, useVisionFrames } from "./VisionProvider";

/**
 * Floating mirrored preview with landmarks: proof that tracking works, the "camera on" indicator, and a
 * one-click off switch. Hidden when a demo on the page already shows the feed.
 */
export function VisionPreview() {
  const { status, feedShown, disable } = useVision();
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = status === "on" && !feedShown;

  useVisionFrames(
    {},
    (f) => {
      const c = canvas.current;
      if (!c) return;
      const { ctx, map } = coverMapper(c, f.width, f.height);
      const col = readColors(c);
      for (const h of f.hands) drawHand(ctx, map, h, { line: col.accent, joint: col.accent, width: 1.5, r: 1.5 });
      if (f.pose) drawPose(ctx, map, f.pose, { line: col.muted, joint: col.text, width: 1.5, r: 1.5 });
    },
    { active: show, passive: true },
  );

  if (!show) return null;
  return (
    <div className="fixed bottom-4 left-4 z-40 w-40 overflow-hidden rounded-sm border border-line-strong bg-bg md:w-48">
      <div className="relative aspect-[4/3]">
        <CameraStage canvas={canvas} />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-2 py-1.5">
        <span className="type-label flex items-center gap-1.5 text-[10px]">
          <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden />
          camera on · local
        </span>
        <button type="button" onClick={disable} className="type-label text-[10px] hover:text-text">
          off
        </button>
      </div>
    </div>
  );
}

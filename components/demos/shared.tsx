"use client";

import { useRef, useState, type ReactNode } from "react";
import { Poster } from "@/components/posters/Poster";
import { useVision, useVisionFrames } from "@/components/vision/VisionProvider";
import { useInView } from "@/lib/hooks/useInView";
import type { VisionFrame, VisionNeeds } from "@/lib/vision/types";

/**
 * Wiring every camera demo shares: it runs only while vision mode is on and the demo is on screen,
 * and it tracks whether the models it needs have loaded.
 */
export function useCameraDemo(needs: VisionNeeds, onFrame: (f: VisionFrame) => void) {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, "0px");
  const vision = useVision();
  const [modelReady, setModelReady] = useState(false);
  const running = vision.enabled && inView;
  useVisionFrames(
    needs,
    (f) => {
      const ok = (!needs.hands || f.ready.hands) && (!needs.pose || f.ready.pose) && (!needs.face || f.ready.face);
      if (ok !== modelReady) setModelReady(ok);
      if (ok) onFrame(f);
    },
    { active: running, feed: true },
  );
  const live = running && vision.status === "on";
  return { box, live, modelReady: live && modelReady, ...vision };
}

/** Frame for a camera demo: 4:3 on phones, 16:10 from md up. */
export function DemoBox({ boxRef, children }: { boxRef: React.RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={boxRef} className="relative aspect-[4/3] overflow-hidden rounded-sm border border-line bg-surface md:aspect-[16/10]">
      {children}
    </div>
  );
}

const STATUS: Record<string, string> = {
  starting: "Starting camera…",
  idle: "Starting camera…",
  denied: "Camera permission is blocked. Allow it in your browser's address bar, then try again.",
  error: "Couldn't start the camera or the model on this device.",
  unsupported: "This browser can't open a camera.",
};

/** What a camera demo shows before it's live: the project's poster and a single consent button. */
export function CameraGate({ slug, title, label, status, enable }: { slug: string; title: string; label: string; status: string; enable(): void }) {
  const busy = status === "starting" || status === "idle" || status === "on";
  const problem = status === "denied" || status === "error" || status === "unsupported";
  return (
    <>
      <Poster slug={slug} title={title} className="opacity-60" />
      <p className="type-label absolute top-4 left-4">{label}</p>
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div className="flex max-w-xs flex-col items-center gap-3 rounded-sm border border-line bg-bg/90 px-5 py-4 text-center">
          <button
            type="button"
            onClick={enable}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-line-strong bg-bg px-5 text-sm transition-colors duration-150 hover:border-text disabled:opacity-70"
          >
            <span className={`inline-block size-2 rounded-full ${busy ? "animate-pulse bg-accent" : "border border-current"}`} aria-hidden />
            {busy ? STATUS.starting : "Turn on camera"}
          </button>
          <p className={`text-xs ${problem ? "text-bad" : "text-muted"}`} role={problem ? "alert" : undefined}>
            {problem ? STATUS[status] : "Runs on your device. Nothing is uploaded."}
          </p>
        </div>
      </div>
    </>
  );
}

export function Loading({ what }: { what: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <p className="type-label flex items-center gap-2 rounded-sm bg-bg/80 px-3 py-2">
        <span className="inline-block size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
        Loading {what}…
      </p>
    </div>
  );
}

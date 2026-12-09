"use client";

import { useVision } from "@/components/vision/VisionProvider";

/** One consent switch for every camera demo on the page. */
export function CameraBanner() {
  const { status, enabled, enable, disable } = useVision();
  const blocked = status === "denied" || status === "error" || status === "unsupported";
  return (
    <div className="flex flex-col gap-4 rounded-sm border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${status === "on" ? "animate-pulse bg-accent" : enabled ? "bg-accent" : blocked ? "bg-bad" : "border border-muted"}`}
        />
        <div>
          <p className="text-sm">
            {status === "on" ? "Camera on." : enabled ? "Starting camera…" : blocked ? "Camera unavailable." : "Three demos use your camera."}{" "}
            <span className="text-muted">Runs entirely on your device. Nothing is uploaded.</span>
          </p>
          {status === "denied" && <p className="mt-1 text-xs text-bad">Permission was blocked. Allow the camera in your browser&apos;s address bar, then try again.</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={enabled ? disable : enable}
        aria-pressed={enabled}
        className={`inline-flex h-10 shrink-0 items-center justify-center rounded-sm px-4 text-sm transition-colors duration-150 ${
          enabled ? "border border-line-strong hover:border-text" : "bg-accent font-medium text-accent-ink hover:opacity-90"
        }`}
      >
        {enabled ? "Turn camera off" : blocked ? "Try again" : "Turn on camera"}
      </button>
    </div>
  );
}

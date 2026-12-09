"use client";

import { useVision } from "./VisionProvider";

const LABEL: Record<string, string> = {
  off: "Vision mode",
  starting: "Starting…",
  on: "Vision on",
  idle: "Vision on",
  denied: "Camera blocked",
  error: "Camera error",
  unsupported: "No camera",
};

/** Nav switch for vision mode. The dot pulses only while the camera is actually live. */
export function VisionToggle({ className = "" }: { className?: string }) {
  const { status, enabled, enable, disable } = useVision();
  const live = status === "on";
  const title =
    status === "denied"
      ? "Camera permission was blocked. Allow it in the address bar, then try again."
      : enabled
        ? live
          ? "Camera is on (nothing leaves your device). Click to turn off."
          : "Vision mode is on. The camera starts on pages that use it. Click to turn off."
        : "Use your webcam to interact with the site. Runs on your device; nothing is uploaded.";
  return (
    <button
      type="button"
      onClick={enabled ? disable : enable}
      aria-pressed={enabled}
      title={title}
      className={`inline-flex h-8 items-center gap-2 rounded-sm border px-2.5 font-mono text-xs tracking-wide uppercase transition-colors duration-150 ${
        enabled ? "border-accent/60 text-text" : "border-line text-muted hover:border-line-strong hover:text-text"
      } ${className}`}
    >
      <span
        aria-hidden
        className={`relative inline-block size-2 rounded-full ${
          enabled ? "bg-accent" : status === "denied" || status === "error" ? "bg-bad" : "border border-current"
        }`}
      >
        {live && <span className="absolute inset-0 animate-ping rounded-full bg-accent motion-reduce:hidden" />}
      </span>
      <span className="sr-only sm:not-sr-only">{LABEL[status]}</span>
    </button>
  );
}

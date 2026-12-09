"use client";

import { useVision } from "./VisionProvider";

/** Hero secondary action: switches vision mode on, so your hand moves the particles. */
export function VisionHeroButton() {
  const { enabled, status, enable, disable } = useVision();
  const blocked = status === "denied" || status === "error" || status === "unsupported";
  return (
    <button
      type="button"
      onClick={enabled ? disable : enable}
      aria-pressed={enabled}
      title="Uses your webcam to track your hand. Runs on your device; nothing is uploaded."
      className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-5 transition-colors duration-150 hover:border-line-strong"
    >
      <span aria-hidden className={`inline-block size-2 rounded-full ${enabled ? "bg-accent" : blocked ? "bg-bad" : "border border-current"}`} />
      {enabled ? (status === "on" ? "Vision on · turn off" : "Starting camera…") : blocked ? "Camera unavailable" : "Try vision mode"}
    </button>
  );
}

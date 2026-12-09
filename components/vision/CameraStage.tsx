"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { useVision } from "./VisionProvider";

/** The visitor's camera, mirrored and cropped to fill its box, with a canvas on top for landmarks. */
export function CameraStage({ canvas, children }: { canvas: RefObject<HTMLCanvasElement | null>; children?: ReactNode }) {
  const { stream } = useVision();
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.srcObject = stream;
    if (stream) v.play().catch(() => {});
  }, [stream]);
  return (
    <div className="absolute inset-0 bg-black">
      <video ref={video} muted playsInline aria-hidden className="absolute inset-0 size-full -scale-x-100 object-cover opacity-70" />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {children}
    </div>
  );
}

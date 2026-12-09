"use client";

import { useEffect, useRef } from "react";
import type { Walkthrough } from "@/lib/videos";

/** Muted walkthrough that plays while on screen. Nothing loads until it is near the viewport. */
export function VideoDemo({ video }: { video: Walkthrough }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <figure className="overflow-hidden rounded-sm border border-line bg-surface">
      <video
        ref={ref}
        className="block aspect-[8/5] w-full bg-surface"
        poster={`${video.base}-poster.webp`}
        preload="none"
        muted
        loop
        playsInline
        controls
        aria-label={video.alt}
      >
        <source src={`${video.base}.webm`} type="video/webm" />
        <source src={`${video.base}.mp4`} type="video/mp4" />
      </video>
      <figcaption className="type-label border-t border-line px-5 py-3">{video.caption}</figcaption>
    </figure>
  );
}

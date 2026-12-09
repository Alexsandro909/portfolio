"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/**
 * Light smooth scrolling for mouse/trackpad only. Touch keeps native scrolling, and
 * prefers-reduced-motion turns smoothing off entirely.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.14,
      anchors: true,
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      prevent: (node) => node.closest("[data-lenis-prevent]") !== null,
    });
    return () => lenis.destroy();
    // Re-create per route so Lenis measures the new page and starts at the top.
  }, [pathname]);

  return null;
}

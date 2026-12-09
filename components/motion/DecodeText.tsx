"use client";

import { useEffect, useRef, useState } from "react";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";
const LOWER = "abcdefghijklmnopqrstuvwxyz0123456789";
const pick = (set: string) => set[(Math.random() * set.length) | 0];

/**
 * Page titles resolve once on load, like a model's output settling.
 * The real text always holds the layout (and is what screen readers get); the scramble is a
 * temporary overlay, so nothing shifts. Before hydration the title is held back only when
 * <html class="motion"> is set, with a CSS failsafe that shows it after 1.2s regardless.
 */
export function DecodeText({ text, className = "", as: Tag = "h1" }: { text: string; className?: string; as?: "h1" | "h2" | "span" }) {
  const [overlay, setOverlay] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const raf = useRef(0);

  useEffect(() => {
    // Without `motion` the CSS never hides the title, so there is nothing to resolve.
    if (!document.documentElement.classList.contains("motion")) return;
    const duration = Math.min(800, 280 + text.length * 20);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const revealed = Math.floor(t * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        // Keep the letter case so the scramble has roughly the same shape as the title.
        out += i < revealed || !/[\p{L}\p{N}]/u.test(ch) ? ch : pick(ch === ch.toLowerCase() ? LOWER : UPPER);
      }
      if (t < 1) {
        setOverlay(out);
        raf.current = requestAnimationFrame(tick);
      } else {
        setOverlay(null);
        setDone(true);
      }
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [text]);

  return (
    <Tag className={`relative ${className}`} data-decode="" data-decoded={done ? "" : undefined}>
      <span className="decode-final">{text}</span>
      {overlay && (
        <span aria-hidden className="absolute inset-0">
          {overlay}
        </span>
      )}
    </Tag>
  );
}

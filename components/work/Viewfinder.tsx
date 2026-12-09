"use client";

import Link from "next/link";
import { ViewTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { Brackets } from "@/components/motion/Brackets";

export type ViewfinderItem = {
  slug: string;
  href: string;
  title: string;
  /** Detection tag text, e.g. "Computer vision · 2025". */
  label: string;
  /** Morph name shared with the case-study demo frame. */
  transition: string;
  poster: ReactNode;
  body: ReactNode;
};

/**
 * Desktop "Selected work": the copy scrolls past a pinned frame, and whichever project crosses the
 * middle of the screen is the one in frame. Pure CSS sticky + one IntersectionObserver; no scroll
 * listeners. Rendered only at lg+, mobile keeps the plain card grid.
 */
export function Viewfinder({ items }: { items: ViewfinderItem[] }) {
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      // A 0px-tall band across the middle of the viewport: exactly one step crosses it at a time.
      { rootMargin: "-50% 0px -50% 0px" },
    );
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = items[active];

  return (
    <div className="grid grid-cols-12 gap-10">
      <ol className="col-span-5">
        {items.map((item, i) => (
          <li
            key={item.slug}
            ref={(el) => {
              steps.current[i] = el;
            }}
            data-step={i}
            className={`flex min-h-[72svh] flex-col justify-center transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-30"}`}
          >
            <p className="type-label">
              {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
            </p>
            {item.body}
          </li>
        ))}
      </ol>

      <div className="col-span-7">
        <div className="sticky top-[max(5rem,calc(50svh-15rem))]">
          <Link
            href={current.href}
            aria-label={`Open ${current.title}`}
            className="group relative block aspect-[16/10] overflow-hidden rounded-sm border border-line bg-surface-2"
          >
            {items.map((item, i) => (
              <ViewTransition key={item.slug} name={item.transition} share="morph" default="none">
                <div
                  className="absolute inset-0 transition-opacity duration-500 ease-out"
                  style={{ opacity: i === active ? 1 : 0 }}
                  aria-hidden={i !== active}
                >
                  {item.poster}
                </div>
              </ViewTransition>
            ))}
            {/* Re-keyed per project so the tag types itself out again on every change. */}
            <Brackets key={current.slug} label={current.label} on />
          </Link>
          <div className="mt-4 flex gap-1.5" aria-hidden>
            {items.map((item, i) => (
              <span
                key={item.slug}
                className={`h-0.5 flex-1 transition-colors duration-500 ${i === active ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

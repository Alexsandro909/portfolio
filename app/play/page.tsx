import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Link from "next/link";
import { projects } from "@/lib/content";
import { DecodeText } from "@/components/motion/DecodeText";
import { CameraBanner } from "@/components/play/CameraBanner";
import { LiveDemo } from "@/components/demos/LiveDemo";
import { demoLabel, isLive } from "@/lib/demo-labels";

export const metadata: Metadata = pageMeta({
  title: "Play",
  description: "Try Alexsandro's models live in your browser — pose, hands, two sign language models and text. Nothing is uploaded.",
  path: "/play/",
});

const ORDER = ["permafit", "math-gesture", "handlingo", "sign-language-translator", "ai-news-detector"];

export default function PlayPage() {
  const demos = projects
    .filter((p) => isLive(p.demo.kind))
    .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  return (
    <section className="container-page pt-16 md:pt-24">
      <p className="type-label">Play</p>
      <DecodeText as="h1" className="type-h1 mt-4 max-w-3xl" text="Try my models. No install." />
      <p className="mt-4 max-w-xl text-muted">
        Five real models from my projects, running in your browser: a pose rep counter, finger-count math, two sign
        language models and an AI-text detector.
      </p>
      <div className="mt-10">
        <CameraBanner />
      </div>
      <ul className="mt-6 grid gap-x-6 gap-y-14 lg:grid-cols-2">
        {demos.map((p) => {
          const kind = p.demo.kind;
          if (!isLive(kind)) return null;
          return (
            <li key={p.slug} className={kind === "text" ? "lg:col-span-2" : ""}>
              <LiveDemo kind={kind} slug={p.slug} title={p.title} label={p.demo.note ?? demoLabel[kind]} />
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h2 className="type-h3">{p.title}</h2>
                <Link href={`/work/${p.slug}/`} className="shrink-0 text-sm text-muted hover:text-text">
                  Case study →
                </Link>
              </div>
              <p className="mt-1 text-muted">{p.tagline}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

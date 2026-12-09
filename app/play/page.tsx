import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/lib/content";
import { DecodeText } from "@/components/motion/DecodeText";

export const metadata: Metadata = {
  title: "Play",
  description: "Try Alexsandro's models live in your browser — pose, hands, sign language and text.",
};

const liveKinds = ["pose", "hands-math", "sign", "text"];

export default function PlayPage() {
  const demos = projects.filter((p) => liveKinds.includes(p.demo.kind));
  return (
    <section className="container-page pt-16 md:pt-24">
      <p className="type-label">Play</p>
      <DecodeText as="h1" className="type-h1 mt-4 max-w-3xl" text="Try my models. No install." />
      <p className="mt-4 max-w-xl text-muted">
        Everything runs on your device — nothing is uploaded. Camera demos ask once, and you can switch the camera off
        at any time.
      </p>
      <ul className="mt-12 grid gap-4 md:grid-cols-2">
        {demos.map((p) => (
          <li key={p.slug} className="flex flex-col rounded-sm border border-line bg-surface p-6">
            <div className="flex aspect-[16/10] items-center justify-center rounded-sm bg-surface-2">
              <span className="type-label">Demo loads here</span>
            </div>
            <div className="mt-5 flex items-baseline justify-between gap-4">
              <h2 className="type-h3">{p.title}</h2>
              <Link href={`/work/${p.slug}/`} className="text-sm text-muted hover:text-text">
                Case study →
              </Link>
            </div>
            <p className="mt-1 text-muted">{p.tagline}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

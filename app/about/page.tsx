import type { Metadata } from "next";
import { skillUsage } from "@/lib/content";
import { domains, type DomainId } from "@/lib/skills";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/meta";
import { Portrait } from "@/components/about/Portrait";
import { DecodeText } from "@/components/motion/DecodeText";

export const metadata: Metadata = pageMeta({
  title: "About",
  description: "Alexsandro — Computer Science at BINUS University, building AI that runs live.",
  path: "/about/",
});

const timeline = [
  { when: "Sep 2024", what: "Started Computer Science Global Class, BINUS University @Alam Sutra" },
  { when: "May 2025", what: "RecyCraft — GDG Hackathon 2025, my first project (frontend)" },
  { when: "Oct 2025", what: "🏆 2nd place, Study2Challenge 2025 (national) — PermaFit" },
  { when: "2026", what: "Research paper on single-view 3D reconstruction submitted" },
  { when: "2026", what: "Ramu — an offline voice assistant" },
  { when: "Now", what: "Street change detection with classical computer vision" },
];

export default function AboutPage() {
  const usage = skillUsage();
  return (
    <section className="container-page pt-16 md:pt-24">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="type-label">About</p>
          <DecodeText as="h1" className="type-h1 mt-4" text={site.name} />
          <p className="mt-2 text-muted">{site.subline}</p>
          <div className="mt-8 max-w-xl space-y-4 text-lg leading-8">
            <p>CS student at BINUS University (Global Class, GPA 3.85).</p>
            <p className="text-muted">
              I like the part where a model leaves the notebook and meets a real camera, microphone or user. On team
              projects I usually own the AI — training it, then making it work live.
            </p>
          </div>
          <a
            href="/alexsandro-cv.pdf"
            className="mt-8 inline-flex h-11 items-center rounded-sm bg-accent px-5 font-medium text-accent-ink transition-opacity duration-150 hover:opacity-90"
          >
            Download CV ↓
          </a>
        </div>
        <div className="md:col-span-5">
          <Portrait />
        </div>
      </div>

      <div data-reveal className="mt-32">
        <h2 className="type-label">Timeline</h2>
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {timeline.map((t) => (
            <li key={t.what} className="grid gap-1 py-4 md:grid-cols-12">
              <span className="font-mono text-sm text-muted md:col-span-2">{t.when}</span>
              <span className="md:col-span-10">{t.what}</span>
            </li>
          ))}
        </ol>
      </div>

      <div data-reveal className="mt-32">
        <h2 className="type-label">Skills — with proof</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-4">
          {(Object.keys(domains) as DomainId[]).map((d) => (
            <div key={d}>
              <h3 className="type-h3">{domains[d]}</h3>
              <ul className="mt-3 space-y-1 text-muted">
                {usage
                  .filter((s) => s.domain === d)
                  .map((s) => (
                    <li key={s.id} className="flex justify-between gap-4">
                      <span>{s.label}</span>
                      <span className="font-mono text-sm text-dim">×{s.projects.length}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { getProject, neighbours, projects, teamLabel } from "@/lib/content";
import { Chip, StatusChips } from "@/components/ui/Chip";
import { Poster } from "@/components/posters/Poster";
import { DecodeText } from "@/components/motion/DecodeText";
import { posterTransition } from "@/components/work/ProjectCard";
import { LiveDemo } from "@/components/demos/LiveDemo";
import { demoLabel, isLive } from "@/lib/demo-labels";
import { PipelineDemo } from "@/components/demos/PipelineDemo";
import { DetectionsDemo } from "@/components/demos/DetectionsDemo";
import { FlowDemo } from "@/components/demos/FlowDemo";
import { FLOWS } from "@/lib/flows";
import { pageMeta } from "@/lib/meta";
import { VideoDemo } from "@/components/demos/VideoDemo";
import { VIDEOS } from "@/lib/videos";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  return pageMeta({ title: p.title, description: p.tagline, path: `/work/${p.slug}/` });
}


export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const { prev, next } = neighbours(slug);

  const glance = [
    { k: "Role", v: p.role },
    { k: "Team", v: teamLabel(p) },
    { k: "When", v: p.period },
    { k: "Stack", v: p.stack.slice(0, 4).join(", ") },
    { k: "Status", v: p.status.length ? p.status.join(", ") : "shipped" },
  ];

  return (
    <article className="container-page pt-12 md:pt-20">
      <nav aria-label="Breadcrumb" className="type-label">
        <Link href="/work/" className="hover:text-text">
          work
        </Link>{" "}
        / {p.slug}
      </nav>

      <header className="mt-6">
        <DecodeText as="h1" className="type-h1 max-w-4xl" text={p.title} />
        <p className="mt-4 max-w-2xl text-xl leading-8 text-muted">{p.tagline}</p>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {p.award && <Chip tone="accent">🏆 {p.award}</Chip>}
          <StatusChips status={p.status.filter((s) => s !== "award")} />
          {p.links.live && (
            <a href={p.links.live} target="_blank" rel="noreferrer" className="ml-2 text-sm underline-offset-4 hover:underline">
              Live site ↗
            </a>
          )}
          {p.links.repo && (
            <a href={p.links.repo} target="_blank" rel="noreferrer" className="ml-2 text-sm underline-offset-4 hover:underline">
              GitHub ↗
            </a>
          )}
          {p.links.extraRepo && (
            <a href={p.links.extraRepo.url} target="_blank" rel="noreferrer" className="ml-2 text-sm underline-offset-4 hover:underline">
              {p.links.extraRepo.label} ↗
            </a>
          )}
          {p.links.private && <span className="ml-2 text-sm text-muted">🔒 Private codebase</span>}
        </div>
      </header>

      {p.demo.kind !== "none" && (
        <section aria-label="Demo" className="mt-12">
          <ViewTransition name={posterTransition(p.slug)} share="morph" default="none">
            {isLive(p.demo.kind) ? (
              <div>
                <LiveDemo kind={p.demo.kind} slug={p.slug} title={p.title} label={p.demo.note ?? demoLabel[p.demo.kind]} />
              </div>
            ) : p.demo.kind === "pipeline" ? (
              <div>
                <PipelineDemo />
              </div>
            ) : p.demo.kind === "detections" ? (
              <div>
                <DetectionsDemo />
              </div>
            ) : p.demo.kind === "video" && VIDEOS[p.slug] ? (
              <div className="space-y-6">
                <VideoDemo video={VIDEOS[p.slug]} />
                {FLOWS[p.slug] && <FlowDemo flow={FLOWS[p.slug]} />}
              </div>
            ) : p.demo.kind === "flow" && FLOWS[p.slug] ? (
              <div>
                <FlowDemo flow={FLOWS[p.slug]} />
              </div>
            ) : (
              <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-line bg-surface">
                <Poster slug={p.slug} title={p.title} />
                <p className="type-label absolute top-4 left-4">{p.demo.note ?? demoLabel[p.demo.kind]}</p>
              </div>
            )}
          </ViewTransition>
        </section>
      )}

      <dl data-reveal className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-5">
        {glance.map((g) => (
          <div key={g.k} className="bg-bg p-4">
            <dt className="type-label">{g.k}</dt>
            <dd className="mt-2 text-sm">{g.v}</dd>
          </div>
        ))}
      </dl>

      <div data-reveal className="mt-16 grid gap-16 md:grid-cols-12">
        {p.built.length > 0 && (
          <section className="md:col-span-6">
            <h2 className="type-label">What I built</h2>
            <ul className="mt-4 space-y-3">
              {p.built.map((b) => (
                <li key={b} className="flex gap-3">
                  <span className="mt-[11px] inline-block size-1 shrink-0 bg-accent" aria-hidden />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="md:col-span-6">
          <h2 className="type-label">How it works</h2>
          <p className="mt-4 text-muted">{p.how}</p>
        </section>
      </div>

      {p.metrics.length > 0 && (
        <section data-reveal className="mt-16">
          <h2 className="type-label">Result</h2>
          <dl className="mt-4 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3">
            {p.metrics.map((m) => (
              <div key={m.label} className="flex flex-col-reverse bg-bg p-6">
                <dt className="type-label mt-3">{m.label}</dt>
                <dd className="type-metric">{m.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {p.underTheHood && p.underTheHood.length > 0 && (
        <details className="group mt-16 border-y border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between py-5">
            <span className="type-label">Under the hood</span>
            <span className="font-mono text-muted transition-transform duration-300 group-open:rotate-45">+</span>
          </summary>
          <ul className="space-y-3 pb-6 text-muted">
            {p.underTheHood.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </details>
      )}

      {p.team.credits && p.team.credits.length > 0 && (
        <p className="mt-10 text-sm text-muted">
          Built with{" "}
          {p.team.credits.map((c, i) => (
            <span key={c.name}>
              {i > 0 && (i === p.team.credits!.length - 1 ? " and " : ", ")}
              {c.url ? (
                <a href={c.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-text">
                  {c.name}
                </a>
              ) : (
                c.name
              )}
            </span>
          ))}
          .
        </p>
      )}

      <nav aria-label="More projects" className="mt-24 grid grid-cols-2 border-t border-line">
        {prev && (
          <Link href={`/work/${prev.slug}/`} className="py-6 pr-4 hover:text-accent-text">
            <span className="type-label">← Previous</span>
            <span className="mt-2 block type-h3">{prev.title}</span>
          </Link>
        )}
        {next && (
          <Link href={`/work/${next.slug}/`} className="border-l border-line py-6 pl-4 text-right hover:text-accent-text">
            <span className="type-label">Next →</span>
            <span className="mt-2 block type-h3">{next.title}</span>
          </Link>
        )}
      </nav>
    </article>
  );
}

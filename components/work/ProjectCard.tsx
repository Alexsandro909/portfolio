import Link from "next/link";
import { isLive } from "@/lib/demo-labels";
import { ViewTransition } from "react";
import type { Project } from "@/lib/project-schema";
import { domains } from "@/lib/skills";
import { teamLabel } from "@/lib/content";
import { Chip, StatusChips } from "@/components/ui/Chip";
import { Poster } from "@/components/posters/Poster";
import { Brackets } from "@/components/motion/Brackets";

/** What the detection tag reads when a card is "in frame". */
export const frameLabel = (p: Project) => `${p.domains.map((d) => domains[d]).join(" · ")} · ${p.year}`;

/** Card poster and case-study demo frame share this name, so navigation morphs one into the other. */
export const posterTransition = (slug: string) => `poster-${slug}`;

const hasLiveDemo = (p: Project) => isLive(p.demo.kind);

export function ProjectCard({ project, size = "md" }: { project: Project; size?: "md" | "lg" }) {
  return (
    <Link
      href={`/work/${project.slug}/`}
      className="group relative flex h-full flex-col rounded-sm border border-line bg-surface p-5 transition-colors duration-300 hover:border-line-strong md:p-6"
    >
      <ViewTransition name={posterTransition(project.slug)} share="morph" default="none">
        <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-sm bg-surface-2">
          <Poster slug={project.slug} title={project.title} />
          <span className="poster-label type-label absolute top-3 left-3">{project.domains.map((d) => domains[d]).join(" · ")}</span>
          <Brackets label={frameLabel(project)} />
        </div>
      </ViewTransition>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={size === "lg" ? "type-h2" : "type-h3"}>{project.title}</h3>
        <span className="type-label shrink-0">{project.year}</span>
      </div>
      <p className="mt-2 text-muted">{project.tagline}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <StatusChips status={project.status} />
        <Chip>{teamLabel(project)}</Chip>
        {hasLiveDemo(project) && <Chip tone="accent">▶ Live demo</Chip>}
      </div>
    </Link>
  );
}

/** In-progress work: dashed frame, horizontal layout on wide screens. */
export function LabCard({ project }: { project: Project }) {
  return (
    <Link
      href={`/work/${project.slug}/`}
      className="group flex h-full flex-col gap-5 rounded-sm border border-dashed border-line-strong p-5 transition-colors duration-300 hover:border-text/40 md:p-6 lg:flex-row lg:items-stretch"
    >
      <ViewTransition name={posterTransition(project.slug)} share="morph" default="none">
        <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-surface-2 lg:aspect-auto lg:w-1/2">
          <Poster slug={project.slug} title={project.title} />
          <Brackets label={frameLabel(project)} />
        </div>
      </ViewTransition>
      <div className="flex flex-1 flex-col">
        <p className="type-label flex items-center gap-2">
          <span className="inline-block size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
          Lab · in progress
        </p>
        <h3 className="type-h3 mt-3">{project.title}</h3>
        <p className="mt-2 text-muted">{project.tagline}</p>
        <p className="mt-4 text-sm text-muted">{project.how}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <StatusChips status={project.status.filter((s) => s !== "in-progress")} />
          <Chip>{teamLabel(project)}</Chip>
        </div>
      </div>
    </Link>
  );
}

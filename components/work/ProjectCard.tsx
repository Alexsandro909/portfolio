import Link from "next/link";
import type { Project } from "@/lib/project-schema";
import { domains } from "@/lib/skills";
import { teamLabel } from "@/lib/content";
import { Chip, StatusChips } from "@/components/ui/Chip";

const hasLiveDemo = (p: Project) => ["pose", "hands-math", "sign", "text"].includes(p.demo.kind);

export function ProjectCard({ project, size = "md" }: { project: Project; size?: "md" | "lg" }) {
  return (
    <Link
      href={`/work/${project.slug}/`}
      className="group relative flex h-full flex-col rounded-sm border border-line bg-surface p-5 transition-colors duration-300 hover:border-line-strong md:p-6"
    >
      {/* Media slot — poster/video arrives with media capture (M6). */}
      <div
        className={`relative mb-5 overflow-hidden rounded-sm bg-surface-2 ${size === "lg" ? "aspect-[16/10]" : "aspect-[16/9]"}`}
        aria-hidden
      >
        <span className="type-label absolute bottom-3 left-3">{project.domains.map((d) => domains[d]).join(" · ")}</span>
      </div>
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

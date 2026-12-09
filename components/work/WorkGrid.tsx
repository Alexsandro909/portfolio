"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { Project } from "@/lib/project-schema";
import { domains, type DomainId } from "@/lib/skills";
import { ProjectCard } from "./ProjectCard";

type Filter = DomainId | "all";

function Grid({ projects, filter }: { projects: Project[]; filter: Filter }) {
  const shown = projects.filter((p) => filter === "all" || p.domains.includes(filter));
  const main = shown.filter((p) => p.tier !== "lab");
  const lab = shown.filter((p) => p.tier === "lab");

  return (
    <>
      <ul className="mt-8 grid grid-flow-dense gap-4 md:grid-cols-2 lg:grid-cols-3">
        {main.map((p) => (
          <li key={p.slug} className={p.tier === "flagship" ? "md:col-span-2" : ""}>
            <ProjectCard project={p} size={p.tier === "flagship" ? "lg" : "md"} />
          </li>
        ))}
      </ul>
      {lab.length > 0 && (
        <div className="mt-16">
          <h2 className="type-label">Lab — in progress</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {lab.map((p) => (
              <li key={p.slug} className="flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:gap-6">
                <span className="font-medium">{p.title}</span>
                <span className="text-muted">{p.tagline}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {shown.length === 0 && <p className="mt-8 text-muted">Nothing here yet.</p>}
    </>
  );
}

function Chips({ filter, onChange }: { filter: Filter; onChange: (f: Filter) => void }) {
  const options: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    ...(Object.keys(domains) as DomainId[]).map((id) => ({ id, label: domains[id] })),
  ];
  return (
    <div role="group" aria-label="Filter by domain" className="mt-10 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={filter === o.id}
          onClick={() => onChange(o.id)}
          className={`h-9 rounded-sm border px-3 text-sm transition-colors duration-150 ${
            filter === o.id ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:text-text"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function WorkGrid({ projects }: { projects: Project[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("d");
  const filter: Filter = raw && raw in domains ? (raw as DomainId) : "all";

  function onChange(f: Filter) {
    router.replace(f === "all" ? "/work/" : `/work/?d=${f}`, { scroll: false });
  }

  return (
    <>
      <Chips filter={filter} onChange={onChange} />
      <Grid projects={projects} filter={filter} />
    </>
  );
}

export function WorkGridFallback({ projects }: { projects: Project[] }) {
  return (
    <>
      <Chips filter="all" onChange={() => {}} />
      <Grid projects={projects} filter="all" />
    </>
  );
}

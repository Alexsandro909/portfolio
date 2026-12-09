"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { Project } from "@/lib/project-schema";
import { domains, type DomainId } from "@/lib/skills";
import { LabCard, ProjectCard } from "./ProjectCard";

type Filter = DomainId | "all";

/** Lay out flagships (3 of 6 cols) and featured (2 of 6) in order; return the free columns left on the last row. */
function freeColumns(items: Project[]) {
  let col = 0;
  for (const p of items) {
    const span = p.tier === "flagship" ? 3 : 2;
    if (col + span > 6) col = 0;
    col = (col + span) % 6;
  }
  return col === 0 ? 6 : 6 - col;
}

function Grid({ projects, filter }: { projects: Project[]; filter: Filter }) {
  const shown = projects.filter((p) => filter === "all" || p.domains.includes(filter));
  const main = shown.filter((p) => p.tier !== "lab");
  const lab = shown.filter((p) => p.tier === "lab");
  const free = freeColumns(main);
  // Lab work fills the last row when there's room for a wide card; otherwise it starts a new full row.
  const labSpan = free >= 4 ? free : 6;
  const span: Record<number, string> = { 4: "lg:col-span-4", 6: "lg:col-span-6" };

  return (
    <>
      <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {main.map((p) => (
          <li key={p.slug} className={p.tier === "flagship" ? "lg:col-span-3" : "lg:col-span-2"}>
            <ProjectCard project={p} size={p.tier === "flagship" ? "lg" : "md"} />
          </li>
        ))}
        {lab.map((p) => (
          <li key={p.slug} className={`md:col-span-2 ${span[labSpan] ?? "lg:col-span-6"}`}>
            <LabCard project={p} />
          </li>
        ))}
      </ul>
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

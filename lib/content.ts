import { z } from "zod";
import { projectData } from "@/content/projects";
import { projectSchema, type Project } from "./project-schema";
import { skills, type SkillId } from "./skills";

function load(): Project[] {
  const parsed = z.array(projectSchema).safeParse(projectData);
  if (!parsed.success) {
    throw new Error(`Invalid project content:\n${z.prettifyError(parsed.error)}`);
  }
  const slugs = new Set<string>();
  for (const p of parsed.data) {
    if (slugs.has(p.slug)) throw new Error(`Duplicate project slug: ${p.slug}`);
    slugs.add(p.slug);
  }
  return parsed.data.toSorted((a, b) => a.order - b.order);
}

export const projects = load();

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const byTier = (tier: Project["tier"]) => projects.filter((p) => p.tier === tier);

export function neighbours(slug: string) {
  const list = projects.filter((p) => p.tier !== "lab");
  const i = list.findIndex((p) => p.slug === slug);
  return {
    prev: i > 0 ? list[i - 1] : list.at(-1),
    next: i < list.length - 1 ? list[i + 1] : list[0],
  };
}

/** Skill → projects that use it. Computed, so it can never drift from project data. */
export function skillUsage() {
  return (Object.keys(skills) as SkillId[])
    .map((id) => ({ id, ...skills[id], projects: projects.filter((p) => p.skills.includes(id)).map((p) => p.slug) }))
    .filter((s) => s.projects.length > 0);
}

export function teamLabel(p: Project) {
  return p.team.size === 1 ? "Solo" : `Team of ${p.team.size}`;
}

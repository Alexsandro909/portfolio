import { getProject, projects, teamLabel } from "@/lib/content";
import { ogImage, ogSize } from "@/lib/og";
import { domains } from "@/lib/skills";
import { site } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const size = ogSize;
export const contentType = "image/png";
export const alt = `A project by ${site.name}`;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug)!;
  const chips = [p.award ?? null, ...p.domains.map((d) => domains[d]), teamLabel(p), String(p.year)].filter(Boolean) as string[];
  return ogImage({ eyebrow: `${site.name} · Work`, title: p.title, sub: p.tagline, chips: chips.slice(0, 4) });
}

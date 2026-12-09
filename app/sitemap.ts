import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${site.url}${path}`;
  return [
    { url: url("/"), priority: 1 },
    { url: url("/work/"), priority: 0.9 },
    { url: url("/play/"), priority: 0.8 },
    { url: url("/about/"), priority: 0.7 },
    ...projects.map((p) => ({ url: url(`/work/${p.slug}/`), priority: p.tier === "flagship" ? 0.8 : 0.6 })),
  ];
}

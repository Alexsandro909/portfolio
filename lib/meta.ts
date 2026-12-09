import type { Metadata } from "next";
import { site } from "@/lib/site";

/**
 * Per-page metadata. A child's `openGraph` replaces the layout's wholesale, so each page sets its own
 * title, description and URL here. The share image comes from the nearest `opengraph-image` file.
 */
export function pageMeta({ title, description, path }: { title?: string; description: string; path: string }): Metadata {
  const full = title ? `${title} — ${site.name}` : `${site.name} — ${site.title}`;
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, locale: "en_US", url: path, title: full, description },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

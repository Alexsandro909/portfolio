import { ogImage, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const dynamic = "force-static";
export const alt = `${site.name} — ${site.title}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: `${site.name} · ${site.title}`,
    title: site.heroLine,
    sub: "Computer vision, 3D and voice systems that run live — from research benchmarks to shipped products.",
    chips: [site.status, "Vision", "3D", "Voice"],
  });
}

import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import { Suspense } from "react";
import { projects } from "@/lib/content";
import { WorkGrid, WorkGridFallback } from "@/components/work/WorkGrid";
import { DecodeText } from "@/components/motion/DecodeText";

export const metadata: Metadata = pageMeta({
  title: "Work",
  description: "Computer vision, 3D, voice and full-stack projects by Alexsandro.",
  path: "/work/",
});

export default function WorkPage() {
  return (
    <section className="container-page pt-16 md:pt-24">
      <p className="type-label">Work · {projects.length} projects</p>
      <DecodeText as="h1" className="type-h1 mt-4 max-w-3xl" text="Things I built that run live." />
      <h2 className="sr-only">All projects</h2>
      <Suspense fallback={<WorkGridFallback projects={projects} />}>
        <WorkGrid projects={projects} />
      </Suspense>
    </section>
  );
}

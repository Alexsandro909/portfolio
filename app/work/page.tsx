import type { Metadata } from "next";
import { Suspense } from "react";
import { projects } from "@/lib/content";
import { WorkGrid, WorkGridFallback } from "@/components/work/WorkGrid";

export const metadata: Metadata = {
  title: "Work",
  description: "Computer vision, 3D, voice and full-stack projects by Alexsandro.",
};

export default function WorkPage() {
  return (
    <section className="container-page pt-16 md:pt-24">
      <p className="type-label">Work · {projects.length} projects</p>
      <h1 className="type-h1 mt-4 max-w-3xl">Things I built that run live.</h1>
      <Suspense fallback={<WorkGridFallback projects={projects} />}>
        <WorkGrid projects={projects} />
      </Suspense>
    </section>
  );
}

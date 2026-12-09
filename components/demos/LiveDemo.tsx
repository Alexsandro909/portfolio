"use client";

import { MathDemo } from "./MathDemo";
import { PoseDemo } from "./PoseDemo";
import { SignDemo } from "./SignDemo";
import { SltDemo } from "./SltDemo";
import { TextDemo } from "./TextDemo";

import type { LiveKind } from "@/lib/demo-labels";

/** One live demo by kind. Used on /play and on the matching case study. */
export function LiveDemo({ kind, slug, title, label }: { kind: LiveKind; slug: string; title: string; label: string }) {
  switch (kind) {
    case "pose":
      return <PoseDemo slug={slug} title={title} label={label} />;
    case "hands-math":
      return <MathDemo slug={slug} title={title} label={label} />;
    case "sign":
      return <SignDemo slug={slug} title={title} label={label} />;
    case "sentence":
      return <SltDemo slug={slug} title={title} label={label} />;
    case "text":
      return <TextDemo />;
  }
}

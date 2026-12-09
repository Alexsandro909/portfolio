import type { Project } from "@/lib/project-schema";

export function Chip({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "accent" }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-sm border px-2 font-mono text-[11px] uppercase tracking-[0.08em] ${
        tone === "accent" ? "border-accent/40 text-accent-text" : "border-line text-muted"
      }`}
    >
      {children}
    </span>
  );
}

const statusLabel: Record<Project["status"][number], string> = {
  award: "Award",
  live: "Live",
  research: "Research",
  private: "Private",
  "in-progress": "In progress",
  experimental: "Experimental",
  offline: "Offline",
};

export function StatusChips({ status }: { status: Project["status"] }) {
  return (
    <>
      {status.map((s) => (
        <Chip key={s} tone={s === "award" || s === "live" ? "accent" : "default"}>
          {s === "live" ? "● " : ""}
          {statusLabel[s]}
        </Chip>
      ))}
    </>
  );
}

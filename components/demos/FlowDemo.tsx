import type { Flow } from "@/lib/flows";

/** A numbered step diagram. Horizontal from md up, a vertical list on phones. */
export function FlowDemo({ flow }: { flow: Flow }) {
  const n = flow.steps.length;
  return (
    <div className="overflow-hidden rounded-sm border border-line bg-surface">
      <p className="type-label border-b border-line px-5 py-3">{flow.label}</p>
      <ol className="grid gap-px bg-line" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))" }}>
        {flow.steps.map((s, i) => (
          <li key={s.title} className="relative flex flex-col bg-bg p-5 last:[grid-column-end:-1]">
            <p className="type-label flex items-center gap-2">
              <span className="text-accent-text">{String(i + 1).padStart(2, "0")}</span>
              {i < n - 1 && <span className="h-px flex-1 bg-line-strong" aria-hidden />}
            </p>
            <p className="type-h3 mt-3">{s.title}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{s.detail}</p>
            {s.tags && (
              <p className="mt-auto flex flex-wrap gap-1 pt-4">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-sm bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {t}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ol>
      {flow.note && <p className="border-t border-line px-5 py-3 text-xs leading-5 text-muted">{flow.note}</p>}
    </div>
  );
}

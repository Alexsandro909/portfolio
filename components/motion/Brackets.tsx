/**
 * Detection brackets: corner marks snap in and a label "types" out when the parent `.group`
 * is hovered or keyboard-focused. CSS only (globals.css → .brackets).
 */
export function Brackets({ label, on = false }: { label: string; on?: boolean }) {
  return (
    <span className="brackets" data-on={on ? "" : undefined} aria-hidden>
      <i className="tl" />
      <i className="tr" />
      <i className="bl" />
      <i className="br" />
      <span className="tag" style={{ "--chars": label.length } as React.CSSProperties}>
        <span>{label}</span>
      </span>
    </span>
  );
}

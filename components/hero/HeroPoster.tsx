import { buildTargets } from "./targets";

const N = 1400;

/**
 * Static first frame of the hero: the first 1400 particles of the hand, the exact subset the WebGL field
 * starts from. It's what reduced-motion, no-WebGL2 and no-JS visitors see, and what everyone sees until
 * the field has loaded. Points are zero-length round-capped path segments: two elements instead of 1400
 * circles, which keeps the HTML (and the RSC payload that repeats it) small.
 */
export function HeroPoster() {
  const { hand } = buildTargets(N);
  let base = "";
  let accent = "";
  const f = (v: number) => (Math.round(v * 1000) / 1000).toString().replace(/^(-?)0\./, "$1.");
  for (let i = 0; i < N; i++) {
    const seg = `M${f(hand[i * 4])} ${f(-hand[i * 4 + 1])}h0`;
    if (hand[i * 4 + 3] > 0.5) accent += seg;
    else base += seg;
  }
  return (
    <svg viewBox="-1 -1 2 2" className="absolute inset-0 size-full" aria-hidden fill="none" strokeLinecap="round">
      <path d={base} stroke="var(--text-muted)" strokeOpacity={0.7} strokeWidth={0.012} />
      <path d={accent} stroke="var(--accent-text)" strokeWidth={0.02} />
    </svg>
  );
}

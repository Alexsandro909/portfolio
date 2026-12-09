import data from "@/lib/data/posters.json";

/**
 * Project posters: what each project's model actually sees.
 * Skeleton posters use real MediaPipe output extracted offline (scripts/posters.py) — coordinates only.
 * Others are schematic drawings of the real pipeline/output format. Pure SVG, theme-aware, no JS.
 */

type Pt = [number, number] | null;
const VB_W = 160;
const VB_H = 100;

const SAFE = { x: 0, y: 10, w: VB_W, h: VB_H - 22 }; // clear of the top label and bottom caption

function fit(groups: Pt[][], pad = 10, box = SAFE) {
  const all = groups.flat().filter(Boolean) as [number, number][];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min((box.w - pad * 2) / (x1 - x0), (box.h - pad * 2) / (y1 - y0));
  const ox = box.x + (box.w - (x1 - x0) * s) / 2 - x0 * s;
  const oy = box.y + (box.h - (y1 - y0) * s) / 2 - y0 * s;
  return (p: Pt) => (p ? ([p[0] * s + ox, p[1] * s + oy] as [number, number]) : null);
}

function Skeleton({
  points,
  edges,
  map,
  dot = 0.9,
  line = "var(--graphic-dim)",
  skip = [],
}: {
  points: Pt[];
  edges: number[][];
  map: (p: Pt) => [number, number] | null;
  dot?: number;
  line?: string;
  skip?: number[];
}) {
  const P = points.map(map);
  return (
    <g>
      {edges.map(([a, b], i) => {
        const pa = P[a];
        const pb = P[b];
        if (!pa || !pb || skip.includes(a) || skip.includes(b)) return null;
        return <line key={i} x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} stroke={line} strokeWidth={0.5} />;
      })}
      {P.map((p, i) => (p && !skip.includes(i) ? <circle key={i} cx={p[0]} cy={p[1]} r={dot} fill="var(--accent)" /> : null))}
    </g>
  );
}

const FACE = Array.from({ length: 11 }, (_, i) => i); // pose 0–10 are face points; too busy at card size
const LEGS = [25, 26, 27, 28, 29, 30, 31, 32];


function Permafit() {
  const d = data.permafit;
  const map = fit([d.pose as Pt[]], 6);
  const j = map(d.pose[d.joint] as Pt)!;
  const a = map(d.pose[d.joint - 2] as Pt)!; // hip
  const c = map(d.pose[d.joint + 2] as Pt)!; // ankle
  const ang = (p: [number, number]) => Math.atan2(p[1] - j[1], p[0] - j[0]);
  const r = 7;
  const t1 = ang(a);
  const t2 = ang(c);
  let delta = t2 - t1;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI; // always draw the inner (measured) angle
  const arc = `M ${j[0] + r * Math.cos(t1)} ${j[1] + r * Math.sin(t1)} A ${r} ${r} 0 0 ${delta > 0 ? 1 : 0} ${j[0] + r * Math.cos(t2)} ${j[1] + r * Math.sin(t2)}`;
  return (
    <>
      <Skeleton points={d.pose as Pt[]} edges={data.edges.pose} map={map} skip={FACE} />
      <path d={arc} fill="none" stroke="var(--accent)" strokeWidth={0.6} />
      <text x={j[0] + 9} y={j[1] + 1} fontFamily="var(--font-mono)" fontSize={4} fill="var(--accent-text)">
        {d.angle}°
      </text>
    </>
  );
}

function SignTranslator() {
  const d = data["sign-language-translator"];
  const shoulders = (d.pose as Pt[]).filter((_, i) => i >= 11 && i <= 16);
  const map = fit([shoulders, ...(d.hands as Pt[][])], 12);
  return (
    <>
      <Skeleton points={d.pose as Pt[]} edges={data.edges.pose} map={map} skip={[...LEGS, ...FACE]} dot={0.7} />
      {(d.hands as Pt[][]).map((h, i) => (
        <Skeleton key={i} points={h} edges={data.edges.hand} map={map} dot={0.6} line="var(--text-muted)" />
      ))}
    </>
  );
}

function Handlingo() {
  const d = data.handlingo;
  const map = fit(d.hands as Pt[][], 6); // the signing hand only — that is what the GRU reads
  return (
    <>
      {(d.hands as Pt[][]).map((h, i) => (
        <Skeleton key={i} points={h} edges={data.edges.hand} map={map} dot={0.7} line="var(--text-muted)" />
      ))}
    </>
  );
}

function MathGesture() {
  const d = data["math-gesture"];
  const map = fit(d.hands as Pt[][], 8, { ...SAFE, w: 96 });
  return (
    <>
      {(d.hands as Pt[][]).map((h, i) => (
        <Skeleton key={i} points={h} edges={data.edges.hand} map={map} dot={1.1} line="var(--text-muted)" />
      ))}
      <text x={104} y={56} fontFamily="var(--font-mono)" fontSize={14} fill="var(--text)">
        = {d.count}
      </text>
    </>
  );
}

function Fitfocus() {
  const d = data.fitfocus;
  const map = fit([d.pose as Pt[]], 8, { ...SAFE, w: 92 });
  const R = 20;
  const C = 2 * Math.PI * R;
  return (
    <>
      <Skeleton points={d.pose as Pt[]} edges={data.edges.pose} map={map} skip={FACE} />
      <circle cx={124} cy={48} r={R} fill="none" stroke="var(--line-strong)" strokeWidth={1.2} />
      <circle
        cx={124}
        cy={48}
        r={R}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.2}
        strokeDasharray={`${C * 0.72} ${C}`}
        transform="rotate(-90 124 48)"
      />
      <text x={124} y={50} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={6} fill="var(--text)">
        30:00
      </text>
    </>
  );
}

function Ramu() {
  const env = data.ramu.envelope;
  const w = 120 / env.length;
  const stages = ["wake", "vad", "whisper", "llm", "tts"];
  return (
    <>
      {env.map((v, i) => {
        const h = Math.max(0.6, v * 22);
        return <rect key={i} x={20 + i * w} y={40 - h} width={w * 0.55} height={h * 2} fill={i < env.length * 0.62 ? "var(--accent)" : "var(--graphic-dim)"} />;
      })}
      {stages.map((s, i) => (
        <g key={s}>
          <text x={20 + i * 30} y={78} fontFamily="var(--font-mono)" fontSize={3.4} fill={i === 2 ? "var(--accent-text)" : "var(--text-muted)"}>
            {s}
          </text>
          {i < stages.length - 1 && (
            <text x={20 + i * 30 + 20} y={78} fontFamily="var(--font-mono)" fontSize={3.4} fill="var(--graphic-dim)">
              →
            </text>
          )}
        </g>
      ))}
    </>
  );
}

function Bottle() {
  // Lathe profile of a bottle (radius by height), drawn as a wireframe; 32 camera views orbit it.
  const profile: [number, number][] = [
    [0, 9], [3, 10], [14, 10], [20, 9.6], [24, 8], [28, 5.2], [31, 3.4], [36, 3.2], [37, 3.8], [38.5, 3.8],
  ];
  const cx = 80;
  const base = 82;
  const k = 1.35; // vertical scale
  const tilt = 0.28; // ellipse ratio (camera elevation)
  const rings = profile.map(([h, r]) => ({ y: base - h * k, r: r * 1.6 }));
  const meridians = [-1, -0.6, -0.2, 0.2, 0.6, 1];
  const orbitR = 46;
  const orbitY = 50;
  return (
    <>
      <ellipse cx={cx} cy={orbitY} rx={orbitR} ry={orbitR * tilt} fill="none" stroke="var(--line-strong)" strokeWidth={0.4} />
      {Array.from({ length: 32 }, (_, i) => {
        const t = (i / 32) * Math.PI * 2;
        return <circle key={i} cx={cx + orbitR * Math.cos(t)} cy={orbitY + orbitR * tilt * Math.sin(t)} r={0.8} fill={Math.sin(t) > 0 ? "var(--accent)" : "var(--graphic-dim)"} />;
      })}
      {rings.map((g, i) => (
        <ellipse key={i} cx={cx} cy={g.y} rx={g.r} ry={g.r * tilt} fill="none" stroke="var(--graphic-dim)" strokeWidth={0.45} />
      ))}
      {meridians.map((m) => (
        <polyline key={m} fill="none" stroke="var(--text-muted)" strokeWidth={0.45} points={rings.map((g) => `${cx + g.r * m},${g.y + g.r * tilt * Math.sqrt(1 - m * m)}`).join(" ")} />
      ))}
    </>
  );
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Respondent() {
  // Rows = respondents, columns = Likert items. Each row shares a latent trait, so answers are consistent
  // across items — the shape of an internally reliable dataset.
  const rand = mulberry32(7);
  const rows = 9;
  const cols = 16;
  return (
    <>
      {Array.from({ length: rows }, (_, r) => {
        const trait = 1 + rand() * 4;
        return Array.from({ length: cols }, (_, c) => {
          const v = Math.min(5, Math.max(1, Math.round(trait + (rand() - 0.5) * 1.4)));
          return <circle key={`${r}-${c}`} cx={28 + c * 7} cy={20 + r * 7} r={0.5 + v * 0.3} fill={v === 5 ? "var(--accent)" : "var(--text-muted)"} opacity={v === 5 ? 0.9 : 0.2 + v * 0.1} />;
        });
      })}
    </>
  );
}

function NewsDetector() {
  const rand = mulberry32(3);
  const lines = 7;
  return (
    <>
      {Array.from({ length: lines }, (_, l) => {
        let x = 14;
        const segs = [];
        const end = l === lines - 1 ? 70 : 104;
        while (x < end) {
          const w = 4 + rand() * 12;
          const hot = rand() > 0.84;
          segs.push(<rect key={x} x={x} y={18 + l * 8} width={w} height={2.6} rx={0.5} fill={hot ? "var(--accent)" : "var(--graphic-dim)"} opacity={hot ? 0.9 : 0.5} />);
          x += w + 2.4;
        }
        return <g key={l}>{segs}</g>;
      })}
      <line x1={124} y1={16} x2={124} y2={72} stroke="var(--line-strong)" strokeWidth={0.6} />
      <circle cx={124} cy={30} r={1.8} fill="var(--accent)" />
      <text x={128} y={19} fontFamily="var(--font-mono)" fontSize={3.4} fill="var(--text-muted)">AI</text>
      <text x={128} y={72} fontFamily="var(--font-mono)" fontSize={3.4} fill="var(--text-muted)">HUMAN</text>
    </>
  );
}

function Bebas() {
  const box = (x: number, y: number, w: number, h: number, label: string, accent = false) => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={accent ? "var(--accent)" : "var(--line-strong)"} strokeWidth={0.6} />
      <text x={x + w / 2} y={y + h / 2 + 1.2} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={3.2} fill={accent ? "var(--accent-text)" : "var(--text-muted)"}>
        {label}
      </text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--graphic-dim)" strokeWidth={0.5} markerEnd="url(#arr)" />
  );
  return (
    <>
      <defs>
        <marker id="arr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill="var(--graphic-dim)" />
        </marker>
      </defs>
      {box(10, 36, 24, 16, "yolo")}
      {arrow(34, 44, 44, 44)}
      {box(45, 36, 30, 16, "resnet-18")}
      {arrow(75, 40, 92, 28)}
      {arrow(75, 48, 92, 60)}
      {box(93, 20, 52, 16, "type · 7 resins", true)}
      {box(93, 52, 52, 16, "condition · clean / dirty", true)}
    </>
  );
}

function Recycraft() {
  return (
    <>
      <rect x={14} y={14} width={132} height={72} fill="none" stroke="var(--line-strong)" strokeWidth={0.5} />
      <line x1={44} y1={14} x2={44} y2={86} stroke="var(--line-strong)" strokeWidth={0.5} />
      {["camera", "collection", "crafts"].map((s, i) => (
        <text key={s} x={19} y={28 + i * 8} fontFamily="var(--font-mono)" fontSize={3.2} fill={i === 0 ? "var(--accent-text)" : "var(--text-muted)"}>
          {s}
        </text>
      ))}
      <rect x={52} y={22} width={86} height={34} fill="var(--surface)" stroke="var(--line-strong)" strokeWidth={0.4} />
      {[[52, 22], [138, 22], [52, 56], [138, 56]].map(([x, y], i) => (
        <path key={i} d={`M ${x + (x > 60 ? -5 : 5)} ${y} H ${x} V ${y + (y > 30 ? -5 : 5)}`} fill="none" stroke="var(--accent)" strokeWidth={0.7} />
      ))}
      <rect x={52} y={62} width={26} height={16} fill="none" stroke="var(--line-strong)" strokeWidth={0.4} />
      <rect x={82} y={62} width={26} height={16} fill="none" stroke="var(--line-strong)" strokeWidth={0.4} />
      <rect x={112} y={62} width={26} height={16} fill="none" stroke="var(--line-strong)" strokeWidth={0.4} />
    </>
  );
}

function StreetChange() {
  const frame = (x: number, changed: boolean) => (
    <g>
      <rect x={x} y={20} width={64} height={52} fill="none" stroke="var(--line-strong)" strokeWidth={0.5} />
      <line x1={x} y1={52} x2={x + 64} y2={52} stroke="var(--graphic-dim)" strokeWidth={0.4} />
      <line x1={x + 22} y1={72} x2={x + 30} y2={52} stroke="var(--graphic-dim)" strokeWidth={0.4} />
      <line x1={x + 42} y1={72} x2={x + 34} y2={52} stroke="var(--graphic-dim)" strokeWidth={0.4} />
      <rect x={x + 6} y={30} width={14} height={22} fill="none" stroke="var(--graphic-dim)" strokeWidth={0.4} />
      <rect x={x + 44} y={26} width={14} height={26} fill="none" stroke="var(--graphic-dim)" strokeWidth={0.4} />
      {changed && (
        <>
          <line x1={x + 38} y1={52} x2={x + 38} y2={38} stroke="var(--text-muted)" strokeWidth={0.5} />
          <rect x={x + 35} y={34} width={6} height={5} fill="var(--text-muted)" />
          <rect x={x + 32} y={31} width={12} height={23} fill="none" stroke="var(--accent)" strokeWidth={0.6} />
          <text x={x + 32} y={29.5} fontFamily="var(--font-mono)" fontSize={2.8} fill="var(--accent-text)">change</text>
        </>
      )}
      <text x={x} y={17} fontFamily="var(--font-mono)" fontSize={3} fill="var(--text-muted)">{changed ? "after" : "before"}</text>
    </g>
  );
  return (
    <>
      {frame(12, false)}
      {frame(84, true)}
    </>
  );
}

const posters: Record<string, { Body: () => React.ReactNode; caption: (string | (() => string)) }> = {
  permafit: { Body: Permafit, caption: () => `${data.permafit.angleLabel} angle ${data.permafit.angle}° · pose, 33 landmarks` },
  ramu: { Body: Ramu, caption: "“Hello, I am Ramu…” · fully offline" },
  "bottle-benchmark": { Body: Bottle, caption: "single image → 3D · 32 views per asset" },
  myrespondent: { Body: Respondent, caption: "respondents × items · Likert 1–5" },
  handlingo: { Body: Handlingo, caption: () => `hand sequence → GRU → “${data.handlingo.label}”` },
  "math-gesture": { Body: MathGesture, caption: "finger count from 21 landmarks" },
  "sign-language-translator": { Body: SignTranslator, caption: () => `pose + 2 hands → “${data["sign-language-translator"].label}”` },
  "bebas-ai": { Body: Bebas, caption: "one backbone, two heads" },
  recycraft: { Body: Recycraft, caption: "frontend · scan → verdict → crafts" },
  "ai-news-detector": { Body: NewsDetector, caption: "TF-IDF → linear SVM · 85.7%" },
  fitfocus: { Body: Fitfocus, caption: "distracted → 5 verified reps" },
  "street-change": { Body: StreetChange, caption: "before → after · lasting change" },
};

export function Poster({ slug, title, className = "" }: { slug: string; title: string; className?: string }) {
  const entry = posters[slug];
  const caption = entry ? (typeof entry.caption === "function" ? entry.caption() : entry.caption) : "";
  return (
    <div className={`relative h-full w-full ${className}`}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label={`${title}: ${caption}`}
        className="block h-full w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern id={`grid-${slug}`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="0.5" cy="0.5" r="0.25" fill="var(--line-strong)" />
          </pattern>
        </defs>
        <clipPath id={`safe-${slug}`}>
          <rect x={0} y={8} width={VB_W} height={VB_H - 20} />
        </clipPath>
        <rect width={VB_W} height={VB_H} fill={`url(#grid-${slug})`} />
        <g clipPath={`url(#safe-${slug})`}>{entry ? <entry.Body /> : null}</g>
      </svg>
      {caption && <p className="type-label absolute right-3 bottom-3 left-3 truncate !text-[11px]">{caption}</p>}
    </div>
  );
}

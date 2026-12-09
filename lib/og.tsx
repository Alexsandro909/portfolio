import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { site } from "@/lib/site";

/** Shared 1200×630 share card. Rendered at build time (static export), so it ships as a plain PNG. */
export const ogSize = { width: 1200, height: 630 };

const C = { bg: "#0a0a0b", line: "#232327", text: "#ededef", muted: "#8b8b93", dim: "#55555c", accent: "#c8ff3d" };

const fonts = Promise.all([
  readFile(path.join(process.cwd(), "assets/fonts/Geist-SemiBold.ttf")),
  readFile(path.join(process.cwd(), "assets/fonts/GeistMono-Regular.ttf")),
]);

function Bracket({ at }: { at: "tl" | "tr" | "bl" | "br" }) {
  const s = 36;
  const pos = { tl: { top: 40, left: 40 }, tr: { top: 40, right: 40 }, bl: { bottom: 40, left: 40 }, br: { bottom: 40, right: 40 } }[at];
  const b = `3px solid ${C.accent}`;
  return (
    <div
      style={{
        position: "absolute",
        width: s,
        height: s,
        ...pos,
        ...(at[0] === "t" ? { borderTop: b } : { borderBottom: b }),
        ...(at[1] === "l" ? { borderLeft: b } : { borderRight: b }),
      }}
    />
  );
}

export async function ogImage({ eyebrow, title, sub, chips = [] }: { eyebrow: string; title: string; sub: string; chips?: string[] }) {
  const [sans, mono] = await fonts;
  const long = title.length > 34;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.bg, padding: "84px 96px", position: "relative", fontFamily: "Geist" }}>
        <Bracket at="tl" />
        <Bracket at="tr" />
        <Bracket at="bl" />
        <Bracket at="br" />
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Geist Mono", fontSize: 22, letterSpacing: 2, color: C.muted, textTransform: "uppercase" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 12, height: 12, background: C.accent }} />
            {eyebrow}
          </div>
          <div style={{ color: C.dim }}>{site.url.replace("https://", "")}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div style={{ fontSize: long ? 68 : 92, lineHeight: 1.04, letterSpacing: -2.5, color: C.text, maxWidth: 1000 }}>{title}</div>
          <div style={{ marginTop: 28, fontSize: 32, lineHeight: 1.35, color: C.muted, maxWidth: 980 }}>{sub}</div>
          {chips.length > 0 && (
            <div style={{ display: "flex", gap: 12, marginTop: 40 }}>
              {chips.map((c, i) => (
                <div
                  key={c}
                  style={{
                    display: "flex",
                    fontFamily: "Geist Mono",
                    fontSize: 20,
                    letterSpacing: 1.5,
                    textTransform: "uppercase",
                    padding: "8px 14px",
                    border: `1px solid ${i === 0 ? C.accent : C.line}`,
                    color: i === 0 ? C.accent : C.muted,
                  }}
                >
                  {c}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Geist", data: sans, weight: 600, style: "normal" },
        { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
      ],
    },
  );
}

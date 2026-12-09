"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Ramu's voice pipeline, replayed at its measured speed.
 * Numbers come from Ramu's benchmark docs (RTX 4080 Laptop, Nov 2026):
 * silence wait 600 ms, pipeline recognition 281 ms, end of speech → first audio 0.959 s (median of 3 turns, fixed reply).
 */

type Path = "command" | "question";

const SCRIPT: Record<Path, { said: string[]; reply: string; route: { name: string; fact: string } }> = {
  command: {
    said: ["set", "a", "timer", "for", "ten", "minutes"],
    reply: "Timer set for ten minutes.",
    route: { name: "Command grammar", fact: "Exact match, runs locally — no LLM" },
  },
  question: {
    said: ["why", "is", "the", "sky", "blue"],
    reply: "Sunlight scatters off the air, and blue light scatters the most.",
    route: { name: "Qwen3-8B · Ollama", fact: "First token in 52 ms (warm) · 21/21 tool calls" },
  },
};

// Milliseconds from pressing play.
const WAKE = 650;
const WORD = 280;
const SILENCE = 600;
const ASR = 281;
const VOICE = 78; // first sentence voiced → first audio packet; 600 + 281 + 78 = 959 ms
const LLM = 700; // illustrative: first sentence time depends on the answer and isn't one measured number

function plan(path: Path) {
  const said = SCRIPT[path].said.length;
  const eos = WAKE + said * WORD;
  const asrEnd = eos + SILENCE + ASR;
  const routeEnd = asrEnd + (path === "question" ? LLM : 0);
  const audio = routeEnd + VOICE;
  return { eos, asrEnd, routeEnd, audio, end: audio + 1800 };
}

const STAGES = ["wake", "vad", "asr", "route", "tts"] as const;
type Stage = (typeof STAGES)[number];

function stageAt(t: number, p: ReturnType<typeof plan>): Stage | "done" | null {
  if (t < 0) return null;
  if (t < WAKE) return "wake";
  if (t < p.eos + SILENCE) return "vad";
  if (t < p.asrEnd) return "asr";
  if (t < p.routeEnd || (t < p.routeEnd + 120 && p.routeEnd === p.asrEnd)) return "route";
  if (t < p.end) return "tts";
  return "done";
}

export function PipelineDemo() {
  const [path, setPath] = useState<Path>("command");
  const [slow, setSlow] = useState(false);
  const [t, setT] = useState<number>(-1); // elapsed ms in pipeline time; -1 = not started
  const raf = useRef(0);
  const playedOnce = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  const p = plan(path);
  const s = SCRIPT[path];

  function play(next: Path = path) {
    cancelAnimationFrame(raf.current);
    setPath(next);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = plan(next).end;
    if (reduce) {
      setT(total);
      return;
    }
    const k = slow ? 0.25 : 1;
    const t0 = performance.now();
    const tick = (now: number) => {
      const e = (now - t0) * k;
      setT(Math.min(e, total));
      if (e < total) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }

  // Play once when it first scrolls into view.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !playedOnce.current) {
          playedOnce.current = true;
          play("command");
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stage = stageAt(t, p);
  const idx = stage === "done" ? STAGES.length : stage ? STAGES.indexOf(stage) : -1;
  const heard = t < WAKE ? 0 : Math.min(s.said.length, Math.floor((t - WAKE) / WORD) + 1);
  const transcript = t >= p.asrEnd;
  const replyChars = t < p.audio ? 0 : Math.min(s.reply.length, Math.floor((t - p.audio) / 28));
  const sinceEos = Math.max(0, Math.min(t, p.audio) - p.eos);

  const nodes: { id: Stage; k: string; name: string; fact: string }[] = [
    { id: "wake", k: "Wake word", name: "openWakeWord", fact: "18/20 held-out “Hey Ramu”s caught" },
    { id: "vad", k: "End of turn", name: "Silero VAD", fact: "10/10 turn ends found within 1 s" },
    { id: "asr", k: "Speech → text", name: "Whisper small.en", fact: "6.7% WER · ~311 ms on GPU" },
    { id: "route", k: path === "command" ? "Command" : "Question", ...s.route },
    { id: "tts", k: "Voice", name: "OpenVoice V1", fact: "Real-time factor 0.136" },
  ];

  const segs = [
    { k: "silence", ms: SILENCE, label: "VAD waits 600 ms" },
    { k: "asr", ms: ASR, label: "Whisper" },
    ...(path === "question" ? [{ k: "llm", ms: LLM, label: "LLM writes the first sentence" }] : []),
    { k: "voice", ms: VOICE, label: "voice" },
  ];
  const total = segs.reduce((a, b) => a + b.ms, 0);

  return (
    <div ref={box} className="overflow-hidden rounded-sm border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <span className="type-label mr-1">Try a turn</span>
        {(["command", "question"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => play(k)}
            aria-pressed={path === k}
            className={`rounded-sm border px-2.5 py-1 font-mono text-[11px] ${path === k ? "border-accent text-text" : "border-line text-muted hover:text-text"}`}
          >
            ▶ {k === "command" ? "a command" : "a question"}
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer items-center gap-2 font-mono text-[11px] text-muted hover:text-text">
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} className="accent-[var(--accent)]" />
          slow motion ×4
        </label>
      </div>

      <div className="grid gap-6 p-5 md:p-8">
        {/* What was said / replied */}
        <div className="min-h-16 font-mono text-sm leading-6" aria-live="polite">
          <p>
            <span className="text-dim">you › </span>
            <span className={t >= 0 ? "text-text" : "text-dim"}>Hey Ramu,</span>{" "}
            {s.said.map((w, i) => (
              <span key={i} className={i < heard ? (transcript ? "text-accent-text" : "text-text") : "text-dim"}>
                {w}{" "}
              </span>
            ))}
            {transcript && <span className="type-label ml-1 align-middle">transcribed</span>}
          </p>
          <p className="mt-1">
            <span className="text-dim">ramu › </span>
            <span>{s.reply.slice(0, replyChars)}</span>
            {replyChars > 0 && replyChars < s.reply.length && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle" />}
          </p>
        </div>

        {/* Stages */}
        <ol className="grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-5">
          {nodes.map((n, i) => {
            const on = i === idx;
            const done = i < idx;
            return (
              <li key={n.id} className={`relative bg-bg p-4 transition-colors duration-200 ${on ? "bg-surface-2" : ""}`}>
                <span className={`absolute inset-x-0 top-0 h-0.5 transition-colors duration-200 ${on ? "bg-accent" : done ? "bg-line-strong" : "bg-transparent"}`} aria-hidden />
                <p className="type-label flex items-center gap-2">
                  <span className={`inline-block size-1.5 rounded-full ${on ? "animate-pulse bg-accent" : done ? "bg-muted" : "border border-line-strong"}`} aria-hidden />
                  {String(i + 1).padStart(2, "0")} · {n.k}
                </p>
                <p className="mt-2 text-sm font-medium">{n.name}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{n.fact}</p>
              </li>
            );
          })}
        </ol>

        {/* End of speech → first audio */}
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <p className="type-label">End of speech → first audio</p>
            <p className="font-mono text-sm tabular-nums">
              {(sinceEos / 1000).toFixed(2)} s
            </p>
          </div>
          <div className="mt-3 flex h-7 overflow-hidden rounded-sm border border-line">
            {segs.map((g, i) => {
              const start = segs.slice(0, i).reduce((a, b) => a + b.ms, 0);
              const fill = Math.max(0, Math.min(1, (sinceEos - start) / g.ms));
              return (
                <div
                  key={g.k}
                  className={`relative border-line ${i ? "border-l" : ""} ${g.k === "llm" ? "bg-[repeating-linear-gradient(135deg,transparent_0_6px,var(--line)_6px_7px)]" : ""}`}
                  style={{ width: `${(g.ms / total) * 100}%` }}
                >
                  <span className="absolute inset-y-0 left-0 bg-accent/25" style={{ width: `${fill * 100}%` }} aria-hidden />
                  <span className="absolute inset-0 flex items-center truncate px-2 font-mono text-[10px] text-muted">{g.label}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-4 text-dim">
            Replayed at measured speed on an RTX 4080 Laptop: 0.96 s median from the end of speech to the first audio packet (3 turns,
            fixed reply). {path === "question" ? "The LLM segment is illustrative — it grows with the answer. " : ""}Everything runs on the laptop; nothing
            leaves it.
          </p>
        </div>
      </div>
    </div>
  );
}

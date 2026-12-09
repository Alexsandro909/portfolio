"use client";

import { useEffect, useRef, useState } from "react";
import { loadNewsModel, type NewsModel, type NewsVerdict } from "@/lib/demos/news";
import { NEWS_SAMPLES } from "@/lib/demos/news-samples";
import { useInView } from "@/lib/hooks/useInView";

let modelP: Promise<NewsModel> | null = null;

/** AI News Detector in the browser: paste Indonesian news text, get a calibrated verdict and the terms behind it. */
export function TextDemo() {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, "400px");
  const [model, setModel] = useState<NewsModel | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState(NEWS_SAMPLES[0].text);
  const [sample, setSample] = useState<string | null>(NEWS_SAMPLES[0].id);
  const [v, setV] = useState<NewsVerdict | null>(null);

  useEffect(() => {
    if (!inView || model) return;
    (modelP ??= loadNewsModel()).then(setModel, () => {
      modelP = null;
      setFailed(true);
    });
  }, [inView, model]);

  useEffect(() => {
    if (!model) return;
    const t = setTimeout(() => setV(model.classify(text)), 200);
    return () => clearTimeout(t);
  }, [model, text]);

  const current = NEWS_SAMPLES.find((s) => s.id === sample);
  const tooShort = v !== null && v.words < 40;

  return (
    <div ref={box} className="overflow-hidden rounded-sm border border-line bg-surface md:grid md:min-h-[400px] md:grid-cols-[1.25fr_1fr]">
      <div className="flex flex-col border-b border-line md:border-r md:border-b-0">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line p-3">
          <span className="type-label mr-1">Samples</span>
          {NEWS_SAMPLES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setText(s.text);
                setSample(s.id);
              }}
              aria-pressed={sample === s.id}
              className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] ${sample === s.id ? "border-accent text-text" : "border-line text-muted hover:text-text"}`}
            >
              {String(i + 1).padStart(2, "0")} · {s.label === "AI" ? "AI-written" : "human"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setText("");
              setSample(null);
            }}
            className="ml-auto font-mono text-[11px] text-muted hover:text-text"
          >
            clear
          </button>
        </div>
        <label className="sr-only" htmlFor="news-text">
          Indonesian news text
        </label>
        <textarea
          id="news-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSample(null);
          }}
          placeholder="Tempel artikel berita berbahasa Indonesia di sini… (paste an Indonesian news article)"
          className="min-h-56 flex-1 resize-none bg-transparent p-4 text-sm leading-6 outline-none placeholder:text-dim md:min-h-0"
        />
        {current?.source && (
          <p className="border-t border-line px-4 py-2 text-xs text-muted">
            Opening paragraphs from{" "}
            <a href={current.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-text">
              {current.source.name} ↗
            </a>
          </p>
        )}
      </div>

      <div className="flex flex-col p-5" aria-live="polite">
        <p className="type-label">Verdict</p>
        {failed ? (
          <p className="mt-4 text-sm text-bad">Couldn&apos;t load the model.</p>
        ) : !model ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <span className="inline-block size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
            Loading model (360 KB)…
          </p>
        ) : !v ? (
          <p className="mt-4 text-sm text-muted">Paste some text to classify.</p>
        ) : (
          <>
            <p className="type-h3 mt-3">{v.label === "AI" ? "Likely AI-generated" : "Likely human-written"}</p>
            <p className="mt-1 font-mono text-sm text-muted">
              <span className="text-text tabular-nums">{Math.round(v.confidence * 100)}%</span> confidence · {v.words} words
            </p>
            <div className="mt-5" aria-hidden>
              <div className="relative h-1.5 bg-line-strong">
                <span className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-accent" style={{ left: `calc(${v.pAI * 100}% - 1px)` }} />
                <span className="absolute top-0 left-1/2 h-full w-px bg-muted" />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] tracking-wide text-muted uppercase">
                <span>human</span>
                <span>AI</span>
              </div>
            </div>
            {tooShort && <p className="mt-3 text-xs text-bad">Short texts are unreliable; the model was trained on full articles.</p>}
            <dl className="mt-5 space-y-3 text-xs">
              {(["AI", "Human"] as const).map((k) =>
                v.toward[k].length ? (
                  <div key={k}>
                    <dt className="type-label">Pushing toward {k === "AI" ? "AI" : "human"}</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1">
                      {v.toward[k].map((t) => (
                        <span key={t} className={`rounded-sm px-1.5 py-0.5 font-mono ${k === v.label ? "bg-accent/15 text-text" : "bg-surface-2 text-muted"}`}>
                          {t}
                        </span>
                      ))}
                    </dd>
                  </div>
                ) : null,
              )}
            </dl>
          </>
        )}
        <p className="mt-auto pt-6 text-[11px] leading-4 text-dim">
          TF-IDF + calibrated linear SVM, trained on ~750 Indonesian news articles; 85.7% on held-out articles. Runs in your browser.
          {current && ` This sample is ${current.label === "AI" ? "AI-written" : "human-written"} and was held out from training.`}
        </p>
      </div>
    </div>
  );
}

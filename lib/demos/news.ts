/**
 * AI News Detector (team project), in the browser. The trained scikit-learn pipeline is
 * TF-IDF (1–2-grams, 20k features) → CalibratedClassifierCV(LinearSVC, sigmoid, 5 folds). It's exported to
 * JSON as the vocabulary, IDF weights and the 5 calibrated linear models; this file replays the same maths.
 * Reproduces the notebook's held-out accuracy (85.7% on the same 224-article split).
 */

type Fold = { w: number[]; b: number; a: number; c: number };
type Raw = { classes: string[]; terms: string; idf: number[]; folds: Fold[] };

export type NewsVerdict = {
  label: "AI" | "Human";
  /** Probability of the predicted label, 0..1. */
  confidence: number;
  pAI: number;
  /** Terms in this text pushing toward each label, strongest first. */
  toward: { AI: string[]; Human: string[] };
  words: number;
};

export function cleanText(t: string) {
  return t
    .toLowerCase()
    .replace(/https?:\/\/\S+|www\.\S+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** sklearn's default analyzer: tokens of 2+ word chars, then unigrams + bigrams. */
function ngrams(clean: string) {
  const toks = clean.match(/\b\w\w+\b/g) ?? [];
  const out = [...toks];
  for (let i = 0; i + 1 < toks.length; i++) out.push(`${toks[i]} ${toks[i + 1]}`);
  return out;
}

export type NewsModel = { classify(text: string): NewsVerdict | null };

export async function loadNewsModel(url = "/models/news.json"): Promise<NewsModel> {
  const raw: Raw = await fetch(url).then((r) => r.json());
  const terms = raw.terms.split("\n");
  const vocab = new Map<string, number>();
  terms.forEach((t, i) => vocab.set(t, i));
  const aiIndex = raw.classes.indexOf("AI");
  // Mean weight across folds, only used to explain which terms mattered.
  const meanW = raw.idf.map((_, i) => raw.folds.reduce((s, f) => s + f.w[i], 0) / raw.folds.length);

  return {
    classify(text) {
      const clean = cleanText(text);
      if (!clean) return null;
      const tf = new Map<number, number>();
      for (const g of ngrams(clean)) {
        const i = vocab.get(g);
        if (i !== undefined) tf.set(i, (tf.get(i) ?? 0) + 1);
      }
      let n2 = 0;
      const x = new Map<number, number>();
      for (const [i, c] of tf) {
        const v = c * raw.idf[i];
        x.set(i, v);
        n2 += v * v;
      }
      const norm = Math.sqrt(n2) || 1;
      // Each fold: decision d = w·x + b; sklearn's sigmoid calibration gives P(class 1) = 1 / (1 + e^(a·d + c)).
      let p1 = 0;
      for (const f of raw.folds) {
        let d = f.b;
        for (const [i, v] of x) d += (f.w[i] * v) / norm;
        p1 += 1 / (1 + Math.exp(f.a * d + f.c));
      }
      p1 /= raw.folds.length;
      const pAI = aiIndex === 1 ? p1 : 1 - p1;
      const label = pAI >= 0.5 ? "AI" : "Human";

      // Positive weight pushes toward class 1.
      const contrib = [...x].map(([i, v]) => ({ i, c: (meanW[i] * v) / norm }));
      const towardClass1 = contrib.filter((t) => t.c > 0).sort((a, b) => b.c - a.c);
      const towardClass0 = contrib.filter((t) => t.c < 0).sort((a, b) => a.c - b.c);
      const names = (l: { i: number }[]) => l.slice(0, 6).map((t) => terms[t.i]);
      const toward =
        aiIndex === 1
          ? { AI: names(towardClass1), Human: names(towardClass0) }
          : { AI: names(towardClass0), Human: names(towardClass1) };

      return { label, confidence: Math.max(pAI, 1 - pAI), pAI, toward, words: clean.split(" ").length };
    },
  };
}

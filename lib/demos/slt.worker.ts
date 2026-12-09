import { createSltModel, type SltModel } from "./slt";

/** Runs the Sign Language Translator Transformer off the main thread (~25 ms per prediction). */

type In = { type: "load"; base: string } | { type: "predict"; frames: Float32Array[] };

const ctx = self as unknown as Worker;
let model: SltModel | null = null;

ctx.addEventListener("message", async (e: MessageEvent<In>) => {
  const m = e.data;
  if (m.type === "load") {
    try {
      const [meta, buf] = await Promise.all([
        fetch(`${m.base}/meta.json`).then((r) => r.json()),
        fetch(`${m.base}/weights.bin`).then((r) => r.arrayBuffer()),
      ]);
      model = createSltModel(meta, buf);
      ctx.postMessage({ type: "ready", labels: model.labels, idle: model.idle, threshold: model.threshold });
    } catch {
      ctx.postMessage({ type: "error" });
    }
  } else if (model) {
    ctx.postMessage({ type: "probs", p: model.predict(m.frames) });
  }
});

export const demoLabel: Record<string, string> = {
  pose: "Live demo · count your reps with your webcam",
  "hands-math": "Live demo · answer with your fingers",
  sign: "Live demo · sign to your webcam",
  sentence: "Live demo · sign a sentence",
  text: "Live demo · paste an article",
  detections: "Sample detections",
  "model-compare": "3D comparison",
  pipeline: "Pipeline",
  flow: "How it works",
  video: "Walkthrough",
};

export const LIVE_KINDS = ["pose", "hands-math", "sign", "sentence", "text"] as const;
export type LiveKind = (typeof LIVE_KINDS)[number];
export const isLive = (k: string): k is LiveKind => (LIVE_KINDS as readonly string[]).includes(k);

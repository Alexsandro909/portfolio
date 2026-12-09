import type { Landmark2D } from "@/lib/vision/types";

/**
 * HandLingo sign recogniser (team project; model by the HandLingo team). Feature extraction is ported from
 * `extractKeypoints.ts`; the GRU forward pass is plain TypeScript instead of TF.js (the model is 2 GRUs and
 * 2 dense layers, 223 KB of weights, so a 1 MB runtime wasn't worth it). Checked against a NumPy reference:
 * all 9 reference videos classify correctly with these features.
 *
 * Input differs from the original in one way: HandLingo used MediaPipe Holistic, which labels hands by the
 * subject's side. Here, hands come from HandLandmarker and are assigned to the nearer pose wrist
 * (15 = subject's left, 16 = right), which reproduces Holistic's labelling.
 */

export const SEQ = 40;
export const FEAT = 168;
export const FPS = 30;

type Meta = {
  labels: string[];
  idle: number;
  temperature: number;
  threshold: number;
  weights: { name: string; shape: number[] }[];
};

type V3 = { x: number; y: number; z: number };
const sub = (a: V3, b: V3) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const norm = (a: V3) => Math.hypot(a.x, a.y, a.z);
function angle3(a: V3, b: V3, c: V3) {
  const v1 = sub(a, b);
  const v2 = sub(c, b);
  const n1 = norm(v1);
  const n2 = norm(v2);
  if (n1 < 1e-9 || n2 < 1e-9) return 0;
  return Math.acos(Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y + v1.z * v2.z) / (n1 * n2))));
}

const CHAINS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];

function handFeatures(h: Landmark2D[], out: Float32Array, off: number) {
  const s = Math.max(norm(sub(h[0], h[9])), 1e-6);
  for (let i = 0; i < 21; i++) {
    const r = sub(h[i], h[0]);
    out[off + i * 3] = r.x / s;
    out[off + i * 3 + 1] = r.y / s;
    out[off + i * 3 + 2] = r.z / s;
  }
  let k = off + 63;
  for (const c of CHAINS) for (let j = 0; j < 3; j++) out[k++] = angle3(h[c[j]], h[c[j + 1]], h[c[j + 2]]);
}

/** Splits detected hands into the subject's left / right by the nearer pose wrist. */
export function assignHands(pose: Landmark2D[] | null, hands: Landmark2D[][]) {
  let left: Landmark2D[] | null = null;
  let right: Landmark2D[] | null = null;
  if (!pose) return { left, right };
  for (const h of hands) {
    const dl = Math.hypot(h[0].x - pose[15].x, h[0].y - pose[15].y);
    const dr = Math.hypot(h[0].x - pose[16].x, h[0].y - pose[16].y);
    if (dl < dr && !left) left = h;
    else if (!right) right = h;
    else left = h;
  }
  return { left, right };
}

/** 162 features for one frame (wrist velocities 162..167 are filled per sequence), or null if nothing tracked. */
export function frameFeatures(pose: Landmark2D[] | null, hands: Landmark2D[][]): Float32Array | null {
  const { left, right } = assignHands(pose, hands);
  if (!pose && !left && !right) return null;
  const f = new Float32Array(162);
  if (pose) {
    const s = Math.max(norm(sub(pose[11], pose[12])), 1e-6);
    const lw = sub(pose[15], pose[0]);
    const rw = sub(pose[16], pose[0]);
    f.set([lw.x / s, lw.y / s, lw.z / s, rw.x / s, rw.y / s, rw.z / s], 0);
  }
  if (left) handFeatures(left, f, 6);
  if (right) handFeatures(right, f, 84);
  return f;
}

type Mat = { data: Float32Array; rows: number; cols: number };

export type SignModel = {
  labels: string[];
  threshold: number;
  idle: number;
  /** Calibrated class probabilities for a 40-frame sequence of 162-feature frames. */
  predict(frames: Float32Array[]): number[];
};

export async function loadSignModel(base = "/models/sign"): Promise<SignModel> {
  const [meta, buf] = await Promise.all([
    fetch(`${base}/meta.json`).then((r) => r.json() as Promise<Meta>),
    fetch(`${base}/weights.bin`).then((r) => r.arrayBuffer()),
  ]);
  const all = new Float32Array(buf);
  const W: Record<string, Mat> = {};
  let o = 0;
  for (const w of meta.weights) {
    const n = w.shape.reduce((a, b) => a * b, 1);
    W[w.name] = { data: all.subarray(o, o + n), rows: w.shape[0], cols: w.shape[1] ?? 1 };
    o += n;
  }
  return {
    labels: meta.labels,
    threshold: meta.threshold,
    idle: meta.idle,
    predict: (frames) => forward(W, meta.temperature, frames),
  };
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** x (len in) @ M (in × out) + bias row. */
function matvec(x: Float32Array, M: Mat, bias: Float32Array | null, out: Float32Array) {
  const { data, cols } = M;
  for (let j = 0; j < cols; j++) out[j] = bias ? bias[j] : 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    if (xi === 0) continue;
    const row = i * cols;
    for (let j = 0; j < cols; j++) out[j] += xi * data[row + j];
  }
}

/** Keras GRU, reset_after=True: hh = tanh(x_h + r * (h @ U_h + b_rec_h)). */
function gru(xs: Float32Array[], k: Mat, rk: Mat, b: Mat, units: number) {
  const bIn = b.data.subarray(0, 3 * units);
  const bRec = b.data.subarray(3 * units, 6 * units);
  let h = new Float32Array(units);
  const mx = new Float32Array(3 * units);
  const mh = new Float32Array(3 * units);
  const hs: Float32Array[] = [];
  for (const x of xs) {
    matvec(x, k, bIn, mx);
    matvec(h, rk, bRec, mh);
    const next = new Float32Array(units);
    for (let u = 0; u < units; u++) {
      const z = sigmoid(mx[u] + mh[u]);
      const r = sigmoid(mx[units + u] + mh[units + u]);
      const hh = Math.tanh(mx[2 * units + u] + r * mh[2 * units + u]);
      next[u] = (1 - z) * hh + z * h[u];
    }
    h = next;
    hs.push(h);
  }
  return hs;
}

export function buildInput(frames: Float32Array[]) {
  const seq: Float32Array[] = [];
  for (let t = 0; t < SEQ; t++) {
    const f = new Float32Array(FEAT);
    f.set(frames[Math.min(t, frames.length - 1)].subarray(0, 162));
    if (t > 0) for (let k = 0; k < 6; k++) f[162 + k] = f[k] - seq[t - 1][k];
    seq.push(f);
  }
  return seq;
}

function forward(W: Record<string, Mat>, temperature: number, frames: Float32Array[]) {
  const seq = buildInput(frames);
  const g1 = gru(seq, W["gru/gru_cell/kernel"], W["gru/gru_cell/recurrent_kernel"], W["gru/gru_cell/bias"], 64);
  const g2 = gru(g1, W["gru_1/gru_cell/kernel"], W["gru_1/gru_cell/recurrent_kernel"], W["gru_1/gru_cell/bias"], 32);
  const h = g2[g2.length - 1];
  const d1 = new Float32Array(32);
  matvec(h, W["dense/kernel"], W["dense/bias"].data, d1);
  for (let i = 0; i < 32; i++) d1[i] = Math.max(0, d1[i]);
  const logits = new Float32Array(W["dense_1/bias"].rows);
  matvec(d1, W["dense_1/kernel"], W["dense_1/bias"].data, logits);
  // softmax → log → /T → softmax, exactly as HandLingo calibrates.
  const sm = softmax(Array.from(logits));
  return softmax(sm.map((p) => Math.log(Math.max(p, 1e-12)) / temperature));
}

function softmax(v: number[]) {
  const m = Math.max(...v);
  const e = v.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

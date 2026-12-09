import type { Landmark2D } from "@/lib/vision/types";

/**
 * Sign Language Translator: a 2-block Transformer over pose, face and hand keypoints, ported from Keras to
 * plain TypeScript (≈510k weights, so no TF.js). Matches a Keras 3 reload of the original .h5 to ~1e-6.
 *
 * The original ran MediaPipe Holistic on a *mirrored* webcam frame. The browser gets the same landmarks from
 * the Pose, Face and Hand landmarkers on the unmirrored frame, so features are built in the mirrored frame:
 * x → 1 − x and every left/right pair swaps (Holistic's "left shoulder" on a mirrored image is the subject's
 * right one). Hands attach to the nearer pose wrist, as Holistic does.
 */

export const T = 45;
export const F = 159;

// Holistic indices in the order app.py writes them.
const POSE = [11, 12, 13, 14, 15, 16]; // shoulders, elbows, wrists (L, R)
const FACE = [1, 61, 291, 52, 282]; // nose tip, mouth corners, brows
const MIRROR_POSE: Record<number, number> = { 11: 12, 12: 11, 13: 14, 14: 13, 15: 16, 16: 15 };
const MIRROR_FACE: Record<number, number> = { 1: 1, 61: 291, 291: 61, 52: 282, 282: 52 };

type V3 = { x: number; y: number; z: number };
const flip = (p: Landmark2D): V3 => ({ x: 1 - p.x, y: p.y, z: p.z });

/** One frame of 159 features in the original's layout; NaN where something wasn't tracked. */
export function sltFeatures(pose: Landmark2D[] | null, face: Landmark2D[] | null, hands: Landmark2D[][]): Float32Array {
  const out = new Float32Array(F).fill(NaN);
  if (!pose) return out;
  const P = (i: number) => flip(pose[MIRROR_POSE[i]]);
  const ls = P(11);
  const rs = P(12);
  const anchor = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2, z: (ls.z + rs.z) / 2 };
  const scale = Math.max(Math.hypot(ls.x - rs.x, ls.y - rs.y, ls.z - rs.z), 1e-6);
  const put = (off: number, p: V3, o: V3) => {
    out[off] = (p.x - o.x) / scale;
    out[off + 1] = (p.y - o.y) / scale;
    out[off + 2] = (p.z - o.z) / scale;
  };
  POSE.forEach((i, k) => put(k * 3, P(i), anchor));
  if (face) FACE.forEach((i, k) => put(18 + k * 3, flip(face[MIRROR_FACE[i]]), anchor));

  // Mirrored "left" hand = the subject's right hand = the one nearest unmirrored pose wrist 16.
  let nearL: Landmark2D[] | null = null; // nearest unmirrored 15
  let nearR: Landmark2D[] | null = null; // nearest unmirrored 16
  for (const h of hands) {
    const dl = Math.hypot(h[0].x - pose[15].x, h[0].y - pose[15].y);
    const dr = Math.hypot(h[0].x - pose[16].x, h[0].y - pose[16].y);
    if (dl < dr && !nearL) nearL = h;
    else if (!nearR) nearR = h;
    else nearL ??= h;
  }
  const hand = (h: Landmark2D[] | null, off: number, wrist: V3) => {
    if (h) for (let j = 0; j < 21; j++) put(off + j * 3, flip(h[j]), wrist);
  };
  hand(nearR, 33, P(15));
  hand(nearL, 96, P(16));
  return out;
}

type Meta = {
  labels: string[];
  idle: string;
  threshold: number;
  history: number;
  stability: number;
  tensors: Record<string, { offset: number; shape: number[] }>;
};

export type SltLabels = { labels: string[]; idle: number; threshold: number };

export type SltModel = SltLabels & {
  /** Class probabilities for up to 45 frames, oldest first; shorter buffers are NaN-padded at the front. */
  predict(frames: Float32Array[]): Float32Array;
};

export function createSltModel(meta: Meta, buf: ArrayBuffer): SltModel {
  const all = new Float32Array(buf);
  const w = (k: string) => {
    const t = meta.tensors[k];
    return all.subarray(t.offset, t.offset + t.shape.reduce((a, b) => a * b, 1));
  };
  const PE = positional();
  const blocks = [0, 1].map((b) => ({
    q: w(`b${b}.query.k`), qb: w(`b${b}.query.b`),
    k: w(`b${b}.key.k`), kb: w(`b${b}.key.b`),
    v: w(`b${b}.value.k`), vb: w(`b${b}.value.b`),
    o: w(`b${b}.out.k`), ob: w(`b${b}.out.b`),
    g1: w(`b${b}.ln1.g`), b1: w(`b${b}.ln1.b`), g2: w(`b${b}.ln2.g`), b2: w(`b${b}.ln2.b`),
    f1: w(`b${b}.ff1.k`), f1b: w(`b${b}.ff1.b`), f2: w(`b${b}.ff2.k`), f2b: w(`b${b}.ff2.b`),
  }));
  const h1 = w("head1.k"), h1b = w("head1.b"), h2 = w("head2.k"), h2b = w("head2.b");
  const C = meta.labels.length;
  const H = 2, D = F, HD = H * D;
  const q = new Float32Array(T * HD), k = new Float32Array(T * HD), v = new Float32Array(T * HD), att = new Float32Array(T * HD);
  const a = new Float32Array(T * F), ff = new Float32Array(T * 128), s = new Float32Array(T);

  function predict(frames: Float32Array[]) {
    const x = new Float32Array(T * F);
    const pad = T - Math.min(frames.length, T);
    const src = frames.slice(-T);
    for (let t = 0; t < T; t++) {
      const f = t >= pad ? src[t - pad] : null;
      for (let j = 0; j < F; j++) {
        const val = f ? f[j] : NaN;
        x[t * F + j] = (Number.isNaN(val) ? 0 : val) + PE[t * F + j];
      }
    }
    const inv = 1 / Math.sqrt(D);
    for (const B of blocks) {
      matmul(x, T, F, B.q, HD, B.qb, q);
      matmul(x, T, F, B.k, HD, B.kb, k);
      matmul(x, T, F, B.v, HD, B.vb, v);
      att.fill(0);
      for (let h = 0; h < H; h++) {
        for (let t1 = 0; t1 < T; t1++) {
          let m = -Infinity;
          for (let t2 = 0; t2 < T; t2++) {
            let d = 0;
            const qo = t1 * HD + h * D, ko = t2 * HD + h * D;
            for (let j = 0; j < D; j++) d += q[qo + j] * k[ko + j];
            s[t2] = d * inv;
            if (s[t2] > m) m = s[t2];
          }
          let sum = 0;
          for (let t2 = 0; t2 < T; t2++) sum += s[t2] = Math.exp(s[t2] - m);
          const ao = t1 * HD + h * D;
          for (let t2 = 0; t2 < T; t2++) {
            const p = s[t2] / sum;
            const vo = t2 * HD + h * D;
            for (let j = 0; j < D; j++) att[ao + j] += p * v[vo + j];
          }
        }
      }
      matmul(att, T, HD, B.o, F, B.ob, a);
      for (let i = 0; i < x.length; i++) x[i] += a[i];
      layerNorm(x, B.g1, B.b1);
      matmul(x, T, F, B.f1, 128, B.f1b, ff);
      for (let i = 0; i < ff.length; i++) if (ff[i] < 0) ff[i] = 0;
      matmul(ff, T, 128, B.f2, F, B.f2b, a);
      for (let i = 0; i < x.length; i++) x[i] += a[i];
      layerNorm(x, B.g2, B.b2);
    }
    const mean = new Float32Array(F);
    for (let t = 0; t < T; t++) for (let j = 0; j < F; j++) mean[j] += x[t * F + j] / T;
    const hid = new Float32Array(128);
    matmul(mean, 1, F, h1, 128, h1b, hid);
    for (let i = 0; i < 128; i++) if (hid[i] < 0) hid[i] = 0;
    const z = new Float32Array(C);
    matmul(hid, 1, 128, h2, C, h2b, z);
    let m = -Infinity, sum = 0;
    for (const val of z) m = Math.max(m, val);
    for (let i = 0; i < C; i++) sum += z[i] = Math.exp(z[i] - m);
    for (let i = 0; i < C; i++) z[i] /= sum;
    return z;
  }

  return { labels: meta.labels, idle: meta.labels.indexOf(meta.idle), threshold: meta.threshold, predict };
}

/** out (rows × m) = A (rows × n) @ B (n × m) + bias. */
function matmul(A: Float32Array, rows: number, n: number, B: Float32Array, m: number, bias: Float32Array, out: Float32Array) {
  for (let r = 0; r < rows; r++) {
    const oo = r * m;
    for (let j = 0; j < m; j++) out[oo + j] = bias[j];
    for (let i = 0; i < n; i++) {
      const a = A[r * n + i];
      if (a === 0) continue;
      const bo = i * m;
      for (let j = 0; j < m; j++) out[oo + j] += a * B[bo + j];
    }
  }
}

function layerNorm(x: Float32Array, g: Float32Array, b: Float32Array) {
  for (let t = 0; t < T; t++) {
    const o = t * F;
    let mu = 0;
    for (let j = 0; j < F; j++) mu += x[o + j];
    mu /= F;
    let v = 0;
    for (let j = 0; j < F; j++) v += (x[o + j] - mu) ** 2;
    const inv = 1 / Math.sqrt(v / F + 1e-6);
    for (let j = 0; j < F; j++) x[o + j] = (x[o + j] - mu) * inv * g[j] + b[j];
  }
}

function positional() {
  const pe = new Float32Array(T * F);
  for (let p = 0; p < T; p++)
    for (let i = 0; i < F; i++) {
      const ang = p / Math.pow(10000, (2 * Math.floor(i / 2)) / F);
      pe[p * F + i] = i % 2 === 0 ? Math.sin(ang) : Math.cos(ang);
    }
  return pe;
}

/**
 * app.py's sentence logic: a prediction counts only above 90% confidence (else "idle"); once the last
 * `history` predictions agree ≥80% on a sign different from the last word, it's appended. Idle re-arms it.
 */
export class SentenceBuilder {
  words: string[] = [];
  private hist: number[] = [];
  private last: number | null = null;
  private m: SltLabels;
  private size: number;
  private stability: number;
  constructor(m: SltLabels, size: number, stability = 0.8) {
    this.m = m;
    this.size = size;
    this.stability = stability;
  }
  push(p: Float32Array): { showing: string | null; added: string | null } {
    let best = 0;
    for (let i = 1; i < p.length; i++) if (p[i] > p[best]) best = i;
    this.hist.push(p[best] > this.m.threshold ? best : this.m.idle);
    if (this.hist.length > this.size) this.hist.shift();
    const counts = new Map<number, number>();
    let top = this.m.idle, n = 0;
    for (const c of this.hist) {
      const k = (counts.get(c) ?? 0) + 1;
      counts.set(c, k);
      if (k > n) [top, n] = [c, k];
    }
    let added: string | null = null;
    if (this.hist.length === this.size && n / this.size >= this.stability) {
      if (top === this.m.idle) this.last = null;
      else if (top !== this.last) {
        this.last = top;
        added = this.m.labels[top];
        this.words.push(added);
      }
    }
    return { showing: top === this.m.idle ? null : this.m.labels[top], added };
  }
  clear() {
    this.words = [];
    this.hist = [];
    this.last = null;
  }
}

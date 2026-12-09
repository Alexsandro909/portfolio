import type { Landmark2D } from "@/lib/vision/types";

/**
 * Finger counting ported from Math Gesture (`fingerCounter.ts`, `fingerStabilizer.ts`, `holdDetector.ts`,
 * `questionGenerator.ts`). One change: the thumb test infers the hand's side from its own geometry
 * (thumb is on the index side, 5 vs 17) instead of the model's handedness label, which flips with mirrored
 * input and was the main source of miscounts.
 */
export function countFingers(lm: Landmark2D[]) {
  let n = 0;
  const indexSide = Math.sign(lm[5].x - lm[17].x);
  if ((lm[4].x - lm[3].x) * indexSide > 0) n++;
  if (lm[8].y < lm[6].y) n++;
  if (lm[12].y < lm[10].y) n++;
  if (lm[16].y < lm[14].y) n++;
  if (lm[20].y < lm[18].y) n++;
  return n;
}

/** Emits the dominant value once a window of `size` readings agrees (allowing `tolerance` outliers). */
export class FingerStabilizer {
  private buf: number[] = [];
  constructor(
    private size = 5,
    private tolerance = 0,
  ) {}
  update(v: number): number | null {
    this.buf.push(v);
    if (this.buf.length > this.size) this.buf.shift();
    if (this.buf.length < this.size) return null;
    const counts = new Map<number, number>();
    for (const x of this.buf) counts.set(x, (counts.get(x) ?? 0) + 1);
    let best = -1;
    let bestN = 0;
    for (const [val, c] of counts) if (c > bestN) [best, bestN] = [val, c];
    return bestN >= this.size - this.tolerance ? best : null;
  }
  reset() {
    this.buf = [];
  }
}

/** Locks a number once it has been held steady for `ms`. */
export class HoldDetector {
  private last: number | null = null;
  private start: number | null = null;
  constructor(private ms = 1000) {}
  update(n: number | null, now: number) {
    if (n === null) {
      this.reset();
      return { progress: 0, locked: false, number: null };
    }
    if (n !== this.last) {
      this.last = n;
      this.start = now;
      return { progress: 0, locked: false, number: n };
    }
    const progress = Math.min((now - (this.start ?? now)) / this.ms, 1);
    return { progress, locked: progress >= 1, number: n };
  }
  reset() {
    this.last = null;
    this.start = null;
  }
}

export type Question = { display: string; answer: number };

const randInt = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
const pickAnswer = (prev?: number) => {
  let n: number;
  do n = randInt(0, 10);
  while (n === prev);
  return n;
};

/** "normal" difficulty: addition and subtraction, answer 0..10 so it can be shown on two hands. */
export function generateQuestion(prev?: number): Question {
  const answer = pickAnswer(prev);
  if (Math.random() < 0.5) {
    const a = randInt(0, answer);
    return { display: `${a} + ${answer - a}`, answer };
  }
  const b = randInt(0, 10 - answer);
  return { display: `${answer + b} − ${b}`, answer };
}

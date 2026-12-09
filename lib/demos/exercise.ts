import type { Landmark2D } from "@/lib/vision/types";

/**
 * Rep counter ported from PermaFit (`public/script.js`, `Exercise`), itself a port of Workout-Trainer.
 * Same joint triplets, angle ranges, form checks and tempo state machine
 * (down → going_up → hold → going_down → down). A rep is "good" only if form held and tempo was within
 * tolerance. Angles are measured in pixels (x scaled by the frame's aspect), as in the original.
 */

type Check =
  | { type: "angle"; lm: [number, number, number]; threshold: number; when: "above" | "below"; feedback: string }
  | { type: "visibility"; lm: number[]; feedback: string };

export type ExerciseId = "squat" | "bicep_curl";

type Config = {
  label: string;
  hint: string;
  lm: [number, number, number];
  range: [number, number];
  timing: { concentric: number; hold: number; eccentric: number; tolerance: number };
  checks: Check[];
  visibility: { lm: number[]; feedback: string };
};

export const EXERCISES: Record<ExerciseId, Config> = {
  squat: {
    label: "Squat",
    hint: "Stand side-on, right side to the camera, whole body in frame",
    lm: [24, 26, 28],
    range: [90, 175],
    timing: { concentric: 1, hold: 1, eccentric: 1, tolerance: 0.5 },
    checks: [
      { type: "angle", lm: [12, 24, 26], threshold: 80, when: "below", feedback: "KEEP CHEST UP" },
      { type: "angle", lm: [24, 26, 28], threshold: 80, when: "below", feedback: "SQUAT TOO DEEP" },
      { type: "visibility", lm: [12, 24, 26, 28], feedback: "KEEP WHOLE RIGHT BODY VISIBLE" },
    ],
    visibility: { lm: [12, 24, 26, 28, 32], feedback: "SHOW RIGHT FULL BODY" },
  },
  bicep_curl: {
    label: "Bicep curl",
    hint: "Right arm and hip in frame; keep the elbow pinned",
    lm: [12, 14, 16],
    range: [40, 160],
    timing: { concentric: 2, hold: 1, eccentric: 2, tolerance: 0.5 },
    checks: [
      { type: "angle", lm: [24, 12, 14], threshold: 30, when: "above", feedback: "PIN YOUR ELBOW" },
      { type: "visibility", lm: [12, 14, 16, 24], feedback: "KEEP RIGHT UPPER BODY VISIBLE" },
    ],
    visibility: { lm: [12, 14, 16, 24], feedback: "SHOW RIGHT UPPER BODY" },
  },
};

type P = { x: number; y: number };

export function angle(p1: P, p2: P, p3: P) {
  const r = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
  let a = Math.abs((r * 180) / Math.PI);
  if (a > 180) a = 360 - a;
  return a;
}

const visible = (lm: Landmark2D[], ids: number[], t = 0.7) => ids.every((i) => lm[i] && lm[i].v >= t);

export type RepState = {
  per: number;
  good: number;
  bad: number;
  form: string;
  speed: string;
  stage: "down" | "going_up" | "hold" | "going_down";
  /** Visibility prompt when the required joints aren't in view; counting pauses. */
  prompt: string | null;
};

const WARN = ["TOO FAST", "TOO SLOW", "HOLD AT TOP"];
const FINAL = ["GOOD REP!", "BAD TIMING", "REP RESET", ...WARN];

export class RepCounter {
  private c: Config;
  private stage: RepState["stage"] = "down";
  private stageStart = 0;
  private feedbackAt = 0;
  private timingGood = true;
  good = 0;
  bad = 0;
  private form = "START";
  private speed = "START";

  constructor(id: ExerciseId) {
    this.c = EXERCISES[id];
  }

  update(raw: Landmark2D[], aspect: number, nowMs: number): RepState {
    const now = nowMs / 1000;
    if (!this.stageStart) this.stageStart = this.feedbackAt = now;
    const lm = raw.map((p) => ({ ...p, x: p.x * aspect }));
    const base = { good: this.good, bad: this.bad, stage: this.stage };

    if (!visible(lm, this.c.visibility.lm)) {
      return { ...base, per: 0, form: this.form, speed: this.speed, prompt: this.c.visibility.feedback };
    }

    const [a, b, cc] = this.c.lm;
    const ang = angle(lm[a], lm[b], lm[cc]);
    const [lo, hi] = this.c.range;
    const per = Math.max(0, Math.min(100, ((ang - lo) * -100) / (hi - lo) + 100));

    let formGood = true;
    this.form = "GOOD";
    for (const ch of this.c.checks) {
      if (ch.type === "visibility") {
        if (!visible(lm, ch.lm)) {
          this.form = ch.feedback;
          formGood = false;
          break;
        }
      } else {
        const v = angle(lm[ch.lm[0]], lm[ch.lm[1]], lm[ch.lm[2]]);
        if (ch.when === "above" ? v > ch.threshold : v < ch.threshold) {
          this.form = ch.feedback;
          formGood = false;
          break;
        }
      }
    }

    const { concentric, hold, eccentric, tolerance } = this.c.timing;
    const elapsed = now - this.stageStart;
    const moving = this.stage !== "down";
    if ((!formGood && moving) || (per <= 5 && (this.stage === "going_up" || this.stage === "hold"))) {
      this.stage = "down";
      this.speed = "REP RESET";
      this.feedbackAt = now;
    }

    const recentWarn = (s: number) => WARN.includes(this.speed) && now - this.feedbackAt < s;

    if (this.stage === "down") {
      if (!(FINAL.includes(this.speed) && now - this.feedbackAt < 1)) this.speed = "LIFT UP";
      if (per >= 10) {
        this.stage = "going_up";
        this.stageStart = now;
        this.timingGood = true;
      }
    } else if (this.stage === "going_up") {
      if (!recentWarn(0.5)) this.speed = "GO";
      if (per >= 90) {
        if (Math.abs(elapsed - concentric) > tolerance) {
          this.speed = elapsed < concentric ? "TOO FAST" : "TOO SLOW";
          this.feedbackAt = now;
          this.timingGood = false;
        }
        this.stage = "hold";
        this.stageStart = now;
      } else if (elapsed > concentric + tolerance) {
        this.speed = "TOO SLOW";
        this.timingGood = false;
      }
    } else if (this.stage === "hold") {
      if (!recentWarn(0.5)) this.speed = "HOLD";
      if (per < 90) {
        this.speed = "HOLD AT TOP";
        this.timingGood = false;
        this.feedbackAt = now;
        this.stage = "going_down";
        this.stageStart = now;
      } else if (elapsed >= hold) {
        this.stage = "going_down";
        this.stageStart = now;
      }
    } else {
      if (!recentWarn(0.5)) this.speed = "BACK SLOWLY";
      if (per <= 5) {
        if (Math.abs(elapsed - eccentric) > tolerance) {
          this.speed = elapsed < eccentric ? "TOO FAST" : "TOO SLOW";
          this.timingGood = false;
        }
        if (this.timingGood && formGood) {
          this.good++;
          this.speed = "GOOD REP!";
        } else {
          this.bad++;
          if (!WARN.includes(this.speed)) this.speed = "BAD TIMING";
        }
        this.feedbackAt = now;
        this.stage = "down";
      }
    }
    return { per, good: this.good, bad: this.bad, form: this.form, speed: this.speed, stage: this.stage, prompt: null };
  }
}

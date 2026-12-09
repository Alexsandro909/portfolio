import type { Landmark2D } from "./types";

export type HeroGesture = "point" | "grab" | "scatter";

const d = (a: Landmark2D, b: Landmark2D) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Reads one hand for the hero: a pinch (thumb tip on index tip) grabs, an open palm scatters, anything
 * else points with the index fingertip. Distances are relative to palm size, so it works near or far.
 * Returns the gesture and where it acts, in normalised (unmirrored) camera coordinates.
 */
export function readHand(h: Landmark2D[]): { kind: HeroGesture; x: number; y: number } {
  const palm = d(h[0], h[9]) || 1e-3;
  if (d(h[4], h[8]) / palm < 0.35) return { kind: "grab", x: (h[4].x + h[8].x) / 2, y: (h[4].y + h[8].y) / 2 };
  const extended = [8, 12, 16, 20].every((tip) => d(h[tip], h[0]) > d(h[tip - 2], h[0]) * 1.15);
  if (extended && d(h[4], h[17]) > d(h[3], h[17])) {
    const c = [0, 5, 9, 13, 17].reduce((s, i) => ({ x: s.x + h[i].x / 5, y: s.y + h[i].y / 5 }), { x: 0, y: 0 });
    return { kind: "scatter", ...c };
  }
  return { kind: "point", x: h[8].x, y: h[8].y };
}

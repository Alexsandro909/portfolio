import { HAND_EDGES, POSE_EDGES, type Landmark2D } from "./types";

/**
 * Maps normalised camera coordinates onto a canvas that shows the video mirrored and `object-fit: cover`,
 * so overlays line up with what the visitor sees.
 */
export function coverMapper(canvas: HTMLCanvasElement, vw: number, vh: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  const s = Math.max(cw / (vw || 1), ch / (vh || 1));
  const ox = (cw - vw * s) / 2;
  const oy = (ch - vh * s) / 2;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  return {
    ctx,
    w: cw,
    h: ch,
    /** Mirrored: the visitor's right hand appears on the right, like a mirror. */
    map: (p: { x: number; y: number }) => [cw - (ox + p.x * vw * s), oy + p.y * vh * s] as const,
  };
}

export type Style = { line: string; joint: string; accent?: string; width?: number; r?: number };

export function readColors(el: Element) {
  const cs = getComputedStyle(el);
  return {
    accent: cs.getPropertyValue("--accent").trim() || "#c6ff3d",
    text: cs.getPropertyValue("--text").trim() || "#ededef",
    muted: cs.getPropertyValue("--text-muted").trim() || "#8b8b93",
    bad: "#ff5c5c",
  };
}

type Map = (p: { x: number; y: number }) => readonly [number, number];

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  map: Map,
  pts: Landmark2D[],
  edges: [number, number][],
  st: Style,
  minVis = 0,
  joints?: number[],
) {
  ctx.lineWidth = st.width ?? 2;
  ctx.strokeStyle = st.line;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const [a, b] of edges) {
    if (!pts[a] || !pts[b] || pts[a].v < minVis || pts[b].v < minVis) continue;
    const [x1, y1] = map(pts[a]);
    const [x2, y2] = map(pts[b]);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.fillStyle = st.joint;
  const r = st.r ?? 3;
  for (const i of joints ?? pts.map((_, k) => k)) {
    const p = pts[i];
    if (!p || p.v < minVis) continue;
    const [x, y] = map(p);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export const drawHand = (ctx: CanvasRenderingContext2D, map: Map, pts: Landmark2D[], st: Style) =>
  drawSkeleton(ctx, map, pts, HAND_EDGES, st);

const POSE_JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
export const drawPose = (ctx: CanvasRenderingContext2D, map: Map, pts: Landmark2D[], st: Style) =>
  drawSkeleton(ctx, map, pts, POSE_EDGES, st, 0.5, POSE_JOINTS);

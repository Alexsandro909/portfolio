/** A landmark in normalised image coordinates (0..1, unmirrored camera frame). `v` = visibility. */
export type Landmark2D = { x: number; y: number; z: number; v: number };

export type VisionNeeds = { hands?: boolean; pose?: boolean; face?: boolean };

export type VisionFrame = {
  /** performance.now() of the frame. */
  t: number;
  width: number;
  height: number;
  /** Up to two hands, 21 landmarks each. */
  hands: Landmark2D[][];
  /** 33 BlazePose landmarks, or null. */
  pose: Landmark2D[] | null;
  /** 478 face-mesh landmarks, or null. */
  face: Landmark2D[] | null;
  /** Which requested models have finished loading. */
  ready: { hands: boolean; pose: boolean; face: boolean };
};

/**
 * off: never asked, or switched off · starting: asking permission / loading · on: camera live
 * idle: vision mode is on but nothing on this page uses the camera, so it's released
 * denied / error / unsupported: couldn't start
 */
export type VisionStatus = "off" | "starting" | "on" | "idle" | "denied" | "error" | "unsupported";

export const HAND_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

/** Upper and lower body, without the face mesh points. */
export const POSE_EDGES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30],
];

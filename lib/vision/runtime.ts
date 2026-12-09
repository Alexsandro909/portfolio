import type { FaceLandmarker, HandLandmarker, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { Landmark2D, VisionFrame, VisionNeeds } from "./types";

/**
 * MediaPipe Tasks, self-hosted under /models (see scripts/fetch-models.mjs). This module is only ever
 * imported dynamically, once someone turns vision mode on, so the 150 KB bundle and 15 MB WASM never touch
 * a visitor who doesn't.
 */

const BASE = "/models";

export type Runtime = {
  detect(video: HTMLVideoElement, needs: VisionNeeds, now: number): VisionFrame;
  /** Loads the models `needs` asks for; resolves once they're ready. */
  prepare(needs: VisionNeeds): Promise<void>;
  close(): void;
};

export async function createRuntime(): Promise<Runtime> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks(`${BASE}/wasm`);

  // GPU where it works, CPU otherwise (some mobile GPUs and headless browsers refuse the GL delegate).
  async function make<T>(create: (delegate: "GPU" | "CPU") => Promise<T>): Promise<T> {
    try {
      return await create("GPU");
    } catch {
      return await create("CPU");
    }
  }

  let hands: Promise<HandLandmarker> | null = null;
  let pose: Promise<PoseLandmarker> | null = null;
  let handsReady: HandLandmarker | null = null;
  let poseReady: PoseLandmarker | null = null;
  let face: Promise<FaceLandmarker> | null = null;
  let faceReady: FaceLandmarker | null = null;
  let lastFace: Landmark2D[] | null = null;
  let faceTick = 0;
  let lastTs = -1;

  const loadHands = () =>
    (hands ??= make((delegate) =>
      vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${BASE}/hand_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      }),
    ).then((h) => (handsReady = h)));

  const loadPose = () =>
    (pose ??= make((delegate) =>
      vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${BASE}/pose_landmarker_lite.task`, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
      }),
    ).then((p) => (poseReady = p)));

  const loadFace = () =>
    (face ??= make((delegate) =>
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${BASE}/face_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
      }),
    ).then((f) => (faceReady = f)));

  const strip = (pts: { x: number; y: number; z: number; visibility?: number }[]): Landmark2D[] =>
    pts.map((p) => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 1 }));

  return {
    async prepare(needs) {
      await Promise.all([needs.hands ? loadHands() : null, needs.pose ? loadPose() : null, needs.face ? loadFace() : null]);
    },
    detect(video, needs, now) {
      // MediaPipe requires strictly increasing timestamps across calls.
      const ts = Math.max(Math.round(now), lastTs + 1);
      lastTs = ts;
      const frame: VisionFrame = {
        t: now,
        width: video.videoWidth,
        height: video.videoHeight,
        hands: [],
        pose: null,
        face: null,
        ready: { hands: !!handsReady, pose: !!poseReady, face: !!faceReady },
      };
      if (needs.hands && handsReady) {
        const r = handsReady.detectForVideo(video, ts);
        frame.hands = r.landmarks.map(strip);
      }
      if (needs.pose && poseReady) {
        const r = poseReady.detectForVideo(video, ts);
        frame.pose = r.landmarks[0] ? strip(r.landmarks[0]) : null;
      }
      // The face moves least and its model is the costliest, so it runs every other frame.
      if (needs.face && faceReady) {
        if (faceTick++ % 2 === 0 || !lastFace) {
          const r = faceReady.detectForVideo(video, ts);
          lastFace = r.faceLandmarks[0] ? strip(r.faceLandmarks[0]) : null;
        }
        frame.face = lastFace;
      }
      return frame;
    },
    close() {
      faceReady?.close();
      handsReady?.close();
      poseReady?.close();
    },
  };
}

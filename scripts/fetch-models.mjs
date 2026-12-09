// Puts the MediaPipe runtime and models in public/models so the site never calls a third party at runtime.
// The WASM comes from the pinned npm package; the .task models are downloaded once and kept (gitignored).
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public", "models");
const wasmSrc = path.join(path.dirname(createRequire(import.meta.url).resolve("@mediapipe/tasks-vision")), "wasm");

const MODELS = {
  "hand_landmarker.task":
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  "face_landmarker.task":
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  "pose_landmarker_lite.task":
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
};

const exists = (p) => stat(p).then((s) => s.size > 0, () => false);

await mkdir(path.join(out, "wasm"), { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  await copyFile(path.join(wasmSrc, f), path.join(out, "wasm", f));
}
for (const [name, url] of Object.entries(MODELS)) {
  const dest = path.join(out, name);
  if (await exists(dest)) continue;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
  console.log(`fetched ${name}`);
}
console.log("models ready in public/models");

"""Build the About-page portrait: background removed, grayscale, 4:5 crop,
plus precomputed face landmarks (no model runs in the browser).

Usage (needs rembg, mediapipe, pillow, numpy):
  python scripts/portrait.py assets/source/photo.png <face_landmarker.task> public/media/about

Writes portrait.webp and src/data/portrait-landmarks.json.
"""

import json
import sys
from pathlib import Path

import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions, FaceLandmarksConnections as C
from PIL import Image
from rembg import remove

src, model, out_dir = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
out_dir.mkdir(parents=True, exist_ok=True)
data_dir = Path("src/data") if Path("src").exists() else Path("lib/data")
data_dir.mkdir(parents=True, exist_ok=True)

photo = Image.open(src).convert("RGB")

# 1. Landmarks on the original colour photo (best detection quality).
landmarker = FaceLandmarker.create_from_options(
    FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=model), num_faces=1)
)
result = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(photo)))
if not result.face_landmarks:
    sys.exit("No face found")
pts = result.face_landmarks[0]

# 2. Cut out the subject, then crop to 4:5 around the head/shoulders.
cut = remove(photo)  # RGBA
W, H = cut.size
crop_w = W
crop_h = round(crop_w * 5 / 4)
top = max(0, min(H - crop_h, 0))
box = (0, top, crop_w, top + crop_h) if crop_h <= H else (0, 0, W, H)
cut = cut.crop(box)
cw, ch = cut.size

# 3. Grayscale with alpha kept; slight contrast lift for the dark theme.
r, g, b, a = cut.split()
gray = Image.merge("RGB", (r, g, b)).convert("L").point(lambda v: min(255, int((v - 128) * 1.08 + 136)))
final = Image.merge("LA", (gray, a)).convert("RGBA")
final = final.resize((900, round(900 * ch / cw)), Image.LANCZOS)
final.save(out_dir / "portrait.webp", "WEBP", quality=82, method=6)

# 4. Landmarks → crop space, normalised 0..1, only contour connections (readable, not a mesh blob).
def to_crop(p):
    return (round((p.x * W - box[0]) / cw, 4), round((p.y * H - box[1]) / ch, 4))

groups = {
    "oval": C.FACE_LANDMARKS_FACE_OVAL,
    "brows": C.FACE_LANDMARKS_LEFT_EYEBROW + C.FACE_LANDMARKS_RIGHT_EYEBROW,
    "eyes": C.FACE_LANDMARKS_LEFT_EYE + C.FACE_LANDMARKS_RIGHT_EYE,
    "irises": C.FACE_LANDMARKS_LEFT_IRIS + C.FACE_LANDMARKS_RIGHT_IRIS,
    "nose": C.FACE_LANDMARKS_NOSE,
    "lips": C.FACE_LANDMARKS_LIPS,
}
used = sorted({i for conns in groups.values() for c in conns for i in (c.start, c.end)})
index = {orig: n for n, orig in enumerate(used)}
payload = {
    "aspect": round(cw / ch, 4),
    "points": [to_crop(pts[i]) for i in used],
    "lines": {k: [[index[c.start], index[c.end]] for c in conns] for k, conns in groups.items()},
}
(data_dir / "portrait-landmarks.json").write_text(json.dumps(payload, separators=(",", ":")))
print(f"portrait {final.size}, {len(used)} landmarks, crop {box}")

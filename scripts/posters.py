"""Extract real model output for project posters → JSON (coordinates only, no imagery).

Usage: python -I posters.py <src_dir> <models_dir> <out_json>
"""
import json
import math
import sys
import wave
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import (
    HandLandmarker, HandLandmarkerOptions, HandLandmarksConnections,
    PoseLandmarker, PoseLandmarkerOptions, PoseLandmarksConnections,
)

src, models, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
pose = PoseLandmarker.create_from_options(PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=str(models / "pose_landmarker_full.task"))))
hands = HandLandmarker.create_from_options(HandLandmarkerOptions(base_options=BaseOptions(model_asset_path=str(models / "hand_landmarker.task")), num_hands=2))

POSE_EDGES = [[c.start, c.end] for c in PoseLandmarksConnections.POSE_LANDMARKS]
HAND_EDGES = [[c.start, c.end] for c in HandLandmarksConnections.HAND_CONNECTIONS]


def load_image(name, crop=None):
    rgb = cv2.cvtColor(cv2.imread(str(src / name)), cv2.COLOR_BGR2RGB)
    if crop:
        h, w = rgb.shape[:2]
        x0, y0, x1, y1 = crop
        rgb = rgb[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
    return rgb


def load_frame(name, t):
    cap = cv2.VideoCapture(str(src / name))
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(n * t))
    ok, fr = cap.read()
    assert ok, name
    return cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)


def detect(rgb):
    img = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
    return pose.detect(img), hands.detect(img), rgb.shape[1] / rgb.shape[0]


def pts(lms, aspect, keep=None):
    """Landmarks → [x, y] in image space with x scaled by aspect (so geometry isn't squashed)."""
    return [[round(l.x * aspect, 4), round(l.y, 4)] if keep is None or i in keep else None for i, l in enumerate(lms)]


def angle(a, b, c):
    v1 = (a[0] - b[0], a[1] - b[1]); v2 = (c[0] - b[0], c[1] - b[1])
    cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (math.hypot(*v1) * math.hypot(*v2))
    return round(math.degrees(math.acos(max(-1, min(1, cos)))))


def finger_count(h, handed):
    tips, pips = [8, 12, 16, 20], [6, 10, 14, 18]
    n = sum(1 for t, p in zip(tips, pips) if h[t].y < h[p].y)
    thumb_out = (h[4].x < h[3].x) if handed == "Right" else (h[4].x > h[3].x)
    return n + (1 if thumb_out else 0)


result = {"edges": {"pose": POSE_EDGES, "hand": HAND_EDGES}}

# PermaFit — squatting figure (right half of the illustration), knee angle on the camera-facing side.
for crop in [(0.5, 0, 1, 1), (0.45, 0, 1, 1)]:
    pr, _, asp = detect(load_image("pf-squat.jpg", crop))
    if pr.pose_landmarks:
        break
if not pr.pose_landmarks:
    pr, _, asp = detect(load_image("pf-wall_push_up.jpg", (0, 0, 0.5, 1)))
lm = pr.pose_landmarks[0]
P = pts(lm, asp)
side = (23, 25, 27) if lm[25].visibility >= lm[26].visibility else (24, 26, 28)
result["permafit"] = {"aspect": asp, "pose": P, "joint": side[1], "angle": angle(P[side[0]], P[side[1]], P[side[2]]), "angleLabel": "knee"}

# Sign Language Translator — "happy": pose + both hands.
pr, hr, asp = detect(load_frame("hl-happy.mp4", 0.3))
result["sign-language-translator"] = {
    "aspect": asp, "label": "happy",
    "pose": pts(pr.pose_landmarks[0], asp),
    "hands": [pts(h, asp) for h in hr.hand_landmarks],
}

# HandLingo — "thank you" hand (+ upper body for context).
pr, hr, asp = detect(load_frame("hl-thank_you.mp4", 0.3))
result["handlingo"] = {
    "aspect": asp, "label": "thank you",
    "pose": pts(pr.pose_landmarks[0], asp, keep=set(range(0, 17))),
    "hands": [pts(h, asp) for h in hr.hand_landmarks],
}

# Math Gesture — open palm; finger count computed from landmarks.
pr, hr, asp = detect(load_frame("hl-hello.mp4", 0.3))
h = hr.hand_landmarks[0]
handed = hr.handedness[0][0].category_name
result["math-gesture"] = {"aspect": asp, "hands": [pts(h, asp)], "count": finger_count(h, handed)}

# FitFocus — side-view wall push-up (left figure).
pr, _, asp = detect(load_image("pf-wall_push_up.jpg", (0, 0, 0.5, 1)))
result["fitfocus"] = {"aspect": asp, "pose": pts(pr.pose_landmarks[0], asp)}

# Ramu — RMS envelope of the default (synthetic) voice reference.
with wave.open(str(src / "ramu-reference.wav")) as w:
    raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    if w.getnchannels() > 1:
        raw = raw.reshape(-1, w.getnchannels()).mean(axis=1)
bins = 96
env = np.array([np.sqrt(np.mean(c ** 2)) for c in np.array_split(raw, bins)])
env = env / env.max()
result["ramu"] = {"envelope": [round(float(v), 3) for v in env]}

out.write_text(json.dumps(result, separators=(",", ":")))
print({k: (v.get("angle"), v.get("count")) if isinstance(v, dict) else None for k, v in result.items() if k != "edges"})

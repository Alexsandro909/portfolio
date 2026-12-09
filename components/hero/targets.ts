import data from "@/lib/data/posters.json";

/**
 * Particle shapes for the hero, one per domain. Each is built from the same real model output as the
 * project posters (MediaPipe hand landmarks, Ramu's speech envelope), so the hero shows real data, not
 * decoration. Deterministic (seeded), so the server-rendered poster and the WebGL field agree.
 *
 * Coordinates live in a [-1, 1] square, y up. Every target is `count * 4` floats: x, y, z, accent (0..1).
 */

export const STAGES = [
  { id: "vision", label: "Vision", caption: "21 hand landmarks · MediaPipe" },
  { id: "3d", label: "3D", caption: "single image → mesh · 32 views" },
  { id: "voice", label: "Voice", caption: "wake word → spoken reply" },
] as const;

export type Targets = { hand: Float32Array; bottle: Float32Array; voice: Float32Array; seed: Float32Array };

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roughly normal (sum of uniforms), mean 0, sd ~ s. */
const gauss = (r: () => number, s: number) => (r() + r() + r() - 1.5) * s * 1.4;

function handTarget(count: number, r: () => number) {
  const { aspect, hands } = data["math-gesture"];
  const edges = data.edges.hand as [number, number][];
  const img = hands[0].map(([x, y]) => [x * aspect, -y]);
  // Stand the hand upright: wrist (0) → middle-finger knuckle (9) points straight up.
  const ang = Math.PI / 2 - Math.atan2(img[9][1] - img[0][1], img[9][0] - img[0][0]);
  const raw = img.map(([x, y]) => [x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang)]);
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const k = 1.6 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const pts = raw.map(([x, y]) => [(x - cx) * k, (y - cy) * k]);
  // Fingertips sit slightly forward of the palm, so the hand has some depth when it sways.
  const depth = (i: number) => (i === 0 ? -0.08 : ((i - 1) % 4) * 0.03);
  // The palm as a fan of triangles from the wrist.
  const palm = [[0, 1, 5], [0, 5, 9], [0, 9, 13], [0, 13, 17]];

  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const roll = r();
    let x: number, y: number, z: number, a = 0;
    if (roll < 0.14) {
      // Joint: a tight bright cluster, like a detected keypoint.
      const j = (r() * 21) | 0;
      x = pts[j][0] + gauss(r, 0.012);
      y = pts[j][1] + gauss(r, 0.012);
      z = depth(j);
      a = 1;
    } else if (roll < 0.92) {
      // Bone: points along the segment with a little thickness.
      const [p, q] = edges[(r() * edges.length) | 0];
      const t = r();
      x = pts[p][0] + (pts[q][0] - pts[p][0]) * t + gauss(r, 0.01);
      y = pts[p][1] + (pts[q][1] - pts[p][1]) * t + gauss(r, 0.01);
      z = depth(p) + (depth(q) - depth(p)) * t;
    } else {
      // Palm: sparse fill between the palm landmarks.
      const [i1, i2, i3] = palm[(r() * palm.length) | 0];
      const a1 = pts[i1], a2 = pts[i2], a3 = pts[i3];
      let u = r(), v = r();
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      x = a1[0] + (a2[0] - a1[0]) * u + (a3[0] - a1[0]) * v;
      y = a1[1] + (a2[1] - a1[1]) * u + (a3[1] - a1[1]) * v;
      z = -0.04 + gauss(r, 0.01);
    }
    out.set([x, y, z, a], i * 4);
  }
  return out;
}

function bottleTarget(count: number, r: () => number) {
  // Same lathe profile as the Bottle Benchmark poster: [height, radius].
  const profile = [[0, 9], [3, 10], [14, 10], [20, 9.6], [24, 8], [28, 5.2], [31, 3.4], [36, 3.2], [37, 3.8], [38.5, 3.8]];
  const H = 38.5;
  const k = 1.5 / H;
  const radiusAt = (h: number) => {
    for (let i = 1; i < profile.length; i++) {
      if (h <= profile[i][0]) {
        const [h0, r0] = profile[i - 1];
        const [h1, r1] = profile[i];
        return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0 || 1);
      }
    }
    return profile[profile.length - 1][1];
  };
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const roll = r();
    let x: number, y: number, z: number, a = 0;
    if (roll < 0.12) {
      // 32 camera positions on an orbit around the asset (accent).
      const cam = (r() * 32) | 0;
      const t = (cam / 32) * Math.PI * 2;
      x = Math.cos(t) * 0.95 + gauss(r, 0.008);
      z = Math.sin(t) * 0.95 + gauss(r, 0.008);
      y = 0.02 + gauss(r, 0.008);
      a = 1;
    } else if (roll < 0.22) {
      // The orbit path itself, faint.
      const t = r() * Math.PI * 2;
      x = Math.cos(t) * 0.95;
      z = Math.sin(t) * 0.95;
      y = 0.02;
    } else {
      // Surface of the bottle; denser along profile rings, like a wireframe.
      const ring = r() < 0.35;
      const h = ring ? profile[(r() * profile.length) | 0][0] : r() * H;
      const t = r() * Math.PI * 2;
      const rad = radiusAt(h) * k;
      x = Math.cos(t) * rad;
      z = Math.sin(t) * rad;
      y = h * k - 0.75;
      if (!ring) {
        x += gauss(r, 0.004);
        z += gauss(r, 0.004);
      }
    }
    out.set([x, y, z, a], i * 4);
  }
  return out;
}

function voiceTarget(count: number, r: () => number) {
  // Ramu's real speech envelope, wrapped into a ring of bars. Accent = the part already "heard".
  const env = data.ramu.envelope;
  const bars = env.length;
  const R0 = 0.42;
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const roll = r();
    let x: number, y: number, a = 0;
    if (roll < 0.8) {
      const b = (r() * bars) | 0;
      const t = (b / bars) * Math.PI * 2 + Math.PI / 2;
      const len = 0.03 + env[b] * 0.5;
      const d = R0 + r() * len;
      const w = gauss(r, 0.006);
      x = Math.cos(t) * d - Math.sin(t) * w;
      y = Math.sin(t) * d + Math.cos(t) * w;
      // 0.75 = accent colour without the keypoint emphasis (size, full opacity).
      a = b < bars * 0.58 ? 0.75 : 0;
    } else {
      // Inner ring.
      const t = r() * Math.PI * 2;
      const d = R0 - 0.04 + gauss(r, 0.004);
      x = Math.cos(t) * d;
      y = Math.sin(t) * d;
    }
    out.set([x, y, gauss(r, 0.02), a], i * 4);
  }
  return out;
}

export function buildTargets(count: number, seed = 7): Targets {
  // Independent streams per target, so the hand looks the same whatever the particle count.
  const hand = handTarget(count, mulberry32(seed));
  const bottle = bottleTarget(count, mulberry32(seed + 1));
  const voice = voiceTarget(count, mulberry32(seed + 2));
  const rs = mulberry32(seed + 3);
  const s = new Float32Array(count * 4);
  for (let i = 0; i < s.length; i++) s[i] = rs();
  return { hand, bottle, voice, seed: s };
}

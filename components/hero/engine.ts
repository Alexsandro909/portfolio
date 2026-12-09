import { buildTargets } from "./targets";

/**
 * The hero particle field: one WebGL2 draw call of GL_POINTS. Every particle carries its position in all
 * three shapes; the vertex shader blends between them, so the CPU only updates a handful of uniforms per
 * frame. Plain WebGL2 rather than three.js: one points shader doesn't justify ~150 KB of library.
 */

const VERT = /* glsl */ `#version 300 es
in vec4 aHand;
in vec4 aBottle;
in vec4 aVoice;
in vec4 aSeed;
uniform float uProgress;
uniform float uTime;
uniform float uSize;
uniform float uMouseOn;
uniform vec2 uCenter;
uniform vec2 uScale;
uniform vec2 uMouse;
uniform vec2 uAspect;
uniform vec2 uForce;
uniform float uForceK;
out float vAccent;
out float vAlpha;

vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
float ease(float t) { return t * t * (3.0 - 2.0 * t); }

void main() {
  vec3 hand = rotY(aHand.xyz, sin(uTime * 0.4) * 0.22);
  vec3 bottle = rotX(rotY(aBottle.xyz, uTime * 0.35), 0.32);
  vec3 voice = aVoice.xyz;
  float r = length(voice.xy);
  if (r > 0.42) {
    // Bars breathe as if the assistant were speaking.
    float k = 0.7 + 0.3 * sin(uTime * 2.6 + atan(voice.y, voice.x) * 3.0);
    voice.xy *= (0.42 + (r - 0.42) * k) / r;
  }

  float stagger = aSeed.x * 0.35;
  float e1 = ease(clamp((clamp(uProgress, 0.0, 1.0) - stagger) / 0.65, 0.0, 1.0));
  float e2 = ease(clamp((clamp(uProgress - 1.0, 0.0, 1.0) - stagger) / 0.65, 0.0, 1.0));
  vec3 p = mix(mix(hand, bottle, e1), voice, e2);
  float accent = mix(mix(aHand.w, aBottle.w, e1), aVoice.w, e2);

  // Particles in flight arc outward a little instead of sliding in straight lines.
  float flight = sin(3.14159 * e1) + sin(3.14159 * e2);
  p += (aSeed.yzw - 0.5) * 0.22 * flight;
  p += 0.006 * sin(uTime * 0.7 + aSeed.xyz * 6.2831);

  float persp = 1.0 / (1.0 - p.z * 0.35);
  vec2 ndc = uCenter + p.xy * uScale * persp;

  // The cursor gently pushes particles aside.
  vec2 d = (ndc - uMouse) * uAspect;
  float dist = length(d);
  float push = uMouseOn * (1.0 - smoothstep(0.0, 0.16, dist)) * 0.05;
  ndc += (d / max(dist, 1e-4)) / uAspect * push;

  // Vision mode. uForceK > 0: pull toward the hand (fingertip, or a pinch = strong grab);
  // uForceK < 0: an open palm blows particles outward.
  vec2 fd = (ndc - uForce) * uAspect;
  float fdist = length(fd);
  if (uForceK > 0.0) {
    float reach = mix(0.36, 0.6, clamp(uForceK - 0.85, 0.0, 1.0));
    float pull = (1.0 - smoothstep(reach * 0.35, reach, fdist)) * min(uForceK, 0.94) * (0.7 + 0.3 * aSeed.z);
    ndc = mix(ndc, uForce + (fd / uAspect) * 0.18, pull);
  } else if (uForceK < 0.0) {
    float blow = (1.0 - smoothstep(0.0, 0.75, fdist)) * -uForceK * (0.2 + 0.18 * aSeed.y);
    ndc += (fd / max(fdist, 1e-4)) / uAspect * blow;
  }

  gl_Position = vec4(ndc, 0.0, 1.0);
  // accent: 1 = keypoint (bigger, opaque), 0.75 = accent colour only.
  float key = step(0.9, accent);
  gl_PointSize = uSize * (0.7 + 0.6 * aSeed.w) * persp * (1.0 + key * 0.6);
  vAccent = accent;
  vAlpha = mix((0.35 + 0.45 * aSeed.y) * clamp(persp, 0.75, 1.2), 1.0, key);
}`;

const FRAG = /* glsl */ `#version 300 es
precision mediump float;
in float vAccent;
in float vAlpha;
uniform vec3 uBase;
uniform vec3 uAccent;
out vec4 outColor;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float a = (1.0 - smoothstep(0.35, 1.0, d)) * vAlpha;
  vec3 col = mix(uBase, uAccent, step(0.5, vAccent));
  outColor = vec4(col * a, a);
}`;

export type FieldInput = {
  /** 0 = hand, 1 = bottle, 2 = voice ring. */
  progress: number;
  /** Pointer in canvas NDC, or null when there's no mouse over the page. */
  mouse: [number, number] | null;
  /** Vision mode hand, in figure units (stage box = -1..1, y up). */
  force: { x: number; y: number; kind: "point" | "grab" | "scatter" } | null;
};

export type Field = { start(): void; stop(): void; layout(): void; setColors(base: string, accent: string): void; destroy(): void };

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

function parseColor(css: string): [number, number, number] {
  const hex = css.trim().replace("#", "");
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  const n = parseInt(full.slice(0, 6), 16);
  return Number.isNaN(n) ? [0.6, 0.6, 0.6] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Returns null when WebGL2 isn't available, so the caller keeps the static poster.
 * `stage` is the DOM box the figure should fill; `input` is read every frame.
 */
export function createField(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  count: number,
  input: () => FieldInput,
  onFirstFrame: () => void,
): Field | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;

  const prog = gl.createProgram()!;
  try {
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }
  gl.useProgram(prog);

  const t = buildTargets(count);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffers: WebGLBuffer[] = [];
  for (const [name, arr] of [["aHand", t.hand], ["aBottle", t.bottle], ["aVoice", t.voice], ["aSeed", t.seed]] as const) {
    const buf = gl.createBuffer()!;
    buffers.push(buf);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
  }

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uProgress = u("uProgress"), uTime = u("uTime"), uSize = u("uSize"), uMouseOn = u("uMouseOn");
  const uCenter = u("uCenter"), uScale = u("uScale"), uMouse = u("uMouse"), uAspect = u("uAspect");
  const uBase = u("uBase"), uAccent = u("uAccent");
  const uForce = u("uForce"), uForceK = u("uForceK");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let raf = 0;
  let running = false;
  let first = true;
  let progress = input().progress;
  const mouse = [0, 0];
  let mouseOn = 0;
  const force = [0, 0];
  let forceK = 0;
  const fig = { cx: 0, cy: 0, sx: 1, sy: 1 };
  const t0 = performance.now();

  const layout = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const c = canvas.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const side = Math.min(s.width, s.height);
    fig.cx = ((s.left + s.width / 2 - c.left) / c.width) * 2 - 1;
    fig.cy = 1 - ((s.top + s.height / 2 - c.top) / c.height) * 2;
    // One figure unit = half the stage box.
    fig.sx = side / c.width;
    fig.sy = side / c.height;
    gl.uniform2f(uCenter, fig.cx, fig.cy);
    gl.uniform2f(uScale, fig.sx, fig.sy);
    gl.uniform2f(uAspect, c.width / c.height, 1);
    // Point size scales gently with the figure so 8k particles on a phone don't look sparse.
    gl.uniform1f(uSize, Math.max(1.4, Math.min(2.6, side / 220)) * dpr * (count < 12000 ? 1.25 : 1));
  };

  const frame = (now: number) => {
    const inp = input();
    progress += (inp.progress - progress) * 0.12;
    if (inp.mouse) {
      mouse[0] += (inp.mouse[0] - mouse[0]) * 0.25;
      mouse[1] += (inp.mouse[1] - mouse[1]) * 0.25;
    }
    mouseOn += ((inp.mouse ? 1 : 0) - mouseOn) * 0.08;
    const f = inp.force;
    if (f) {
      const tx = fig.cx + f.x * fig.sx;
      const ty = fig.cy + f.y * fig.sy;
      // Snap on the first frame a hand appears, then follow smoothly.
      const k = Math.abs(forceK) < 0.02 ? 1 : 0.35;
      force[0] += (tx - force[0]) * k;
      force[1] += (ty - force[1]) * k;
    }
    const targetK = !f ? 0 : f.kind === "grab" ? 1.6 : f.kind === "scatter" ? -1 : 0.85;
    forceK += (targetK - forceK) * (f?.kind === "scatter" ? 0.2 : 0.1);

    gl.uniform1f(uProgress, progress);
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.uniform1f(uMouseOn, mouseOn);
    gl.uniform2f(uForce, force[0], force[1]);
    gl.uniform1f(uForceK, forceK);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
    if (first) {
      first = false;
      onFirstFrame();
    }
    raf = requestAnimationFrame(frame);
  };

  const field: Field = {
    start() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    layout,
    setColors(base, accent) {
      gl.uniform3fv(uBase, parseColor(base));
      gl.uniform3fv(uAccent, parseColor(accent));
    },
    destroy() {
      field.stop();
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    },
  };
  layout();
  return field;
}

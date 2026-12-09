"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Runtime } from "@/lib/vision/runtime";
import type { VisionFrame, VisionNeeds, VisionStatus } from "@/lib/vision/types";

/**
 * Vision mode: one camera, one MediaPipe runtime, shared by every demo on the site.
 *
 * - Opt-in only (`enable()` from a click). One permission grant covers every page.
 * - The camera runs only while something on the current page subscribes; otherwise it's released
 *   (after a short grace period, so a route change doesn't flicker it off and on).
 * - Hidden tab → camera released; back → resumed.
 * - Each subscriber says which models it needs; the loop runs only those.
 */

type Sub = { needs: VisionNeeds; feed: boolean; passive: boolean; cb: (f: VisionFrame) => void };

type Ctx = {
  status: VisionStatus;
  enabled: boolean;
  stream: MediaStream | null;
  enable(): void;
  disable(): void;
  /** True while some subscriber shows its own camera feed (the floating preview then hides). */
  feedShown: boolean;
  subscribe(sub: Sub): () => void;
};

const VisionContext = createContext<Ctx | null>(null);

export function useVision() {
  const ctx = useContext(VisionContext);
  if (!ctx) throw new Error("useVision outside VisionProvider");
  return ctx;
}

/**
 * Receive landmark frames while `active`. `feed` = this component shows the camera image itself.
 * `passive` subscribers get frames but don't keep the camera on.
 */
export function useVisionFrames(
  needs: VisionNeeds,
  onFrame: (f: VisionFrame) => void,
  { active = true, feed = false, passive = false }: { active?: boolean; feed?: boolean; passive?: boolean } = {},
) {
  const { subscribe } = useVision();
  const cb = useRef(onFrame);
  useEffect(() => {
    cb.current = onFrame;
  });
  const { hands, pose, face } = needs;
  useEffect(() => {
    if (!active) return;
    return subscribe({ needs: { hands, pose, face }, feed, passive, cb: (f) => cb.current(f) });
  }, [active, hands, pose, face, feed, passive, subscribe]);
}

const RELEASE_GRACE_MS = 1500;
const MIN_FRAME_MS = 30;

export function VisionProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [failure, setFailure] = useState<"denied" | "error" | "unsupported" | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [active, setActive] = useState(0); // non-passive subscribers
  const [feeds, setFeeds] = useState(0);
  const [hidden, setHidden] = useState(false);

  const subs = useRef(new Set<Sub>());
  const video = useRef<HTMLVideoElement>(null);
  const runtime = useRef<Promise<Runtime> | null>(null);
  const ready = useRef<Runtime | null>(null);
  const needsKey = useRef("");

  const recount = useCallback(() => {
    let a = 0;
    let f = 0;
    for (const s of subs.current) {
      if (!s.passive) a++;
      if (s.feed) f++;
    }
    setActive(a);
    setFeeds(f);
  }, []);

  const unionNeeds = (): VisionNeeds => {
    const n: VisionNeeds = {};
    for (const s of subs.current) {
      if (s.needs.hands) n.hands = true;
      if (s.needs.pose) n.pose = true;
      if (s.needs.face) n.face = true;
    }
    return n;
  };

  const subscribe = useCallback(
    (sub: Sub) => {
      subs.current.add(sub);
      recount();
      return () => {
        subs.current.delete(sub);
        recount();
      };
    },
    [recount],
  );

  const enable = useCallback(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setFailure("unsupported");
      return;
    }
    setFailure(null);
    setEnabled(true);
  }, []);
  const disable = useCallback(() => {
    setEnabled(false);
    setFailure(null);
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const want = enabled && active > 0 && !hidden && !failure;

  // Acquire / release the camera.
  useEffect(() => {
    if (!want) {
      if (!stream) return;
      const t = setTimeout(() => {
        stream.getTracks().forEach((tr) => tr.stop());
        setStream(null);
      }, enabled && !hidden ? RELEASE_GRACE_MS : 0);
      return () => clearTimeout(t);
    }
    if (stream) return;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((tr) => tr.stop());
        setStream(s);
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        setFailure(e?.name === "NotAllowedError" || e?.name === "SecurityError" ? "denied" : "error");
        setEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, [want, stream, enabled, hidden]);

  // Detection loop.
  useEffect(() => {
    const v = video.current;
    if (!stream || !v) return;
    let raf = 0;
    let stopped = false;
    let lastVideoTime = -1;
    let lastRun = 0;

    v.srcObject = stream;
    v.play().catch(() => {});

    runtime.current ??= import("@/lib/vision/runtime").then((m) => m.createRuntime());
    runtime.current.then(
      (rt) => (ready.current = rt),
      () => {
        runtime.current = null;
        setFailure("error");
        setEnabled(false);
      },
    );

    const tick = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      const rt = ready.current;
      if (!rt || v.readyState < 2 || v.currentTime === lastVideoTime || now - lastRun < MIN_FRAME_MS) return;
      const needs = unionNeeds();
      const key = `${!!needs.hands}${!!needs.pose}${!!needs.face}`;
      if (key !== needsKey.current) {
        needsKey.current = key;
        void rt.prepare(needs);
      }
      lastVideoTime = v.currentTime;
      lastRun = now;
      let frame: VisionFrame;
      try {
        frame = rt.detect(v, needs, now);
      } catch {
        return;
      }
      for (const s of subs.current) s.cb(frame);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      needsKey.current = "";
      v.srcObject = null;
    };
  }, [stream]);

  useEffect(() => () => ready.current?.close(), []);

  const status: VisionStatus = failure
    ? failure
    : !enabled
      ? "off"
      : stream
        ? "on"
        : want
          ? "starting"
          : "idle";

  const value = useMemo<Ctx>(
    () => ({ status, enabled, stream, enable, disable, feedShown: feeds > 0, subscribe }),
    [status, enabled, stream, enable, disable, feeds, subscribe],
  );

  return (
    <VisionContext.Provider value={value}>
      {children}
      {/* The model's input. Kept in the viewport (2px, transparent) so browsers don't pause it as offscreen. */}
      <video
        ref={video}
        muted
        playsInline
        aria-hidden
        className="pointer-events-none fixed bottom-0 left-0 size-[2px] opacity-0"
      />
    </VisionContext.Provider>
  );
}

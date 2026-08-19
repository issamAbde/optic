/**
 * Development-only performance counters for the try-on pipeline.
 *
 * All record* calls are no-ops in production builds (`import.meta.env.DEV`
 * is compile-time false, so Vite drops the bodies). Nothing here is allowed
 * to allocate on the camera/tracking hot path in production.
 */

export interface TryOnPerfSnapshot {
  trackingFps: number
  renderFps: number
  inferenceMs: number
  renderMs: number
  modelLoadMs: number | null
  glbLoadMs: number | null
  skippedTracking: number
  skippedRenders: number
}

const ENABLED = import.meta.env.DEV

function ema(prev: number, sample: number, alpha = 0.2): number {
  return prev === 0 ? sample : prev * (1 - alpha) + sample * alpha
}

let trackingFps = 0
let renderFps = 0
let inferenceMs = 0
let renderMs = 0
let modelLoadMs: number | null = null
let glbLoadMs: number | null = null
let skippedTracking = 0
let skippedRenders = 0
let lastTrackAt = 0
let lastRenderAt = 0

export function recordTrackingFrame(nowMs: number, inferMs: number): void {
  if (!ENABLED) return
  if (lastTrackAt > 0) {
    trackingFps = ema(trackingFps, 1000 / Math.max(1, nowMs - lastTrackAt))
  }
  lastTrackAt = nowMs
  inferenceMs = ema(inferenceMs, inferMs)
}

export function recordRenderFrame(nowMs: number, drawMs: number): void {
  if (!ENABLED) return
  if (lastRenderAt > 0) {
    renderFps = ema(renderFps, 1000 / Math.max(1, nowMs - lastRenderAt))
  }
  lastRenderAt = nowMs
  renderMs = ema(renderMs, drawMs)
}

export function recordSkippedTracking(): void {
  if (!ENABLED) return
  skippedTracking += 1
}

export function recordSkippedRender(): void {
  if (!ENABLED) return
  skippedRenders += 1
}

export function recordModelLoad(ms: number): void {
  if (!ENABLED) return
  modelLoadMs = ms
}

export function recordGlbLoad(ms: number): void {
  if (!ENABLED) return
  glbLoadMs = ms
}

export function resetTryOnPerf(): void {
  if (!ENABLED) return
  trackingFps = 0
  renderFps = 0
  inferenceMs = 0
  renderMs = 0
  skippedTracking = 0
  skippedRenders = 0
  lastTrackAt = 0
  lastRenderAt = 0
}

export function snapshotTryOnPerf(): TryOnPerfSnapshot {
  return {
    trackingFps,
    renderFps,
    inferenceMs,
    renderMs,
    modelLoadMs,
    glbLoadMs,
    skippedTracking,
    skippedRenders,
  }
}

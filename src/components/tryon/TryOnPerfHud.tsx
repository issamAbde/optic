import { useEffect, useState } from 'react'

import { snapshotTryOnPerf, type TryOnPerfSnapshot } from '../../tryon/perf'

const POLL_MS = 500

function fmt(value: number, digits = 0): string {
  if (!Number.isFinite(value) || value <= 0) return '—'
  return value.toFixed(digits)
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-white/55">{label}</span>
      <span className="tabular-nums text-white/90">{value}</span>
    </div>
  )
}

/**
 * Development-only counters. Polls a module snapshot at 2 Hz so the camera
 * loop never writes React state. Compiled out of production via the parent
 * `import.meta.env.DEV` gate.
 */
export function TryOnPerfHud() {
  const [snap, setSnap] = useState<TryOnPerfSnapshot>(() => snapshotTryOnPerf())

  useEffect(() => {
    const id = window.setInterval(() => {
      setSnap(snapshotTryOnPerf())
    }, POLL_MS)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div
      className="pointer-events-none absolute bottom-4 right-3 z-20 rounded-md bg-black/70 px-2.5 py-2 font-mono text-[10px] leading-4 text-white shadow-lg backdrop-blur sm:bottom-4 sm:right-4"
      aria-hidden="true"
    >
      <p className="mb-1 font-semibold tracking-wide text-white/80">TRY-ON PERF</p>
      <Row label="track fps" value={fmt(snap.trackingFps)} />
      <Row label="draw fps" value={fmt(snap.renderFps)} />
      <Row label="infer ms" value={fmt(snap.inferenceMs, 1)} />
      <Row label="draw ms" value={fmt(snap.renderMs, 1)} />
      <Row
        label="model ms"
        value={snap.modelLoadMs == null ? '—' : fmt(snap.modelLoadMs, 0)}
      />
      <Row
        label="glb ms"
        value={snap.glbLoadMs == null ? '—' : fmt(snap.glbLoadMs, 0)}
      />
      <Row label="skip trk" value={String(snap.skippedTracking)} />
      <Row label="skip draw" value={String(snap.skippedRenders)} />
    </div>
  )
}

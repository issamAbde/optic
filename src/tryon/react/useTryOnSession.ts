import { useCallback, useEffect, useRef, useState } from 'react'

import type { CameraPermissionState } from '../camera/mediaStream'
import { queryCameraPermission } from '../camera/mediaStream'
import { isTryOnCancelledError, toCameraErrorCode } from '../camera/errors'
import { DEFAULT_CAMERA_FACING } from '../config'
import { detectCapabilities } from '../support'
import type {
  CameraFacing,
  GlassesAssetStatus,
  ResolvedCalibration,
  TryOnCapabilities,
  TryOnEngine,
  TryOnEngineFactory,
  TryOnError,
  TryOnPhase,
  TryOnStatus,
} from '../types'

export interface UseTryOnSessionOptions {
  /**
   * Supplies the camera/tracking/rendering pipeline. Until one is provided,
   * starting a session resolves to an `engine_unavailable` error.
   */
  createEngine?: TryOnEngineFactory
}

export interface TryOnSession {
  phase: TryOnPhase
  capabilities: TryOnCapabilities | null
  /** Known camera permission, or `unknown` where the browser will not say. */
  permission: CameraPermissionState | null
  error: TryOnError | null
  /** Per-frame tracking quality; only meaningful while `phase` is `active`. */
  status: TryOnStatus | null
  /** 3D glasses asset; independent of face tracking. */
  assetStatus: GlassesAssetStatus
  /** Which camera the next or current session uses. */
  facing: CameraFacing
  /** Attached by `TryOnStage`, borrowed by the engine for the session. */
  videoRef: React.RefObject<HTMLVideoElement | null>
  overlayRef: React.RefObject<HTMLCanvasElement | null>
  sceneRef: React.RefObject<HTMLCanvasElement | null>
  start: () => void
  stop: () => void
  setFacing: (facing: CameraFacing) => void
  setCalibration: (calibration: ResolvedCalibration) => void
}

/**
 * Owns the lifecycle of a try-on session: capability detection, permission, and
 * the start and stop of the underlying engine.
 *
 * Deliberately holds no per-frame state. Tracking runs at camera frame rate and
 * must never drive React re-renders, so the engine reports only coarse status
 * transitions here and writes each frame straight to the canvas.
 *
 * The MediaStream is not stored here. It lives inside the engine, attached to
 * `videoRef.current.srcObject` for the lifetime of the session.
 */
export function useTryOnSession(
  options: UseTryOnSessionOptions = {},
): TryOnSession {
  const { createEngine } = options

  const [phase, setPhase] = useState<TryOnPhase>('checking')
  const [capabilities, setCapabilities] = useState<TryOnCapabilities | null>(null)
  const [permission, setPermission] = useState<CameraPermissionState | null>(null)
  const [error, setError] = useState<TryOnError | null>(null)
  const [status, setStatus] = useState<TryOnStatus | null>(null)
  const [assetStatus, setAssetStatus] = useState<GlassesAssetStatus>('idle')
  const [facing, setFacingState] = useState<CameraFacing>(DEFAULT_CAMERA_FACING)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const sceneRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<TryOnEngine | null>(null)
  const calibrationRef = useRef<ResolvedCalibration | null>(null)

  /**
   * Incremented on every start/stop so a slow engine boot that has since been
   * superseded — by a second click, or by unmount — cannot write stale state.
   */
  const runRef = useRef(0)
  const facingRef = useRef(facing)
  facingRef.current = facing

  useEffect(() => {
    let cancelled = false

    const result = detectCapabilities()
    setCapabilities(result)

    if (!result.supported) {
      setPhase('unsupported')
      return
    }

    setPhase('idle')

    void queryCameraPermission().then((state) => {
      if (cancelled) return
      setPermission(state)

      // A standing block is worth showing straight away rather than making the
      // user click through a request that cannot succeed.
      if (state === 'denied') {
        setError({ code: 'permission_denied' })
        setPhase('error')
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const stop = useCallback(() => {
    runRef.current += 1
    engineRef.current?.stop()
    setStatus(null)
    setAssetStatus('idle')
    setError(null)
    setPhase((current) =>
      current === 'unsupported' || current === 'checking' ? current : 'idle',
    )
  }, [])

  const start = useCallback(() => {
    if (!capabilities?.supported) return

    const run = (runRef.current += 1)
    setError(null)
    setStatus(null)
    setAssetStatus('idle')
    setPhase('starting')

    if (!createEngine) {
      setError({ code: 'engine_unavailable' })
      setPhase('error')
      return
    }

    void (async () => {
      try {
        // Resolve the engine without yielding when the factory is synchronous,
        // so getUserMedia still runs inside the click's user-gesture window.
        const created = engineRef.current ?? createEngine()
        const engine = created instanceof Promise ? await created : created
        const video = videoRef.current
        const overlay = overlayRef.current
        const scene = sceneRef.current

        if (run !== runRef.current) {
          if (engineRef.current !== engine) engine.dispose()
          return
        }

        if (!video || !overlay || !scene) {
          engine.dispose()
          setError({ code: 'unknown' })
          setPhase('error')
          return
        }

        engineRef.current = engine

        if (calibrationRef.current) {
          engine.setCalibration(calibrationRef.current)
        }

        await engine.start(
          { video, overlay, scene },
          {
            facing: facingRef.current,
            onStatusChange: (next) => {
              if (run === runRef.current) setStatus(next)
            },
            onAssetStatusChange: (next) => {
              if (run === runRef.current) setAssetStatus(next)
            },
            onFatalError: (cause) => {
              if (run !== runRef.current) return
              const code = toCameraErrorCode(cause)
              if (code === 'permission_denied') setPermission('denied')
              setError({ code, cause })
              setPhase('error')
            },
          },
        )

        if (run !== runRef.current) {
          engine.stop()
          return
        }

        // Reaching here means getUserMedia resolved, so permission is granted
        // even where the Permissions API refused to tell us.
        setPermission('granted')
        setPhase('active')
      } catch (cause) {
        if (run !== runRef.current) return
        if (isTryOnCancelledError(cause)) return
        const code = toCameraErrorCode(cause)
        if (code === 'permission_denied') setPermission('denied')
        setError({ code, cause })
        setPhase('error')
      }
    })()
  }, [capabilities, createEngine])

  const setFacing = useCallback((next: CameraFacing) => {
    setFacingState(next)
    facingRef.current = next

    const engine = engineRef.current
    if (!engine) return

    void engine.setFacing(next).catch((cause: unknown) => {
      if (isTryOnCancelledError(cause)) return
      setError({ code: toCameraErrorCode(cause), cause })
      setPhase('error')
    })
  }, [])

  const setCalibration = useCallback((calibration: ResolvedCalibration) => {
    calibrationRef.current = calibration
    engineRef.current?.setCalibration(calibration)
  }, [])

  useEffect(
    () => () => {
      // Unmount is the last chance to release the camera: navigating away from
      // the page would otherwise leave the hardware indicator on.
      runRef.current += 1
      engineRef.current?.dispose()
      engineRef.current = null
    },
    [],
  )

  return {
    phase,
    capabilities,
    permission,
    error,
    status,
    assetStatus,
    facing,
    videoRef,
    overlayRef,
    sceneRef,
    start,
    stop,
    setFacing,
    setCalibration,
  }
}

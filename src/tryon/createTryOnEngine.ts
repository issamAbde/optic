import { createCameraEngine } from './camera/cameraEngine'
import { DEFAULT_CALIBRATION } from './calibration'
import { FACE_DISTANCE_IPD } from './config'
import { recordModelLoad, recordSkippedRender, resetTryOnPerf } from './perf'
import type {
  CameraFacing,
  GlassesAssetStatus,
  ResolvedCalibration,
  TryOnEngine,
  TryOnEngineFactory,
  TryOnEngineMounts,
  TryOnEngineOptions,
  TryOnStatus,
} from './types'
import { createGlassesRenderer, type GlassesRenderer } from './render/glassesRenderer'
import {
  detectRenderQuality,
  trackingIntervalMs,
} from './render/quality'
import {
  drawTrackingDebug,
  isTrackingDebugEnabled,
} from './tracking/debugDraw'
import { normalizedEyeDistance } from './tracking/geometry'
import { createFaceTracker } from './tracking/tracker'
import type { FaceTrackingFrame } from './tracking/types'

/**
 * Camera + face tracking + transparent 3D glasses layer.
 *
 * `getUserMedia` is invoked inside `camera.start` without awaiting the model
 * first, so the permission prompt still counts as a user gesture.
 */
export function createTryOnEngine(): TryOnEngine {
  const quality = detectRenderQuality()
  const tracker = createFaceTracker({
    minIntervalMs: trackingIntervalMs(quality),
  })
  let overlayCtx: CanvasRenderingContext2D | null = null
  let scene: GlassesRenderer | null = null
  let facing: CameraFacing = 'user'
  let lastStatus: TryOnStatus | null = null
  let notify: TryOnEngineOptions['onStatusChange'] | null = null
  let notifyAsset: TryOnEngineOptions['onAssetStatusChange'] | null = null
  let calibration: ResolvedCalibration = DEFAULT_CALIBRATION

  let lastDistance: 'ok' | 'too_close' | 'too_far' = 'ok'
  const showDebug = isTrackingDebugEnabled()

  const camera = createCameraEngine({
    overlayFullResolution: showDebug,
    onFrame: (video, timestampMs) => {
      const frame = tracker.process(video, timestampMs)

      // Skipped inferences (interval / busy / hidden) must not draw: the
      // glasses pose is unchanged and a Three.js submit is wasted GPU.
      // A processed frame — including no_face — still renders so the hold
      // filter can hide the overlay after a dropout.
      if (!frame) {
        recordSkippedRender()
        return
      }

      if (scene) {
        scene.setVideoSize(video.videoWidth, video.videoHeight)
        scene.updateFromTracking(
          frame,
          video.videoWidth / video.videoHeight,
        )
        scene.render()
      }

      if (showDebug && overlayCtx) {
        drawTrackingDebug(
          overlayCtx,
          frame,
          video.videoWidth,
          video.videoHeight,
          facing === 'user',
        )
      }

      const nextStatus: TryOnStatus =
        !scene || scene.isContextLost
          ? 'webgl_error'
          : mapTrackingStatus(frame.state, frame.landmarks, lastDistance)
      if (nextStatus === 'too_close' || nextStatus === 'too_far') {
        lastDistance = nextStatus
      } else if (nextStatus === 'tracking') {
        lastDistance = 'ok'
      }
      if (nextStatus !== lastStatus) {
        lastStatus = nextStatus
        notify?.(nextStatus)
      }
    },
  })

  return {
    async start(mounts: TryOnEngineMounts, options: TryOnEngineOptions) {
      facing = options.facing
      notify = options.onStatusChange
      notifyAsset = options.onAssetStatusChange
      lastStatus = null
      lastDistance = 'ok'
      overlayCtx = mounts.overlay.getContext('2d')
      resetTryOnPerf()

      options.onStatusChange('loading_model')

      const onStatusChange: TryOnEngineOptions['onStatusChange'] = (status) => {
        if (status === 'camera_prompt' || status === 'camera_error') {
          options.onStatusChange(status)
        }
      }

      if (!scene) {
        try {
          scene = createGlassesRenderer(mounts.scene)
        } catch {
          options.onStatusChange('webgl_error')
        }
      }
      if (scene) {
        scene.onAssetStatus = (status: GlassesAssetStatus) => {
          notifyAsset?.(status)
        }
        scene.setCalibration(calibration)
      }

      // Kick the camera immediately (user gesture), load the model in parallel.
      const cameraStart = camera.start(mounts, {
        ...options,
        onStatusChange,
      })
      const modelStartedAt = performance.now()
      const modelStart = tracker.load().then(() => {
        recordModelLoad(performance.now() - modelStartedAt)
      })

      try {
        await Promise.all([cameraStart, modelStart])
      } catch (cause) {
        tracker.reset()
        camera.stop()
        scene?.clear()
        throw cause
      }

      lastStatus = 'no_face'
      options.onStatusChange('no_face')
    },

    stop() {
      tracker.reset()
      overlayCtx?.clearRect(0, 0, overlayCtx.canvas.width, overlayCtx.canvas.height)
      scene?.clear()
      lastStatus = null
      lastDistance = 'ok'
      notify = null
      notifyAsset = null
      camera.stop()
    },

    setCalibration(next: ResolvedCalibration) {
      calibration = next
      scene?.setCalibration(next)
    },

    setFacing(next) {
      facing = next
      return camera.setFacing(next)
    },

    capture() {
      return camera.capture()
    },

    getStream() {
      return camera.getStream()
    },

    dispose() {
      tracker.close()
      overlayCtx = null
      notify = null
      notifyAsset = null
      scene?.dispose()
      scene = null
      camera.dispose()
    },
  }
}

export const tryOnEngineFactory: TryOnEngineFactory = () => createTryOnEngine()

function mapTrackingStatus(
  state: FaceTrackingFrame['state'],
  landmarks: FaceTrackingFrame['landmarks'],
  lastDistance: 'ok' | 'too_close' | 'too_far',
): TryOnStatus {
  if (state !== 'tracking') return state

  const ipd = normalizedEyeDistance(landmarks)
  if (ipd === null) return 'tracking'

  if (lastDistance === 'too_close') {
    return ipd > FACE_DISTANCE_IPD.closeRecover ? 'too_close' : 'tracking'
  }
  if (lastDistance === 'too_far') {
    return ipd < FACE_DISTANCE_IPD.farRecover ? 'too_far' : 'tracking'
  }
  if (ipd > FACE_DISTANCE_IPD.tooClose) return 'too_close'
  if (ipd < FACE_DISTANCE_IPD.tooFar) return 'too_far'
  return 'tracking'
}

import type { FaceLandmarker } from '@mediapipe/tasks-vision'

import { TRACKING_LOST_GRACE_MS, TRACKING_MIN_INTERVAL_MS } from '../config'
import { recordSkippedTracking, recordTrackingFrame } from '../perf'
import { copyLandmarksInto } from './geometry'
import { estimateHeadPose, HeadPoseSmoother } from './headPose'
import { createFaceLandmarker, detectVideo } from './landmarker'
import type { FaceTrackingFrame, FaceTrackingState, LandmarkPoint } from './types'

export interface FaceTracker {
  load: () => Promise<void>
  process: (video: HTMLVideoElement, timestampMs: number) => FaceTrackingFrame | null
  reset: () => void
  close: () => void
}

const EMPTY_LANDMARKS: LandmarkPoint[] = []

export interface FaceTrackerOptions {
  /** Override the default inference cadence (ms). */
  minIntervalMs?: number
}

/**
 * Owns one FaceLandmarker and the skip/FPS/state logic around it.
 * `process` returns null when the frame was skipped — callers must not
 * treat that as "no face".
 */
export function createFaceTracker(
  options: FaceTrackerOptions = {},
): FaceTracker {
  const minIntervalMs = options.minIntervalMs ?? TRACKING_MIN_INTERVAL_MS
  let landmarker: FaceLandmarker | null = null
  let lastTimestamp = -1
  let lastProcessedAt = 0
  let lastFpsStamp = 0
  let fps = 0
  let busy = false
  let lastFaceAt = 0
  let closed = false
  const poseSmoother = new HeadPoseSmoother()
  const landmarkPool: LandmarkPoint[] = []
  const matrixPool: number[] = new Array(16)
  const frame: FaceTrackingFrame = {
    timestampMs: 0,
    faceCount: 0,
    landmarks: landmarkPool,
    transformationMatrix: null,
    inferenceMs: 0,
    fps: 0,
    state: 'no_face',
    pose: null,
  }

  async function load(): Promise<void> {
    if (landmarker || closed) return
    landmarker = await createFaceLandmarker()
    if (closed) {
      landmarker.close()
      landmarker = null
    }
  }

  function process(
    video: HTMLVideoElement,
    timestampMs: number,
  ): FaceTrackingFrame | null {
    if (!landmarker || closed || busy) return null
    if (document.hidden) return null
    if (timestampMs <= lastTimestamp) return null
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null
    if (!video.videoWidth || !video.videoHeight) return null
    if (
      lastProcessedAt !== 0 &&
      timestampMs - lastProcessedAt < minIntervalMs
    ) {
      recordSkippedTracking()
      return null
    }

    busy = true
    lastTimestamp = timestampMs
    lastProcessedAt = timestampMs

    const started = performance.now()
    let faceCount = 0
    let matrix: number[] | null = null
    let mesh: { x: number; y: number; z: number }[] | undefined

    try {
      const result = detectVideo(landmarker, video, timestampMs)
      faceCount = result.faceLandmarks.length
      mesh = result.faceLandmarks[0]
      if (mesh) copyLandmarksInto(mesh, landmarkPool)
      const raw = result.facialTransformationMatrixes[0]?.data
      if (raw && raw.length >= 16) {
        for (let i = 0; i < 16; i++) matrixPool[i] = raw[i] ?? 0
        matrix = matrixPool
      }
    } catch {
      busy = false
      return null
    }

    const inferenceMs = performance.now() - started
    busy = false
    recordTrackingFrame(timestampMs, inferenceMs)

    if (lastFpsStamp > 0) {
      const inst = 1000 / Math.max(1, timestampMs - lastFpsStamp)
      fps = fps === 0 ? inst : fps * 0.85 + inst * 0.15
    }
    lastFpsStamp = timestampMs

    let state: FaceTrackingState
    if (faceCount > 1) {
      lastFaceAt = timestampMs
      state = 'multiple_faces'
    } else if (faceCount === 1) {
      lastFaceAt = timestampMs
      state = 'tracking'
    } else if (lastFaceAt > 0 && timestampMs - lastFaceAt < TRACKING_LOST_GRACE_MS) {
      state = 'tracking_lost'
    } else {
      state = 'no_face'
    }

    const aspect = video.videoWidth / video.videoHeight
    const rawPose =
      mesh && landmarkPool.length > 0
        ? estimateHeadPose(landmarkPool, aspect, matrix)
        : null
    const pose = rawPose ? poseSmoother.update(rawPose, timestampMs) : null
    if (!rawPose) poseSmoother.reset()

    frame.timestampMs = timestampMs
    frame.faceCount = faceCount
    frame.landmarks = mesh ? landmarkPool : EMPTY_LANDMARKS
    frame.transformationMatrix = matrix
    frame.inferenceMs = inferenceMs
    frame.fps = fps
    frame.state = state
    frame.pose = pose
    return frame
  }

  function reset(): void {
    lastTimestamp = -1
    lastProcessedAt = 0
    lastFpsStamp = 0
    fps = 0
    lastFaceAt = 0
    poseSmoother.reset()
  }

  function close(): void {
    closed = true
    landmarker?.close()
    landmarker = null
  }

  return { load, process, reset, close }
}

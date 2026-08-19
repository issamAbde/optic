import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision'

import type { FaceMeasurements } from '../types'
import type { LandmarkPoint } from './types'

/** MediaPipe Face Mesh indices used for glasses alignment later. */
export const LANDMARK = {
  leftIris: 468,
  rightIris: 473,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  rightEyeOuter: 263,
  rightEyeInner: 362,
  /** Nasion — top of the nose, between the brows. */
  noseBridge: 6,
  /** Slightly below the nasion, closer to where nose pads rest. */
  noseSaddle: 197,
  noseTip: 1,
  forehead: 10,
  chin: 152,
} as const

const RAD2DEG = 180 / Math.PI

export function toLandmarkPoints(
  mesh: { x: number; y: number; z: number }[],
): LandmarkPoint[] {
  const points: LandmarkPoint[] = new Array(mesh.length)
  for (let i = 0; i < mesh.length; i++) {
    const p = mesh[i]
    points[i] = { x: p.x, y: p.y, z: p.z }
  }
  return points
}

/**
 * Copy a MediaPipe mesh into a reusable buffer. Avoids allocating 478 objects
 * on every processed frame. Callers must not retain the array across ticks.
 */
export function copyLandmarksInto(
  mesh: { x: number; y: number; z: number }[],
  into: LandmarkPoint[],
): LandmarkPoint[] {
  const n = mesh.length
  while (into.length < n) into.push({ x: 0, y: 0, z: 0 })
  for (let i = 0; i < n; i++) {
    const src = mesh[i]
    const dst = into[i]
    if (!src || !dst) continue
    dst.x = src.x
    dst.y = src.y
    dst.z = src.z
  }
  // Truncate only when the mesh is smaller; never shrink-to-empty here,
  // or the pooled objects would be discarded on a no-face frame.
  if (into.length > n) into.length = n
  return into
}

/** Inter-iris distance as a fraction of frame width. Used for distance guidance. */
export function normalizedEyeDistance(
  landmarks: LandmarkPoint[],
): number | null {
  const left = landmarks[LANDMARK.leftIris] ?? landmarks[LANDMARK.leftEyeOuter]
  const right =
    landmarks[LANDMARK.rightIris] ?? landmarks[LANDMARK.rightEyeOuter]
  if (!left || !right) return null
  const d = Math.hypot(right.x - left.x, right.y - left.y)
  return d > 1e-5 ? d : null
}

function midpoint(
  a: LandmarkPoint,
  b: LandmarkPoint,
): { x: number; y: number } {
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 }
}

/**
 * Euler angles in degrees from a column-major 4×4 matrix. Signs are those of
 * MediaPipe's facial transformation (right-handed, Y up in canonical space).
 */
export function eulerFromMatrix(data: number[]): {
  yaw: number
  pitch: number
  roll: number
} {
  const r00 = data[0] ?? 1
  const r10 = data[1] ?? 0
  const r20 = data[2] ?? 0
  const r21 = data[6] ?? 0
  const r22 = data[10] ?? 1

  const yaw = Math.atan2(r10, r00) * RAD2DEG
  const pitch = Math.atan2(-r20, Math.hypot(r00, r10)) * RAD2DEG
  const roll = Math.atan2(r21, r22) * RAD2DEG
  return { yaw, pitch, roll }
}

function eulerFromLandmarks(
  left: LandmarkPoint,
  right: LandmarkPoint,
  bridge: LandmarkPoint,
): { yaw: number; pitch: number; roll: number } {
  const dx = right.x - left.x
  const dy = right.y - left.y
  const mid = midpoint(left, right)
  const roll = Math.atan2(dy, dx) * RAD2DEG
  const yaw = Math.atan2(bridge.x - mid.x, Math.abs(dx) * 0.5) * RAD2DEG
  const pitch = Math.atan2(bridge.y - mid.y, Math.abs(dx) * 0.5) * RAD2DEG
  return { yaw, pitch, roll }
}

export function measurementsFromResult(
  result: FaceLandmarkerResult,
): FaceMeasurements | null {
  const mesh = result.faceLandmarks[0]
  if (!mesh || mesh.length < 474) return null

  const left = mesh[LANDMARK.leftIris] ?? mesh[LANDMARK.leftEyeOuter]
  const right = mesh[LANDMARK.rightIris] ?? mesh[LANDMARK.rightEyeOuter]
  const bridge = mesh[LANDMARK.noseBridge] ?? mesh[LANDMARK.noseTip]
  if (!left || !right || !bridge) return null

  const matrix = result.facialTransformationMatrixes[0]?.data
  const pose = matrix && matrix.length >= 16
    ? { ...eulerFromMatrix(matrix), poseFromMatrix: true }
    : { ...eulerFromLandmarks(left, right, bridge), poseFromMatrix: false }

  return {
    leftEyeX: left.x,
    leftEyeY: left.y,
    rightEyeX: right.x,
    rightEyeY: right.y,
    bridgeX: bridge.x,
    bridgeY: bridge.y,
    eyeDistance: Math.hypot(right.x - left.x, right.y - left.y),
    yaw: pose.yaw,
    pitch: pose.pitch,
    roll: pose.roll,
    poseFromMatrix: pose.poseFromMatrix,
    confidence: 1,
  }
}

import { LANDMARK } from './geometry'
import { OneEuroFilter, unwrapDeg } from './oneEuro'
import type { LandmarkPoint } from './types'

/**
 * Camera space used by `HeadPose` — independent of pixel resolution and of
 * the on-screen viewport:
 *
 *   origin  centre of the video frame
 *   x       right, 1 unit = the full video width
 *   y       up, same units as x (y is aspect-corrected so a square in the
 *           world is a square in this space)
 *   z       toward the camera, same units as x (MediaPipe landmark z, flipped)
 *
 * A 3D glasses renderer can apply `rotationMatrix` then translate by
 * `translation` and scale by `scale / referenceIpd`.
 */
export interface HeadPose {
  translation: { x: number; y: number; z: number }
  /** Degrees. Positive = looking down (chin toward chest). */
  pitch: number
  /** Degrees. Positive = person's head turns toward their left. */
  yaw: number
  /** Degrees. Positive = left ear toward left shoulder (unmirrored image). */
  roll: number
  /**
   * Interpupillary distance in camera-space units (fractions of video width).
   * Grows as the face approaches the camera; stays stable under pure yaw
   * because it uses the 3D landmark positions, not the 2D projection.
   */
  scale: number
  /**
   * 3×3 column-major rotation. Columns are the head's local X (right),
   * Y (up) and Z (out of the face) expressed in camera space.
   */
  rotationMatrix: number[]
  confidence: number
  source: 'landmarks' | 'matrix'
}

const CHIN = 152
const FOREHEAD = 10

function sub(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function cross(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

function dot(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function scaleVec(
  a: { x: number; y: number; z: number },
  s: number,
) {
  return { x: a.x * s, y: a.y * s, z: a.z * s }
}

function length(a: { x: number; y: number; z: number }) {
  return Math.hypot(a.x, a.y, a.z)
}

function normalize(a: { x: number; y: number; z: number }) {
  const len = length(a)
  return len > 1e-8 ? scaleVec(a, 1 / len) : { x: 0, y: 1, z: 0 }
}

/**
 * Convert a MediaPipe image landmark into camera space.
 * `imageAspect` is videoWidth / videoHeight — never the CSS viewport.
 */
export function landmarkToCamera(
  p: LandmarkPoint,
  imageAspect: number,
): { x: number; y: number; z: number } {
  return {
    x: p.x - 0.5,
    y: (0.5 - p.y) / imageAspect,
    z: -p.z,
  }
}

function point(
  landmarks: LandmarkPoint[],
  index: number,
  imageAspect: number,
) {
  const p = landmarks[index]
  return p ? landmarkToCamera(p, imageAspect) : null
}

/** Inverse of `eulerXyzFromMatrix` — Three.js XYZ intrinsic order. */
export function matrixFromEulerXyz(
  pitchDeg: number,
  yawDeg: number,
  rollDeg: number,
): number[] {
  const p = (pitchDeg * Math.PI) / 180
  const y = (yawDeg * Math.PI) / 180
  const r = (rollDeg * Math.PI) / 180
  const cx = Math.cos(p)
  const sx = Math.sin(p)
  const cy = Math.cos(y)
  const sy = Math.sin(y)
  const cz = Math.cos(r)
  const sz = Math.sin(r)
  return [
    cy * cz,
    cy * sz,
    -sy,
    sx * sy * cz - cx * sz,
    sx * sy * sz + cx * cz,
    sx * cy,
    cx * sy * cz + sx * sz,
    cx * sy * sz - sx * cz,
    cx * cy,
  ]
}

function rotationFromAxes(
  xAxis: { x: number; y: number; z: number },
  yAxis: { x: number; y: number; z: number },
  zAxis: { x: number; y: number; z: number },
): number[] {
  return [
    xAxis.x, xAxis.y, xAxis.z,
    yAxis.x, yAxis.y, yAxis.z,
    zAxis.x, zAxis.y, zAxis.z,
  ]
}

/**
 * XYZ Euler in degrees from a column-major 3×3, matching Three.js `XYZ`
 * (pitch about X, yaw about Y, roll about Z).
 */
export function eulerXyzFromMatrix(m: number[]): {
  pitch: number
  yaw: number
  roll: number
} {
  const m11 = m[0] ?? 1
  const m12 = m[3] ?? 0
  const m13 = m[6] ?? 0
  const m23 = m[7] ?? 0
  const m33 = m[8] ?? 1

  const sy = Math.hypot(m11, m12)
  const rad2deg = 180 / Math.PI

  if (sy > 1e-6) {
    return {
      pitch: Math.atan2(-m23, m33) * rad2deg,
      yaw: Math.atan2(m13, sy) * rad2deg,
      roll: Math.atan2(-m12, m11) * rad2deg,
    }
  }

  return {
    pitch: Math.atan2(m[5] ?? 0, m[4] ?? 1) * rad2deg,
    yaw: Math.atan2(m13, sy) * rad2deg,
    roll: 0,
  }
}

function rotationFromMatrix4(data: number[]): number[] | null {
  if (data.length < 11) return null
  // Column-major 4×4 → column-major 3×3.
  return [
    data[0] ?? 1, data[1] ?? 0, data[2] ?? 0,
    data[4] ?? 0, data[5] ?? 1, data[6] ?? 0,
    data[8] ?? 0, data[9] ?? 0, data[10] ?? 1,
  ]
}

function rotationFromLandmarks(
  leftEye: { x: number; y: number; z: number },
  rightEye: { x: number; y: number; z: number },
  forehead: { x: number; y: number; z: number },
  chin: { x: number; y: number; z: number },
): number[] {
  // Wearer's right = right eye − left eye.
  let xAxis = normalize(sub(rightEye, leftEye))
  const upRaw = sub(forehead, chin)
  let yAxis = normalize(sub(upRaw, scaleVec(xAxis, dot(upRaw, xAxis))))
  let zAxis = normalize(cross(xAxis, yAxis))

  // Facing the camera, head-forward should point toward it (+Z).
  if (zAxis.z < 0) {
    zAxis = scaleVec(zAxis, -1)
    yAxis = normalize(cross(zAxis, xAxis))
    xAxis = normalize(cross(yAxis, zAxis))
  }

  return rotationFromAxes(xAxis, yAxis, zAxis)
}

/**
 * Estimate head pose from a Face Landmarker mesh.
 *
 * Translation and scale always come from landmarks, so they stay in image
 * units rather than a particular pixel size. Rotation prefers MediaPipe's
 * facial transform (the same landmarks, solved as PnP) and falls back to
 * an orthonormal frame built from the eyes and jaw.
 */
export function estimateHeadPose(
  landmarks: LandmarkPoint[],
  imageAspect: number,
  transformationMatrix: number[] | null,
): HeadPose | null {
  if (landmarks.length < 200 || imageAspect <= 0) return null

  const leftEye =
    point(landmarks, LANDMARK.leftIris, imageAspect) ??
    point(landmarks, LANDMARK.leftEyeOuter, imageAspect)
  const rightEye =
    point(landmarks, LANDMARK.rightIris, imageAspect) ??
    point(landmarks, LANDMARK.rightEyeOuter, imageAspect)
  const bridge = point(landmarks, LANDMARK.noseBridge, imageAspect)
  const forehead = point(landmarks, FOREHEAD, imageAspect)
  const chin = point(landmarks, CHIN, imageAspect)

  if (!leftEye || !rightEye || !bridge) return null

  const scale = length(sub(rightEye, leftEye))
  if (scale < 1e-5) return null

  const matrixRotation = transformationMatrix
    ? rotationFromMatrix4(transformationMatrix)
    : null
  const source: HeadPose['source'] = matrixRotation ? 'matrix' : 'landmarks'
  const rotationMatrix =
    matrixRotation ??
    (forehead && chin
      ? rotationFromLandmarks(leftEye, rightEye, forehead, chin)
      : rotationFromLandmarks(
          leftEye,
          rightEye,
          { x: bridge.x, y: bridge.y + scale, z: bridge.z },
          { x: bridge.x, y: bridge.y - scale, z: bridge.z },
        ))

  const { pitch, yaw, roll } = eulerXyzFromMatrix(rotationMatrix)

  return {
    translation: bridge,
    pitch,
    yaw,
    roll,
    scale,
    rotationMatrix,
    confidence: 1,
    source,
  }
}

const POSE_CHANNELS = [
  'tx',
  'ty',
  'tz',
  'scale',
  'yaw',
  'pitch',
  'roll',
] as const

type PoseChannel = (typeof POSE_CHANNELS)[number]

/**
 * One Euro filter per pose channel. Angles are unwrapped so a turn through
 * ±180° does not spike. Filters reset when the face is lost so a reappearance
 * does not ease across the frame.
 */
export class HeadPoseSmoother {
  private readonly filters = {} as Record<PoseChannel, OneEuroFilter>
  private lastTime = 0
  private lastAngles: { yaw: number; pitch: number; roll: number } | null = null

  constructor() {
    for (const channel of POSE_CHANNELS) {
      const isAngle =
        channel === 'yaw' || channel === 'pitch' || channel === 'roll'
      this.filters[channel] = isAngle
        ? new OneEuroFilter(1.6, 0.08, 1.0)
        : new OneEuroFilter(1.2, 0.03, 1.0)
    }
  }

  update(pose: HeadPose, timeMs: number): HeadPose {
    const dt = this.lastTime ? (timeMs - this.lastTime) / 1000 : 1 / 30
    this.lastTime = timeMs

    let { yaw, pitch, roll } = pose
    if (this.lastAngles) {
      yaw = unwrapDeg(this.lastAngles.yaw, yaw)
      pitch = unwrapDeg(this.lastAngles.pitch, pitch)
      roll = unwrapDeg(this.lastAngles.roll, roll)
    }
    this.lastAngles = { yaw, pitch, roll }

    const tx = this.filters.tx.filter(pose.translation.x, dt)
    const ty = this.filters.ty.filter(pose.translation.y, dt)
    const tz = this.filters.tz.filter(pose.translation.z, dt)
    const scale = this.filters.scale.filter(pose.scale, dt)
    const smYaw = this.filters.yaw.filter(yaw, dt)
    const smPitch = this.filters.pitch.filter(pitch, dt)
    const smRoll = this.filters.roll.filter(roll, dt)

    return {
      ...pose,
      translation: { x: tx, y: ty, z: tz },
      yaw: smYaw,
      pitch: smPitch,
      roll: smRoll,
      scale,
      rotationMatrix: matrixFromEulerXyz(smPitch, smYaw, smRoll),
    }
  }

  reset() {
    this.lastTime = 0
    this.lastAngles = null
    for (const channel of POSE_CHANNELS) {
      this.filters[channel].reset()
    }
  }
}

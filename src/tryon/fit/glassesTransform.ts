import { FRAME_WIDTH_OVER_IPD } from '../render/coordinates'
import { LANDMARK } from '../tracking/geometry'
import {
  eulerXyzFromMatrix,
  landmarkToCamera,
  matrixFromEulerXyz,
} from '../tracking/headPose'
import { OneEuroFilter, unwrapDeg } from '../tracking/oneEuro'
import type { LandmarkPoint } from '../tracking/types'
import type { Vec3 } from '../types'

/**
 * Rigid transform that glues a width-1 glasses model onto a face.
 *
 * All values are in HeadPose camera space (not pixels, not CSS):
 *   origin  centre of the video frame
 *   +X      right, 1 = full video width
 *   +Y      up, same units as X
 *   +Z      toward the camera
 *
 * The preview CSS-mirrors the front camera *after* this transform, so this
 * module must not apply `1 - x`.
 *
 * `position` is the world location of the model's origin (bbox centre /
 * bridge). `rotation` is column-major 3×3, columns = glasses local X (right),
 * Y (up), Z (out of the face). `scale` maps the normalised model (width 1)
 * into camera space.
 */
export interface GlassesTransform {
  position: Vec3
  rotation: number[]
  scale: number
  /** 3D interpupillary distance, same units as position. */
  ipd: number
}

/**
 * Head-local rest of the frame relative to the saddle, in *IPD units*.
 * This is the **face** layer, not a product override — every SKU starts here
 * before `ProductFit` is applied on FitOffset.
 *
 * Not a pixel offset: it scales with the face, so it stays on the nose
 * whether the user steps closer or further.
 *
 *   +Y  up
 *   +Z  out of the face (toward the camera when looking at the user)
 */
export const GLASSES_REST_IPD: Vec3 = {
  x: 0,
  y: -0.02,
  /** Negative: landmark Z = right × up points into the head when facing the camera. */
  z: -0.16,
}

/** Keep the last pose this long after a dropped detection so the frame does not blink. */
export const GLASSES_HOLD_MS = 380

type CamVec = { x: number; y: number; z: number }

function cam(
  landmarks: LandmarkPoint[],
  index: number,
  aspect: number,
): CamVec | null {
  const p = landmarks[index]
  return p ? landmarkToCamera(p, aspect) : null
}

function add(a: CamVec, b: CamVec): CamVec {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

function sub(a: CamVec, b: CamVec): CamVec {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function scaleVec(a: CamVec, s: number): CamVec {
  return { x: a.x * s, y: a.y * s, z: a.z * s }
}

function mid(a: CamVec, b: CamVec): CamVec {
  return scaleVec(add(a, b), 0.5)
}

function length(a: CamVec): number {
  return Math.hypot(a.x, a.y, a.z)
}

function normalize(a: CamVec): CamVec {
  const len = length(a)
  return len > 1e-8 ? scaleVec(a, 1 / len) : { x: 0, y: 1, z: 0 }
}

function dot(a: CamVec, b: CamVec): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function cross(a: CamVec, b: CamVec): CamVec {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

function mix(a: CamVec, b: CamVec, t: number): CamVec {
  return add(scaleVec(a, 1 - t), scaleVec(b, t))
}

/** `R * v` for a column-major 3×3. */
export function rotateLocal(rotation: number[], v: CamVec): CamVec {
  return {
    x: (rotation[0] ?? 1) * v.x + (rotation[3] ?? 0) * v.y + (rotation[6] ?? 0) * v.z,
    y: (rotation[1] ?? 0) * v.x + (rotation[4] ?? 1) * v.y + (rotation[7] ?? 0) * v.z,
    z: (rotation[2] ?? 0) * v.x + (rotation[5] ?? 0) * v.y + (rotation[8] ?? 1) * v.z,
  }
}

/**
 * Orthonormal head frame from the eyes and jaw, in camera space.
 *
 *   X  wearer's right (right eye − left eye)
 *   Y  up (forehead − chin, orthonormalised)
 *   Z  X × Y (right-handed; may point away from the camera)
 *
 * The renderer applies a negative Z scale so model +Z (out of the face)
 * still faces the camera. That keeps this matrix a proper rotation so the
 * 1€ filter can run in Euler XYZ without turning a reflection into a
 * random 180° flip.
 */
function frameFromLandmarks(
  leftEye: CamVec,
  rightEye: CamVec,
  forehead: CamVec,
  chin: CamVec,
): number[] {
  const xAxis = normalize(sub(rightEye, leftEye))
  const upRaw = sub(forehead, chin)
  let yAxis = normalize(sub(upRaw, scaleVec(xAxis, dot(upRaw, xAxis))))
  if (yAxis.y < 0) yAxis = scaleVec(yAxis, -1)
  const zAxis = normalize(cross(xAxis, yAxis))

  return [
    xAxis.x, xAxis.y, xAxis.z,
    yAxis.x, yAxis.y, yAxis.z,
    zAxis.x, zAxis.y, zAxis.z,
  ]
}

export interface FaceAnchors {
  leftEye: CamVec
  rightEye: CamVec
  innerLeft: CamVec
  innerRight: CamVec
  nasion: CamVec
  /** Blend of nasion and inner-canthi — where the bridge actually sits. */
  saddle: CamVec
  ipd: number
}

/**
 * Eyeglass anchor points in camera space.
 *
 *   irises        pupillary line (scale + X axis)
 *   inner canthi  nose-pad line
 *   nasion        top of the nose
 *   saddle        weighted rest point of the bridge
 */
export function extractFaceAnchors(
  landmarks: LandmarkPoint[],
  imageAspect: number,
): FaceAnchors | null {
  if (landmarks.length < 264 || imageAspect <= 0) return null

  const leftEye =
    cam(landmarks, LANDMARK.leftIris, imageAspect) ??
    cam(landmarks, LANDMARK.leftEyeOuter, imageAspect)
  const rightEye =
    cam(landmarks, LANDMARK.rightIris, imageAspect) ??
    cam(landmarks, LANDMARK.rightEyeOuter, imageAspect)
  const innerLeft =
    cam(landmarks, LANDMARK.leftEyeInner, imageAspect) ?? leftEye
  const innerRight =
    cam(landmarks, LANDMARK.rightEyeInner, imageAspect) ?? rightEye
  const nasion =
    cam(landmarks, LANDMARK.noseBridge, imageAspect) ??
    cam(landmarks, LANDMARK.noseSaddle, imageAspect)

  if (!leftEye || !rightEye || !innerLeft || !innerRight || !nasion) return null

  const ipd = length(sub(rightEye, leftEye))
  if (ipd < 1e-5) return null

  const canthusMid = mid(innerLeft, innerRight)
  // Inner canthi sit at pad height; nasion is a little higher. Lean toward
  // the canthi so the bridge does not float on the brow.
  const saddle = mix(nasion, canthusMid, 0.7)

  return {
    leftEye,
    rightEye,
    innerLeft,
    innerRight,
    nasion,
    saddle,
    ipd,
  }
}

/**
 * Compute the rigid glasses pose for this mesh.
 *
 * Face layer only: rotation from the same eye/jaw landmarks as `HeadPose`,
 * position on the saddle, scale from IPD. Product `fit` is applied later on
 * the FitOffset node — this function must not read a product id or SKU scale.
 */
export function computeGlassesTransform(
  landmarks: LandmarkPoint[],
  imageAspect: number,
): GlassesTransform | null {
  const anchors = extractFaceAnchors(landmarks, imageAspect)
  if (!anchors) return null

  const forehead =
    cam(landmarks, LANDMARK.forehead, imageAspect) ??
    add(anchors.nasion, { x: 0, y: anchors.ipd, z: 0 })
  const chin =
    cam(landmarks, LANDMARK.chin, imageAspect) ??
    add(anchors.nasion, { x: 0, y: -anchors.ipd, z: 0 })
  const rotation = frameFromLandmarks(
    anchors.leftEye,
    anchors.rightEye,
    forehead,
    chin,
  )

  const rest = rotateLocal(
    rotation,
    scaleVec(GLASSES_REST_IPD, anchors.ipd),
  )

  return {
    position: add(anchors.saddle, rest),
    rotation,
    scale: anchors.ipd * FRAME_WIDTH_OVER_IPD,
    ipd: anchors.ipd,
  }
}

const FILTER_CHANNELS = [
  'px',
  'py',
  'pz',
  'scale',
  'pitch',
  'yaw',
  'roll',
] as const

type FilterChannel = (typeof FILTER_CHANNELS)[number]

/**
 * 1€ filter on the glasses transform. Independent of the pose HUD smoother
 * so the two can be tuned separately. Brief dropouts reuse the last sample
 * instead of resetting, which is what makes the frame feel attached.
 */
export class GlassesTransformFilter {
  private readonly filters = {} as Record<FilterChannel, OneEuroFilter>
  private lastTime = 0
  private lastAngles: { pitch: number; yaw: number; roll: number } | null =
    null
  private lastOutput: GlassesTransform | null = null
  private lastGoodAt = 0

  constructor() {
    for (const channel of FILTER_CHANNELS) {
      if (channel === 'pz' || channel === 'scale') {
        // Scale/depth jitter is more visible than lag — keep these calmer.
        this.filters[channel] = new OneEuroFilter(1.25, 0.04, 1.0)
      } else if (
        channel === 'pitch' ||
        channel === 'yaw' ||
        channel === 'roll'
      ) {
        this.filters[channel] = new OneEuroFilter(2.15, 0.12, 1.0)
      } else {
        this.filters[channel] = new OneEuroFilter(1.95, 0.08, 1.0)
      }
    }
  }

  update(
    raw: GlassesTransform | null,
    timeMs: number,
  ): GlassesTransform | null {
    if (!raw) {
      if (
        this.lastOutput &&
        this.lastGoodAt > 0 &&
        timeMs - this.lastGoodAt < GLASSES_HOLD_MS
      ) {
        return this.lastOutput
      }
      this.reset()
      return null
    }

    this.lastGoodAt = timeMs
    const rawDt = this.lastTime ? (timeMs - this.lastTime) / 1000 : 1 / 30
    // A backgrounded tab can deliver a huge dt that would yank the filter.
    const dt = Math.min(Math.max(rawDt, 1 / 120), 0.05)
    this.lastTime = timeMs

    let { pitch, yaw, roll } = eulerXyzFromMatrix(raw.rotation)
    if (this.lastAngles) {
      pitch = unwrapDeg(this.lastAngles.pitch, pitch)
      yaw = unwrapDeg(this.lastAngles.yaw, yaw)
      roll = unwrapDeg(this.lastAngles.roll, roll)
    }
    this.lastAngles = { pitch, yaw, roll }

    const px = this.filters.px.filter(raw.position.x, dt)
    const py = this.filters.py.filter(raw.position.y, dt)
    const pz = this.filters.pz.filter(raw.position.z, dt)
    const scale = this.filters.scale.filter(raw.scale, dt)
    const smPitch = this.filters.pitch.filter(pitch, dt)
    const smYaw = this.filters.yaw.filter(yaw, dt)
    const smRoll = this.filters.roll.filter(roll, dt)

    this.lastOutput = {
      position: { x: px, y: py, z: pz },
      rotation: matrixFromEulerXyz(smPitch, smYaw, smRoll),
      scale,
      ipd: raw.ipd,
    }
    return this.lastOutput
  }

  reset(): void {
    this.lastTime = 0
    this.lastAngles = null
    this.lastOutput = null
    this.lastGoodAt = 0
    for (const channel of FILTER_CHANNELS) {
      this.filters[channel].reset()
    }
  }
}

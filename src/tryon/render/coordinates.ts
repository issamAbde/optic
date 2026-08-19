/**
 * Try-on world space — the same camera space as `HeadPose`.
 *
 *   origin   centre of the *video frame* (not the CSS viewport)
 *   +X       right, 1 unit = full video width
 *   +Y       up, same units as X (aspect-corrected)
 *   +Z       toward the camera (MediaPipe landmark z, flipped)
 *
 * Euler order is Three.js XYZ: pitch about X, yaw about Y, roll about Z,
 * in degrees on `HeadPose` and radians on `Object3D.rotation`.
 *
 * The WebGL canvas fills the same box as the <video>. The video is CSS
 * `object-cover`; the orthographic frustum is cropped to that visible
 * window so a point in camera space lands on the matching pixel. The
 * stage then CSS-mirrors video + canvases together for the front camera
 * — do not apply `1 - x` here.
 */

export interface CoverFrustum {
  left: number
  right: number
  top: number
  bottom: number
}

/**
 * Orthographic bounds, in HeadPose units, of the object-cover crop of a
 * `videoW × videoH` frame inside a `displayW × displayH` box.
 */
export function coverFrustum(
  videoW: number,
  videoH: number,
  displayW: number,
  displayH: number,
): CoverFrustum {
  const videoAspect = videoW / videoH
  const canvasAspect = displayW / displayH

  if (videoAspect > canvasAspect) {
    const halfW = 0.5 * (canvasAspect / videoAspect)
    const halfH = 0.5 / videoAspect
    return { left: -halfW, right: halfW, top: halfH, bottom: -halfH }
  }

  const halfW = 0.5
  const halfH = 0.5 / canvasAspect
  return { left: -halfW, right: halfW, top: halfH, bottom: -halfH }
}

/**
 * Typical adult PD (63 mm) vs a 140 mm frame. A model normalised to width
 * 1 is then scaled by `pose.scale * FRAME_WIDTH_OVER_IPD`.
 */
export const REFERENCE_PD_MM = 63
export const REFERENCE_FRAME_WIDTH_MM = 140
export const FRAME_WIDTH_OVER_IPD = REFERENCE_FRAME_WIDTH_MM / REFERENCE_PD_MM

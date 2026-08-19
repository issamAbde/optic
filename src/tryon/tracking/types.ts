import type { HeadPose } from './headPose'

/**
 * Per-frame output of the face tracking engine.
 *
 * Coordinates on `landmarks` match MediaPipe Face Landmarker:
 *   x, y  — normalised to the video frame (0..1), origin top-left
 *   z     — depth in roughly the same units as x; smaller (more negative)
 *           is closer to the camera
 *
 * They are in the *video element's* coordinate space, not the CSS-mirrored
 * preview. The overlay canvas is mirrored with the video, so these values
 * can be drawn as-is.
 */

export interface LandmarkPoint {
  x: number
  y: number
  z: number
}

export type FaceTrackingState =
  | 'no_face'
  | 'tracking'
  | 'tracking_lost'
  | 'multiple_faces'

export interface FaceTrackingFrame {
  timestampMs: number
  /** How many faces MediaPipe reported this frame. */
  faceCount: number
  /** 478-point mesh of the primary face; empty when none. */
  landmarks: LandmarkPoint[]
  /** 4×4 column-major facial transform, or null when MediaPipe omitted it. */
  transformationMatrix: number[] | null
  inferenceMs: number
  /** Smoothed detections per second (skipped frames do not count). */
  fps: number
  state: FaceTrackingState
  /** Null when no usable mesh was produced this frame. */
  pose: HeadPose | null
}

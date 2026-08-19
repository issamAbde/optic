/**
 * Shared types for the Virtual Try-On module.
 *
 * Three concerns live here, in the order they run at runtime:
 *   1. Session   - permission + engine lifecycle, driven by the user.
 *   2. Tracking  - per-frame face measurements produced by the detector.
 *   3. Rendering - how a catalog product maps onto 3D frame geometry.
 */

/* --- 1. Session --------------------------------------------------- */

/**
 * Lifecycle of a try-on session. Distinct from `TryOnStatus`, which reports
 * per-frame tracking quality once a session is already `active`.
 */
export type TryOnPhase =
  | 'checking'
  | 'unsupported'
  | 'idle'
  | 'starting'
  | 'active'
  | 'error'

export type TryOnUnsupportedReason =
  | 'insecure_context'
  | 'no_media_devices'
  | 'no_webgl'

export interface TryOnCapabilities {
  supported: boolean
  secureContext: boolean
  mediaDevices: boolean
  webgl: boolean
  reasons: TryOnUnsupportedReason[]
}

export type TryOnErrorCode =
  | 'permission_denied'
  | 'camera_unavailable'
  | 'camera_in_use'
  | 'model_load_failed'
  | 'engine_unavailable'
  | 'unknown'

export interface TryOnError {
  code: TryOnErrorCode
  cause?: unknown
}

export type CameraFacing = 'user' | 'environment'

/**
 * Everything the engine needs from the React layer. The DOM nodes are owned by
 * `TryOnStage`; the engine only borrows them for the duration of a session.
 */
export interface TryOnEngineMounts {
  video: HTMLVideoElement
  overlay: HTMLCanvasElement
  /** Transparent WebGL canvas stacked on the camera feed. */
  scene: HTMLCanvasElement
}

export interface TryOnEngineOptions {
  facing: CameraFacing
  onStatusChange: (status: TryOnStatus) => void
  onAssetStatusChange?: (status: GlassesAssetStatus) => void
  /**
   * Called when the live stream dies unexpectedly (revoked permission, device
   * unplugged, another app grabbing the camera). Distinct from `stop()`, which
   * is user-initiated and not an error.
   */
  onFatalError?: (cause: unknown) => void
}

/**
 * Seam between the React session and the camera/tracking/rendering pipeline.
 */
export interface TryOnEngine {
  start: (mounts: TryOnEngineMounts, options: TryOnEngineOptions) => Promise<void>
  stop: () => void
  setCalibration: (calibration: ResolvedCalibration) => void
  setFacing: (facing: CameraFacing) => Promise<void>
  capture: () => string | null
  /** Live camera stream, or null when the camera is not running. */
  getStream: () => MediaStream | null
  dispose: () => void
}

export type TryOnEngineFactory = () => TryOnEngine | Promise<TryOnEngine>

/* --- 2. Tracking -------------------------------------------------- */

/**
 * Per-frame tracking quality, surfaced to the user as an overlay banner.
 * `tracking` is the healthy case and renders nothing.
 */
export type TryOnStatus =
  | 'initializing'
  | 'camera_prompt'
  | 'loading_model'
  | 'loading_glasses'
  | 'glasses_error'
  | 'no_face'
  | 'tracking'
  | 'tracking_lost'
  | 'too_close'
  | 'too_far'
  | 'multiple_faces'
  | 'camera_error'
  | 'webgl_error'

/** Lifecycle of the 3D glasses asset, independent of face tracking. */
export type GlassesAssetStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * Face geometry for a single frame. Coordinates are normalised to the video
 * frame (0..1, origin top-left) so they stay resolution independent; angles are
 * degrees. `poseFromMatrix` records whether the pose came from MediaPipe's
 * transformation matrix or the landmark fallback.
 */
export interface FaceMeasurements {
  leftEyeX: number
  leftEyeY: number
  rightEyeX: number
  rightEyeY: number
  bridgeX: number
  bridgeY: number
  /** Interpupillary distance, normalised to frame width. */
  eyeDistance: number
  yaw: number
  pitch: number
  roll: number
  poseFromMatrix: boolean
  confidence: number
}

/* --- 3. Rendering ------------------------------------------------- */

export interface Vec3 {
  x: number
  y: number
  z: number
}

export type GlassesShape =
  | 'rectangle'
  | 'round'
  | 'aviator'
  | 'wayfarer'
  | 'cat-eye'
  | 'clubmaster'

export type FrameFinish = 'plastic' | 'acetate' | 'metal'

/**
 * Product-specific rigid fit, applied in **head-local** space after the
 * face pose. Does not include tracking, IPD, or camera mirroring.
 *
 * Scene graph:
 *   PoseRoot   ← face transform (landmarks → saddle, head rotation, IPD scale)
 *     FitOffset ← this object (scale / position / rotation)
 *       GlassesModel
 *
 * Units (see each field):
 *   scale     unitless multiplier on top of IPD scaling
 *   position  normalized model units (frame width = 1 after load)
 *   rotation  Euler XYZ in **degrees** (converted to radians at the Three.js boundary)
 *
 * Axes (wearer, looking at the camera):
 *   +X  wearer's right
 *   +Y  up
 *   +Z  out of the face / toward the camera
 */
export interface ProductFit {
  /**
   * Uniform size. `1` matches the 140 mm reference frame at the tracked IPD.
   * Use this when a GLB is authored larger or smaller than that reference,
   * or when a frame is unusually wide/narrow.
   */
  scale: number
  /**
   * Bridge / pivot offset in model units (1 = full frame width).
   *
   *   x  left/right of the nose (temple imbalance)
   *   y  up/down the bridge (pads too high/low)
   *   z  toward/away from the face (how far the rims sit off the nose)
   */
  position: Vec3
  /**
   * Extra rotation of the frame on the head, Euler XYZ in degrees.
   *
   *   x  pitch — tilt the rims down (positive) onto the cheeks
   *   y  yaw   — turn the frame (one temple closer)
   *   z  roll  — raise one temple
   *
   * Distinct from `modelRotation`, which corrects the GLB's authored axes.
   */
  rotation: Vec3
}

/** Sparse catalog override; omitted axes keep {@link DEFAULT_PRODUCT_FIT}. */
export type ProductFitOverride = {
  scale?: number
  position?: Partial<Vec3>
  rotation?: Partial<Vec3>
}

/**
 * Per-product Virtual Try-On metadata, attached as `product.virtualTryOn`.
 * Every field is optional: omitted values are derived from the catalog
 * (`shape`, `colors`, `category`) so most frames need no hand-tuning.
 *
 * Fit lives on `fit` — never bake product IDs or magic numbers into the
 * renderer. Tune in DEV with `?calibrate=1` and paste the copied snippet here.
 */
export interface VirtualTryOnConfig {
  /**
   * Set to `false` to hide try-on for this SKU. Unset or `true` means
   * the frame can be tried on (GLB or procedural stand-in).
   */
  enabled?: boolean
  /** GLB/glTF. When null or absent, a procedural frame is built from `shape`. */
  modelUrl?: string | null
  /** Head-local scale / position / rotation. */
  fit?: ProductFitOverride
  /**
   * Corrects the authored orientation of a GLB (Y-up vs Z-up, 180° yaw, …).
   * Euler XYZ in **degrees**. Unused for procedural frames.
   */
  modelRotation?: Partial<Vec3>
  shape?: GlassesShape
  frameColor?: string
  lensColor?: string
  lensOpacity?: number
  /** Plastic, acetate, or metal. Inferred from the swatch when omitted. */
  frameFinish?: FrameFinish
  /**
   * Frame width relative to the 140 mm reference. Folded into `fit.scale`
   * at resolve time so the renderer only sees one size multiplier.
   */
  frameWidthRatio?: number
}

/** A `VirtualTryOnConfig` with every fallback applied. */
export interface ResolvedCalibration {
  modelUrl: string | null
  fit: ProductFit
  /** GLB axis correction, Euler XYZ in degrees. */
  modelRotation: Vec3
  shape: GlassesShape
  frameColor: string
  lensColor: string
  lensOpacity: number
  frameFinish: FrameFinish
}

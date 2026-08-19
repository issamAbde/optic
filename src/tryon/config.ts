import type { CameraFacing } from './types'

/**
 * Tracking assets are served from our own origin rather than a CDN, so the
 * WASM runtime and the model stay version-locked to the installed package and
 * keep working offline.
 *
 * `face_landmarker.task` is already in `public/models`. The WASM runtime is
 * ~34 MB and will be copied out of `node_modules` by a build script when face
 * tracking lands - neither path is fetched yet.
 */
export const TRYON_ASSETS = {
  faceLandmarkerModel: '/models/face_landmarker.task',
  mediapipeWasm: '/mediapipe/wasm',
  /**
   * Catalog GLB used when a product sets `virtualTryOn.modelUrl` to this path.
   * Products without a `modelUrl` get a procedural frame from their shape —
   * this file is not an implicit fallback for the whole catalog.
   */
  defaultGlassesModel: '/models/sunglasses-khronos.glb',
} as const

export const DEFAULT_CAMERA_FACING: CameraFacing = 'user'

/**
 * High-quality camera format. Live capture uses `cameraConstraintsForQuality`
 * instead, so low-end phones request 640×480 rather than 720p. All values are
 * hints — browsers are free to return something else.
 */
export const CAMERA_CONSTRAINTS = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  frameRate: { ideal: 30 },
} as const

/**
 * How long to wait for the camera to deliver its first frame before giving up.
 * Without a ceiling a stream that never reports metadata leaves the UI stuck
 * on "starting" indefinitely.
 */
export const VIDEO_READY_TIMEOUT_MS = 10_000

/**
 * Ceiling on the overlay canvas pixel ratio. Rendering at the full ratio of a
 * 3x phone screen triples the fragment cost for detail nobody can see at arm's
 * length.
 */
export const MAX_OVERLAY_DPR = 2

/**
 * In development, `?tryon=<phase>` pins the shell to a given phase so the
 * loading, error and unsupported states can be reviewed without reproducing
 * the underlying condition. Ignored in production builds.
 */
export const DEV_PHASE_PARAM = 'tryon'

/**
 * In development, `?calibrate=1` opens an interactive product-fit panel on
 * the try-on stage. Paste the copied snippet into `product.virtualTryOn`.
 * The panel is compiled out of customer-facing production builds.
 */
export const DEV_CALIBRATE_PARAM = 'calibrate'

/** Cap detectForVideo so a 60 Hz rAF fallback does not run inference twice per camera frame. */
export const TRACKING_MIN_INTERVAL_MS = 33

/** After the last positive detection, keep `tracking_lost` this long before `no_face`. */
export const TRACKING_LOST_GRACE_MS = 280

/**
 * Normalised inter-iris distance (fraction of frame width) used for
 * "move closer / farther" guidance. Hysteresis lives in the engine so the
 * banner does not flicker at the boundary.
 */
export const FACE_DISTANCE_IPD = {
  /** Below this, the face is too small in the frame. */
  tooFar: 0.085,
  /** Above this, the user is too close to the camera. */
  tooClose: 0.26,
  farRecover: 0.1,
  closeRecover: 0.23,
} as const

/**
 * In development, `?tryonDebug=1` paints the landmark mesh and pose HUD.
 * Off by default — including in DEV — so the overlay looks like the product.
 */
export const DEV_DEBUG_PARAM = 'tryonDebug'

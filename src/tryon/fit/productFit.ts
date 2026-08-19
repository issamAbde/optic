import type { ProductFit, ProductFitOverride, ResolvedCalibration, Vec3 } from '../types'

const DEG_TO_RAD = Math.PI / 180

/** Identity fit: the mesh sits on the tracked saddle at reference width. */
export const DEFAULT_PRODUCT_FIT: ProductFit = {
  scale: 1,
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
}

/** Identity GLB axis correction (degrees). */
export const DEFAULT_MODEL_ROTATION: Vec3 = { x: 0, y: 0, z: 0 }

/**
 * Slider ranges for the DEV calibration panel. The renderer does not clamp
 * catalog values — these exist so an admin cannot accidentally drag a frame
 * off-screen while tuning.
 */
export const PRODUCT_FIT_RANGE = {
  scale: { min: 0.5, max: 1.8, step: 0.01 },
  position: { min: -0.35, max: 0.35, step: 0.005 },
  rotation: { min: -40, max: 40, step: 0.5 },
} as const

export const MODEL_ROTATION_RANGE = {
  min: -180,
  max: 180,
  step: 1,
} as const

export function degToRad(deg: number): number {
  return deg * DEG_TO_RAD
}

function vec3(partial: Partial<Vec3> | undefined, fallback: Vec3): Vec3 {
  return {
    x: partial?.x ?? fallback.x,
    y: partial?.y ?? fallback.y,
    z: partial?.z ?? fallback.z,
  }
}

/** Fill missing axes from `base` (defaults to {@link DEFAULT_PRODUCT_FIT}). */
export function mergeProductFit(
  override: ProductFitOverride | undefined,
  base: ProductFit = DEFAULT_PRODUCT_FIT,
): ProductFit {
  return {
    scale: override?.scale ?? base.scale,
    position: vec3(override?.position, base.position),
    rotation: vec3(override?.rotation, base.rotation),
  }
}

export function cloneProductFit(fit: ProductFit): ProductFit {
  return {
    scale: fit.scale,
    position: { ...fit.position },
    rotation: { ...fit.rotation },
  }
}

/**
 * Anything that looks like a Three.js `Object3D` transform. Kept structural
 * so this module does not import Three — the renderer is the only place that
 * talks to the scene graph.
 */
export interface FitTransformTarget {
  position: { set(x: number, y: number, z: number): void }
  rotation: { set(x: number, y: number, z: number): void }
  scale: { setScalar(s: number): void }
}

/**
 * Write a product fit onto the FitOffset node. Face pose stays on the parent.
 * Rotation is converted from authored degrees to Three.js radians here.
 */
export function applyProductFit(target: FitTransformTarget, fit: ProductFit): void {
  target.position.set(fit.position.x, fit.position.y, fit.position.z)
  target.rotation.set(
    degToRad(fit.rotation.x),
    degToRad(fit.rotation.y),
    degToRad(fit.rotation.z),
  )
  target.scale.setScalar(fit.scale)
}

function round(n: number, digits: number): number {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

function roundVec(v: Vec3, digits: number): Vec3 {
  return { x: round(v.x, digits), y: round(v.y, digits), z: round(v.z, digits) }
}

function isZeroVec(v: Vec3, eps = 1e-6): boolean {
  return Math.abs(v.x) < eps && Math.abs(v.y) < eps && Math.abs(v.z) < eps
}

/**
 * Catalog snippet for `product.virtualTryOn`. Omits identity values so the
 * pasted object only contains what actually differs from the defaults.
 */
export function serializeCatalogFit(
  fit: ProductFit,
  modelRotation: Vec3 = DEFAULT_MODEL_ROTATION,
): string {
  const fitOut: ProductFitOverride = {}
  if (Math.abs(fit.scale - DEFAULT_PRODUCT_FIT.scale) > 1e-6) {
    fitOut.scale = round(fit.scale, 3)
  }
  if (!isZeroVec(fit.position)) fitOut.position = roundVec(fit.position, 3)
  if (!isZeroVec(fit.rotation)) fitOut.rotation = roundVec(fit.rotation, 2)

  const snippet: {
    fit?: ProductFitOverride
    modelRotation?: Vec3
  } = {}
  if (Object.keys(fitOut).length > 0) snippet.fit = fitOut
  if (!isZeroVec(modelRotation)) {
    snippet.modelRotation = roundVec(modelRotation, 1)
  }

  if (Object.keys(snippet).length === 0) {
    return '/* identity — no virtualTryOn.fit needed */'
  }
  return JSON.stringify(snippet, null, 2)
}

/** Replace only the live-tuned fields, keeping asset/colour data intact. */
export function withProductFit(
  calibration: ResolvedCalibration,
  fit: ProductFit,
  modelRotation: Vec3 = calibration.modelRotation,
): ResolvedCalibration {
  return {
    ...calibration,
    fit: cloneProductFit(fit),
    modelRotation: { ...modelRotation },
  }
}

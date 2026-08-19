import type { Product } from '../data/products'
import {
  cloneProductFit,
  DEFAULT_MODEL_ROTATION,
  DEFAULT_PRODUCT_FIT,
  mergeProductFit,
} from './fit/productFit'
import type {
  FrameFinish,
  GlassesShape,
  ResolvedCalibration,
  Vec3,
  VirtualTryOnConfig,
} from './types'

function mapShape(shape: Product['shape']): GlassesShape {
  switch (shape) {
    case 'rectangulaire':
      return 'rectangle'
    case 'rond':
      return 'round'
    case 'aviator':
      return 'aviator'
    case 'wayfarer':
      return 'wayfarer'
    case 'cat-eye':
      return 'cat-eye'
    case 'clubmaster':
      return 'clubmaster'
    default:
      return 'rectangle'
  }
}

function vec3(partial: Partial<Vec3> | undefined, fallback: Vec3): Vec3 {
  return {
    x: partial?.x ?? fallback.x,
    y: partial?.y ?? fallback.y,
    z: partial?.z ?? fallback.z,
  }
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.replace('#', '')
  const body =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  if (body.length !== 6) return null
  const n = Number.parseInt(body, 16)
  if (Number.isNaN(n)) return null
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  }
}

export function inferFrameFinish(
  colorName: string | undefined,
  hex: string,
  override?: FrameFinish,
): FrameFinish {
  if (override) return override
  const n = (colorName ?? '').toLowerCase()
  if (/or\b|gold|argent|silver|m[ée]tal|metal/.test(n)) return 'metal'
  if (/[ée]caille|tortoise|transparent|cristal|crystal/.test(n)) return 'acetate'
  const rgb = parseHex(hex)
  if (rgb) {
    const max = Math.max(rgb.r, rgb.g, rgb.b)
    const min = Math.min(rgb.r, rgb.g, rgb.b)
    const sat = max === 0 ? 0 : (max - min) / max
    if (max > 0.55 && sat < 0.18) return 'metal'
    if (rgb.r > 0.55 && rgb.g > 0.35 && rgb.b < 0.35 && sat > 0.25) return 'metal'
  }
  return 'plastic'
}

/** Used when try-on starts without a catalog product. */
export const DEFAULT_CALIBRATION: ResolvedCalibration = {
  modelUrl: null,
  fit: cloneProductFit(DEFAULT_PRODUCT_FIT),
  modelRotation: { ...DEFAULT_MODEL_ROTATION },
  shape: 'rectangle',
  frameColor: '#1a1a1a',
  lensColor: '#2b2b2b',
  lensOpacity: 0.85,
  frameFinish: 'plastic',
}

/** Whether this SKU can be opened in Virtual Try-On. */
export function isTryOnCompatible(product: Product): boolean {
  return product.virtualTryOn?.enabled !== false
}

export interface CalibrationOverrides {
  /** Selected swatch from the product page; hex is resolved from `product.colors`. */
  colorName?: string
}

/**
 * Combine product data with optional `virtualTryOn` overrides.
 *
 * Two layers, applied in this order:
 *
 *   1. Face transform  — landmarks → saddle, head rotation, IPD scale
 *   2. Product fit     — `virtualTryOn.fit` (this function)
 *
 * The renderer never looks up a product id; it only consumes this object.
 */
export function resolveCalibration(
  product: Product,
  overrides: CalibrationOverrides = {},
): ResolvedCalibration {
  const vto: VirtualTryOnConfig = product.virtualTryOn ?? {}
  const isSun = product.category === 'solaires' || product.category === 'sport'
  const shape = vto.shape ?? mapShape(product.shape)

  const swatch = overrides.colorName
    ? product.colors.find((c) => c.name === overrides.colorName)
    : undefined

  const frameColor =
    vto.frameColor ?? swatch?.hex ?? product.colors?.[0]?.hex ?? '#1a1a1a'
  const lensColor = vto.lensColor ?? (isSun ? '#2b2b2b' : '#aecbe0')
  const lensOpacity = vto.lensOpacity ?? (isSun ? 0.85 : 0.18)

  const fit = mergeProductFit(vto.fit)
  const width = vto.frameWidthRatio ?? 1

  return {
    modelUrl: vto.modelUrl ?? null,
    fit: {
      ...fit,
      scale: fit.scale * width,
    },
    modelRotation: vec3(vto.modelRotation, DEFAULT_MODEL_ROTATION),
    shape,
    frameColor,
    lensColor,
    lensOpacity,
    frameFinish: inferFrameFinish(
      overrides.colorName ?? swatch?.name ?? product.colors[0]?.name,
      frameColor,
      vto.frameFinish,
    ),
  }
}

/**
 * Identity of the *asset* (GLB url or procedural recipe). Fit offsets
 * (`fit.position` / `fit.rotation` / `fit.scale`) are applied every frame
 * and do not belong in this key — otherwise a slider tweak would reload the mesh.
 */
export function modelKey(cal: ResolvedCalibration): string {
  if (cal.modelUrl) return `glb:${cal.modelUrl}`
  return `proc:${cal.shape}:${cal.frameColor}:${cal.lensColor}:${cal.lensOpacity}`
}

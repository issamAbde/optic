import type { Product } from '../../data/products'
import type {
  GlassesShape,
  ResolvedCalibration,
  Vec3,
  VirtualTryOnConfig,
} from '../types'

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

function vec3(
  partial: Partial<Vec3> | undefined,
  fallback: Vec3
): Vec3 {
  return {
    x: partial?.x ?? fallback.x,
    y: partial?.y ?? fallback.y,
    z: partial?.z ?? fallback.z,
  }
}

/**
 * Combine les données produit + les surcharges `virtualTryOn` pour produire
 * une calibration 3D complète consommée par la scène.
 *
 *   Face tracking → base transform → (cette) calibration → transform final
 */
export function resolveCalibration(product: Product): ResolvedCalibration {
  const vto: VirtualTryOnConfig = product.virtualTryOn ?? {}

  const isSun = product.category === 'solaires' || product.category === 'sport'

  const shape = vto.shape ?? mapShape(product.shape)

  const frameColor =
    vto.frameColor ?? product.colors?.[0]?.hex ?? '#1a1a1a'

  const lensColor = vto.lensColor ?? (isSun ? '#2b2b2b' : '#aecbe0')
  const lensOpacity = vto.lensOpacity ?? (isSun ? 0.85 : 0.18)

  return {
    modelUrl: vto.modelUrl ?? null,
    scale: vto.scale ?? 1,
    // y légèrement négatif → la monture repose sur l'arête du nez.
    position: vec3(vto.position, { x: 0, y: -0.06, z: 0 }),
    rotation: vec3(vto.rotation, { x: 0, y: 0, z: 0 }),
    modelRotation: vec3(vto.modelRotation, { x: 0, y: 0, z: 0 }),
    shape,
    frameColor,
    lensColor,
    lensOpacity,
    frameWidthRatio: vto.frameWidthRatio ?? 1,
  }
}

/**
 * Clé unique identifiant un modèle (pour le cache / éviter les rebuilds
 * inutiles quand seule la position/rotation change).
 */
export function modelKey(cal: ResolvedCalibration): string {
  if (cal.modelUrl) return `glb:${cal.modelUrl}`
  return `proc:${cal.shape}:${cal.frameColor}:${cal.lensColor}:${cal.lensOpacity}:${cal.frameWidthRatio}`
}

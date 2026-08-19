import {
  Color,
  DoubleSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three'

import type { FrameFinish, ResolvedCalibration } from '../types'
import type { RenderQuality } from './quality'

export interface LookContext {
  envMap: Texture | null
  quality: RenderQuality
}

const LENS_NAME = /lens|verre|glass|soleil|sunglass/i

function frameParams(finish: FrameFinish): {
  metalness: number
  roughness: number
  clearcoat: number
} {
  switch (finish) {
    case 'metal':
      return { metalness: 0.88, roughness: 0.22, clearcoat: 0.15 }
    case 'acetate':
      return { metalness: 0.04, roughness: 0.32, clearcoat: 0.55 }
    default:
      return { metalness: 0.08, roughness: 0.42, clearcoat: 0.25 }
  }
}

/** Shared flags so the overlay composites on the camera feed, not a 3D viewport. */
function overlayFlags(
  mat: MeshStandardMaterial | MeshPhysicalMaterial,
  envMap: Texture | null,
  envIntensity: number,
) {
    mat.toneMapped = false
    mat.envMap = envMap
    mat.envMapIntensity = envMap ? envIntensity : 0
    mat.userData.instanceMaterial = true
}

export function createFrameMaterial(
  hex: string,
  finish: FrameFinish,
  look: LookContext,
): MeshStandardMaterial | MeshPhysicalMaterial {
  const { metalness, roughness, clearcoat } = frameParams(finish)
  const color = new Color(hex)
  const useClearcoat = look.quality === 'high' && finish !== 'metal'

  const mat = useClearcoat
    ? new MeshPhysicalMaterial({
        color,
        metalness,
        roughness,
        clearcoat,
        clearcoatRoughness: 0.28,
      })
    : new MeshStandardMaterial({ color, metalness, roughness })

  overlayFlags(mat, look.envMap, finish === 'metal' ? 0.7 : 0.35)
  return mat
}

export function createLensMaterial(
  hex: string,
  opacity: number,
  look: LookContext,
): MeshStandardMaterial {
  const clamped = Math.min(Math.max(opacity, 0.08), 0.92)
  const mat = new MeshStandardMaterial({
    color: new Color(hex),
    metalness: 0.02,
    roughness: 0.045,
    transparent: true,
    opacity: clamped,
    side: DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  overlayFlags(mat, look.envMap, 1.05)
  return mat
}

function isLensMesh(mesh: Mesh, material: MeshStandardMaterial): boolean {
  const name = `${mesh.name} ${material.name}`
  if (LENS_NAME.test(name)) return true
  if (material.transparent && material.opacity < 0.92) return true
  return false
}

function cloneForInstance(
  material: MeshStandardMaterial,
): MeshStandardMaterial {
  const cloned = material.clone()
  cloned.userData.instanceMaterial = true
  cloned.userData.sharedGltf = false
  return cloned
}

/**
 * Product colour + finish on a loaded asset. Geometries stay shared; materials
 * are cloned so tinting one SKU cannot leak into the GLB cache.
 */
export function applyAssetLook(
  root: Object3D,
  cal: ResolvedCalibration,
  look: LookContext,
): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const list = Array.isArray(node.material) ? node.material : [node.material]
    const next: MeshStandardMaterial[] = []

    for (const raw of list) {
      if (!(raw instanceof MeshStandardMaterial)) {
        next.push(raw as MeshStandardMaterial)
        continue
      }

      const mat = raw.userData.instanceMaterial
        ? raw
        : cloneForInstance(raw)

      if (isLensMesh(node, mat)) {
        mat.color.set(cal.lensColor)
        mat.transparent = true
        mat.opacity = Math.min(Math.max(cal.lensOpacity, 0.08), 0.92)
        mat.metalness = 0.02
        mat.roughness = 0.05
        mat.depthWrite = false
        mat.side = DoubleSide
        overlayFlags(mat, look.envMap, 1.05)
        node.renderOrder = 2
      } else {
        const { metalness, roughness } = frameParams(cal.frameFinish)
        if (!mat.map) mat.color.set(cal.frameColor)
        mat.metalness = metalness
        mat.roughness = roughness
        mat.transparent = false
        mat.opacity = 1
        mat.depthWrite = true
        overlayFlags(mat, look.envMap, cal.frameFinish === 'metal' ? 0.7 : 0.35)
        node.renderOrder = 1
      }

      next.push(mat)
    }

    node.material = Array.isArray(node.material) ? next : (next[0] ?? node.material)
  })
}

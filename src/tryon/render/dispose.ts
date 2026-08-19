import type { Material, Object3D, Texture } from 'three'
import { Mesh } from 'three'

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'displacementMap',
  'alphaMap',
] as const

function disposeMaterial(material: Material) {
  const record = material as Material & Record<string, Texture | undefined>
  for (const key of TEXTURE_KEYS) {
    record[key]?.dispose()
  }
  material.dispose()
}

function isInstanceMaterial(material: Material): boolean {
  return material.userData.instanceMaterial === true
}

/**
 * Release GPU buffers for a subtree.
 *
 * Shared GLB clones keep their geometries (cached). Materials cloned for a
 * product tint are disposed. `envMap` is owned by the renderer, never here.
 */
export function disposeObject(root: Object3D) {
  const shared = Boolean(root.userData.sharedGltf)

  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return
    if (!shared) obj.geometry?.dispose()

    const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const material of materials) {
      if (!material) continue
      if (shared && !isInstanceMaterial(material)) continue
      disposeMaterial(material)
    }
  })
}

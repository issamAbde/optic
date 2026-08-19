import {
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  type Group,
} from 'three'

import type { RenderQuality } from './quality'
import { sphereDetail } from './quality'

/**
 * Depth-only head proxy, in the same local space as the glasses (frame
 * width = 1, +Z out of the face). Temples that wrap behind the skull fail
 * the depth test instead of drawing on top of the cheek.
 *
 * The front of the ellipsoid stays *behind* the rims so it does not eat the
 * frame. Colour is never written — only depth.
 */
const OCCLUDER = {
  radius: { x: 0.7, y: 0.92, z: 0.48 },
  offset: { x: 0, y: -0.16, z: -0.56 },
} as const

export function createFaceOccluder(parent: Group, quality: RenderQuality): Mesh {
  const { width, height } = sphereDetail(quality)
  const geometry = new SphereGeometry(1, width, height)
  const material = new MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'FaceOccluder'
  mesh.scale.set(OCCLUDER.radius.x, OCCLUDER.radius.y, OCCLUDER.radius.z)
  mesh.position.set(OCCLUDER.offset.x, OCCLUDER.offset.y, OCCLUDER.offset.z)
  mesh.renderOrder = -1
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

export function disposeFaceOccluder(mesh: Mesh | null): void {
  if (!mesh) return
  mesh.removeFromParent()
  mesh.geometry.dispose()
  if (Array.isArray(mesh.material)) {
    for (const m of mesh.material) m.dispose()
  } else {
    mesh.material.dispose()
  }
}

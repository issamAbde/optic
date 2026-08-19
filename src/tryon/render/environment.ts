import {
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * Soft studio environment for reflections on frames and lenses.
 *
 * Built once from Three's RoomEnvironment (a few boxes, no HDR fetch).
 * Skip on `low` quality — the lights still shade the mesh.
 */
export function createStudioEnvironment(renderer: WebGLRenderer): {
  texture: Texture
  dispose: () => void
} | null {
  try {
    const pmrem = new PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const target = pmrem.fromScene(room, 0.04)
    room.dispose()
    pmrem.dispose()
    return {
      texture: target.texture,
      dispose: () => {
        target.dispose()
      },
    }
  } catch {
    return null
  }
}

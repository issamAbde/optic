import {
  Box3,
  Cache,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  Object3D,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import type { ResolvedCalibration, Vec3 } from '../types'
import { degToRad } from '../fit/productFit'
import { recordGlbLoad } from '../perf'
import { disposeObject } from './dispose'
import { applyAssetLook, type LookContext } from './materials'
import { buildPlaceholderGlasses } from './placeholder'

Cache.enabled = true

/** Parsed GLB scenes, cloned per product so switching A→B→A does not refetch. */
const glbCache = new Map<string, Object3D>()
/** In-flight fetches so concurrent A→B→A loads share one network request. */
const glbInflight = new Map<string, Promise<Object3D>>()

const _box = new Box3()
const _size = new Vector3()
const _center = new Vector3()

export type GlassesSource = 'glb' | 'placeholder'

export interface GlassesLoadResult {
  source: GlassesSource
  /** True when a product `modelUrl` failed and a procedural stand-in was used. */
  usedFallback: boolean
}

/**
 * Reusable glasses asset. One instance can be swapped between products
 * (`load`) without recreating the scene graph around it.
 *
 * Local space after `load`:
 *   origin   bounding-box centre (approx. the bridge)
 *   +X       wearer's right
 *   +Y       up
 *   +Z       out of the face / toward the camera
 *   width    1 unit (then the renderer scales by IPD)
 *
 * World pose is applied on `group`: `setPosition`, `setRotation`, `setScale`.
 */
export class GlassesModel {
  readonly group: Group
  private readonly content: Group
  private readonly loader: GLTFLoader
  private readonly rotationMatrix = new Matrix4()
  private loadId = 0
  private currentKey: string | null = null
  private source: GlassesSource | null = null
  private look: LookContext = { envMap: null, quality: 'medium' }

  constructor(loader: GLTFLoader = new GLTFLoader()) {
    this.loader = loader
    this.group = new Group()
    this.group.name = 'GlassesModel'
    this.content = new Group()
    this.content.name = 'GlassesContent'
    this.group.add(this.content)
  }

  get assetKey(): string | null {
    return this.currentKey
  }

  get loadedFrom(): GlassesSource | null {
    return this.source
  }

  setLook(look: LookContext): void {
    this.look = look
  }

  setPosition(x: number, y: number, z: number): void {
    this.group.position.set(x, y, z)
  }

  /**
   * XYZ Euler in radians (Three.js default order): pitch, yaw, roll.
   * Pass `HeadPose` angles through `degToRad` first.
   */
  setRotation(pitch: number, yaw: number, roll: number): void {
    this.group.rotation.set(pitch, yaw, roll, 'XYZ')
  }

  /** Column-major 3×3, columns = head local X/Y/Z in camera space. */
  setRotationMatrix(m: number[]): void {
    this.rotationMatrix.set(
      m[0] ?? 1,
      m[3] ?? 0,
      m[6] ?? 0,
      0,
      m[1] ?? 0,
      m[4] ?? 1,
      m[7] ?? 0,
      0,
      m[2] ?? 0,
      m[5] ?? 0,
      m[8] ?? 1,
      0,
      0,
      0,
      0,
      1,
    )
    this.group.quaternion.setFromRotationMatrix(this.rotationMatrix)
  }

  setScale(x: number, y = x, z = x): void {
    this.group.scale.set(x, y, z)
  }

  /**
   * Load the asset described by `cal`. A product-specific `modelUrl` is fetched
   * (and cached); otherwise a procedural frame is built from the calibration.
   * Concurrent calls are generation-guarded so a slow GLB cannot replace a
   * newer product.
   */
  async load(cal: ResolvedCalibration, key: string): Promise<GlassesLoadResult> {
    if (this.currentKey === key && this.content.children.length > 0) {
      this.applyModelRotation(cal.modelRotation)
      applyAssetLook(this.content, cal, this.look)
      return {
        source: this.source ?? 'placeholder',
        usedFallback: false,
      }
    }

    const id = ++this.loadId
    const url = cal.modelUrl

    let object: Object3D
    let source: GlassesSource = 'placeholder'
    let usedFallback = false

    if (url) {
      try {
        object = await this.loadGlb(url)
        source = 'glb'
      } catch {
        if (id !== this.loadId) {
          return { source: 'placeholder', usedFallback: true }
        }
        object = buildPlaceholderGlasses(cal, this.look)
        usedFallback = true
      }
    } else {
      object = buildPlaceholderGlasses(cal, this.look)
    }

    if (id !== this.loadId) {
      disposeObject(object)
      return { source, usedFallback }
    }

    normalizeAsset(object)
    makeTwoSided(object)
    applyAssetLook(object, cal, this.look)
    this.replaceContent(object)
    this.applyModelRotation(cal.modelRotation)
    // A failed GLB still shows a stand-in, but must not skip the next load of
    // the same key — otherwise "Réessayer" would no-op.
    this.currentKey = usedFallback ? null : key
    this.source = source
    return { source, usedFallback }
  }

  dispose(): void {
    this.loadId += 1
    this.replaceContent(null)
    this.currentKey = null
    this.source = null
  }

  private applyModelRotation(rotation: Vec3): void {
    this.content.rotation.set(
      degToRad(rotation.x),
      degToRad(rotation.y),
      degToRad(rotation.z),
    )
  }

  private replaceContent(next: Object3D | null): void {
    while (this.content.children.length > 0) {
      const child = this.content.children[0]
      if (!child) break
      this.content.remove(child)
      disposeObject(child)
    }
    if (next) this.content.add(next)
  }

  private loadGlb(url: string): Promise<Object3D> {
    const cached = glbCache.get(url)
    if (cached) return Promise.resolve(cloneShared(cached))

    let inflight = glbInflight.get(url)
    if (!inflight) {
      const started = performance.now()
      inflight = new Promise<Object3D>((resolve, reject) => {
        this.loader.load(
          url,
          (gltf) => {
            glbCache.set(url, gltf.scene)
            recordGlbLoad(performance.now() - started)
            resolve(gltf.scene)
          },
          undefined,
          (err) => reject(err),
        )
      }).finally(() => {
        glbInflight.delete(url)
      })
      glbInflight.set(url, inflight)
    }

    return inflight.then(cloneShared)
  }
}

/** Centre on the bbox and scale so width === 1. */
export function normalizeAsset(object: Object3D): void {
  _box.setFromObject(object)
  _box.getSize(_size)
  _box.getCenter(_center)
  object.position.sub(_center)
  const width = _size.x || 1
  object.scale.multiplyScalar(1 / width)
}

function cloneShared(root: Object3D): Object3D {
  const clone = root.clone(true)
  clone.userData.sharedGltf = true
  clone.traverse((node) => {
    node.userData.sharedGltf = true
  })
  return clone
}

/**
 * The attach transform uses a negative Z scale so the rims face the camera.
 * That inverts winding; both sides must render or the frame disappears.
 */
function makeTwoSided(object: Object3D): void {
  object.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    for (const material of materials) {
      if (material) material.side = DoubleSide
    }
  })
}

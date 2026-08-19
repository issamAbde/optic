import {
  AmbientLight,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'

import { MAX_OVERLAY_DPR } from '../config'
import { modelKey } from '../calibration'
import {
  computeGlassesTransform,
  GlassesTransformFilter,
  type GlassesTransform,
} from '../fit/glassesTransform'
import { applyProductFit } from '../fit/productFit'
import { recordRenderFrame } from '../perf'
import type { FaceTrackingFrame } from '../tracking/types'
import type { GlassesAssetStatus, ResolvedCalibration } from '../types'
import { coverFrustum } from './coordinates'
import { createStudioEnvironment } from './environment'
import { createFaceOccluder, disposeFaceOccluder } from './faceOccluder'
import { GlassesModel } from './GlassesModel'
import {
  detectRenderQuality,
  overlayDpr,
  wantsAntialias,
  type RenderQuality,
} from './quality'

const NEAR = 0.02
const FAR = 8
const CAMERA_Z = 1

const _poseMatrix = new Matrix4()

/**
 * Transparent WebGL layer over the camera feed.
 *
 * Owns the Three.js scene, orthographic camera (HeadPose units, object-cover
 * frustum), lights, and a `GlassesModel`. Placement is computed by
 * `computeGlassesTransform` (face) then `applyProductFit` (product).
 *
 * Hierarchy: root (face attach) → fit (product calibration) → GlassesModel.
 */
export class GlassesRenderer {
  private readonly canvas: HTMLCanvasElement
  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly camera: OrthographicCamera
  private readonly root: Group
  private readonly fit: Group
  private readonly model: GlassesModel
  private readonly occluder: Mesh
  private readonly filter = new GlassesTransformFilter()
  private readonly resizeObserver: ResizeObserver | null
  private readonly quality: RenderQuality
  private readonly studio: ReturnType<typeof createStudioEnvironment>

  private videoW = 1280
  private videoH = 720
  private lastCssW = 0
  private lastCssH = 0
  private lastDpr = 0
  private disposed = false
  private contextLost = false
  private loadGen = 0
  onAssetStatus: ((status: GlassesAssetStatus) => void) | null = null

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.quality = detectRenderQuality()

    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: wantsAntialias(this.quality),
      depth: true,
      stencil: false,
      powerPreference: this.quality === 'low' ? 'low-power' : 'high-performance',
      premultipliedAlpha: true,
      failIfMajorPerformanceCaveat: false,
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.autoClear = true

    this.scene = new Scene()

    this.camera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, NEAR, FAR)
    this.camera.position.set(0, 0, CAMERA_Z)
    this.camera.lookAt(0, 0, 0)

    this.studio =
      this.quality === 'high' ? createStudioEnvironment(this.renderer) : null

    this.addLights()

    this.root = new Group()
    this.root.name = 'PoseRoot'
    this.root.visible = false

    this.fit = new Group()
    this.fit.name = 'FitOffset'
    this.model = new GlassesModel()
    this.model.setLook({
      envMap: this.studio?.texture ?? null,
      quality: this.quality,
    })
    this.occluder = createFaceOccluder(this.root, this.quality)
    this.fit.add(this.model.group)
    this.root.add(this.fit)
    this.scene.add(this.root)

    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored)

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncViewport())
      this.resizeObserver.observe(canvas)
    } else {
      this.resizeObserver = null
    }

    this.syncViewport()
  }

  /**
   * Lights live in camera/world space, not on the head, so a turn does not
   * spin the key light with the frame (that is what made it look CG).
   */
  private addLights(): void {
    this.scene.add(new AmbientLight(0xffffff, 0.16))
    this.scene.add(new HemisphereLight(0xe8eef6, 0x3a322c, 0.55))

    const key = new DirectionalLight(0xfff6ea, this.quality === 'low' ? 0.7 : 0.82)
    key.position.set(0.25, 0.85, 1.35)
    this.scene.add(key)

    if (this.quality === 'low') return

    const fill = new DirectionalLight(0xd5e3f7, 0.28)
    fill.position.set(-0.85, 0.15, 0.7)
    this.scene.add(fill)
  }

  get isContextLost(): boolean {
    return this.contextLost
  }

  setVideoSize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return
    if (width === this.videoW && height === this.videoH) return
    this.videoW = width
    this.videoH = height
    this.syncViewport()
  }

  setCalibration(cal: ResolvedCalibration): void {
    applyProductFit(this.fit, cal.fit)

    const key = modelKey(cal)
    const reloading = this.model.assetKey !== key
    const gen = ++this.loadGen
    if (reloading) this.onAssetStatus?.('loading')

    void this.model.load(cal, key).then(
      (result) => {
        if (this.disposed || gen !== this.loadGen) return
        if (reloading || result.usedFallback) {
          this.onAssetStatus?.(result.usedFallback ? 'error' : 'ready')
        }
      },
      () => {
        if (this.disposed || gen !== this.loadGen) return
        this.onAssetStatus?.('error')
      },
    )
  }

  /**
   * Attach the glasses to this tracking frame. `imageAspect` is
   * `videoWidth / videoHeight` — never the CSS viewport.
   *
   * Safe to call with an empty mesh: the filter holds the last pose briefly,
   * then hides, so a one-frame dropout does not make the frame blink off.
   */
  updateFromTracking(frame: FaceTrackingFrame, imageAspect: number): void {
    const raw = computeGlassesTransform(
      frame.landmarks,
      imageAspect,
    )
    const next = this.filter.update(raw, frame.timestampMs)
    this.applyTransform(next)
  }

  private applyTransform(transform: GlassesTransform | null): void {
    if (!transform || this.model.loadedFrom === null) {
      this.root.visible = false
      return
    }

    const m = transform.rotation
    _poseMatrix.set(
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

    this.root.visible = true
    this.root.position.set(
      transform.position.x,
      transform.position.y,
      transform.position.z,
    )
    this.root.quaternion.setFromRotationMatrix(_poseMatrix)
    // Negative Z: model +Z is out of the face, while the landmark frame's
    // Z = right × up points into the head on a person facing the camera.
    this.root.scale.set(
      transform.scale,
      transform.scale,
      -transform.scale,
    )
  }

  /** Hide the glasses and paint a transparent frame (used on session stop). */
  clear(): void {
    this.filter.reset()
    this.root.visible = false
    this.render()
  }

  render(): void {
    if (this.disposed || this.contextLost) return
    if (import.meta.env.DEV) {
      const started = performance.now()
      this.renderer.render(this.scene, this.camera)
      recordRenderFrame(performance.now(), performance.now() - started)
      return
    }
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.resizeObserver?.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    )
    this.filter.reset()
    disposeFaceOccluder(this.occluder)
    this.model.dispose()
    this.studio?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private syncViewport = (): void => {
    if (this.disposed) return

    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return

    const dpr = overlayDpr(this.quality, MAX_OVERLAY_DPR)
    if (
      clientWidth !== this.lastCssW ||
      clientHeight !== this.lastCssH ||
      dpr !== this.lastDpr
    ) {
      this.renderer.setPixelRatio(dpr)
      this.renderer.setSize(clientWidth, clientHeight, false)
      this.lastCssW = clientWidth
      this.lastCssH = clientHeight
      this.lastDpr = dpr
    }

    const frustum = coverFrustum(
      this.videoW,
      this.videoH,
      clientWidth,
      clientHeight,
    )
    this.camera.left = frustum.left
    this.camera.right = frustum.right
    this.camera.top = frustum.top
    this.camera.bottom = frustum.bottom
    this.camera.updateProjectionMatrix()
  }

  private handleContextLost = (event: Event): void => {
    event.preventDefault()
    this.contextLost = true
  }

  private handleContextRestored = (): void => {
    this.contextLost = false
    this.syncViewport()
  }
}

export function createGlassesRenderer(canvas: HTMLCanvasElement): GlassesRenderer {
  return new GlassesRenderer(canvas)
}

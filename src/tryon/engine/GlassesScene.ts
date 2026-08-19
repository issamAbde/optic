import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import type { FaceMeasurements, ResolvedCalibration } from '../types'
import {
  HEAD_OCCLUDER_LAYER,
  buildProceduralGlasses,
  createFrameShadow,
  createHeadOccluder,
  disposeGlasses,
  setGlassesOpacity,
  upgradeLoadedMaterials,
} from './glassesModel'
import { modelKey } from './calibration'
import { FaceLossManager, TrackingSmoother } from './trackingSmoother'

/* --- Réglages globaux --- */
const FOV = 40
const CAM_Z = 6

/**
 * PD de référence (adulte) et largeur de monture typique.
 * worldPD (distance 3D projetée entre les pupilles) ≡ REFERENCE_PD_MM.
 * La monture est donc scale = (frameMm / 63) × worldPD / modelWidth.
 */
const REFERENCE_PD_MM = 63
const REFERENCE_FRAME_WIDTH_MM = 140

const YAW_SIGN = 1
const PITCH_SIGN = 1
const ROLL_SIGN = -1

/**
 * Profondeur du pivot anatomique (rachis cervical).
 * La tête pivote autour d'un point situé en retrait (~0.8 unité normalisée).
 * Sans ce décalage, un pitch vers l'avant décolle les lunettes vers le front.
 */
const HEAD_PIVOT_Z = -0.8

const GLASSES_LAYER = 0

interface CurrentModel {
  inner: THREE.Object3D
  key: string
  modelWidth: number
}

export class GlassesScene {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private loader = new GLTFLoader()
  private pmrem: THREE.PMREMGenerator | null = null

  private smoother = new TrackingSmoother()
  private loss = new FaceLossManager()

  /** Pose tête (PD + pont nasal + yaw/pitch/roll). L'occluder vit ici. */
  private headAnchor: THREE.Group
  /** Rotation appliquée autour du pivot anatomique cervical. */
  private pivotGroup: THREE.Group
  /** Offset de calibration monture (fit) — ne déplace PAS l'occluder. */
  private glassesOffset: THREE.Group
  private occluder: THREE.Group

  private current: CurrentModel | null = null
  private currentCal: ResolvedCalibration | null = null

  private videoW = 1280
  private videoH = 720
  private displayW = 1
  private displayH = 1

  private lastTime = 0

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.renderer.autoClear = true

    this.scene = new THREE.Scene()

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
    this.camera.position.set(0, 0, CAM_Z)
    this.camera.lookAt(0, 0, 0)
    // Les deux passes (occluder layer 1, lunettes layer 0).
    this.camera.layers.enable(GLASSES_LAYER)
    this.camera.layers.enable(HEAD_OCCLUDER_LAYER)

    const key = new THREE.DirectionalLight(0xffffff, 1.8)
    key.position.set(0.6, 1.2, 2.2)
    this.scene.add(key)

    // Specular highlight (top-right, simulates window reflection on lenses).
    const spec = new THREE.DirectionalLight(0xffffff, 1.2)
    spec.position.set(1.5, 2.0, 3.0)
    this.scene.add(spec)

    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.5)
    fill.position.set(-1.4, -0.4, 1.2)
    this.scene.add(fill)

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3a322c, 0.6))

    try {
      this.pmrem = new THREE.PMREMGenerator(this.renderer)
      this.scene.environment = this.pmrem.fromScene(
        new RoomEnvironment(),
        0.04
      ).texture
    } catch {
      /* IBL optionnel */
    }

    this.headAnchor = new THREE.Group()
    this.pivotGroup = new THREE.Group()
    this.glassesOffset = new THREE.Group()
    this.occluder = createHeadOccluder()

    // Pivot anatomique : rotation appliquée à z = HEAD_PIVOT_Z,
    // puis le contenu est repositionné en avant (z = -HEAD_PIVOT_Z).
    this.pivotGroup.position.set(0, 0, -HEAD_PIVOT_Z)
    this.pivotGroup.add(this.occluder)
    this.pivotGroup.add(this.glassesOffset)

    this.headAnchor.add(this.pivotGroup)
    this.headAnchor.visible = false
    this.scene.add(this.headAnchor)
  }

  setVideoSize(w: number, h: number) {
    if (w > 0 && h > 0) {
      this.videoW = w
      this.videoH = h
    }
  }

  resize(displayW: number, displayH: number, dpr: number) {
    this.displayW = displayW
    this.displayH = displayH
    this.renderer.setPixelRatio(Math.min(dpr, 2))
    this.renderer.setSize(displayW, displayH, false)
    this.camera.aspect = displayW / displayH
    this.camera.updateProjectionMatrix()
  }

  setCalibration(cal: ResolvedCalibration) {
    this.currentCal = cal
  }

  async setModel(cal: ResolvedCalibration): Promise<void> {
    this.currentCal = cal
    const key = modelKey(cal)
    if (this.current && this.current.key === key) {
      this.resetSmoothing()
      return
    }

    let inner: THREE.Object3D
    if (cal.modelUrl) {
      inner = await this.loadGlb(cal.modelUrl)
      upgradeLoadedMaterials(inner)
    } else {
      inner = buildProceduralGlasses(cal)
    }

    const box = new THREE.Box3().setFromObject(inner)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    inner.position.sub(center)

    const rawWidth = size.x || 1
    if (cal.modelUrl) {
      inner.scale.multiplyScalar(2 / rawWidth)
    }
    const modelWidth = cal.modelUrl ? 2 : rawWidth

    inner.rotation.set(
      cal.modelRotation.x,
      cal.modelRotation.y,
      cal.modelRotation.z
    )

    // Remplace uniquement le modèle — l'occluder reste sur headAnchor.
    while (this.glassesOffset.children.length) {
      const child = this.glassesOffset.children[0]
      this.glassesOffset.remove(child)
      disposeGlasses(child)
    }

    this.glassesOffset.add(inner)
    this.glassesOffset.add(createFrameShadow())

    this.current = { inner, key, modelWidth }
    this.resetSmoothing()
  }

  private loadGlb(url: string): Promise<THREE.Object3D> {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      )
    })
  }

  /** Point normalisé vidéo (non-miroir) → monde sur le plan z=0. */
  private toWorld(nx: number, ny: number): { x: number; y: number } {
    const scale = Math.max(
      this.displayW / this.videoW,
      this.displayH / this.videoH
    )
    const renderedW = this.videoW * scale
    const renderedH = this.videoH * scale
    const offsetX = (renderedW - this.displayW) / 2
    const offsetY = (renderedH - this.displayH) / 2

    let dx = (nx * renderedW - offsetX) / this.displayW
    const dy = (ny * renderedH - offsetY) / this.displayH
    dx = 1 - dx

    const worldH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z
    const worldW = worldH * (this.displayW / this.displayH)

    return {
      x: (dx - 0.5) * worldW,
      y: (0.5 - dy) * worldH,
    }
  }

  update(
    m: FaceMeasurements | null,
    timeMs: number
  ): { appliedScale: number; opacity: number } {
    const dtMs = this.lastTime ? timeMs - this.lastTime : 16
    this.lastTime = timeMs

    const cal = this.currentCal
    const cur = this.current
    if (!cur || !cal) return { appliedScale: 0, opacity: 0 }

    const hasFace = m !== null

    cur.inner.rotation.set(
      cal.modelRotation.x,
      cal.modelRotation.y,
      cal.modelRotation.z
    )

    if (hasFace && m) {
      const left = this.toWorld(m.leftEyeX, m.leftEyeY)
      const right = this.toWorld(m.rightEyeX, m.rightEyeY)
      const bridge = this.toWorld(m.bridgeX, m.bridgeY)

      const worldPD = Math.hypot(right.x - left.x, right.y - left.y)

      const frameMm = REFERENCE_FRAME_WIDTH_MM * cal.frameWidthRatio
      const targetScale =
        ((worldPD * (frameMm / REFERENCE_PD_MM) * cal.scale) / cur.modelWidth) ||
        0

      const raw = {
        x: bridge.x,
        y: bridge.y,
        z: 0,
        scale: targetScale,
        yaw: m.yaw,
        pitch: m.pitch,
        roll: m.roll,
      }

      const s = this.smoother.update(raw, timeMs)

      this.headAnchor.position.set(s.x, s.y, s.z)
      this.headAnchor.scale.setScalar(s.scale)

      // Rotation autour du pivot cervical : headAnchor.position est le pont
      // nasal visible ; pivotGroup est décalé en z pour simuler l'axe du cou.
      this.headAnchor.rotation.set(
        THREE.MathUtils.degToRad(PITCH_SIGN * s.pitch),
        THREE.MathUtils.degToRad(YAW_SIGN * s.yaw),
        THREE.MathUtils.degToRad(ROLL_SIGN * s.roll)
      )

      // Fit / calibration : espace local de la tête (scale parent).
      this.glassesOffset.position.set(
        cal.position.x,
        cal.position.y,
        cal.position.z
      )
      this.glassesOffset.rotation.set(
        cal.rotation.x,
        cal.rotation.y,
        cal.rotation.z
      )
    }

    const { visible, opacity } = this.loss.update(hasFace, timeMs, dtMs)
    this.headAnchor.visible = visible
    setGlassesOpacity(this.glassesOffset, opacity)

    return { appliedScale: this.headAnchor.scale.x, opacity }
  }

  /**
   * Passe 1 — occluder (depth only, layer 1)
   * Passe 2 — lunettes (color, layer 0) en conservant le depth buffer
   */
  render() {
    const cam = this.camera

    cam.layers.set(HEAD_OCCLUDER_LAYER)
    this.renderer.autoClear = true
    this.renderer.render(this.scene, cam)

    cam.layers.set(GLASSES_LAYER)
    this.renderer.autoClear = false
    this.renderer.clear(true, false, false)
    this.renderer.render(this.scene, cam)

    this.renderer.autoClear = true
    cam.layers.enable(GLASSES_LAYER)
    cam.layers.enable(HEAD_OCCLUDER_LAYER)
  }

  resetSmoothing() {
    this.smoother.reset()
    this.loss.reset()
    this.lastTime = 0
  }

  dispose() {
    while (this.glassesOffset.children.length) {
      const child = this.glassesOffset.children[0]
      this.glassesOffset.remove(child)
      disposeGlasses(child)
    }
    this.scene.remove(this.headAnchor)
    disposeGlasses(this.occluder)
    this.current = null
    this.scene.environment?.dispose?.()
    this.pmrem?.dispose()
    this.renderer.dispose()
  }
}

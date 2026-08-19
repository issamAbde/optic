import * as THREE from 'three'

import type { GlassesShape, ResolvedCalibration } from '../types'

/*
 * Générateur paramétrique de lunettes 3D.
 *
 * Le modèle est construit centré sur l'origine, dans un repère où la largeur
 * totale de la monture vaut ~2 unités. La scène applique ensuite l'échelle
 * réelle dérivée de la distance inter-pupillaire.
 *
 * Repère : +X droite, +Y haut, +Z vers la caméra. Les branches partent
 * vers -Z (derrière le visage).
 */

const RIM_THICKNESS = 0.075
const FRAME_DEPTH = 0.14
const BRIDGE_GAP = 0.22
const TEMPLE_LEN = 1.7
const TEMPLE_THICK = 0.055
const ENDPIECE_LEN = 0.12

interface LensDims {
  w: number
  h: number
}

function lensDimsFor(shape: GlassesShape): LensDims {
  switch (shape) {
    case 'round':
      return { w: 0.95, h: 0.95 }
    case 'aviator':
      return { w: 1.1, h: 0.82 }
    case 'wayfarer':
      return { w: 1.04, h: 0.72 }
    case 'cat-eye':
      return { w: 1.0, h: 0.66 }
    case 'clubmaster':
      return { w: 0.98, h: 0.68 }
    case 'rectangle':
    default:
      return { w: 1.0, h: 0.68 }
  }
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function ellipseShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape()
  s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0)
  return s
}

function catEyeShape(w: number, h: number): THREE.Shape {
  // Rectangle arrondi avec coin supérieur externe relevé.
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  const r = Math.min(w, h) * 0.22
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  // pointe externe relevée
  s.lineTo(x + w + w * 0.06, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function outerShapeFor(shape: GlassesShape, d: LensDims): THREE.Shape {
  switch (shape) {
    case 'round':
    case 'aviator':
      return ellipseShape(d.w, d.h)
    case 'cat-eye':
      return catEyeShape(d.w, d.h)
    case 'wayfarer':
      return roundedRectShape(d.w, d.h, Math.min(d.w, d.h) * 0.18)
    case 'clubmaster':
    case 'rectangle':
    default:
      return roundedRectShape(d.w, d.h, Math.min(d.w, d.h) * 0.28)
  }
}

function buildRim(
  shape: GlassesShape,
  d: LensDims,
  frameMat: THREE.Material
): THREE.Mesh {
  const outer = outerShapeFor(shape, d)
  const innerDims = { w: d.w - RIM_THICKNESS * 2, h: d.h - RIM_THICKNESS * 2 }
  const inner = outerShapeFor(shape, innerDims)
  outer.holes.push(inner)

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: FRAME_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 28,
  })
  geo.center()
  const mesh = new THREE.Mesh(geo, frameMat)
  return mesh
}

function buildLens(
  shape: GlassesShape,
  d: LensDims,
  lensMat: THREE.Material
): THREE.Mesh {
  const innerDims = {
    w: d.w - RIM_THICKNESS * 1.2,
    h: d.h - RIM_THICKNESS * 1.2,
  }
  const geo = new THREE.ShapeGeometry(outerShapeFor(shape, innerDims), 24)
  const mesh = new THREE.Mesh(geo, lensMat)
  mesh.position.z = FRAME_DEPTH / 2
  return mesh
}

/** Génère une paire de lunettes 3D paramétrique. */
export function buildProceduralGlasses(cal: ResolvedCalibration): THREE.Group {
  const group = new THREE.Group()
  const d = lensDimsFor(cal.shape)

  const isSun = cal.lensOpacity >= 0.5
  const frameMat = createFrameMaterial(cal.frameColor)
  const lensMat = createLensMaterial(cal.lensColor, cal.lensOpacity, isSun)

  const halfSpan = d.w / 2 + BRIDGE_GAP / 2

  for (const sign of [-1, 1]) {
    const rim = buildRim(cal.shape, d, frameMat)
    rim.position.x = sign * halfSpan
    group.add(rim)

    const lens = buildLens(cal.shape, d, lensMat)
    lens.position.x = sign * halfSpan
    group.add(lens)

    // Tenon (endpiece) : extension latérale entre le cercle et la branche.
    const endpieceX = sign * (halfSpan + d.w / 2)
    const endpieceGeo = new THREE.BoxGeometry(
      ENDPIECE_LEN,
      RIM_THICKNESS * 1.6,
      FRAME_DEPTH * 0.85
    )
    const endpiece = new THREE.Mesh(endpieceGeo, frameMat)
    endpiece.position.set(
      endpieceX + sign * (ENDPIECE_LEN / 2),
      d.h / 2 - RIM_THICKNESS,
      FRAME_DEPTH / 2
    )
    group.add(endpiece)

    // Branche : part de l'extrémité du tenon vers l'arrière.
    const templeStartX = endpieceX + sign * ENDPIECE_LEN
    const templeGeo = new THREE.BoxGeometry(
      TEMPLE_THICK,
      TEMPLE_THICK,
      TEMPLE_LEN
    )
    const temple = new THREE.Mesh(templeGeo, frameMat)
    temple.position.set(
      templeStartX,
      d.h / 2 - RIM_THICKNESS,
      -TEMPLE_LEN / 2 + FRAME_DEPTH / 2
    )
    group.add(temple)

    // Embout descendant (crochet d'oreille).
    const tipGeo = new THREE.BoxGeometry(TEMPLE_THICK, 0.2, TEMPLE_THICK)
    const tip = new THREE.Mesh(tipGeo, frameMat)
    tip.position.set(
      templeStartX,
      d.h / 2 - RIM_THICKNESS - 0.1,
      -TEMPLE_LEN + FRAME_DEPTH / 2
    )
    group.add(tip)
  }

  // Pont (bridge).
  const bridgeGeo = new THREE.BoxGeometry(
    BRIDGE_GAP + RIM_THICKNESS,
    RIM_THICKNESS,
    FRAME_DEPTH * 0.7
  )
  const bridge = new THREE.Mesh(bridgeGeo, frameMat)
  bridge.position.set(0, d.h / 2 - RIM_THICKNESS * 1.5, FRAME_DEPTH / 2)
  group.add(bridge)

  return group
}

/* -------------------------------------------------------------------------- */
/*  Matériaux PBR                                                             */
/* -------------------------------------------------------------------------- */

export function createFrameMaterial(hex: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: 0.15,
    roughness: 0.15,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5,
    reflectivity: 0.65,
  })
}

export function createLensMaterial(
  hex: string,
  opacity: number,
  isSun: boolean
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: isSun ? Math.max(opacity, 0.85) : Math.max(opacity, 0.22),
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.9,
    ior: 1.52,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  mat.userData.baseOpacity = mat.opacity
  mat.userData.isLens = true
  return mat
}

/**
 * Convertit les matériaux d'un GLB en PBR cohérent avec la scène (IBL)
 * et force les pièces non-verre en opaque (depthWrite) pour l'occlusion.
 */
export function upgradeLoadedMaterials(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh || !mesh.material) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const name = `${mesh.name} ${mats.map((m) => m.name).join(' ')}`.toLowerCase()

    const upgraded = mats.map((src) => {
      const anyMat = src as THREE.MeshStandardMaterial
      const looksLikeLens =
        /lens|glass|verre|crystal/i.test(name) ||
        (anyMat.transparent && (anyMat.opacity ?? 1) < 0.92)

      if (looksLikeLens) {
        const phys = new THREE.MeshPhysicalMaterial({
          color: anyMat.color?.clone() ?? new THREE.Color('#222'),
          metalness: 0.1,
          roughness: 0.05,
          transparent: true,
          opacity: Math.min(anyMat.opacity ?? 0.7, 0.85),
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          reflectivity: 0.9,
          ior: 1.52,
          envMapIntensity: 2.0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
        phys.userData.baseOpacity = phys.opacity
        phys.userData.isLens = true
        src.dispose()
        return phys
      }

      const frame = new THREE.MeshPhysicalMaterial({
        color: anyMat.color?.clone() ?? new THREE.Color('#1a1a1a'),
        metalness: anyMat.metalness ?? 0.35,
        roughness: anyMat.roughness ?? 0.3,
        clearcoat: 0.7,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.35,
        transparent: false,
        depthWrite: true,
        depthTest: true,
      })
      src.dispose()
      return frame
    })

    mesh.material = upgraded.length === 1 ? upgraded[0] : upgraded
  })
}

/* -------------------------------------------------------------------------- */
/*  Occluder de tête (profondeur seule)                                       */
/* -------------------------------------------------------------------------- */

const OCCLUDER_LAYER = 1

function depthOnlyMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.FrontSide,
  })
}

function tagOccluder(mesh: THREE.Mesh) {
  mesh.layers.set(OCCLUDER_LAYER)
  mesh.renderOrder = -10
  mesh.frustumCulled = false
  mesh.userData.isOccluder = true
}

/**
 * Volume de tête invisible (crâne + joues/oreilles) ancré sur le visage.
 *
 * Écrit uniquement le depth buffer : les branches qui passent derrière
 * les oreilles / le crâne échouent le depth-test et disparaissent,
 * laissant voir la vidéo (vraie occlusion AR).
 *
 * Le pôle avant reste derrière le plan des verres (z ≈ +0.07) pour ne
 * pas manger la face de la monture.
 */
export function createHeadOccluder(): THREE.Group {
  const group = new THREE.Group()
  group.userData.isOccluder = true
  group.layers.set(OCCLUDER_LAYER)

  const mat = depthOnlyMaterial()

  // Crâne : large en X pour que les branches (x ≈ ±0.9) restent DANS le
  // volume en profondeur — un ellipsoïde trop étroit ne clippe jamais.
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat)
  cranium.scale.set(1.85, 2.15, 1.28)
  cranium.position.set(0, -0.18, -1.22)
  tagOccluder(cranium)
  group.add(cranium)

  // Bulbes d'oreilles : interception des branches au niveau des pavillons.
  for (const sign of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat)
    ear.scale.set(0.42, 0.62, 0.5)
    ear.position.set(sign * 1.38, 0.02, -0.58)
    tagOccluder(ear)
    group.add(ear)
  }

  return group
}

export const HEAD_OCCLUDER_LAYER = OCCLUDER_LAYER

/* -------------------------------------------------------------------------- */
/*  Ombre portée douce sous la monture                                        */
/* -------------------------------------------------------------------------- */

let shadowTexture: THREE.Texture | null = null

function getShadowTexture(): THREE.Texture {
  if (shadowTexture) return shadowTexture
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(0,0,0,0.42)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.2)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  shadowTexture = new THREE.CanvasTexture(c)
  return shadowTexture
}

/**
 * Plan sombre translucide placé sous la monture : assombrit la vidéo pour
 * simuler une ombre portée anatomique (sur le nez / les pommettes).
 */
export function createFrameShadow(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(2.6, 1.25)
  const mat = new THREE.MeshBasicMaterial({
    map: getShadowTexture(),
    transparent: true,
    depthWrite: false,
    depthTest: false,
    opacity: 0.55,
  })
  mat.userData.baseOpacity = 0.55
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(0, -0.34, -0.16)
  mesh.renderOrder = -0.5
  return mesh
}

/* -------------------------------------------------------------------------- */
/*  Utilitaires                                                               */
/* -------------------------------------------------------------------------- */

/** Ajuste l'opacité globale (fondu) en préservant l'opacité de base. */
export function setGlassesOpacity(root: THREE.Object3D, opacity: number) {
  root.traverse((obj) => {
    if (obj.userData?.isOccluder) return
    const mesh = obj as THREE.Mesh
    if (!mesh.material) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      const m = mat as THREE.Material & {
        opacity: number
        transparent: boolean
        userData: { baseOpacity?: number; origTransparent?: boolean }
      }
      if (m.userData.baseOpacity === undefined) {
        m.userData.baseOpacity = m.opacity
        m.userData.origTransparent = m.transparent
      }
      const base = m.userData.baseOpacity ?? 1
      m.opacity = base * opacity
      m.transparent = opacity < 0.999 ? true : m.userData.origTransparent ?? m.transparent
      m.needsUpdate = true
    }
  })
}

/** Libère la mémoire GPU d'un modèle. */
export function disposeGlasses(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      for (const m of mats) m.dispose()
    }
  })
}

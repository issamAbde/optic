import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Shape,
  ShapeGeometry,
} from 'three'

import type { GlassesShape, ResolvedCalibration } from '../types'
import {
  createFrameMaterial,
  createLensMaterial,
  type LookContext,
} from './materials'

/*
 * Procedural placeholder used when no GLB is available (or a load fails).
 *
 * Built centred on the origin, width ≈ 2 units before the loader normalises
 * it to width 1. +X right, +Y up, +Z toward the camera; temples go −Z.
 */

const RIM = 0.075
const DEPTH = 0.12
const BRIDGE = 0.22
const TEMPLE_LEN = 1.55
const TEMPLE_THICK = 0.05

function lensSize(shape: GlassesShape): { w: number; h: number } {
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
    default:
      return { w: 1.0, h: 0.68 }
  }
}

function roundedRect(w: number, h: number, r: number): Shape {
  const s = new Shape()
  const x = -w / 2
  const y = -h / 2
  const radius = Math.min(r, w / 2, h / 2)
  s.moveTo(x + radius, y)
  s.lineTo(x + w - radius, y)
  s.quadraticCurveTo(x + w, y, x + w, y + radius)
  s.lineTo(x + w, y + h - radius)
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  s.lineTo(x + radius, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - radius)
  s.lineTo(x, y + radius)
  s.quadraticCurveTo(x, y, x + radius, y)
  return s
}

function ellipse(w: number, h: number): Shape {
  const s = new Shape()
  s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0)
  return s
}

function catEye(w: number, h: number): Shape {
  const s = new Shape()
  const x = -w / 2
  const y = -h / 2
  const r = Math.min(w, h) * 0.22
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w + w * 0.06, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function outerShape(shape: GlassesShape, w: number, h: number): Shape {
  switch (shape) {
    case 'round':
    case 'aviator':
      return ellipse(w, h)
    case 'cat-eye':
      return catEye(w, h)
    default:
      return roundedRect(w, h, Math.min(w, h) * 0.24)
  }
}

const DEFAULT_LOOK: LookContext = { envMap: null, quality: 'medium' }

/** Build a lightweight stand-in pair of glasses from a product calibration. */
export function buildPlaceholderGlasses(
  cal: ResolvedCalibration,
  look: LookContext = DEFAULT_LOOK,
): Group {
  const group = new Group()
  group.name = 'PlaceholderGlasses'
  const { w, h } = lensSize(cal.shape)
  const frameMat = createFrameMaterial(cal.frameColor, cal.frameFinish, look)
  frameMat.userData.instanceMaterial = true
  const lensMat = createLensMaterial(cal.lensColor, cal.lensOpacity, look)
  const halfSpan = w / 2 + BRIDGE / 2

  for (const sign of [-1, 1] as const) {
    const outer = outerShape(cal.shape, w, h)
    const inner = outerShape(cal.shape, w - RIM * 2, h - RIM * 2)
    outer.holes.push(inner)

    const rimGeo = new ExtrudeGeometry(outer, {
      depth: DEPTH,
      bevelEnabled: false,
      curveSegments: 16,
    })
    rimGeo.center()
    const rim = new Mesh(rimGeo, frameMat)
    rim.position.x = sign * halfSpan
    rim.renderOrder = 1
    group.add(rim)

    const lensGeo = new ShapeGeometry(
      outerShape(cal.shape, w - RIM * 1.2, h - RIM * 1.2),
      16,
    )
    const lens = new Mesh(lensGeo, lensMat)
    lens.position.set(sign * halfSpan, 0, DEPTH / 2)
    lens.renderOrder = 2
    group.add(lens)

    const temple = new Mesh(
      new BoxGeometry(TEMPLE_THICK, TEMPLE_THICK, TEMPLE_LEN),
      frameMat,
    )
    temple.position.set(
      sign * (halfSpan + w / 2 + TEMPLE_THICK),
      h / 2 - RIM,
      -TEMPLE_LEN / 2 + DEPTH / 2,
    )
    group.add(temple)
  }

  const bridgeMesh = new Mesh(
    new BoxGeometry(BRIDGE + RIM, RIM, DEPTH * 0.7),
    frameMat,
  )
  bridgeMesh.position.set(0, h / 2 - RIM * 1.4, DEPTH / 2)
  group.add(bridgeMesh)

  return group
}

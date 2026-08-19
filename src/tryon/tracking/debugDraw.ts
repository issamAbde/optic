import { DEV_DEBUG_PARAM } from '../config'
import { FaceLandmarker } from '@mediapipe/tasks-vision'

import { LANDMARK } from './geometry'
import type { HeadPose } from './headPose'
import type { FaceTrackingFrame } from './types'

/**
 * Maps a normalised video-frame point through `object-cover` into canvas
 * backing-store pixels. The <video> is CSS object-cover, so a naive
 * `x * canvas.width` would drift as soon as the aspect ratios differ.
 */
export function mapCoverPoint(
  x: number,
  y: number,
  videoW: number,
  videoH: number,
  canvasW: number,
  canvasH: number,
): { x: number; y: number } {
  const videoAspect = videoW / videoH
  const canvasAspect = canvasW / canvasH
  let drawW: number
  let drawH: number
  let ox: number
  let oy: number
  if (videoAspect > canvasAspect) {
    drawH = canvasH
    drawW = canvasH * videoAspect
    ox = (canvasW - drawW) / 2
    oy = 0
  } else {
    drawW = canvasW
    drawH = canvasW / videoAspect
    ox = 0
    oy = (canvasH - drawH) / 2
  }
  return { x: ox + x * drawW, y: oy + y * drawH }
}

function drawConnections(
  ctx: CanvasRenderingContext2D,
  frame: FaceTrackingFrame,
  connections: { start: number; end: number }[],
  map: (x: number, y: number) => { x: number; y: number },
) {
  ctx.beginPath()
  for (const { start, end } of connections) {
    const a = frame.landmarks[start]
    const b = frame.landmarks[end]
    if (!a || !b) continue
    const pa = map(a.x, a.y)
    const pb = map(b.x, b.y)
    ctx.moveTo(pa.x, pa.y)
    ctx.lineTo(pb.x, pb.y)
  }
  ctx.stroke()
}

function cameraToImage(
  c: { x: number; y: number },
  imageAspect: number,
): { x: number; y: number } {
  return { x: c.x + 0.5, y: 0.5 - c.y * imageAspect }
}

function drawPoseGizmo(
  ctx: CanvasRenderingContext2D,
  pose: HeadPose,
  map: (x: number, y: number) => { x: number; y: number },
  imageAspect: number,
) {
  const originImg = cameraToImage(pose.translation, imageAspect)
  const origin = map(originImg.x, originImg.y)
  const axisLength = pose.scale * 1.8
  const axes: { color: string; offset: number }[] = [
    { color: '#f87171', offset: 0 },
    { color: '#4ade80', offset: 3 },
    { color: '#60a5fa', offset: 6 },
  ]

  ctx.lineCap = 'round'
  ctx.lineWidth = 3
  for (const { color, offset } of axes) {
    const dirX = pose.rotationMatrix[offset] ?? 0
    const dirY = pose.rotationMatrix[offset + 1] ?? 0
    const endImg = cameraToImage(
      {
        x: pose.translation.x + dirX * axisLength,
        y: pose.translation.y + dirY * axisLength,
      },
      imageAspect,
    )
    const end = map(endImg.x, endImg.y)
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  }

  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(origin.x, origin.y, 4, 0, Math.PI * 2)
  ctx.fill()
}

/**
 * Landmark mesh + HUD. Off unless DEV + `?tryonDebug=1`.
 */
export function isTrackingDebugEnabled(): boolean {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false
  const value = new URLSearchParams(window.location.search).get(DEV_DEBUG_PARAM)
  return value !== null && value !== '0' && value !== 'false'
}

/**
 * Landmark mesh + HUD. Landmark dots use video space (then CSS-mirrored with
 * the face). HUD text is counter-mirrored so it stays readable.
 */
export function drawTrackingDebug(
  ctx: CanvasRenderingContext2D,
  frame: FaceTrackingFrame,
  videoW: number,
  videoH: number,
  mirrored: boolean,
) {
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)

  const map = (x: number, y: number) =>
    mapCoverPoint(x, y, videoW, videoH, width, height)

  if (frame.landmarks.length > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)'
    ctx.lineWidth = 1.25
    drawConnections(ctx, frame, FaceLandmarker.FACE_LANDMARKS_CONTOURS, map)

    ctx.fillStyle = 'rgba(125, 211, 252, 0.55)'
    for (let i = 0; i < frame.landmarks.length; i += 2) {
      const p = frame.landmarks[i]
      const { x, y } = map(p.x, p.y)
      ctx.beginPath()
      ctx.arc(x, y, 1.15, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#facc15'
    for (const index of [LANDMARK.leftIris, LANDMARK.rightIris, LANDMARK.noseBridge]) {
      const p = frame.landmarks[index]
      if (!p) continue
      const { x, y } = map(p.x, p.y)
      ctx.beginPath()
      ctx.arc(x, y, 3.2, 0, Math.PI * 2)
      ctx.fill()
    }

    if (frame.pose) {
      drawPoseGizmo(ctx, frame.pose, map, videoW / videoH)
    }
  }

  drawHud(ctx, frame, mirrored)
}

function fmt(value: number, digits = 1): string {
  const n = Object.is(value, -0) ? 0 : value
  const signed = n >= 0 ? `+${n.toFixed(digits)}` : n.toFixed(digits)
  return signed
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  frame: FaceTrackingFrame,
  mirrored: boolean,
) {
  const { width } = ctx.canvas
  ctx.save()
  if (mirrored) {
    ctx.setTransform(-1, 0, 0, 1, width, 0)
  }

  const detected = frame.faceCount > 0
  const pose = frame.pose
  const lines = [
    `Face: ${detected ? 'DETECTED' : 'NOT DETECTED'}  (${frame.faceCount})`,
    `State: ${frame.state}`,
    `Landmarks: ${frame.landmarks.length}`,
    `FPS: ${frame.fps.toFixed(0)}   infer ${frame.inferenceMs.toFixed(1)} ms`,
    pose
      ? `Pitch  ${fmt(pose.pitch)}°`
      : 'Pitch  —',
    pose ? `Yaw    ${fmt(pose.yaw)}°` : 'Yaw    —',
    pose ? `Roll   ${fmt(pose.roll)}°` : 'Roll   —',
    pose ? `Scale  ${pose.scale.toFixed(3)}` : 'Scale  —',
  ]

  const pad = 12
  const lineH = 16
  const boxW = 280
  const boxH = pad * 2 + lines.length * lineH
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.fillRect(pad, pad, boxW, boxH)

  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textBaseline = 'top'
  for (let i = 0; i < lines.length; i++) {
    if (i === 0) ctx.fillStyle = detected ? '#86efac' : '#fca5a5'
    else if (i >= 4) ctx.fillStyle = '#fde68a'
    else ctx.fillStyle = '#e5e7eb'
    ctx.fillText(lines[i], pad + 10, pad + 8 + i * lineH)
  }

  ctx.restore()
}

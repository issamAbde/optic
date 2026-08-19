import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision'

import type { FaceMeasurements } from '../types'

export interface DebugExtra {
  scale?: number
  opacity?: number
  glassesReady?: boolean
  faceCount?: number
}

/**
 * Dessine les landmarks + un HUD de debug sur un canvas overlay.
 *
 * IMPORTANT : la vidéo est affichée en miroir (scale-x: -1). Le canvas de
 * debug n'est PAS miroir en CSS, donc on inverse X ici (1 - x) pour que les
 * points collent au visage affiché.
 */
export function drawDebugFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  result: FaceLandmarkerResult | null,
  m: FaceMeasurements | null,
  extra: DebugExtra = {}
) {
  ctx.clearRect(0, 0, width, height)

  const mx = (x: number) => (1 - x) * width
  const my = (y: number) => y * height

  if (result?.faceLandmarks?.[0]) {
    const lm = result.faceLandmarks[0]

    // Nuage de landmarks.
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)'
    for (let i = 0; i < lm.length; i += 2) {
      const p = lm[i]
      ctx.beginPath()
      ctx.arc(mx(p.x), my(p.y), 1.1, 0, Math.PI * 2)
      ctx.fill()
    }

    // Yeux mis en évidence.
    if (m) {
      ctx.fillStyle = '#f43f5e'
      for (const eye of [
        { x: m.leftEyeX, y: m.leftEyeY },
        { x: m.rightEyeX, y: m.rightEyeY },
      ]) {
        ctx.beginPath()
        ctx.arc(mx(eye.x), my(eye.y), 4, 0, Math.PI * 2)
        ctx.fill()
      }

      // Pont nasal.
      ctx.fillStyle = '#22d3ee'
      ctx.beginPath()
      ctx.arc(mx(m.bridgeX), my(m.bridgeY), 4.5, 0, Math.PI * 2)
      ctx.fill()

      // Ligne inter-oculaire.
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(mx(m.leftEyeX), my(m.leftEyeY))
      ctx.lineTo(mx(m.rightEyeX), my(m.rightEyeY))
      ctx.stroke()
    }
  }

  /* --- HUD --- */
  const pad = 12
  const lines: string[] = []
  const faceCount = extra.faceCount ?? (result?.faceLandmarks?.length ?? 0)

  lines.push(`Face: ${faceCount > 0 ? 'DETECTED' : '—'}  (count ${faceCount})`)

  if (m) {
    lines.push(
      `Eyes  L ${(m.leftEyeX).toFixed(2)}/${(m.leftEyeY).toFixed(2)}  R ${(
        m.rightEyeX
      ).toFixed(2)}/${(m.rightEyeY).toFixed(2)}`
    )
    lines.push(`PD: ${m.eyeDistance.toFixed(3)}  bridge ${m.bridgeX.toFixed(2)}/${m.bridgeY.toFixed(2)}`)
    lines.push(
      `Yaw ${m.yaw.toFixed(1)}°  Pitch ${m.pitch.toFixed(1)}°  Roll ${m.roll.toFixed(
        1
      )}°`
    )
    lines.push(
      `Pose: ${m.poseFromMatrix ? 'matrix3D' : 'landmarks'}   Conf ${(
        m.confidence * 100
      ).toFixed(0)}%`
    )
  }

  lines.push(
    `Glasses: ${extra.glassesReady ? 'ready' : '…'}  scale ${(
      extra.scale ?? 0
    ).toFixed(2)}  op ${(extra.opacity ?? 0).toFixed(2)}`
  )

  ctx.font =
    '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  const lineH = 17
  const boxW = 320
  const boxH = pad * 2 + lines.length * lineH

  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)'
  ctx.fillRect(pad, pad, boxW, boxH)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'
  ctx.lineWidth = 1
  ctx.strokeRect(pad, pad, boxW, boxH)

  ctx.fillStyle = '#e2e8f0'
  ctx.textBaseline = 'top'
  lines.forEach((l, i) => {
    ctx.fillText(l, pad + 12, pad + 10 + i * lineH)
  })
}

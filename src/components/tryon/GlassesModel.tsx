import type { RefObject } from 'react'

interface GlassesModelProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
}

/**
 * Transparent WebGL canvas stacked on the camera feed.
 *
 * The try-on engine owns the Three.js renderer and writes each frame
 * imperatively — this component only mounts the canvas. That keeps React
 * out of the camera/tracking loop (React Three Fiber would re-render at
 * frame rate).
 *
 * Position, rotation and scale live on the `GlassesModel` scene object,
 * not as React props, for the same reason.
 */
export function GlassesModel({ canvasRef }: GlassesModelProps) {
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}

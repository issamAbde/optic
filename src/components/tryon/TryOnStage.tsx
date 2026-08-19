import type { ReactNode, RefObject } from 'react'

import { GlassesModel } from './GlassesModel'

interface TryOnStageProps {
  videoRef: RefObject<HTMLVideoElement | null>
  overlayRef: RefObject<HTMLCanvasElement | null>
  sceneRef: RefObject<HTMLCanvasElement | null>
  /** Reveals the camera feed. Hidden whenever the session is not live. */
  live: boolean
  /** Flip the feed horizontally. True for the front camera, false for the rear. */
  mirrored: boolean
  /** Overlays rendered above the feed: status banners, controls, captions. */
  children?: ReactNode
}

/**
 * The media surface: camera video, a transparent WebGL canvas for glasses,
 * and a 2D overlay for tracking debug / HUD.
 *
 * All three nodes stay mounted for the lifetime of the component: the engine
 * attaches to them directly, and swapping a DOM node mid-session would drop
 * the stream. The component fills its parent, so callers decide the height.
 *
 * Mirroring is applied once, to a wrapper holding video + both canvases.
 * A front camera has to be flipped to read as a mirror, but the frames handed
 * to the face detector are the unflipped ones, so landmarks and HeadPose come
 * back in the video's own coordinate space. Because the canvases share that
 * transform, those coordinates can be drawn as-is.
 */
export function TryOnStage({
  videoRef,
  overlayRef,
  sceneRef,
  live,
  mirrored,
  children,
}: TryOnStageProps) {
  return (
    <div
      className="relative h-full w-full overflow-hidden bg-neutral-950"
      role="region"
      aria-label="Essayage virtuel"
    >
      {/*
        An explicit transform rather than Tailwind's `-scale-x-100`: that utility
        compiles to `scale: var(--tw-scale-x) var(--tw-scale-y)`, and the unset
        y variable makes the whole declaration invalid, so it silently computes
        to `none`.
      */}
      <div
        className="absolute inset-0"
        style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
      >
        <video
          ref={videoRef}
          // iOS only plays a stream inline when it is both muted and
          // playsInline; without these it opens the fullscreen player instead.
          autoPlay
          muted
          playsInline
          tabIndex={-1}
          aria-hidden="true"
          disablePictureInPicture
          className={[
            'h-full w-full object-cover transition-opacity duration-300',
            live ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
        <GlassesModel canvasRef={sceneRef} />
        <canvas
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>
      {children}
    </div>
  )
}

import { MAX_OVERLAY_DPR } from '../config'
import type {
  CameraFacing,
  TryOnEngine,
  TryOnEngineFactory,
  TryOnEngineMounts,
  TryOnEngineOptions,
  ResolvedCalibration,
} from '../types'
import { TryOnCancelledError } from './errors'
import {
  acquireCameraStream,
  attachStreamToVideo,
  detachStreamFromVideo,
  stopStream,
} from './mediaStream'

export interface CameraEngineOptions {
  /**
   * Invoked once per presented video frame. This is the seam the face tracker
   * attaches to — with no callback, no loop runs and the engine costs nothing
   * beyond the decoded stream.
   *
   * The `video` argument is the live element (unmirrored). Landmarks computed
   * from it are in the video's own coordinate space; the stage mirrors video
   * and overlay together so those coordinates draw in the right place.
   */
  onFrame?: (video: HTMLVideoElement, timestampMs: number) => void
  /**
   * Size the 2D overlay to CSS × DPR. Off by default: landmark debug is the
   * only consumer, and a full-resolution backing store is wasted GPU memory
   * when that HUD is hidden.
   */
  overlayFullResolution?: boolean
}

/**
 * `requestVideoFrameCallback` is not in every TypeScript DOM lib yet, and is
 * missing from Firefox entirely, so it is treated as optional.
 */
type FrameCallbackVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: (now: number) => void) => number
  cancelVideoFrameCallback?: (handle: number) => void
}

/**
 * The camera half of the try-on pipeline: acquires a stream, drives the video
 * element, keeps the overlay canvas sized, and tears all of it down again.
 *
 * Rendering and tracking are deliberately absent. This satisfies the whole
 * `TryOnEngine` contract so the session hook needs no special case, and the
 * tracking layer is added by passing `onFrame` rather than by rewriting this.
 *
 * The `MediaStream` lives here, in closure state, and never in React state:
 * it is mutable, non-serialisable, and changes far more often than the UI needs
 * to re-render.
 */
export function createCameraEngine(
  options: CameraEngineOptions = {},
): TryOnEngine {
  const { onFrame, overlayFullResolution = false } = options

  let stream: MediaStream | null = null
  let mounts: TryOnEngineMounts | null = null
  let facing: CameraFacing = 'user'
  let engineOptions: TryOnEngineOptions | null = null
  let resizeObserver: ResizeObserver | null = null
  let videoFrameHandle: number | null = null
  let animationHandle: number | null = null
  let disposed = false
  let pageHideBound = false
  let visibilityBound = false

  /**
   * Bumped by every start and stop. An `await` that resumes on a stale
   * generation belongs to a superseded attempt and must release whatever it
   * acquired instead of publishing it — otherwise stopping while the permission
   * prompt is open leaves the camera running.
   */
  let generation = 0

  const boundTracks = new Set<MediaStreamTrack>()

  /**
   * Fires when access is revoked mid-session, or the device is unplugged or
   * claimed by another application. The stream cannot be revived, so release it
   * and report the failure.
   */
  const handleTrackEnded = () => {
    releaseStream()
    engineOptions?.onStatusChange('camera_error')
    engineOptions?.onFatalError?.(
      new DOMException('The camera track ended unexpectedly.', 'NotReadableError'),
    )
  }

  /**
   * Navigation and iOS back-forward cache freeze the page without unmounting
   * React. Tracks have to be stopped here or the camera light stays on.
   */
  const handlePageHide = () => {
    generation += 1
    releaseStream()
  }

  /**
   * Background tabs keep the MediaStream (re-prompting getUserMedia is slow
   * and can fail the user-gesture rule) but drop the decode/inference loop
   * and mute the track so the GPU and CPU go idle.
   */
  const handleVisibilityChange = () => {
    if (!stream || !mounts) return
    if (document.hidden) {
      stopFrameLoop()
      setTracksEnabled(false)
      return
    }
    setTracksEnabled(true)
    void mounts.video.play().catch(() => undefined)
    startFrameLoop()
  }

  function setTracksEnabled(enabled: boolean) {
    if (!stream) return
    for (const track of stream.getVideoTracks()) {
      track.enabled = enabled
    }
  }

  function bindPageHide() {
    if (pageHideBound || typeof window === 'undefined') return
    window.addEventListener('pagehide', handlePageHide)
    pageHideBound = true
  }

  function unbindPageHide() {
    if (!pageHideBound || typeof window === 'undefined') return
    window.removeEventListener('pagehide', handlePageHide)
    pageHideBound = false
  }

  function bindVisibility() {
    if (visibilityBound || typeof document === 'undefined') return
    document.addEventListener('visibilitychange', handleVisibilityChange)
    visibilityBound = true
  }

  function unbindVisibility() {
    if (!visibilityBound || typeof document === 'undefined') return
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    visibilityBound = false
  }

  function watchTracks(target: MediaStream) {
    for (const track of target.getVideoTracks()) {
      track.addEventListener('ended', handleTrackEnded)
      boundTracks.add(track)
    }
  }

  function unwatchTracks() {
    for (const track of boundTracks) {
      track.removeEventListener('ended', handleTrackEnded)
    }
    boundTracks.clear()
  }

  /**
   * Matches the canvas backing store to its displayed size. Kept separate from
   * the video's intrinsic resolution on purpose: the canvas is measured in CSS
   * pixels for crisp output, while tracking reads `videoWidth`/`videoHeight`.
   */
  function syncOverlaySize() {
    const overlay = mounts?.overlay
    if (!overlay) return

    if (!overlayFullResolution) {
      if (overlay.width !== 1 || overlay.height !== 1) {
        overlay.width = 1
        overlay.height = 1
      }
      return
    }

    const { clientWidth, clientHeight } = overlay
    if (!clientWidth || !clientHeight) return

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_OVERLAY_DPR)
    const width = Math.round(clientWidth * dpr)
    const height = Math.round(clientHeight * dpr)

    // Assigning width/height clears the canvas, so only do it on real changes.
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width
      overlay.height = height
    }
  }

  function observeOverlay() {
    if (!mounts || resizeObserver || typeof ResizeObserver === 'undefined') return

    resizeObserver = new ResizeObserver(syncOverlaySize)
    resizeObserver.observe(mounts.overlay)
  }

  function unobserveOverlay() {
    resizeObserver?.disconnect()
    resizeObserver = null
  }

  function startFrameLoop() {
    if (!onFrame || !mounts || document.hidden) return
    stopFrameLoop()

    const video = mounts.video as FrameCallbackVideo

    // Preferred: fires once per decoded frame, so the tracker never sees the
    // same frame twice and never misses one.
    if (typeof video.requestVideoFrameCallback === 'function') {
      const step = (now: number) => {
        if (!stream || document.hidden) return
        onFrame(video, now)
        videoFrameHandle = video.requestVideoFrameCallback?.(step) ?? null
      }
      videoFrameHandle = video.requestVideoFrameCallback(step)
      return
    }

    // Firefox has no frame callback; the display refresh bounds useful work
    // anyway, so animation frames are an acceptable substitute.
    const step = (now: number) => {
      if (!stream || document.hidden) return
      onFrame(video, now)
      animationHandle = window.requestAnimationFrame(step)
    }
    animationHandle = window.requestAnimationFrame(step)
  }

  function stopFrameLoop() {
    const video = mounts?.video as FrameCallbackVideo | undefined

    if (videoFrameHandle !== null) {
      video?.cancelVideoFrameCallback?.(videoFrameHandle)
      videoFrameHandle = null
    }
    if (animationHandle !== null) {
      window.cancelAnimationFrame(animationHandle)
      animationHandle = null
    }
  }

  /**
   * The single teardown path for the stream, so no exit — error, stop, unmount
   * or a dead track — can skip a step and leave the camera light on.
   */
  function releaseStream() {
    stopFrameLoop()
    unwatchTracks()

    if (stream) {
      stopStream(stream)
      stream = null
    }
    if (mounts) {
      detachStreamFromVideo(mounts.video)
    }
  }

  function assertLive(run: number): void {
    if (disposed || run !== generation) {
      throw new TryOnCancelledError()
    }
  }

  async function start(
    nextMounts: TryOnEngineMounts,
    nextOptions: TryOnEngineOptions,
  ): Promise<void> {
    if (disposed) {
      throw new Error('This try-on engine has been disposed.')
    }

    const run = ++generation

    // Starting over a live session is legal; drop the old stream first so two
    // cameras are never open at once.
    releaseStream()

    mounts = nextMounts
    facing = nextOptions.facing
    engineOptions = nextOptions

    nextOptions.onStatusChange('camera_prompt')

    // Rejections propagate untouched: the session hook maps DOMException names
    // onto user-facing error codes, and flattening them here would lose that.
    const acquired = await acquireCameraStream(facing)

    if (disposed || run !== generation) {
      stopStream(acquired)
      throw new TryOnCancelledError()
    }

    stream = acquired
    watchTracks(acquired)
    bindPageHide()
    bindVisibility()

    try {
      await attachStreamToVideo(nextMounts.video, acquired)
    } catch (cause) {
      releaseStream()
      throw cause
    }

    assertLive(run)

    observeOverlay()
    syncOverlaySize()
    startFrameLoop()
    nextOptions.onStatusChange('tracking')
  }

  function stop(): void {
    generation += 1
    releaseStream()
    unobserveOverlay()
  }

  async function setFacing(next: CameraFacing): Promise<void> {
    if (facing === next) return

    facing = next

    // Not streaming yet — remember the choice for the next start().
    if (!stream || !mounts || !engineOptions) return

    await start(mounts, { ...engineOptions, facing: next })
  }

  /** Grabs the current frame at the camera's native resolution. */
  function capture(): string | null {
    const video = mounts?.video
    if (!video?.videoWidth || !video.videoHeight) return null

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const context = canvas.getContext('2d')
    if (!context) return null

    // The preview mirrors the front camera, so the capture has to as well or
    // the saved photo will not match what the user was looking at.
    if (facing === 'user') {
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    return canvas.toDataURL('image/jpeg', 0.92)
  }

  /** No-op until the rendering layer exists; the camera has no calibration. */
  function setCalibration(_calibration: ResolvedCalibration): void {}

  function getStream(): MediaStream | null {
    return stream
  }

  function dispose(): void {
    disposed = true
    stop()
    unbindPageHide()
    unbindVisibility()
    mounts = null
    engineOptions = null
  }

  return { start, stop, setCalibration, setFacing, capture, getStream, dispose }
}

/**
 * Factory reference stable across renders, for `useTryOnSession`.
 * Kept synchronous so `getUserMedia` still runs inside the user-gesture
 * call stack — Safari otherwise silently denies the prompt.
 */
export const cameraEngineFactory: TryOnEngineFactory = () =>
  createCameraEngine()

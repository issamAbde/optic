import { VIDEO_READY_TIMEOUT_MS } from '../config'
import { cameraConstraintsForQuality, detectRenderQuality } from '../render/quality'
import type { CameraFacing } from '../types'

export type CameraPermissionState = 'granted' | 'denied' | 'prompt' | 'unknown'

/**
 * Reads the camera permission without prompting, so a session that is already
 * blocked can say so instead of making the user click and fail.
 *
 * The Permissions API does not accept the `camera` name in every browser
 * (notably Safari, which throws), so any failure degrades to `unknown` and the
 * caller falls back to asking.
 */
export async function queryCameraPermission(): Promise<CameraPermissionState> {
  try {
    if (!navigator.permissions?.query) return 'unknown'

    const status = await navigator.permissions.query({
      name: 'camera' as PermissionName,
    })
    return status.state
  } catch {
    return 'unknown'
  }
}

/**
 * Opens a video-only stream on the requested camera.
 *
 * `facingMode` is an `ideal` rather than an `exact` constraint: desktops
 * usually report no facing mode at all, and an exact match would reject with
 * OverconstrainedError instead of returning the only camera available.
 *
 * Audio is never requested — it would widen the permission prompt for no
 * reason and some browsers show a microphone indicator for the whole tab.
 *
 * If the ideal resolution is rejected, we retry with facing mode only so a
 * camera that cannot do 720p still works.
 */
export async function acquireCameraStream(
  facing: CameraFacing,
): Promise<MediaStream> {
  const quality = detectRenderQuality()
  const sized: MediaTrackConstraints = {
    facingMode: { ideal: facing },
    ...cameraConstraintsForQuality(quality),
  }

  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: sized })
  } catch (cause) {
    if (!(cause instanceof DOMException) || cause.name !== 'OverconstrainedError') {
      throw cause
    }
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing } },
    })
  } catch (cause) {
    if (!(cause instanceof DOMException) || cause.name !== 'OverconstrainedError') {
      throw cause
    }
  }

  // Last resort: any camera. Safari / some Android WebViews reject facingMode.
  return navigator.mediaDevices.getUserMedia({ audio: false, video: true })
}

/**
 * Points a video element at a stream and resolves once frames are actually
 * flowing at a known size.
 *
 * Waiting for `loadedmetadata` matters for the tracking layer: before it fires,
 * `videoWidth` and `videoHeight` are 0, and feeding a zero-sized frame to the
 * detector throws. The timeout keeps a stream that never produces metadata from
 * leaving the UI stuck on "starting" forever.
 */
export function attachStreamToVideo(
  video: HTMLVideoElement,
  stream: MediaStream,
): Promise<void> {
  video.muted = true
  video.playsInline = true
  video.setAttribute('playsinline', 'true')
  video.setAttribute('webkit-playsinline', 'true')
  video.setAttribute('muted', 'true')
  video.srcObject = stream

  return new Promise<void>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      window.clearTimeout(timer)
      video.removeEventListener('loadedmetadata', onMetadata)
      video.removeEventListener('error', onError)
    }

    const succeed = () => {
      if (settled) return
      settled = true
      cleanup()
      // A muted, playsInline element is normally allowed to autoplay, but the
      // promise still rejects if the element was detached in the meantime.
      video.play().then(
        () => resolve(),
        (cause) => reject(cause),
      )
    }

    const fail = (cause: unknown) => {
      if (settled) return
      settled = true
      cleanup()
      reject(cause)
    }

    const onMetadata = () => succeed()
    const onError = () =>
      fail(new Error('The video element failed to load the camera stream.'))

    const timer = window.setTimeout(
      () => fail(new Error('The camera stream produced no frames in time.')),
      VIDEO_READY_TIMEOUT_MS,
    )

    // Re-attaching an element that already has metadata fires no new event.
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA && video.videoWidth > 0) {
      succeed()
      return
    }

    video.addEventListener('loadedmetadata', onMetadata)
    video.addEventListener('error', onError)
  })
}

/**
 * Releases the camera. Stopping every track is what actually turns off the
 * hardware indicator light; dropping the stream reference alone does not, and
 * the camera stays busy until garbage collection eventually runs.
 */
export function stopStream(stream: MediaStream): void {
  for (const track of stream.getTracks()) {
    track.stop()
  }
}

/** Detaches a stream from its element so the decoder and last frame are freed. */
export function detachStreamFromVideo(video: HTMLVideoElement): void {
  video.pause()
  video.srcObject = null
}

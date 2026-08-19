import type { TryOnCapabilities, TryOnUnsupportedReason } from './types'

let webglResult: boolean | null = null

/**
 * Probing WebGL means allocating a real context, and browsers cap how many can
 * exist at once, so the answer is resolved once and reused.
 */
function hasWebGL(): boolean {
  if (webglResult !== null) return webglResult

  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')

    // Release the context immediately rather than waiting for GC.
    gl?.getExtension('WEBGL_lose_context')?.loseContext()

    webglResult = gl !== null
  } catch {
    webglResult = false
  }

  return webglResult
}

function hasMediaDevices(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function'
  )
}

/**
 * Reports whether this browser can run a try-on session at all. These are hard
 * blockers checked before the UI offers to start - unlike a denied camera
 * permission, none of them can be resolved by retrying.
 *
 * `getUserMedia` is only exposed in a secure context, so an http:// origin
 * shows up as a missing API rather than an explicit error. Secure context is
 * reported separately to keep the message actionable.
 *
 * WebGL is required: the glasses overlay is a Three.js canvas, not a 2D
 * fallback. Missing WebGL is a hard blocker, same as a missing camera API.
 */
export function detectCapabilities(): TryOnCapabilities {
  const secureContext =
    typeof window !== 'undefined' && window.isSecureContext === true
  const mediaDevices = hasMediaDevices()
  const webgl = hasWebGL()

  const reasons: TryOnUnsupportedReason[] = []
  if (!secureContext) reasons.push('insecure_context')
  if (!mediaDevices) reasons.push('no_media_devices')
  if (!webgl) reasons.push('no_webgl')

  return {
    supported: secureContext && mediaDevices && webgl,
    secureContext,
    mediaDevices,
    webgl,
    reasons,
  }
}

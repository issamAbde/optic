/**
 * GPU budget for the try-on overlay: lights, MSAA, pixel ratio, studio
 * environment, camera capture size, and Face Landmarker cadence.
 *
 * Phones default to `medium` so a 3× display does not run MSAA at full DPR.
 */

export type RenderQuality = 'high' | 'medium' | 'low'

interface NavigatorHints extends Navigator {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

export function detectRenderQuality(): RenderQuality {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return 'medium'
  }

  const nav = navigator as NavigatorHints
  const mem = nav.deviceMemory
  const cores = nav.hardwareConcurrency ?? 4
  const saveData = nav.connection?.saveData === true
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false
  const dpr = window.devicePixelRatio || 1

  if (saveData || (mem !== undefined && mem <= 2)) return 'low'
  if (coarse && cores <= 4 && dpr >= 3) return 'low'
  if (coarse && mem !== undefined && mem <= 4) return 'low'

  if (!coarse && (mem === undefined || mem >= 4) && cores >= 6) return 'high'
  if (!coarse) return 'high'

  return 'medium'
}

export function overlayDpr(quality: RenderQuality, cap: number): number {
  const raw = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
  const qualityCap = quality === 'low' ? 1.25 : quality === 'medium' ? 1.75 : cap
  return Math.min(raw, qualityCap, cap)
}

export function wantsAntialias(quality: RenderQuality): boolean {
  return quality === 'high'
}

export function sphereDetail(quality: RenderQuality): { width: number; height: number } {
  if (quality === 'low') return { width: 12, height: 8 }
  if (quality === 'medium') return { width: 16, height: 12 }
  return { width: 24, height: 16 }
}

/** Camera capture budget. Tracking accuracy still wins over resolution. */
export function cameraConstraintsForQuality(
  quality: RenderQuality,
): MediaTrackConstraints {
  if (quality === 'low') {
    return {
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 24, max: 30 },
    }
  }
  if (quality === 'medium') {
    return {
      width: { ideal: 960 },
      height: { ideal: 540 },
      frameRate: { ideal: 30, max: 30 },
    }
  }
  return {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 30 },
  }
}

/** Minimum gap between Face Landmarker inferences. */
export function trackingIntervalMs(quality: RenderQuality): number {
  if (quality === 'low') return 66
  if (quality === 'medium') return 40
  return 33
}

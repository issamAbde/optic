import { useCallback, useEffect, useMemo, useState } from 'react'

import { DEFAULT_CALIBRATION, resolveCalibration } from '../calibration'
import { DEV_CALIBRATE_PARAM } from '../config'
import type { Product } from '../../data/products'
import type { ProductFit, ResolvedCalibration, Vec3 } from '../types'
import { withProductFit } from '../fit/productFit'

/**
 * Hidden DEV switch. Production builds always return false — the panel is
 * not shown to customers even if they add `?calibrate=1` on a live URL.
 */
export function isDevCalibrationEnabled(): boolean {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false
  const value = new URLSearchParams(window.location.search).get(
    DEV_CALIBRATE_PARAM,
  )
  return value !== null && value !== '0' && value !== 'false'
}

export interface DevCalibration {
  enabled: boolean
  catalog: ResolvedCalibration
  live: ResolvedCalibration
  setFit: (fit: ProductFit) => void
  setModelRotation: (rotation: Vec3) => void
  reset: () => void
}

/**
 * Live overlay on top of the catalog fit. Product switches reset to that
 * SKU's authored values so tuning one frame cannot leak onto the next.
 */
export function useDevCalibration(
  product: Product | undefined,
  colorName: string | undefined,
): DevCalibration {
  const catalog = useMemo(
    () =>
      product
        ? resolveCalibration(product, { colorName })
        : DEFAULT_CALIBRATION,
    [product, colorName],
  )

  const [enabled] = useState(isDevCalibrationEnabled)
  const [live, setLive] = useState(catalog)

  useEffect(() => {
    setLive(catalog)
  }, [catalog])

  const setFit = useCallback((fit: ProductFit) => {
    setLive((current) => withProductFit(current, fit))
  }, [])

  const setModelRotation = useCallback((rotation: Vec3) => {
    setLive((current) => withProductFit(current, current.fit, rotation))
  }, [])

  const reset = useCallback(() => {
    setLive(catalog)
  }, [catalog])

  return {
    enabled,
    catalog,
    live: enabled ? live : catalog,
    setFit,
    setModelRotation,
    reset,
  }
}

import { useState } from 'react'

import { DEV_PHASE_PARAM } from '../config'
import type { TryOnPhase } from '../types'

const PHASES: TryOnPhase[] = [
  'checking',
  'unsupported',
  'idle',
  'starting',
  'active',
  'error',
]

/**
 * Development affordance: `?tryon=<phase>` pins the shell to one phase so the
 * loading, error and unsupported states can be reviewed without unplugging a
 * webcam or revoking a permission.
 *
 * Read once on mount rather than subscribed to, so it behaves like a fixture
 * rather than live state. Always null in production builds.
 */
export function useDevPhaseOverride(): TryOnPhase | null {
  const [override] = useState<TryOnPhase | null>(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return null

    const value = new URLSearchParams(window.location.search).get(
      DEV_PHASE_PARAM,
    )
    return PHASES.includes(value as TryOnPhase) ? (value as TryOnPhase) : null
  })

  return override
}

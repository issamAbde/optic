/**
 * Camera error mapping.
 *
 * Browsers report `getUserMedia` failures as `DOMException` names. The names
 * are stable across engines; the messages are not, so we never inspect those.
 */
import type { TryOnErrorCode } from '../types'

/** Thrown when a start is superseded by stop, unmount, or a newer start. */
export class TryOnCancelledError extends Error {
  override readonly name = 'TryOnCancelledError'
  constructor() {
    super('Try-on start was cancelled')
  }
}

export function isTryOnCancelledError(cause: unknown): boolean {
  return cause instanceof TryOnCancelledError
}

export class TryOnModelError extends Error {
  override readonly name = 'TryOnModelError'
  constructor(message = 'The face tracking model failed to load.', options?: ErrorOptions) {
    super(message, options)
  }
}

export function toCameraErrorCode(cause: unknown): TryOnErrorCode {
  if (cause instanceof TryOnModelError) return 'model_load_failed'

  if (cause instanceof DOMException) {
    switch (cause.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return 'permission_denied'
      case 'NotFoundError':
      case 'OverconstrainedError':
        return 'camera_unavailable'
      case 'NotReadableError':
      case 'AbortError':
        return 'camera_in_use'
      default:
        return 'unknown'
    }
  }

  if (cause instanceof Error && cause.message.includes('produced no frames')) {
    return 'camera_unavailable'
  }

  return 'unknown'
}

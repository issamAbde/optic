/**
 * Lissage temporel du tracking (One Euro Filter) + gestion de la perte de
 * tracking (grace period + fondu).
 *
 * One Euro Filter : faible latence quand le mouvement est rapide, forte
 * stabilité quand le mouvement est lent. Idéal pour l'AR temps réel.
 * Réf : Casiez et al., "1€ Filter" (CHI 2012).
 */

class LowPass {
  private y: number | null = null
  private s: number | null = null

  filter(value: number, alpha: number): number {
    if (this.y === null) {
      this.y = value
      this.s = value
      return value
    }
    const s = alpha * value + (1 - alpha) * (this.s as number)
    this.y = value
    this.s = s
    return s
  }

  last(): number | null {
    return this.s
  }

  reset() {
    this.y = null
    this.s = null
  }
}

class OneEuroFilter {
  private minCutoff: number
  private beta: number
  private dCutoff: number
  private x = new LowPass()
  private dx = new LowPass()
  private lastValue = 0
  private initialized = false

  constructor(minCutoff = 1.2, beta = 0.02, dCutoff = 1.0) {
    this.minCutoff = minCutoff
    this.beta = beta
    this.dCutoff = dCutoff
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff)
    return 1 / (1 + tau / dt)
  }

  filter(value: number, dt: number): number {
    if (dt <= 0) dt = 1 / 60

    const dValue = this.initialized ? (value - this.lastValue) / dt : 0
    this.initialized = true
    this.lastValue = value

    const edValue = this.dx.filter(dValue, this.alpha(this.dCutoff, dt))
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue)
    return this.x.filter(value, this.alpha(cutoff, dt))
  }

  reset() {
    this.x.reset()
    this.dx.reset()
    this.initialized = false
    this.lastValue = 0
  }
}

export interface SmoothChannels {
  x: number
  y: number
  z: number
  scale: number
  yaw: number
  pitch: number
  roll: number
}

const CHANNELS: (keyof SmoothChannels)[] = [
  'x',
  'y',
  'z',
  'scale',
  'yaw',
  'pitch',
  'roll',
]

/**
 * Lisse un jeu de canaux (position, scale, rotation) avec un One Euro Filter
 * par canal. Les angles utilisent un beta plus élevé (plus réactifs).
 */
export class TrackingSmoother {
  private filters: Record<string, OneEuroFilter> = {}
  private lastTime = 0

  constructor() {
    for (const c of CHANNELS) {
      const isAngle = c === 'yaw' || c === 'pitch' || c === 'roll'
      this.filters[c] = isAngle
        ? new OneEuroFilter(1.5, 0.05, 1.0)
        : new OneEuroFilter(1.2, 0.02, 1.0)
    }
  }

  private lastAngles: { yaw: number; pitch: number; roll: number } | null =
    null

  update(values: SmoothChannels, timeMs: number): SmoothChannels {
    const dt = this.lastTime ? (timeMs - this.lastTime) / 1000 : 1 / 60
    this.lastTime = timeMs

    // Dépliage d'angles : évite le saut 179° → -179° dans le filtre.
    const unwrapped = { ...values }
    if (this.lastAngles) {
      unwrapped.yaw = unwrapDeg(this.lastAngles.yaw, values.yaw)
      unwrapped.pitch = unwrapDeg(this.lastAngles.pitch, values.pitch)
      unwrapped.roll = unwrapDeg(this.lastAngles.roll, values.roll)
    }
    this.lastAngles = {
      yaw: unwrapped.yaw,
      pitch: unwrapped.pitch,
      roll: unwrapped.roll,
    }

    const out = {} as SmoothChannels
    for (const c of CHANNELS) {
      out[c] = this.filters[c].filter(unwrapped[c], dt)
    }
    return out
  }

  reset() {
    this.lastTime = 0
    this.lastAngles = null
    for (const c of CHANNELS) {
      this.filters[c].reset()
    }
  }
}

function unwrapDeg(prev: number, next: number): number {
  let d = next - prev
  while (d > 180) d -= 360
  while (d < -180) d += 360
  return prev + d
}

/**
 * Gère l'apparition / disparition douce des lunettes lors des pertes de
 * tracking : maintien de la dernière transformation (grace), puis fondu.
 */
export class FaceLossManager {
  private lastSeen = 0
  private opacity = 0
  private readonly graceMs: number
  private readonly fadeMs: number
  private readonly appearMs: number

  constructor(graceMs = 250, fadeMs = 300, appearMs = 180) {
    this.graceMs = graceMs
    this.fadeMs = fadeMs
    this.appearMs = appearMs
  }

  update(
    hasFace: boolean,
    timeMs: number,
    dtMs: number
  ): { visible: boolean; opacity: number } {
    if (hasFace) {
      this.lastSeen = timeMs
      this.opacity = Math.min(1, this.opacity + dtMs / this.appearMs)
      return { visible: true, opacity: this.opacity }
    }

    const since = timeMs - this.lastSeen

    if (since <= this.graceMs) {
      // Grace : on garde les lunettes pleinement visibles.
      return { visible: true, opacity: this.opacity }
    }

    // Fondu de sortie.
    this.opacity = Math.max(0, this.opacity - dtMs / this.fadeMs)
    return { visible: this.opacity > 0.01, opacity: this.opacity }
  }

  reset() {
    this.lastSeen = 0
    this.opacity = 0
  }
}

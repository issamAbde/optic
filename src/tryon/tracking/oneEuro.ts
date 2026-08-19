/**
 * 1€ filter (Casiez et al., CHI 2012).
 *
 * Low cutoff when the signal is still, so the pose does not shimmer; the cutoff
 * rises with speed so a real head turn is not lagged. One filter per scalar
 * channel; angles must be unwrapped before they are fed in.
 */

class LowPass {
  private s: number | null = null

  filter(value: number, alpha: number): number {
    if (this.s === null) {
      this.s = value
      return value
    }
    this.s = alpha * value + (1 - alpha) * this.s
    return this.s
  }

  reset() {
    this.s = null
  }
}

export class OneEuroFilter {
  private readonly x = new LowPass()
  private readonly dx = new LowPass()
  private lastValue = 0
  private initialized = false
  private readonly minCutoff: number
  private readonly beta: number
  private readonly dCutoff: number

  constructor(minCutoff = 1.2, beta = 0.03, dCutoff = 1.0) {
    this.minCutoff = minCutoff
    this.beta = beta
    this.dCutoff = dCutoff
  }

  filter(value: number, dt: number): number {
    if (dt <= 0) dt = 1 / 30

    const dValue = this.initialized ? (value - this.lastValue) / dt : 0
    this.initialized = true
    this.lastValue = value

    const edValue = this.dx.filter(dValue, alpha(this.dCutoff, dt))
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue)
    return this.x.filter(value, alpha(cutoff, dt))
  }

  reset() {
    this.x.reset()
    this.dx.reset()
    this.initialized = false
    this.lastValue = 0
  }
}

function alpha(cutoff: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * cutoff)
  return 1 / (1 + tau / dt)
}

export function unwrapDeg(previous: number, next: number): number {
  let delta = next - previous
  while (delta > 180) delta -= 360
  while (delta < -180) delta += 360
  return previous + delta
}

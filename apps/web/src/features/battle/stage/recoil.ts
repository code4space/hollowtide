import type { Blow } from '../blow'

export interface Thrown {
  keyframes: Keyframe[]
  duration: number
}
interface Target {
  mass: number
  // Screen pixels per creature pixel
  scale: number
  // Away from whoever hit it
  away: 1 | -1
  pace: number
}

// Fast out, slow back
const FLIGHT = 210
const PER_PIXEL = 7

// Pressed at contact, thrown back, stretched on its way, and settled
export function recoilOf({ stop, push, squash }: Pick<Blow, 'stop' | 'push' | 'squash'>, { mass, scale, away, pace }: Target): Thrown {
  const far = push / mass
  const flat = squash / Math.sqrt(mass)
  const flight = FLIGHT + far * PER_PIXEL
  const whole = stop + flight
  const at = (share: number) => Math.min(1, (stop + flight * share) / whole)
  const place = (along: number, up: number, wide: number, tall: number) =>
    `translate(${Math.round(away * along * scale)}px, ${Math.round(-up * scale)}px) scale(${wide.toFixed(3)}, ${tall.toFixed(3)})`
  // Small ones leave the ground
  const lift = Math.max(0, far - 7) * 0.45
  const pressed = place(2, 0, 1 - flat * 0.7, 1 + flat * 0.35)
  return {
    duration: whole / pace,
    keyframes: [
      { offset: 0, transform: pressed },
      { offset: at(0) * 0.5, transform: place(1, 0, 1 - flat * 0.7, 1 + flat * 0.35) },
      { offset: at(0), transform: pressed, easing: 'steps(3)' },
      { offset: at(0.24), transform: place(far, lift, 1 + flat, 1 - flat * 0.6), easing: 'steps(3)' },
      { offset: at(0.5), transform: place(far * 0.8, 0, 1 + flat * 0.6, 1 - flat), easing: 'steps(3)' },
      { offset: at(0.78), transform: place(far * 0.25, 0, 1 - flat * 0.25, 1 + flat * 0.3), easing: 'steps(2)' },
      { offset: 1, transform: 'none' },
    ],
  }
}

import type { Gait } from '../features/hub/crew/habits'
import { clamp, UPRIGHT, type Body } from './body'
import { F } from './frames'

export type Mode = 'walk' | 'run' | 'fly'

// Lengths are shares of the height of the body
interface Style {
  // Way covered by one round of the four frames
  stride: number
  // Pixels a second at an even tempo
  speed: number
  // Share of the way spent with the feet down
  down: number
  lift: number
  lean: number
}
const STYLES: Record<Gait, Style> = {
  hop: { stride: 0.56, speed: 44, down: 0.3, lift: 0.13, lean: 0.03 },
  trot: { stride: 0.42, speed: 50, down: 0.5, lift: 0.035, lean: 0.03 },
  heavy: { stride: 0.34, speed: 27, down: 0.5, lift: 0.018, lean: 0.015 },
  glide: { stride: 0.8, speed: 38, down: 0.5, lift: 0.02, lean: 0.05 },
}
const HOVER = 4
export const WINGBEATS = 4.2
const HASTE = { walk: { speed: 1, stride: 1, lift: 1, lean: 1 }, run: { speed: 2.2, stride: 1.45, lift: 1.7, lean: 2.4 }, fly: { speed: 2, stride: 1.8, lift: 1, lean: 2.6 } } as const

// Real wings that fold. Gliders are always in the air
const WINGED = new Set(['sporrow', 'kettlewren', 'halcyora', 'samovulture', 'amethowl', 'toadstork'])
export const canFly = (form: string) => WINGED.has(form)
// Where the drawn feet differ from the habit, and wardens
const DRAWN: Record<string, Gait> = {
  buccanotter: 'trot', cumulamb: 'trot', lampinch: 'trot',
  slagmaw: 'heavy', thalassar: 'heavy', tollgrim: 'heavy', vanegloria: 'heavy', murkmother: 'hop',
}
export const gaitOf = (form: string, usual: Gait): Gait => DRAWN[form] ?? usual

export const speedOf = (gait: Gait, mode: Mode = 'walk') => STYLES[gait].speed * HASTE[mode].speed
export const strideOf = (gait: Gait, mode: Mode, height: number) => STYLES[gait].stride * HASTE[mode].stride * height

// The feet stand still for the first half of the frames, however short that is
export function phaseOf(gait: Gait, round: number, mode: Mode = 'walk') {
  const share = round - Math.floor(round)
  const down = mode === 'walk' ? STYLES[gait].down : Math.min(STYLES[gait].down, 0.36)
  return share < down ? (share / down) / 2 : 0.5 + (share - down) / (1 - down) / 2
}

export function strideFrame(mode: Mode, phase: number) {
  if (mode === 'fly') return phase < 0.5 ? F.moveHigh : F.move
  return F.walk[Math.floor(((phase + 0.125) % 1) * 4)]!
}

export function strideBody(gait: Gait, mode: Mode, phase: number, height: number, time: number): Body {
  const style = STYLES[gait]
  const haste = HASTE[mode]
  const lean = style.lean * haste.lean
  if (mode === 'fly') return { ...UPRIGHT, lift: height * 0.3 + Math.sin(phase * Math.PI * 2) * 2.5, lean, tall: 1.02 }
  const high = height * style.lift * haste.lift
  if (gait === 'glide') return { ...UPRIGHT, lift: HOVER + Math.sin(time * 3.1) * high, lean: lean + Math.sin(time * 1.7) * 0.012 }
  if (gait === 'hop' || (gait === 'trot' && mode === 'run')) {
    const [air, ground] = [clamp((phase - 0.5) * 2), clamp(phase * 2)]
    const [arc, dip] = [Math.sin(air * Math.PI), phase < 0.5 ? Math.sin(ground * Math.PI) : 0]
    return { dx: 0, lift: arc * high, lean, tall: 1 + arc * 0.035 - dip * 0.06, wide: 1 - arc * 0.02 + dip * 0.04 }
  }
  const step = Math.abs(Math.sin(phase * Math.PI * 2))
  return { dx: 0, lift: step * high, lean: lean + Math.sin(phase * Math.PI * 2) * (gait === 'heavy' ? 0.014 : 0.006), tall: 1 - (1 - step) * 0.018, wide: 1 + (1 - step) * 0.01 }
}

// Crouch, up, and feet first again
const CROUCH = 0.14
export const leapFrame = (share: number) => (share < CROUCH ? F.windup : share < 0.62 ? F.walk[3] : F.walk[0])
export function leapBody(share: number): Body {
  const low = share < CROUCH ? Math.sin((share / CROUCH) * Math.PI) : 0
  const long = share < CROUCH ? 0 : Math.sin(((share - CROUCH) / (1 - CROUCH)) * Math.PI)
  return { dx: 0, lift: 0, lean: long * 0.05, tall: 1 - low * 0.12 + long * 0.06, wide: 1 + low * 0.07 - long * 0.04 }
}

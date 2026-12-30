import { clamp, during, type RGB } from '../../../stage/canvas'
import { LOOKS } from '../../../stage/looks'
import type { Element } from '@hollowtide/contracts'
import type { Act } from '../show/Director'
import { BREATH, momentAt, type Grade, type Script } from '../show/script'

// How far the glade has given way, every share from 0 to 1
export interface Mood {
  // Hung charms swing and shine
  charms: number
  dusk: number
  night: number
  // Water over the ground, still enough for a mirror
  flood: number
  // Every light is out
  dark: number
}
const DAY: Mood = { charms: 0, dusk: 0, night: 0, flood: 0, dark: 0 }
const FULL: Record<Grade, Partial<Mood>> = {
  1: {}, 2: { charms: 1 }, 3: { charms: 1, dusk: 0.5 }, 4: { charms: 1, dusk: 0.85 }, 5: { charms: 1, night: 1, flood: 1 }, 6: { charms: 1, night: 1, flood: 1 },
}
// While somebody stands there
const LINGERS: Record<Grade, Partial<Mood>> = { 1: {}, 2: {}, 3: { dusk: 0.16 }, 4: { dusk: 0.34 }, 5: { night: 0.72, flood: 0.85 }, 6: { night: 0.9, flood: 1 } }

// Only the guest and the rings count now
const FOCUS = 0.7

const scaled = (mood: Partial<Mood>, share: number): Mood => {
  const all = { ...DAY, ...mood }
  return { charms: all.charms * share, dusk: all.dusk * share, night: all.night * share, flood: all.flood * share, dark: 0 }
}

// Water without a ripple, for the reflection of somebody grown
const still = (mood: Mood, { mirror }: Script, t: number): Mood => (mirror === null || t < mirror ? mood : { ...mood, flood: 1, charms: 1, dusk: Math.max(mood.dusk, 0.7) })

function revealMood(script: Script, t: number): Mood {
  const { turn, reached } = momentAt(script, t)
  if (script.grade < 6) return reached < script.tier ? DAY : still(scaled(FULL[script.grade], turn), script, t)
  if (t < script.told) return DAY
  const share = during(t, script.told, script.turned)
  // The world is another one when the light comes back
  const dark = share < BREATH.dark ? clamp((t - script.told) / 0.09) : 1 - during(t, script.turned, script.turned + 0.7)
  return { ...scaled(FULL[6], share > BREATH.dark ? 1 : 0), dark }
}

export const moodOf = (act: Act, t: number, standing: Grade | null): Mood => {
  if (act.kind === 'reveal') return revealMood(act.script, t)
  if (act.kind === 'call' || !standing) return DAY
  const mood = { ...DAY, ...LINGERS[standing] }
  return act.kind === 'approach' || act.kind === 'decide' ? { ...mood, dusk: Math.max(FOCUS, mood.dusk) } : mood
}

// The light opens for a breath, and closes over another world
export function verseMood(mood: Mood, verse: 0 | 1, pause: number | null): Mood {
  if (pause !== null && pause < 0.5) return { ...mood, dusk: 0.1, charms: 1 }
  return verse ? { ...mood, dusk: 0.6, night: Math.max(mood.night, 0.6), flood: Math.max(mood.flood, 0.9), charms: 1 } : mood
}

// The dark comes at once, everything else flows
const RATE: Mood = { charms: 3, dusk: 1.6, night: 1.4, flood: 1.2, dark: 12 }
// The magic goes slowly, unless somebody new is on the way
const LINGERING = 0.32
export function drifted(mood: Mood, goal: Mood, dt: number, lingers = false): Mood {
  const step = (key: keyof Mood) => mood[key] + clamp(goal[key] - mood[key], -RATE[key] * dt * (lingers ? LINGERING : 1), RATE[key] * dt)
  return { charms: step('charms'), dusk: step('dusk'), night: step('night'), flood: step('flood'), dark: step('dark') }
}

const NIGHT: RGB = [78, 98, 176]
// What the light is multiplied with, null in plain evening
export function veilOf({ dusk, night }: Mood, element: Element | null): string | null {
  if (dusk + night < 0.02) return null
  const tone = element ? LOOKS[element].dusk : ([40, 40, 70] as const)
  const shade = tone.map((c, i) => {
    const deep = Math.min(255, 62 + c * 1.5)
    const dim = 255 + (deep - 255) * dusk
    return Math.round(dim + (NIGHT[i]! - dim) * night)
  })
  return `rgb(${shade.join(' ')})`
}

import type { Beat } from '../../../stage/strokes'

// Seconds. The whole rite before the words takes a little over five
export const BEATS = { gather: 0, light: 1.05, swap: 2.35, hold: 4.05, fall: 4.65, land: 4.85, colour: 5.7 } as const
export const SWAPS = [2.4, 2.85, 3.25, 3.63, 4.0] as const
const SWAP_LENGTH = 0.14
export const NAMED = 5.35
export const FIRST_NEWS = 5.95
const NEWS_GAP = 0.42
// Everybody can read before the rope is let go
export const endOf = (news: number) => FIRST_NEWS + news * NEWS_GAP + 0.3
export const CALM = { fade: 0.9, end: 1.2 }

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const during = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
export const ease = (t: number) => t * t * (3 - 2 * t)

export interface Moment extends Beat {
  colour: number
  // 0 is the old form, 1 the new one
  form: number
  wide: number
  tall: number
  veil: number
  shake: number
}

const sinceSwap = (t: number) => {
  const last = SWAPS.findLast((at) => at <= t)
  return last === undefined ? -1 : t - last
}

function formAt(t: number) {
  let form = 0
  SWAPS.forEach((at, index) => {
    const share = during(t, at, at + SWAP_LENGTH)
    if (share > 0) form = index % 2 === 0 ? share : 1 - share
  })
  return form
}

// It crouches in the air, drops, gives way and stands
function bodyAt(t: number) {
  const { light, hold, fall, land } = BEATS
  const height = 16 * ease(during(t, light, BEATS.swap + 0.5)) + 8 * ease(during(t, hold, fall))
  if (t < light) return { lift: 0, wide: 1 + 0.04 * ease(during(t, 0.55, light)), tall: 1 - 0.05 * ease(during(t, 0.55, light)) }
  if (t < fall) {
    const breath = ease(during(t, hold, fall))
    return { lift: height + Math.sin(t * 5) * (1 - breath), wide: 1 - breath * 0.08, tall: 1 - breath * 0.08 }
  }
  if (t < land) {
    const drop = during(t, fall, land) ** 2
    return { lift: height * (1 - drop), wide: 0.92 + 0.02 * drop, tall: 0.92 + 0.2 * drop }
  }
  const since = t - land
  const spring = Math.exp(-since * 7) * Math.cos(since * 17)
  return { lift: 0, wide: 1 + spring * 0.17, tall: 1 - spring * 0.2 }
}

export function momentAt(t: number): Moment {
  const { light, swap, hold, fall, land, colour } = BEATS
  const after = t - land
  const dusk = 0.34 + 0.3 * ease(during(t, 0, light)) + 0.18 * ease(during(t, light, hold)) + 0.1 * during(t, hold, fall)
  return {
    t,
    gather: during(t, 0, light),
    light: ease(during(t, light, swap)),
    swap: during(t, swap, hold),
    hold: ease(during(t, hold, fall)),
    since: sinceSwap(t),
    after,
    colour: ease(during(t, land + 0.12, colour)),
    form: formAt(t),
    ...bodyAt(t),
    veil: after < 0 ? dusk * during(t, 0, 0.3) : dusk + (0.08 - dusk) * ease(during(after, 0, 0.9)),
    shake: after < 0 ? 0 : Math.exp(-after * 6.5) * 4,
  }
}

// What stands at the end, for a skip and for calm eyes
export const SETTLED: Moment = { ...momentAt(60), t: 60 }
// Reduced motion: one picture turns into the other
export const calmMomentAt = (t: number): Moment => ({ ...SETTLED, t, after: 60, form: during(t, 0.15, CALM.fade), veil: 0.4 })

export interface Step { named: boolean; news: number; done: boolean }
export function stepAt(t: number, news: number, calm: boolean): Step {
  if (calm) return t < CALM.fade ? { named: false, news: 0, done: false } : { named: true, news, done: true }
  return {
    named: t >= NAMED,
    news: clamp(Math.floor((t - FIRST_NEWS) / NEWS_GAP) + 1, 0, news),
    done: t >= endOf(news),
  }
}

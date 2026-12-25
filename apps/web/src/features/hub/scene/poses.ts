import type { Gait, Show } from '../crew/habits'
import { leapTime } from '../crew/live'
import type { Kin } from '../crew/kin'

export interface Pose {
  frame: number
  dx: number
  // Up is positive
  lift: number
  wide: number
  tall: number
  // Sideways per pixel of height, forward is positive
  lean: number
  // Turns away from where it settled
  turn?: boolean
}

const [BLINK, WIND_UP, STRIKE, FOLLOW, CAST, HURT] = [6, 7, 8, 9, 10, 11]
const pose = (more: Partial<Pose> = {}): Pose => ({ frame: 0, dx: 0, lift: 0, wide: 1, tall: 1, lean: 0, ...more })
const cycle = (age: number, length: number) => (age % length) / length
const idle = (age: number, pace = 4.5) => Math.floor(age * pace) % 6
const blinks = (age: number) => cycle(age + 1.1, 3.7) > 0.955

const rest = (age: number, pace?: number) => pose({ frame: blinks(age) ? BLINK : idle(age, pace) })

function hop(age: number, length: number, high: number): Pose {
  const share = cycle(age, length)
  if (share > 0.78) return pose({ wide: 1.06, tall: 0.92 })
  const arc = Math.sin((share / 0.78) * Math.PI)
  return pose({ frame: share < 0.4 ? 1 : 3, lift: arc * high, wide: 1 - arc * 0.03, tall: 1 + arc * 0.04, lean: 0.04 })
}

const GAITS: Record<Gait, (age: number) => Pose> = {
  hop: (age) => hop(age, 0.46, 9),
  trot: (age) => ({ ...hop(age, 0.34, 5), lean: 0.07 }),
  heavy: (age) => {
    const step = Math.sin(age * 7)
    return pose({ frame: idle(age, 6), lift: Math.abs(step) * 2, lean: step * 0.025, tall: 1 - (Math.abs(step) < 0.25 ? 0.025 : 0) })
  },
  glide: (age) => pose({ frame: idle(age, 7), lift: 5 + Math.sin(age * 4) * 2, lean: 0.09 }),
}

function sleeping(age: number): Pose {
  const breath = Math.sin(age * 1.5)
  return pose({ frame: BLINK, wide: 1.05 + breath * 0.012, tall: 0.86 + breath * 0.02 })
}

const SHOWS: Record<Show, (age: number) => Pose> = {
  polish: (age) => pose({ frame: cycle(age, 2.8) > 0.7 ? BLINK : idle(age, 3), dx: Math.round(Math.sin(age * 9)), lean: Math.sin(age * 9) * 0.035, tall: 0.97 }),
  whistle: (age) => (cycle(age, 3) < 0.62 ? pose({ frame: CAST, dx: Math.floor(age * 16) % 2, tall: 1.03 }) : pose({ frame: idle(age), tall: 0.97 })),
  doze: sleeping,
  box: (age) => {
    const share = cycle(age, 1.5)
    if (share < 0.2) return pose({ frame: WIND_UP, dx: -2 })
    if (share < 0.34) return pose({ frame: STRIKE, dx: 5, lean: 0.06 })
    if (share < 0.48) return pose({ frame: FOLLOW, dx: 4, lean: 0.06 })
    if (share < 0.6) return pose({ frame: WIND_UP, dx: 1 })
    if (share < 0.74) return pose({ frame: STRIKE, dx: 6, lean: 0.08 })
    return pose({ frame: idle(age, 9), lift: Math.abs(Math.sin(age * 14)) * 2 })
  },
  sing: (age) => pose({ frame: cycle(age, 1.3) < 0.7 ? CAST : idle(age), lean: Math.sin(age * 2.4) * 0.05, tall: 1 + Math.max(0, Math.sin(age * 4.8)) * 0.03 }),
  bow: (age) => {
    const down = Math.max(0, Math.sin(cycle(age, 2.6) * Math.PI * 2)) ** 0.6
    return pose({ frame: down > 0.6 ? BLINK : idle(age), lean: down * 0.2, tall: 1 - down * 0.12 })
  },
  watch: (age) => ({ ...rest(age, 2.4), tall: 1.02, turn: cycle(age, 5) > 0.55 }),
  glow: (age) => pose({ frame: cycle(age, 2.6) < 0.45 ? CAST : idle(age, 4), lift: Math.sin(age * 2) + 1 }),
  puff: (age) => {
    const share = cycle(age, 2.4)
    const full = share < 0.6 ? share / 0.6 : 0
    return pose({ frame: share < 0.6 ? WIND_UP : share < 0.8 ? CAST : idle(age), wide: 1 + full * 0.09, tall: 1 + full * 0.06, dx: share >= 0.6 && share < 0.8 ? -2 : 0 })
  },
  splash: (age) => ({ ...hop(age, 0.6, 10), lean: 0 }),
  spin: (age) => {
    const share = cycle(age, 2.2)
    const turn = share < 0.55 ? Math.cos((share / 0.55) * Math.PI * 4) : 1
    return pose({ frame: idle(age, 8), wide: Math.max(0.24, Math.abs(turn)), turn: turn < 0, lift: 4 + Math.sin(age * 5.7) * 4 })
  },
  shake: (age) => pose({ frame: BLINK, dx: Math.floor(age * 18) % 2 ? 2 : -2, lean: Math.sin(age * 28) * 0.05 }),
  still: (age) => ({ ...rest(age, 1.8), tall: 1 + Math.sin(age * 1.1) * 0.012 }),
  nibble: (age) => pose({ frame: cycle(age, 0.36) < 0.5 ? 0 : BLINK, lean: 0.1 + (cycle(age, 0.36) < 0.5 ? 0.03 : 0), tall: 0.94 }),
  dash: (age) => ({ ...hop(age, 0.26, 8), dx: Math.sin(age * 5) * 12, turn: Math.cos(age * 5) < 0 }),
}

// Down, then long, then itself again
function stretched(age: number): Pose {
  const [down, long] = [bell(age, 0.3, 0.34), bell(age, 1, 0.5)]
  return pose({ frame: age < 1.45 ? BLINK : idle(age, 3), wide: 1 + down * 0.09 - long * 0.05, tall: 1 - down * 0.14 + long * 0.09 })
}
const bell = (age: number, middle: number, half: number) => Math.max(0, Math.cos(Math.min(1, Math.abs(age - middle) / half) * (Math.PI / 2)))

const bump = (age: number) => {
  const share = cycle(age, 0.72)
  return share < 0.35 ? pose({ frame: WIND_UP, dx: -3, tall: 0.94 }) : share < 0.6 ? pose({ frame: STRIKE, dx: 9, lift: 4 }) : pose({ frame: HURT, dx: 2, lift: Math.sin(((share - 0.6) / 0.4) * Math.PI) * 7 })
}

export function poseOf(kin: Kin): Pose {
  const { act, habit, leap } = kin
  const age = Math.max(0, kin.age)
  if (leap) {
    const share = Math.min(1, leap.age / leapTime(leap))
    return share < 0.12 ? pose({ frame: WIND_UP, tall: 0.88, wide: 1.07 }) : pose({ frame: share < 0.6 ? 1 : 3, tall: 1.06, wide: 0.96, lean: 0.05 })
  }
  switch (act) {
    case 'walk': case 'chase': case 'flee': return GAITS[habit.gait](act === 'walk' ? age : age * 1.5)
    case 'sleep': return sleeping(age)
    case 'quirk': return SHOWS[habit.quirk.show](age)
    case 'petted': return age < 1 ? { ...hop(age, 0.5, 8), frame: BLINK, lean: 0 } : pose({ frame: BLINK, lean: Math.sin(age * 5) * 0.03 })
    case 'greet': return kin.age < 0 ? rest(age + 0.5) : age < 1.5 ? { ...hop(age, 0.5, 11), frame: cycle(age, 0.5) < 0.6 ? CAST : 0, lean: 0 } : rest(age)
    case 'stretch': return stretched(age)
    case 'shake': return SHOWS.shake(age)
    case 'splash': return SHOWS.splash(age)
    case 'nibble': return SHOWS.nibble(age)
    case 'tumble': return bump(age)
    case 'look': return { ...rest(age, 3), turn: cycle(age, 4.6) > 0.6 }
    case 'warm': return { ...rest(age, 3), lean: 0.03 }
    default: return { ...rest(age, 3), tall: 0.985 }
  }
}

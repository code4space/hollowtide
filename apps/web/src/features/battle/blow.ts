export type Heft = 'graze' | 'solid' | 'heavy' | 'crushing'

export interface Blow {
  heft: Heft
  // Everything hangs this long at contact, in ms
  stop: number
  // How far a middling body is thrown, in creature pixels
  push: number
  // How flat it is pressed, 0 to 1
  squash: number
  shake?: 'small' | 'big'
  // How much of the element flies off, 1 to 4
  power: number
  duration: number
}

const BLOWS: Record<Heft, Omit<Blow, 'heft'>> = {
  graze: { stop: 25, push: 4, squash: 0.05, power: 1, duration: 330 },
  solid: { stop: 55, push: 8, squash: 0.1, shake: 'small', power: 2, duration: 390 },
  heavy: { stop: 95, push: 13, squash: 0.17, shake: 'big', power: 3, duration: 480 },
  crushing: { stop: 135, push: 19, squash: 0.25, shake: 'big', power: 4, duration: 540 },
}

export interface Impact {
  // Share of the whole health that is gone
  share: number
  crit?: boolean
  weak?: boolean
  resisted?: boolean
  ultimate?: boolean
  // A barrier took all of it
  stopped?: boolean
}
const EXTRA = { crit: 0.12, weak: 0.05, resisted: -0.06, ultimate: 0.08 }
const FROM = { crushing: 0.42, heavy: 0.26, solid: 0.09 }

function heftOf({ share, crit, weak, resisted, ultimate, stopped }: Impact): Heft {
  if (stopped) return 'graze'
  const force = share + (crit ? EXTRA.crit : 0) + (weak ? EXTRA.weak : 0) + (resisted ? EXTRA.resisted : 0) + (ultimate ? EXTRA.ultimate : 0)
  if (force >= FROM.crushing) return 'crushing'
  if (force >= FROM.heavy) return 'heavy'
  return force >= FROM.solid ? 'solid' : 'graze'
}

// What a hit weighs follows from what it did
export function blowOf(impact: Impact): Blow {
  const heft = heftOf(impact)
  return { heft, ...BLOWS[heft] }
}

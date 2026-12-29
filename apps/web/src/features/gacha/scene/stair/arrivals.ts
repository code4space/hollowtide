import { gradeOf } from '../../show/script'
import type { Comer } from '../arrivals'
import { column, helix, unfold } from './rareRisings'
import { bubble, floe, heave, leap, peek, plop } from './risings'
import type { Rising } from './spray'

const RISINGS = { plop, leap, peek, bubble, heave, floe, column, helix, unfold }
export type RisingName = keyof typeof RISINGS

const SHY: readonly Comer['nature'][] = ['shy', 'curious', 'mischievous']
// Who comes how: the great first, then what somebody is made of, then who somebody is
export function risingNameOf({ tier, elements, role, nature, grown }: Comer): RisingName {
  const grade = gradeOf(tier)
  if (grown) return 'unfold'
  if (grade >= 5) return grade === 6 ? 'helix' : 'column'
  if (grade === 1) return nature === 'playful' || role === 'Combat' ? 'leap' : 'plop'
  if (role === 'Tanker') return 'heave'
  if (elements[0] === 'frost') return 'floe'
  if (SHY.includes(nature)) return 'peek'
  return role === 'Combat' || nature === 'playful' ? 'leap' : 'bubble'
}
export const risingOf = (guest: Comer): Rising => RISINGS[risingNameOf(guest)]
export const RISING_NAMES = Object.keys(RISINGS) as RisingName[]
export const risingNamed = (name: RisingName): Rising => RISINGS[name]

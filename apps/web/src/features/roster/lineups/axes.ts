import type { AxisId } from '@hollowtide/contracts'
import { conditionIcon, factIcon } from '../../../lib/art'

export type Axes = Record<AxisId, number>
interface Axis {
  name: string
  icon: string
  text: string
  // Said of a team that has more of it
  more: string
  muchMore: string
}

export const AXES: Record<AxisId, Axis> = {
  burst: { name: 'Hits hard', icon: factIcon('damage'), text: 'How much harm it does in the first rounds.', more: 'hits harder early', muchMore: 'hits far harder early' },
  staying: { name: 'Stays up', icon: factIcon('heal'), text: 'How long it stands: healing, shields and thick hides.', more: 'stands longer', muchMore: 'stands far longer' },
  control: { name: 'Slows foes', icon: conditionIcon('sleep'), text: 'How often foes lose a turn, or hit softer.', more: 'holds foes back more', muchMore: 'holds foes back far more' },
  tempo: { name: 'Acts first', icon: factIcon('tempo'), text: 'How early and how often it gets to act.', more: 'acts sooner', muchMore: 'acts far sooner' },
  reach: { name: 'Hits many', icon: factIcon('special'), text: 'How well it gets at several foes at once.', more: 'gets at more foes at once', muchMore: 'gets at far more foes at once' },
  momentum: { name: 'Ultimates', icon: factIcon('momentum'), text: 'How soon the next ultimate is ready.', more: 'has ultimates ready sooner', muchMore: 'has ultimates ready far sooner' },
}
export const AXIS_IDS = Object.keys(AXES) as AxisId[]

const TOP = 100
export const PIPS = 10
const BIG = 35
// Too close to call below this
const SMALL = 8

export const pipsOf = (value: number) => Math.round((Math.min(TOP, Math.max(0, value)) / TOP) * PIPS)

const byDistance = (one: Axes, other: Axes) =>
  AXIS_IDS.map((id) => ({ id, by: one[id] - other[id] })).filter(({ by }) => Math.abs(by) >= SMALL).sort((a, b) => Math.abs(b.by) - Math.abs(a.by))

export interface Side { name: string; axes: Axes }
export function differencesOf(left: Side, right: Side, most = 3): { id: AxisId; text: string }[] {
  return byDistance(left.axes, right.axes).slice(0, most).map(({ id, by }) => {
    const { more, muchMore } = AXES[id]
    return { id, text: `${(by > 0 ? left : right).name} ${Math.abs(by) >= BIG ? muchMore : more}.` }
  })
}

// What the last change did to the team, the largest gain and loss
export function shiftOf(before: Axes, now: Axes): string | null {
  const moved = byDistance(now, before)
  const [up, down] = [moved.find(({ by }) => by > 0), moved.find(({ by }) => by < 0)]
  const words = [up && `${AXES[up.id].more}`, down && `less of "${AXES[down.id].name}"`].filter(Boolean)
  return words.length ? `Now it ${up ? words.join(', but ') : `has ${words[0]}`}.` : null
}

import type { BattleEvent, BattleView, UnitView } from '@hollowtide/contracts'
import { isRaised } from '../figure'
import { turnsUntil } from '../tell'

const BLOWS = 'blowBubble'
const ICON = 'bubble'

export type Size = 1 | 2 | 3
// Red, yellow, and one without a name
export type Heat = 'r' | 'y' | 'n'
export interface Breath { size: Size; heat: Heat }

const SIZES: Size[] = [3, 3, 2]
const heatOf = (share: number): Heat => (share < 1 / 3 ? 'r' : share < 2 / 3 ? 'y' : 'n')
// It grows with the time that runs out, and glows with what it has taken
export function breathOf(battle: BattleView, lead: UnitView): Breath | null {
  if (!isRaised(lead)) return null
  const gauge = battle.boss?.gauge
  return { size: SIZES[turnsUntil(battle, lead.id) ?? SIZES.length] ?? 1, heat: heatOf(gauge ? gauge.value / gauge.max : 0) }
}

const isHeld = ({ side, hp, conditions }: UnitView) => side === 0 && hp > 0 && conditions.some(({ id }) => id === 'held')
export const heldFriend = ({ units }: BattleView) => units.find(isHeld)
const marksOf = ({ boss }: BattleView) => boss?.sleeper?.marks ?? []
// Still known while the splinters fly
export const bubbled = (battle: BattleView): string | undefined => heldFriend(battle)?.id ?? marksOf(battle).find(({ icon }) => icon === ICON)?.unit

function marked(battle: BattleView, unit: string | null): BattleView {
  const { boss } = battle
  if (!boss?.sleeper) return battle
  const others = boss.sleeper.marks.filter(({ icon }) => icon !== ICON)
  const marks = unit ? [...others, { icon: ICON, unit, text: 'Under glass until the bubble breaks' } as const] : others
  return { ...battle, boss: { ...boss, sleeper: { ...boss.sleeper, marks } } }
}

// A bubble knows where it is going, and its splinters where they came from
export function follows(before: BattleView, event: BattleEvent, after: BattleView): BattleView {
  if (event.t === 'move' && event.id === BLOWS) return marked(after, event.target)
  const friend = bubbled(before)
  if (!friend || heldFriend(after)) return after
  return marked(after, event.t === 'turn' ? null : friend)
}

import type { BattleEvent, BattleView, UnitView } from '@hollowtide/contracts'
import { foesOf, isRaised } from '../figure'
import { turnsUntil } from '../tell'
import { STORM } from './body'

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

type Boss = NonNullable<BattleView['boss']>
const withBoss = (battle: BattleView, patch: Partial<Boss>): BattleView => (battle.boss ? { ...battle, boss: { ...battle.boss, ...patch } } : battle)
function marked(battle: BattleView, unit: string | null): BattleView {
  const sleeper = battle.boss?.sleeper
  if (!sleeper) return battle
  const others = sleeper.marks.filter(({ icon }) => icon !== ICON)
  return withBoss(battle, { sleeper: { ...sleeper, marks: unit ? [...others, { icon: ICON, unit, text: 'Under glass until the bubble breaks' }] : others } })
}

// Old advice goes with the breath
const OUT: Partial<Boss> = { gauge: null, notice: '' }

// Every blow shows on its cheeks at once, and a bubble knows where it is going
export function follows(battle: BattleView, event: BattleEvent): BattleView {
  const gauge = battle.boss?.gauge
  switch (event.t) {
    case 'damage':
      return gauge && event.unit === foesOf(battle)[0]?.id ? withBoss(battle, { gauge: { ...gauge, value: Math.min(gauge.max, gauge.value + event.amount) } }) : battle
    case 'answered':
      // Out with it, so nobody waits for it any more
      return event.id === STORM ? { ...withBoss(battle, { ...OUT, omen: null }), units: battle.units.map((unit) => (unit.id === event.unit ? { ...unit, intent: null } : unit)) } : battle
    case 'break':
      return gauge && event.unit === foesOf(battle)[0]?.id ? withBoss(battle, { ...OUT, omen: null }) : battle
    case 'move':
      if (event.id === STORM) return withBoss(battle, OUT)
      return event.id === BLOWS ? marked(battle, event.target) : battle
    case 'faint':
      return event.unit === foesOf(battle)[1]?.id ? withBoss(battle, { notice: '' }) : battle
    case 'turn':
      return heldFriend(battle) || !bubbled(battle) ? battle : marked(battle, null)
    default:
      return battle
  }
}

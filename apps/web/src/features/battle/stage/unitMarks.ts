import type { ConditionId, UnitView } from '@hollowtide/contracts'
import { conditionIcon } from '../../../lib/art'
import { turnsOf } from '../../../lib/game'

export interface Mark {
  key: string
  icon: string
  label: string
  text: string
  turns?: number
  // Things held, not turns left
  held?: Held
  bad?: boolean
}
interface Held { count: number; words: string }

const STATUS_TEXT: Record<string, string> = {
  burn: 'Loses HP every turn.', poison: 'Loses HP every turn.', chill: 'Slower while it lasts.', shock: 'May lose a turn.', sleep: 'Cannot act until it wakes.',
}
// What there is one more of. Amounts of HP stay in the text
const HELD: Partial<Record<ConditionId, readonly [one: string, many: string]>> = {
  rise: ['rise', 'rises'], clover: ['clover', 'clovers'], tune: ['note', 'notes'], battery: ['Momentum', 'Momentum'], echoes: ['effect', 'effects'],
}
function heldBy({ id, stock }: UnitView['conditions'][number]): Held | undefined {
  const words = HELD[id]
  return stock && words ? { count: stock, words: `${stock} ${words[stock === 1 ? 0 : 1]}` } : undefined
}
const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

// For example: Tune, 3 notes
export const extentOf = ({ turns, held }: Pick<Mark, 'turns' | 'held'>) => [held?.words, turns === undefined ? undefined : turnsOf(turns)].filter(Boolean).join(', ')

export function marksOf({ status, broken, conditions, effects }: UnitView): Mark[] {
  const flag = (on: boolean, key: string, label: string, text: string, icon: string, bad = false): Mark[] => (on ? [{ key, label, text, icon, bad }] : [])
  return [
    ...flag(broken, 'broken', 'Broken', 'Loses its next turn and takes more damage.', '/icons/condition/broken.png', true),
    ...(status ? [{ key: status.kind, label: capitalise(status.kind), text: STATUS_TEXT[status.kind] ?? '', turns: status.turns, bad: true, icon: conditionIcon(status.kind) }] : []),
    ...conditions.map((condition) => {
      const { id, name, description, turns, good } = condition
      return { key: id, label: name, text: description, turns: turns > 0 ? turns : undefined, held: heldBy(condition), bad: !good, icon: conditionIcon(id) }
    }),
    ...flag(effects.nextHit !== null, 'nextHit', 'Ready to strike', effects.nextHit ?? '', '/icons/condition/charged.png'),
    ...flag(effects.taunting, 'taunting', 'Taunting', 'Foes must aim at it.', conditionIcon('taunting')),
    ...flag(effects.hidden, 'hidden', 'Hidden', 'Cannot be aimed at while others stand.', conditionIcon('hidden')),
    ...flag(effects.coveredBy !== null, 'covered', 'Covered', 'A teammate takes its hits.', conditionIcon('covered')),
    ...flag(effects.anchored, 'anchored', 'Anchored', 'Cannot fall before its next turn.', conditionIcon('anchored')),
    ...flag(effects.extraTurn, 'extraTurn', 'Extra turn', 'Acts again after this turn.', conditionIcon('extraTurn')),
  ]
}

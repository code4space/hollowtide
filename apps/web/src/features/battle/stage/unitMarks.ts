import type { UnitView } from '@hollowtide/contracts'
import { conditionIcon, itemIcon } from '../../../lib/art'

export interface Mark {
  key: string
  icon: string
  label: string
  text: string
  turns?: number
  bad?: boolean
}

const STATUS_TEXT: Record<string, string> = {
  burn: 'Loses HP every turn.', poison: 'Loses HP every turn.', chill: 'Slower while it lasts.', shock: 'May lose a turn.', sleep: 'Cannot act until it wakes.',
}
const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

export function marksOf({ status, broken, conditions, effects }: UnitView): Mark[] {
  const flag = (on: boolean, key: string, label: string, text: string, icon: string, bad = false): Mark[] => (on ? [{ key, label, text, icon, bad }] : [])
  return [
    ...flag(broken, 'broken', 'Broken', 'Loses its next turn and takes more damage.', '/icons/condition/broken.png', true),
    ...(status ? [{ key: status.kind, label: capitalise(status.kind), text: STATUS_TEXT[status.kind] ?? '', turns: status.turns, bad: true, icon: conditionIcon(status.kind) }] : []),
    ...conditions.map(({ id, name, description, turns, good }) => ({ key: id, label: name, text: description, turns: turns > 0 ? turns : undefined, bad: !good, icon: conditionIcon(id) })),
    ...flag(effects.nextHit !== null, 'nextHit', 'Ready to strike', effects.nextHit ?? '', '/icons/condition/charged.png'),
    ...flag(effects.taunting, 'taunting', 'Taunting', 'Foes must aim at it.', conditionIcon('taunting')),
    ...flag(effects.hidden, 'hidden', 'Hidden', 'Cannot be aimed at while others stand.', conditionIcon('hidden')),
    ...flag(effects.coveredBy !== null, 'covered', 'Covered', 'A teammate takes its hits.', conditionIcon('covered')),
    ...flag(effects.anchored, 'anchored', 'Anchored', 'Cannot fall before its next turn.', conditionIcon('anchored')),
    ...flag(effects.fogged, 'fogged', 'In the fog', 'Hard to hit until its next turn.', conditionIcon('fogged')),
    ...flag(effects.brew > 0, 'brew', 'Reckless Brew', 'More attack, less defence.', itemIcon('brew')),
    ...flag(effects.extraTurn, 'extraTurn', 'Extra turn', 'Acts again after this turn.', itemIcon('secondWind')),
  ]
}

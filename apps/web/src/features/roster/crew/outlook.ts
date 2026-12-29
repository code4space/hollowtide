import type { CreatureView, Element, ScoutRule } from '@hollowtide/contracts'
import type { Outlook } from '../../../api/endpoints'

// What a player knows about the coming fight. One list of elements for each foe
export interface Foes {
  title: string
  kinds: readonly (readonly Element[])[]
  // Of whoever comes first
  level?: number
  note?: string
}
// Why somebody cannot come, and what would change it
export interface Obstacle { why: string; remedy?: string }
export type Unavailable = ReadonlyMap<string, Obstacle>

const AT_THE_MILL: Obstacle = { why: 'At the mill', remedy: 'Call it home from the Tide Mill first.' }
export const obstacleOf = (unavailable: Unavailable, { id, awayUntil }: CreatureView): Obstacle | undefined =>
  unavailable.get(id) ?? (awayUntil ? AT_THE_MILL : undefined)

export function outlookOf(foes?: Foes, rule?: ScoutRule): Outlook {
  const kinds = [...new Set(foes?.kinds.filter(({ length }) => length > 0).map((kind) => kind.join('.')))]
  return { foes: kinds.join() || undefined, rule, ...(foes?.level && { level: foes.level }) }
}

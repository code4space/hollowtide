import type { CreatureView, Stats } from '@hollowtide/contracts'
import { STAT_ORDER } from '../creature/temperament'

export type Measure = keyof Stats | 'power'
export const MEASURES: readonly Measure[] = ['power', ...STAT_ORDER]

export interface Side { value: number; share: number; best: boolean; lead: number }

export const valueOf = ({ power, stats }: CreatureView, measure: Measure) => (measure === 'power' ? power : stats[measure])

// Longest bar for the best, and by how much it leads
export function sidesOf(creatures: readonly CreatureView[], measure: Measure): Side[] {
  const values = creatures.map((creature) => valueOf(creature, measure))
  const top = Math.max(...values, 1)
  return values.map((value, index) => {
    const others = values.filter((_, other) => other !== index)
    const lead = others.length ? value - Math.max(...others) : 0
    return { value, share: value / top, best: lead > 0, lead: Math.max(0, lead) }
  })
}

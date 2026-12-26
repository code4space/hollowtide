import type { BossView } from '@hollowtide/contracts'

const KINDS = { attack: 'attack', guard: 'guard', 'a skill': 'skill', 'an ultimate': 'ultimate' } as const
const NAMED = /\b(attack|guard|a skill|an ultimate)\b/gi
export type RowKind = (typeof KINDS)[keyof typeof KINDS]

// Only the notice names them, so none unless all are there
export function rowKinds({ notice, sleeper }: Pick<BossView, 'notice' | 'sleeper'>): RowKind[] {
  const [first = ''] = notice.split('. ')
  const kinds = [...first.matchAll(NAMED)].map(([name]) => KINDS[name.toLowerCase() as keyof typeof KINDS])
  return kinds.length === sleeper?.row?.value ? kinds : []
}

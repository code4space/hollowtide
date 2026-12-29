import type { Entry, Run, Spent } from './Mate'
import { baitIn } from './Mate'

const times = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`)

function gainOf({ duplicate }: Entry): string {
  if (!duplicate) return ''
  const { starGained, shards, echoes, rankUp } = duplicate
  return [starGained ? 'a star' : `${shards} shards`, `${echoes} echoes`, rankUp && `mastery ${rankUp.rank}`].filter(Boolean).join(', ')
}

export function toldOf(entry: Entry): string {
  const { outcome, offers } = entry
  if (outcome === 'joined') return `said yes: ${gainOf(entry)}`
  if (outcome === 'escaped') return 'got away, and left a trail'
  if (outcome === 'waits') return 'is waiting for you'
  return offers.length ? `refused ${times(offers.length)}, and went` : 'went by'
}

export const totalOf = ({ draft: { plan, limits }, spent }: Pick<Run, 'draft' | 'spent'>) =>
  ({ searches: `${spent.draw ?? 0} of ${limits.searches}`, bait: plan.offers > 0 ? `${baitIn(spent)} of ${limits.bait}` : null })

export const costWords = (spent: Spent) => {
  const [draws, bait] = [spent.draw ?? 0, baitIn(spent)]
  return `${draws} ${draws === 1 ? 'search' : 'searches'}${bait ? ` and ${bait} ${bait === 1 ? 'charm' : 'charms'}` : ''}`
}

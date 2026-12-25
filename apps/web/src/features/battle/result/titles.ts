import type { UnitSummary } from '@hollowtide/contracts'

type Feat = 'dealt' | 'healed' | 'shielded' | 'taken'

// Rare deeds come first
const HONOURS: [Feat, string][] = [
  ['dealt', 'Hit the hardest'],
  ['healed', 'Healed the most'],
  ['shielded', 'Shielded the most'],
  ['taken', 'Took the brunt'],
]

const felled = (count: number) => (count === 1 ? 'Felled a foe' : `Felled ${count} foes`)

function consolation({ knockouts, fainted }: UnitSummary) {
  if (knockouts > 0) return felled(knockouts)
  return fainted ? 'Gave everything' : 'Stood to the end'
}

// Never the same title twice
export function titlesOf(team: UnitSummary[]): string[] {
  const titles = new Map<UnitSummary, string>()
  if (team.length > 1) {
    for (const [feat, title] of HONOURS) {
      const best = team.reduce((top, one) => (one[feat] > top[feat] ? one : top))
      if (best[feat] > 0 && !titles.has(best)) titles.set(best, title)
    }
  }
  return team.map((one) => titles.get(one) ?? consolation(one))
}

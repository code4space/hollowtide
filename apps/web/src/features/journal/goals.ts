import type { Balances, GoalKind, GoalTopic, GoalView, Resource } from '@hollowtide/contracts'

export type PageId = 'story' | 'side' | 'errands' | 'achievement' | 'lessons'
interface Page { id: PageId; kinds: readonly GoalKind[]; label: string; empty: string }

export const PAGES: readonly Page[] = [
  { id: 'story', kinds: ['story'], label: 'Story', empty: 'The story pages are all written, for now.' },
  { id: 'side', kinds: ['side'], label: 'Requests', empty: 'Nothing pinned on the harbour board. Oddment will call when something turns up.' },
  { id: 'errands', kinds: ['daily', 'weekly'], label: 'Errands', empty: 'No errands today. Come back after the reset.' },
  { id: 'achievement', kinds: ['achievement'], label: 'Stamps', empty: 'Nothing here yet. Go and be remarkable.' },
  // Perrin's page holds no goals
  { id: 'lessons', kinds: [], label: 'Lessons', empty: '' },
]
export const TOPICS: Record<GoalTopic, string> = { combat: 'Combat', explore: 'Explore', collect: 'Collect', tower: 'Tower', bond: 'Bond', raise: 'Raise' }

const holds = ({ id, kinds }: Page, name: string | null) => id === name || kinds.some((kind) => kind === name)
// Links name a page or a kind
export const pageNamed = (name: string | null) => PAGES.find((page) => holds(page, name))

export const goalsOn = (goals: GoalView[], { kinds }: Page) => goals.filter(({ kind }) => kinds.includes(kind))
export const readyOnes = (goals: GoalView[]) => goals.filter(({ state }) => state === 'ready')
export const firstReadyPage = (goals: GoalView[]): Page => PAGES.find((page) => readyOnes(goalsOn(goals, page)).length) ?? PAGES[0]!

const ORDER = { ready: 0, active: 1, claimed: 2 }
export const urgentFirst = (goals: GoalView[]) => [...goals].sort((a, b) => ORDER[a.state] - ORDER[b.state])

export type Metal = 'Bronze' | 'Silver' | 'Gold'
// The last step is always gold
export const metalOf = (at: number, of: number): Metal => (at === of ? 'Gold' : at === of - 1 ? 'Silver' : 'Bronze')

export function addUp(purses: Partial<Balances>[]): Partial<Balances> {
  const sum: Partial<Balances> = {}
  for (const purse of purses) for (const [resource, amount] of Object.entries(purse) as [Resource, number][]) sum[resource] = (sum[resource] ?? 0) + amount
  return sum
}

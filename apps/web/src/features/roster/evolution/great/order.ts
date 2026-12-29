import type { EvolutionNeedView, Feature, TrialView } from '@hollowtide/contracts'

export interface Way { label: string; to: string; feature?: Feature }
type Kind = EvolutionNeedView['kind']

const HOLLOW: Way = { label: 'To the hollows', to: '/encounter', feature: 'encounter' }
const CARE: Way = { label: 'Spend time with it', to: '?page=bond', feature: 'care' }
const MILL: Way = { label: 'To the mill', to: '/mill', feature: 'mill' }
const SEA: Way = { label: 'Out to the islands', to: '/adventure', feature: 'adventure' }

// Where each need is met, the quickest way first
const WAYS: Partial<Record<Kind, readonly Way[]>> = {
  level: [{ label: 'Fight side by side', to: '/prepare', feature: 'arena' }, MILL],
  bond: [CARE], fed: [CARE], memory: [{ label: 'Take it into a fight', to: '/prepare', feature: 'arena' }],
  amber: [{ label: 'Down the Undertow', to: '/deep', feature: 'deep' }, { ...SEA, label: 'To the Wardens' }],
  echoes: [HOLLOW, MILL], kinds: [HOLLOW], friend: [HOLLOW], find: [SEA], island: [SEA], keepsake: [SEA],
  dust: [{ label: 'See your goals', to: '/journal', feature: 'journal' }],
  secrets: [{ label: 'Open the Almanac', to: '/almanac', feature: 'almanac' }],
  tower: [{ label: 'Up the Spire', to: '/tower', feature: 'tower' }],
  rank: [{ label: 'To its abilities', to: '?page=abilities' }],
}
// A door that has not opened yet leads nowhere
export const waysTo = (kind: Kind, open: readonly Feature[]): Way[] => (WAYS[kind] ?? []).filter(({ feature }) => !feature || open.includes(feature))

const NEVER = 9
// The trial comes as soon as it may be tried, riddles come last
function rankOf({ kind, known, progress, target }: EvolutionNeedView, trial: TrialView | null) {
  if (!known) return NEVER
  if (kind === 'trial') return trial?.opensWith ? 2 : 0
  return 1 - (target > 0 ? progress / target : 0) * 0.99
}

export interface Ordered { ahead: EvolutionNeedView[]; done: EvolutionNeedView[] }
// What is nearly there stands first
export const inOrder = (needs: readonly EvolutionNeedView[], trial: TrialView | null): Ordered => ({
  ahead: needs.filter(({ met }) => !met).toSorted((a, b) => rankOf(a, trial) - rankOf(b, trial)),
  done: needs.filter(({ met }) => met),
})

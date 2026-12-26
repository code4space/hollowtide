import type { Tier } from '@hollowtide/contracts'

// Wood for the many, night glass for the few, metal for the rare
export const BOARDS: Record<Tier, string> = {
  1: 'timber', 2: 'timber', 3: 'timber', 4: 'board board-chart', 5: 'board board-chart', 6: 'brass', 7: 'board board-coral', 8: 'board board-tide',
}

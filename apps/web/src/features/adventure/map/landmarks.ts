import type { IslandNodeView, NodeKind } from '@hollowtide/contracts'
import { isDrawn, type DrawnName } from '../art'

// Column order of the token sheet, see art/chart/signs.ts
const KINDS: readonly NodeKind[] = ['battle', 'rival', 'elite', 'event', 'camp', 'hidden', 'warden', 'lamp', 'spring', 'vane', 'seal', 'unknown']
export const tokenColumn = (kind: NodeKind) => KINDS.indexOf(kind)

export function landmarkOf(islandId: string, { id, kind }: Pick<IslandNodeView, 'id' | 'kind'>): DrawnName | null {
  if (kind === 'unknown') return null
  const own = `place-${islandId}-${id}`
  const plain = `place-${kind}`
  return isDrawn(own) ? own : isDrawn(plain) ? plain : null
}

import type { CreatureView, MasteryView } from '@hollowtide/contracts'
import { useGetAlmanacPageQuery } from '../../../../api/endpoints'

// The whole story stands in the Almanac. What was spent just now is known here first
export function useFamily({ species, mastery }: Pick<CreatureView, 'species' | 'mastery'>) {
  const query = useGetAlmanacPageQuery(species.id, { refetchOnMountOrArgChange: true })
  const known = query.data?.mastery
  const family: MasteryView | null = known ? { ...known, echoes: mastery.echoes } : null
  // Its first form gives a family its name
  const root = query.data?.family.find(({ from }) => from === null)?.species?.name ?? null
  return { family, root, query }
}

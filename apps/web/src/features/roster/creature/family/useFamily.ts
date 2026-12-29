import type { CreatureView, MasteryView } from '@hollowtide/contracts'
import { useGetFamilyQuery } from '../../../../api/endpoints'

// What was spent just now is known on the creature first
export function useFamily({ id, mastery }: Pick<CreatureView, 'id' | 'mastery'>) {
  const query = useGetFamilyQuery(id, { refetchOnMountOrArgChange: true })
  const known = query.data?.mastery
  const family: MasteryView | null = known ? { ...known, echoes: mastery.echoes } : null
  return { family, root: query.data?.root ?? null, query }
}

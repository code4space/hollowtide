import type { CreatureView } from '@hollowtide/contracts'
import { statusOf } from '../../../api/errors'
import { useCrew } from '../crew/crewContext'
import { obstacleOf } from '../crew/outlook'
import { listed } from '../dossier/shiftArt'
import { useTeam } from '../team/useTeam'

const GONE = 404

// Who of them can come right now, and why the others cannot
export function useComers(ids: readonly string[]) {
  const { unavailable } = useCrew()
  const members = useTeam(ids)
  const known = members.flatMap(({ data }) => data ?? [])
  const gone = members.filter(({ data, error }) => !data && statusOf(error) === GONE)
  const kept = known.flatMap((creature) => {
    const obstacle = obstacleOf(unavailable, creature)
    return obstacle ? [{ creature, obstacle }] : []
  })
  const comers = known.filter(({ id }) => !kept.some(({ creature }) => creature.id === id)).map(({ id }) => id)
  const away = kept.length ? `${listed(kept.map(({ creature }) => creature.species.name))} cannot come: ${listed([...new Set(kept.map(({ obstacle }) => obstacle.why.toLowerCase()))])}.` : null
  const lost = gone.length ? (gone.length === 1 ? 'One of them is no longer with you.' : `${gone.length} of them are no longer with you.`) : null
  return { members, comers, missing: [lost, away].filter(Boolean).join(' ') || null, settled: known.length + gone.length === members.length }
}
export type Comers = ReturnType<typeof useComers>
export const nameOf = (creatures: readonly { id: string; data?: CreatureView }[], id: string) => creatures.find((one) => one.id === id)?.data?.species.name ?? 'It'

import { useEffect, useMemo, useState } from 'react'
import type { CreatureView, PlayerView } from '@hollowtide/contracts'
import { api, useGetAdventureQuery, useGetRosterQuery, useGetTowerQuery } from '../../api/endpoints'
import type { Busy, Household } from './candidates'
import { EXCUSES, type Excuse } from './words'

const FIRST_PAGE = { page: 1, sort: 'level' } as const

// Everybody, strongest first, however many pages that takes
export function useWholeCrew() {
  const first = useGetRosterQuery(FIRST_PAGE)
  const [ask] = api.useLazyGetRosterQuery()
  const [others, setOthers] = useState<{ of: unknown; crew: CreatureView[] }>({ of: null, crew: [] })
  const { data } = first
  useEffect(() => {
    if (!data || data.pageCount < 2) return
    let gone = false
    const pages = Array.from({ length: data.pageCount - 1 }, (_, index) => ask({ ...FIRST_PAGE, page: index + 2 }).unwrap())
    // The first forty are enough to go on with
    Promise.all(pages).then((loaded) => !gone && setOthers({ of: data, crew: loaded.flatMap(({ creatures }) => creatures) }), () => undefined)
    return () => { gone = true }
  }, [data, ask])
  const crew = useMemo(() => [...(data?.creatures ?? []), ...(others.of === data ? others.crew : [])], [data, others])
  return { crew, isLoading: first.isLoading, error: first.data ? undefined : first.error, refetch: first.refetch }
}

export function useHousehold({ loadout, journey }: PlayerView): Household & Pick<ReturnType<typeof useWholeCrew>, 'isLoading' | 'error' | 'refetch'> {
  const whole = useWholeCrew()
  const { crew } = whole
  const expedition = useGetAdventureQuery(undefined, { skip: !journey.open.includes('adventure') }).data?.expedition
  const run = useGetTowerQuery(undefined, { skip: !journey.open.includes('tower') }).data?.run
  const busy = useMemo((): Busy => new Map<string, Excuse>([
    ...(run?.team ?? []).map(({ creatureId }) => [creatureId, EXCUSES.climbing] as const), ...(expedition?.team ?? []).map(({ creatureId }) => [creatureId, EXCUSES.ashore] as const),
    ...crew.filter(({ awayUntil }) => awayUntil).map(({ id }) => [id, EXCUSES.mill] as const),
  ]), [crew, expedition, run])
  return { ...whole, team: loadout, busy }
}

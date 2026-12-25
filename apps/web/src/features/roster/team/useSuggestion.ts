import { useState } from 'react'
import { api } from '../../../api/endpoints'
import { useAppDispatch } from '../../../app/store'
import { ROLES } from '../../../lib/game'
import { toast } from '../../../ui/toast'
import { sameTeam } from './lineupState'
import { guessOf, reasonFor, triosOf } from './suggest'
import type { Lineup } from './useLineup'

const ASKED = 6

// Guesses a few trios, the server tells what each does together
export function useSuggestion({ team, send, version }: Pick<Lineup, 'team' | 'send' | 'version'>) {
  const dispatch = useAppDispatch()
  const [busy, setBusy] = useState(false)

  const strongest = (role: (typeof ROLES)[number]) =>
    dispatch(api.endpoints.getRoster.initiate({ page: 1, sort: 'power', way: 'down', role }, { subscribe: false })).unwrap()
  const together = (ids: string[]) => dispatch(api.endpoints.getTeam.initiate(ids, { subscribe: false })).unwrap()

  async function suggest() {
    const asked = version()
    setBusy(true)
    try {
      const pools = await Promise.all(ROLES.map(strongest))
      const trios = triosOf(pools.map(({ creatures }) => creatures)).slice(0, ASKED)
      const known = await Promise.all(trios.map(async (trio) => ({ trio, view: await together(trio.map(({ id }) => id)) })))
      const [best] = known.sort((a, b) => guessOf(b.trio, b.view) - guessOf(a.trio, a.view))
      // The player went on without waiting
      if (!best || version() !== asked) return
      const ids = best.trio.map(({ id }) => id)
      if (sameTeam([...ids].sort(), [...team].sort())) return toast('This is already the best I can find')
      send({ type: 'set', team: ids }, reasonFor(best.trio, best.view))
    } catch {
      toast('Could not look through your Familiars just now', { tone: 'bad' })
    } finally {
      setBusy(false)
    }
  }
  return { suggest, busy }
}

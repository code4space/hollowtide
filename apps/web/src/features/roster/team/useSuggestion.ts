import { useState } from 'react'
import { api, type Outlook } from '../../../api/endpoints'
import { useAppDispatch } from '../../../app/store'
import { toast } from '../../../ui/toast'
import { sameTeam } from './lineupState'
import type { Lineup } from './useLineup'

// The server knows the rules, so it also knows a good team
export function useSuggestion({ team, send, version }: Pick<Lineup, 'team' | 'send' | 'version'>, outlook: Outlook, without: readonly string[]) {
  const dispatch = useAppDispatch()
  const [busy, setBusy] = useState(false)

  async function suggest() {
    if (busy) return
    const asked = version()
    setBusy(true)
    try {
      const { creatureIds, text } = await dispatch(api.endpoints.getSuggestion.initiate({ ...outlook, without: without.join() }, { subscribe: false })).unwrap()
      // The player went on without waiting
      if (version() !== asked) return
      if (!creatureIds.length) return toast(text)
      if (sameTeam([...creatureIds].sort(), [...team].sort())) return toast('This is already the best I can find')
      send({ type: 'set', team: creatureIds }, text)
    } catch {
      toast('Could not look through your Familiars just now', { tone: 'bad' })
    } finally {
      setBusy(false)
    }
  }
  return { suggest, busy }
}

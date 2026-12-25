import { useState } from 'react'
import {
  useCancelInviteMutation, useDeclineCallMutation, useInviteToDuelMutation, useJoinDuelMutation, useSearchDuelMutation, useStopSearchMutation,
} from '../../api/endpoints'

// One request and error at a time
export function useDuelLobby() {
  const [search, searching] = useSearchDuelMutation()
  const [stopSearch, stopping] = useStopSearchMutation()
  const [invite, inviting] = useInviteToDuelMutation()
  const [cancelInvite, cancelling] = useCancelInviteMutation()
  const [declineCall, declining] = useDeclineCallMutation()
  const [join, joining] = useJoinDuelMutation()
  const [error, setError] = useState<unknown>(null)
  const busy = [searching, stopping, inviting, cancelling, declining, joining].some(({ isLoading }) => isLoading)

  async function run(request: PromiseLike<{ error?: unknown }>) {
    setError((await request).error ?? null)
  }

  return { busy, error, run, search, stopSearch, invite, cancelInvite, declineCall, join }
}

export type LobbyActions = ReturnType<typeof useDuelLobby>

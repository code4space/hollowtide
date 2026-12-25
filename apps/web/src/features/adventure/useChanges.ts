import { useEffect, useState } from 'react'
import type { ExpeditionView, IslandView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { changesBetween, snapshotOf, type Snapshot } from './changes'

// Survives the trip to a battle and back
const lastSeen = new Map<string, Snapshot>()

export function useChanges(island: IslandView, expedition: ExpeditionView | null) {
  const snapshot = snapshotOf(island, expedition)
  const key = `${island.id}:${JSON.stringify(snapshot)}`
  const track = (before: Snapshot | undefined) => ({
    key, islandId: island.id, snapshot,
    ...changesBetween(before, snapshot),
  })
  const [state, setState] = useState(() => track(lastSeen.get(island.id)))
  if (state.key !== key) setState(track(state.islandId === island.id ? state.snapshot : lastSeen.get(island.id)))

  useEffect(() => {
    lastSeen.set(state.islandId, state.snapshot)
    if (state.windTurned) audio.play('wind')
  }, [state])

  return state
}

import type { DuelLobbyView } from '@hollowtide/contracts'
import type { LobbyActions } from './useDuelLobby'

export const CODE_LENGTH = 6

export interface LobbyProps {
  lobby: DuelLobbyView
  // Durations in the lobby count from here
  heardAt: number
  ready: boolean
  team: string[]
  actions: LobbyActions
  onStale: () => void
}

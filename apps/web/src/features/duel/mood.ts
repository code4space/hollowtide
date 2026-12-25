import type { DuelLobbyView } from '@hollowtide/contracts'
import type { Mood } from './scene/Challengers'

// What the corner opposite looks like
export function moodOf({ searching, calls, invite }: DuelLobbyView, running: boolean): Mood {
  if (running) return 'here'
  if (searching !== null) return 'search'
  if (calls.length || invite?.friend) return 'expected'
  return invite ? 'open' : 'none'
}

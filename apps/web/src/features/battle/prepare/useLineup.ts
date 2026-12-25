import { useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input'
import { inputMode } from '../../../input/mode'
import { TEAM_SIZE } from '../../../lib/game'
import { lineupReducer, type LineupEvent, type LineupState } from './lineupState'

const BERTH = '.berth-spot'
const TILE = '[data-testid="pick-tile"]:not(:disabled)'

// Follows the saved team until changed
export function useLineup(loadout: string[]) {
  const [changed, setChanged] = useState<LineupState | null>(null)
  const stage = useRef<HTMLElement>(null)
  const roster = useRef<HTMLDivElement>(null)
  const state = changed ?? { team: loadout.slice(0, TEAM_SIZE), open: null, incoming: null }

  function lead(to: HTMLElement | null, place: string, index = 0) {
    to?.scrollIntoView?.({ block: 'nearest' })
    if (inputMode() === 'keys') to?.querySelectorAll<HTMLElement>(place)[index]?.focus()
  }

  function send(event: LineupEvent) {
    const next = lineupReducer(state, event)
    audio.play(event.type === 'remove' ? 'debuff' : 'select')
    setChanged(next)
    if (next.incoming) lead(stage.current, BERTH)
    else if (event.type === 'berth' && next.open !== null) lead(roster.current, TILE)
    else if ((event.type === 'tile' || event.type === 'cancel') && state.open !== null) lead(stage.current, BERTH, state.open)
  }

  const choosing = state.open !== null || state.incoming !== null
  useBack(choosing ? () => send({ type: 'cancel' }) : null)
  return { ...state, send, stage, roster }
}

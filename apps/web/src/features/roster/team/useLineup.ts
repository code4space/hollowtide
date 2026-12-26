import { useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useBack, useShortcuts } from '../../../input'
import { inputMode } from '../../../input/mode'
import { TEAM_SIZE } from '../../../lib/game'
import { lineupReducer, sameTeam, type LineupEvent, type LineupState } from './lineupState'

const BERTH = '[data-berth]'
const TILE = '[data-testid="pick-tile"]'
const MEMORY = 20

// Who came and who went with the last change
interface Moves { joined: readonly string[]; left: { id: string; index: number } | null }
interface Draft extends Moves { state: LineupState; past: string[][]; note: string | null }

function soundOf(before: string[], after: string[]) {
  if (sameTeam(before, after)) return 'select'
  return after.length < before.length ? 'teamOut' : 'teamIn'
}
function movesBetween(before: string[], after: string[]): Moves {
  const index = before.findIndex((id) => !after.includes(id))
  return { joined: after.filter((id) => !before.includes(id)), left: index < 0 ? null : { id: before[index]!, index } }
}

// Follows the saved team until changed
export function useLineup(loadout: readonly string[]) {
  const [draft, setDraft] = useState<Draft | null>(null)
  // Grows with every change, for whoever answers late
  const changes = useRef(0)
  const stage = useRef<HTMLElement>(null)
  const dock = useRef<HTMLElement>(null)
  const roster = useRef<HTMLDivElement>(null)
  const { state, past, note, joined, left }: Draft = draft ?? { state: { team: loadout.slice(0, TEAM_SIZE), open: null, incoming: null }, past: [], note: null, joined: [], left: null }

  function change(to: Draft) {
    changes.current++
    setDraft(to)
  }

  function lead(to: HTMLElement | null, place: string, index = 0) {
    to?.scrollIntoView?.({ block: 'nearest' })
    if (inputMode() === 'keys') to?.querySelectorAll<HTMLElement>(place)[index]?.focus()
  }

  function send(event: LineupEvent, why: string | null = null) {
    const next = lineupReducer(state, event)
    const moved = !sameTeam(next.team, state.team)
    audio.play(soundOf(state.team, next.team))
    change({
      state: next, past: moved ? [...past, state.team].slice(-MEMORY) : past, note: why ?? (moved ? null : note),
      ...(moved ? movesBetween(state.team, next.team) : { joined, left }),
    })
    // The focus only follows a question, never a pick
    if (event.type === 'berth' && next.open !== null) lead(roster.current, TILE)
    else if (event.type === 'cancel' && state.open !== null) lead(dock.current ?? stage.current, BERTH, state.open)
  }

  function undo() {
    const last = past.at(-1)
    if (!last) return
    audio.play(soundOf(state.team, last))
    change({ state: { team: last, open: null, incoming: null }, past: past.slice(0, -1), note: null, ...movesBetween(state.team, last) })
  }

  return { ...state, note, joined, left, send, undo, canUndo: past.length > 0, version: () => changes.current, stage, dock, roster }
}
export type Lineup = ReturnType<typeof useLineup>

// Belongs inside the dialog, if there is one
export function useLineupKeys({ team, open, incoming, send, undo }: Pick<Lineup, 'team' | 'open' | 'incoming' | 'send' | 'undo'>) {
  useBack(open !== null || incoming !== null ? () => send({ type: 'cancel' }) : null)
  const press = (index: number) => () => { if (index < team.length) send({ type: 'berth', index }) }
  useShortcuts({
    1: { label: 'Swap the first', run: press(0) },
    2: { label: 'Swap the second', run: press(1) },
    3: { label: 'Swap the third', run: press(2) },
    u: { label: 'Take back the last change', run: undo },
  }, { title: 'Your team' })
}

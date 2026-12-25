import { TEAM_SIZE } from '../../../lib/game'

export interface LineupState {
  team: string[]
  // Berth waiting for somebody new
  open: number | null
  // Waits for a berth in a full team
  incoming: string | null
}

// The server turns away two of a kind, so a twin gives way
interface Newcomer { id: string; twin?: string }
export type LineupEvent =
  | { type: 'tile' } & Newcomer
  | { type: 'drop'; index: number } & Newcomer
  | { type: 'berth'; index: number }
  | { type: 'remove'; id: string }
  | { type: 'set'; team: string[] }
  | { type: 'cancel' }

const at = (team: string[], index: number, id: string) => team.map((member, berth) => (berth === index ? id : member))
const trade = (team: string[], a: number, b: number) => at(at(team, a, team[b]!), b, team[a]!)
const settled = (team: string[]): LineupState => ({ team, open: null, incoming: null })

// Puts somebody into one place, whoever stood there leaves
export function seat(team: string[], index: number, { id, twin }: Newcomer): string[] {
  const from = team.indexOf(twin && team.includes(twin) ? twin : id)
  const taken = index < team.length
  if (from >= 0) return taken ? trade(at(team, from, id), from, index) : at(team, from, id)
  return taken ? at(team, index, id) : [...team, id].slice(0, TEAM_SIZE)
}

function onTile(state: LineupState, { id, twin }: Newcomer): LineupState {
  const { team, open, incoming } = state
  const asked = open !== null && open < team.length && team[open] !== id
  if (asked) return settled(seat(team, open, { id, twin }))
  if (team.includes(id)) return settled(team.filter((member) => member !== id))
  if ((twin && team.includes(twin)) || team.length < TEAM_SIZE) return settled(seat(team, team.length, { id, twin }))
  return { ...state, incoming: incoming === id ? null : id }
}

function onBerth(state: LineupState, index: number): LineupState {
  const { team, open, incoming } = state
  if (incoming && index < team.length) return settled(at(team, index, incoming))
  if (open === index) return settled(team)
  // two berths in a row trade places
  if (open !== null && open < team.length && index < team.length) return settled(trade(team, open, index))
  return { ...state, open: index, incoming: null }
}

export function lineupReducer(state: LineupState, event: LineupEvent): LineupState {
  switch (event.type) {
    case 'tile': return onTile(state, event)
    case 'drop': return settled(seat(state.team, event.index, event))
    case 'berth': return onBerth(state, event.index)
    case 'remove': return settled(state.team.filter((member) => member !== event.id))
    case 'set': return settled(event.team.slice(0, TEAM_SIZE))
    case 'cancel': return settled(state.team)
  }
}

export const sameTeam = (a: readonly string[], b: readonly string[]) => a.join() === b.join()
// Counted from 1, null for everybody else
export const placeOf = (team: readonly string[], id: string) => (team.includes(id) ? team.indexOf(id) + 1 : null)

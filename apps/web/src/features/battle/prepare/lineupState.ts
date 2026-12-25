import { TEAM_SIZE } from '../../../lib/game'

export interface LineupState {
  team: string[]
  // Berth waiting for somebody new
  open: number | null
  // Waits for a berth in a full team
  incoming: string | null
}

export type LineupEvent =
  | { type: 'tile'; id: string }
  | { type: 'berth'; index: number }
  | { type: 'remove'; id: string }
  | { type: 'cancel' }

const at = (team: string[], index: number, id: string) => team.map((member, berth) => (berth === index ? id : member))
const settled = (team: string[]): LineupState => ({ team, open: null, incoming: null })

function onTile(state: LineupState, id: string): LineupState {
  const { team, open, incoming } = state
  if (team.includes(id)) return settled(team.filter((member) => member !== id))
  if (open !== null && open < team.length) return settled(at(team, open, id))
  if (team.length < TEAM_SIZE) return settled([...team, id])
  return { ...state, incoming: incoming === id ? null : id }
}

function onBerth(state: LineupState, index: number): LineupState {
  const { team, open, incoming } = state
  if (incoming && index < team.length) return settled(at(team, index, incoming))
  if (open === index) return settled(team)
  // two berths in a row trade places
  if (open !== null && open < team.length && index < team.length) return settled(at(at(team, open, team[index]!), index, team[open]!))
  return { ...state, open: index, incoming: null }
}

export function lineupReducer(state: LineupState, event: LineupEvent): LineupState {
  switch (event.type) {
    case 'tile': return onTile(state, event.id)
    case 'berth': return onBerth(state, event.index)
    case 'remove': return settled(state.team.filter((member) => member !== event.id))
    case 'cancel': return settled(state.team)
  }
}

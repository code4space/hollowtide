import { createContext, use } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { TEAM_SIZE } from '../../../lib/game'
import type { OwnShape } from '../lineups/useOwnShape'
import type { Lineup } from '../team/useLineup'
import { twinIn, type Member } from '../team/useTeam'
import type { Gaze } from './gaze'
import { obstacleOf, type Foes, type Obstacle, type Unavailable } from './outlook'
import type { Scouting } from './useScout'

export type Fit = 'wide' | 'middle' | 'narrow'

export interface CrewModel {
  lineup: Lineup
  members: Member[]
  scouting: Scouting
  shape: OwnShape
  gaze: Gaze
  unavailable: Unavailable
  foes?: Foes
  fit: Fit
}
const CrewContext = createContext<CrewModel | null>(null)
export const CrewProvider = CrewContext.Provider

export function useCrew(): CrewModel {
  const model = use(CrewContext)
  if (!model) throw new Error('Only inside a Crew')
  return model
}

// Level and power as they count in this place
export const figuresOf = ({ lookFor }: Scouting, creature: CreatureView): { level: number; power: number } => lookFor(creature.id)?.numbers ?? creature

export interface Plan {
  // What the button says, and what it does
  label: string
  run: () => void
  obstacle?: Obstacle
  twin?: string
}

// What picking this one would do right now
export function planFor({ lineup, members, scouting, unavailable }: CrewModel, creature: CreatureView): Plan {
  const { team, open, send } = lineup
  const { id } = creature
  const nameAt = (index: number) => members[index]?.data?.species.name ?? 'it'
  const twin = twinIn(members, creature)
  const obstacle = team.includes(id) ? undefined : obstacleOf(unavailable, creature)
  const plain = (label: string): Plan => ({ label, run: () => send({ type: 'tile', id, twin }), obstacle, twin })
  if (obstacle) return { label: 'Cannot come', run: () => undefined, obstacle }
  if (open !== null && open < team.length) return team[open] === id ? plain('Let it stay') : plain(team.includes(id) ? `Trade places with ${nameAt(open)}` : `Bring it for ${nameAt(open)}`)
  if (team.includes(id)) return plain('Take it out')
  if (twin) return plain(`Swap with your other ${creature.species.name}`)
  if (team.length < TEAM_SIZE) return plain('Bring it along')
  const look = scouting.lookFor(id)
  const best = look && look.best !== null ? look.swaps[look.best] : undefined
  if (!best?.leaves || scouting.stale) return plain('Bring it along')
  return { label: `Bring it for ${best.leaves.name}`, run: () => send({ type: 'drop', index: best.place, id }) }
}

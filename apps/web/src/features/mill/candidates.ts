import type { CreatureView, Element, ProgramId } from '@hollowtide/contracts'
import { roomFor, topOf } from './experience'
import { knowsItAll, type Excuse } from './words'

export interface Candidate {
  creature: CreatureView
  // The strongest it could learn from
  teacher: CreatureView | null
  inTeam: boolean
  // Why it cannot go
  reason: Excuse | null
}

// Whoever is out already
export type Busy = ReadonlyMap<string, Excuse>
export interface Household { crew: readonly CreatureView[]; team: readonly string[]; busy: Busy }

// The strongest at home, never the learner itself
export const teacherOf = (crew: readonly CreatureView[], learner?: string): CreatureView | null =>
  crew.reduce<CreatureView | null>((best, one) => (one.id === learner || one.awayUntil || (best && best.level >= one.level) ? best : one), null)

const levelsLeft = ({ creature, teacher }: Candidate) => Math.max(0, topOf(creature, teacher?.level ?? 0) - creature.level)
const lastForTeam = (one: Candidate, other: Candidate) => Number(one.inTeam) - Number(other.inTeam)

type Order = (one: Candidate, other: Candidate) => number
// Who gains most comes first
const ORDERS: Record<ProgramId, (wanted: Element | null) => Order> = {
  wheel: () => (one, other) => levelsLeft(other) - levelsLeft(one) || lastForTeam(one, other) || one.creature.level - other.creature.level,
  errands: (wanted) => {
    const isWanted = ({ creature }: Candidate) => Number(wanted !== null && creature.species.elements.includes(wanted))
    return (one, other) => isWanted(other) - isWanted(one) || lastForTeam(one, other) || one.creature.level - other.creature.level
  },
  songs: () => (one, other) => one.creature.mastery.rank - other.creature.mastery.rank || lastForTeam(one, other) || other.creature.level - one.creature.level,
}

export function candidatesFor(program: ProgramId, { crew, team, busy }: Household, wanted: Element | null = null): Candidate[] {
  const all = crew.map((creature): Candidate => {
    const teacher = teacherOf(crew, creature.id)
    const full = program === 'wheel' && roomFor(creature, teacher?.level ?? 0) === 0
    return { creature, teacher, inTeam: team.includes(creature.id), reason: busy.get(creature.id) ?? (full ? knowsItAll(creature, teacher) : null) }
  })
  return all.sort((one, other) => Number(one.reason !== null) - Number(other.reason !== null) || ORDERS[program](wanted)(one, other))
}

// Nobody is taken out of the team without being asked for
export const bestOf = (candidates: readonly Candidate[]) => candidates.find(({ reason, inTeam }) => !reason && !inTeam) ?? candidates.find(({ reason }) => !reason) ?? null

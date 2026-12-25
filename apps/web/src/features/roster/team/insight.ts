import type { CreatureView, Element, Role, TeamView } from '@hollowtide/contracts'
import { ROLES, TEAM_SIZE } from '../../../lib/game'

// How many members each element hurts
export function weaknessesOf(team: readonly CreatureView[]) {
  const hurt = new Map<Element, string[]>()
  for (const { species } of team) {
    for (const element of species.weakTo) hurt.set(element, [...(hurt.get(element) ?? []), species.name])
  }
  return [...hurt].sort(([, a], [, b]) => b.length - a.length)
}

export interface Warning {
  id: string
  text: string
  // The filter that helps
  seek?: Role
}
const FAR_BEHIND = 12
const MISSING: Record<Role, string> = {
  Tanker: 'No Tanker. Nobody stands in front.',
  Combat: 'No Combat. Fights will take long.',
  Support: 'No Support. Nobody mends or shields.',
}

export function warningsOf(team: readonly CreatureView[]): Warning[] {
  if (team.length < TEAM_SIZE) return []
  const shared = weaknessesOf(team).filter(([, names]) => names.length === team.length)
  const missing = ROLES.filter((role) => !team.some(({ species }) => species.role === role))
  const strongest = Math.max(...team.map(({ level }) => level))
  const behind = team.filter(({ level }) => strongest - level >= FAR_BEHIND)
  return [
    ...missing.map((role): Warning => ({ id: `no${role}`, text: MISSING[role], seek: role })),
    ...shared.map(([element]): Warning => ({ id: `weak-${element}`, text: `All three fear ${element}.` })),
    ...behind.map(({ id, species, level }): Warning => ({ id: `behind-${id}`, text: `${species.name} is ${strongest - level} levels behind.` })),
  ]
}

const nameOf = (label: string) => label.split(': ')[0]!
const helpOf = (view: TeamView | undefined) => (view ? [...view.bonuses.map(nameOf), ...view.bonds.map(({ name }) => name)] : [])
const without = (names: string[], others: string[]) => [...new Set(names)].filter((name) => !others.includes(name))

export interface Change { gained: string[]; lost: string[]; power: number }
export const powerOf = (team: readonly CreatureView[]) => team.reduce((sum, { power }) => sum + power, 0)

export function changeBetween(before: TeamView | undefined, after: TeamView | undefined): Omit<Change, 'power'> {
  const [had, has] = [helpOf(before), helpOf(after)]
  return { gained: without(has, had), lost: without(had, has) }
}

// Whose place a newcomer would take
export function placeFor(team: readonly CreatureView[], newcomer: CreatureView): number {
  const twin = team.findIndex(({ species }) => species.id === newcomer.species.id)
  if (twin >= 0) return twin
  if (team.length < TEAM_SIZE) return team.length
  const withRole = (role: Role) => team.filter(({ species }) => species.role === role)
  const alike = withRole(newcomer.species.role)
  // A doubled role is missed least
  const doubled = team.filter(({ species }) => withRole(species.role).length > 1)
  const [weakest] = [...([alike, doubled].find(({ length }) => length > 0) ?? team)].sort((a, b) => a.power - b.power)
  return team.indexOf(weakest!)
}

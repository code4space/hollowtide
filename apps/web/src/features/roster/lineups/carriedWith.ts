import type { CaptainSheet, CommandId, LineupView } from '@hollowtide/contracts'

export type Suited = LineupView['commands']

// What suits the plan comes first, the rest stays as it was
export function carriedWith(suited: Suited, { commands, slots }: CaptainSheet): CommandId[] {
  const known = commands.filter((command) => command.known).map(({ id }) => id)
  const chosen = commands.filter((command) => command.chosen).map(({ id }) => id)
  return [...new Set([...suited.map(({ id }) => id).filter((id) => known.includes(id)), ...chosen])].slice(0, slots)
}

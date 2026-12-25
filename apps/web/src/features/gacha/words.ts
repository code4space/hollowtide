import type { EncounterView, Meeting } from '@hollowtide/contracts'

export const MEETING_WORDS: Record<Meeting, string> = {
  new: 'Never met before.',
  known: 'You have met before.',
  crew: 'You have one. A second brings a star or shards.',
}

const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
export const countOf = (many: number) => COUNTS[many] ?? String(many)

// Mossling, Dewmote and Sporrow
export function namesOf(guests: readonly EncounterView[]): string {
  const names = guests.map(({ species }) => species.name)
  return names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

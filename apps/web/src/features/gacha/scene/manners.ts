export const MANNERS = ['kick', 'sneeze', 'bite'] as const
export type Manner = (typeof MANNERS)[number]

// Chosen after the server has answered, only for the joke
export function mannerFor(encounterId: string, failedThrows: number): Manner {
  const sum = [...encounterId].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return MANNERS[(sum + failedThrows) % MANNERS.length]!
}

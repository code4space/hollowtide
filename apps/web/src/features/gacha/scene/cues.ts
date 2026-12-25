import type { Charm, Role, Tier } from '@hollowtide/contracts'

export interface GuestLook { id: string; sprite: string; role: Role; tier: Tier }
export const MANNERS = ['kick', 'sneeze', 'bite'] as const
export type Manner = (typeof MANNERS)[number]

// What the glade is told to show
export type Cue =
  | { kind: 'empty' }
  | { kind: 'searching' }
  | { kind: 'stirring'; guest: GuestLook; lasts: number }
  | { kind: 'here'; guest: GuestLook }
  | { kind: 'offered'; guest: GuestLook; charm: Charm; lasts: number }
  // The light beats three times, whatever the answer will be
  | { kind: 'bond'; guest: GuestLook; charm: Charm; beat: number; lasts: number }
  | { kind: 'friends'; guest: GuestLook; charm: Charm }
  | { kind: 'refused'; guest: GuestLook; charm: Charm; manner: Manner }

// Chosen after the server has answered, only for the joke
export function mannerFor(encounterId: string, failedThrows: number): Manner {
  const sum = [...encounterId].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return MANNERS[(sum + failedThrows) % MANNERS.length]!
}

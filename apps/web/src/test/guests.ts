import type { Charm, EncounterView, GachaState, ThrowResult, Tier } from '@hollowtide/contracts'
import { player, species } from './fixtures'

export const makeGuest = (tier: Tier, patch: Partial<EncounterView> = {}): EncounterView => ({
  id: `guest-${tier}`, species: { ...species, tier, name: `Testkin ${tier}` }, epithet: 'Always On Time', rumour: 'Somebody waters the tests.', meeting: 'new',
  failedThrows: 0, chances: { reed: 40, shell: 60, pearl: 80, moon: 100 }, ...patch,
})

export const makeGlade = (guests: EncounterView[], patch: Partial<GachaState> = {}): GachaState => ({
  encounter: guests[0] ?? null, guests, balances: player.balances, partySize: 5, pity: { drawsSinceRare: 3, guaranteedAt: 30, rareTier: 6 }, ...patch,
})

export const makeAnswer = (caught: boolean, state: GachaState, patch: Partial<ThrowResult> = {}): ThrowResult => ({ caught, chance: 40, creature: null, duplicate: null, state, ...patch })

// What a refusal leaves behind
export const refusedOnce = (guest: EncounterView, gain = 5): EncounterView => ({
  ...guest, failedThrows: guest.failedThrows + 1,
  chances: Object.fromEntries(Object.entries(guest.chances).map(([charm, chance]) => [charm, Math.min(100, chance + gain)])) as Record<Charm, number>,
})

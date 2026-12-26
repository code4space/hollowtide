import type { ApproachView, ChanceView, Charm, EncounterView, GachaState, OddsResponse, OfferResult, RingView, Tier } from '@hollowtide/contracts'
import { player, species } from './fixtures'

const CHANCES: Record<Charm, ChanceView> = { reed: { least: 20, best: 50 }, shell: { least: 25, best: 62.5 }, pearl: { least: 56, best: 80 }, moon: { least: 100, best: 100 } }

export const makeGuest = (tier: Tier, patch: Partial<EncounterView> = {}): EncounterView => ({
  id: `guest-${tier}`, species: { ...species, tier, name: `Testkin ${tier}` }, epithet: 'Always On Time', rumour: 'Somebody waters the tests.', meeting: 'new', nature: 'playful',
  refusals: 0, attempts: tier <= 4 ? 4 : 3, base: 20, parts: [{ id: 'base', name: 'This kind', factor: 1 }], chances: CHANCES, approach: null, trail: false, favoured: false, ...patch,
})

export const makeRing = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 600, meets, perfect: 80, good: 200, pace: 'even', decoy: false, hold: null, ...patch })
export const makeApproach = (charm: Charm = 'reed'): ApproachView => ({ charm, rings: charm === 'moon' ? [] : [makeRing(700), makeRing(1500)], length: 2000, breath: null })
export const baited = (guest: EncounterView, charm: Charm = 'reed'): EncounterView => ({ ...guest, approach: makeApproach(charm) })

export const makeGlade = (guest: EncounterView | null, patch: Partial<GachaState> = {}): GachaState => ({
  encounter: guest, balances: player.balances, waiting: 0, pity: { drawsSinceRare: 3, guaranteedAt: 30, rareTier: 6, chance: 6 },
  lures: [{ charm: 'reed', cost: 4, text: 'Calls anybody', shift: null }, { charm: 'shell', cost: 3, text: 'More of tiers 3 to 5, fewer rare ones', shift: { from: 45, to: 62 } }, { charm: 'pearl', cost: 3, text: 'More of tier 5 and up', shift: { from: 12, to: 22 } }],
  trails: [], favoured: { elements: ['ember', 'frost'], endsAt: '2099-01-01T00:00:00Z' }, standing: { kinds: 9, tier: 6, next: { tier: 7, at: 14 }, newcomer: 0 }, ...patch,
})

export const makeAnswer = (caught: boolean, state: GachaState, patch: Partial<OfferResult> = {}): OfferResult => ({
  caught, escaped: false, chance: 40, touches: [], quality: 50, mended: null, creature: null, duplicate: null, consolation: {}, state, ...patch,
})

// What a refusal leaves behind
export const refusedOnce = (guest: EncounterView, gain = 5): EncounterView => ({
  ...guest, refusals: guest.refusals + 1, approach: null,
  chances: Object.fromEntries(Object.entries(guest.chances).map(([charm, { least, best }]) => [charm, { least: Math.min(100, least + gain), best: Math.min(100, best + gain) }])) as Record<Charm, ChanceView>,
})

export const makeOdds = (patch: Partial<OddsResponse> = {}): OddsResponse => ({
  encounter: [{ tier: 3, chance: 60, speciesCount: 4, kindsNeeded: 0 }, { tier: 6, chance: 30, speciesCount: 2, kindsNeeded: 6 }, { tier: 7, chance: 10, speciesCount: 1, kindsNeeded: 14 }],
  catch: [{ tier: 6, base: 12, attempts: 3, chances: { reed: { least: 12, best: 30 }, shell: { least: 15, best: 37.5 }, pearl: { least: 33.6, best: 48 }, moon: { least: 100, best: 100 } } }],
  charms: { reed: { factor: 1, text: 'Everyday bait' }, shell: { factor: 1.25, text: 'Works 25% better' }, pearl: { factor: 1.6, text: 'Forgives a miss' }, moon: { factor: 1, text: 'Nobody has ever said no to one' } },
  approach: { least: 1, best: 2.5, tune: 3 }, pity: { guaranteedAt: 30, rareTier: 6, growsFrom: 15, growsBy: 4 },
  trust: 25, standing: { perKind: 1, upTo: 30 }, company: 10, cap: 95, trailChance: 20, favouredFactor: 2, trailTrust: 2, newcomer: { until: 3, least: 60, best: 90 }, ...patch,
})

import type { ApproachView, CallResult, ChanceView, Charm, DuplicateView, EncounterView, GachaState, OddsResponse, OfferResult, PlaceView, RingView, Tier } from '@hollowtide/contracts'
import { player, species } from './fixtures'

const CHANCES: Record<Charm, ChanceView> = { reed: { least: 20, best: 50 }, shell: { least: 25, best: 62.5 }, pearl: { least: 56, best: 80 }, moon: { least: 100, best: 100 } }

export const makeGuest = (tier: Tier, patch: Partial<EncounterView> = {}): EncounterView => ({
  id: `guest-${tier}`, species: { ...species, tier, name: `Testkin ${tier}` }, epithet: 'Always On Time', rumour: 'Somebody waters the tests.', meeting: 'new', befriended: patch.meeting === 'crew', nature: 'playful',
  refusals: 0, attempts: tier <= 4 ? 4 : 3, base: 20, parts: [{ id: 'base', name: 'This kind', factor: 1 }], chances: CHANCES, approach: null, trail: false, favoured: false, place: 'glade', grown: null, ...patch,
})
export const makeDuplicate = (patch: Partial<DuplicateView> = {}): DuplicateView => ({
  starGained: false, shards: 0, dust: 10, echoes: 2, rankUp: null, mastery: { family: 4, rank: 0, name: 'Stranger', echoes: 2, earned: 2, next: 3, gifts: [], sources: [] }, ...patch,
})

export const makeRing = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 600, meets, perfect: 80, good: 200, pace: 'even', decoy: false, hold: null, ...patch })
export const makeApproach = (charm: Charm = 'reed'): ApproachView => ({ charm, rings: charm === 'moon' ? [] : [makeRing(700), makeRing(1500)], length: 2000, breath: null })
export const baited = (guest: EncounterView, charm: Charm = 'reed'): EncounterView => ({ ...guest, approach: makeApproach(charm) })

export const makePlace = (id: PlaceView['id'] = 'glade', patch: Partial<PlaceView> = {}): PlaceView => ({
  id, name: 'The Reed Hollow', where: 'The home shore', tagline: 'Everybody passes through here once.', elements: ['bloom', 'stone', 'ember', 'venom'], open: true, opensWith: null,
  habit: { id: 'patience', name: 'Patience', text: 'Everybody stays for one more attempt here' }, rare: 4, grown: 0.8, kinds: { all: 32, befriended: 3, onlyHere: [] },
  passing: { species: null, endsAt: '2099-01-01T00:00:00Z' }, lens: null, look: true, arrival: null, ...patch,
})

export const makeGlade = (guest: EncounterView | null, patch: Partial<GachaState> = {}): GachaState => ({
  place: 'glade', places: [makePlace()], shadows: null, encounter: guest, balances: player.balances, waiting: 0, pity: { drawsSinceRare: 3, guaranteedAt: 30, rareTier: 6, chance: 6 },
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
  places: [{ id: 'glade', name: 'The Reed Hollow', encounter: [{ tier: 3, chance: 60, speciesCount: 4 }, { tier: 6, chance: 30, speciesCount: 2 }, { tier: 7, chance: 10, speciesCount: 1 }], grown: { chance: 0.8, last: 20 } }],
  kindsNeeded: [{ tier: 3, kinds: 0 }, { tier: 6, kinds: 6 }, { tier: 7, kinds: 14 }], factors: { favoured: 2, fresh: 1.5, passing: 3, lens: 2.5 },
  kin: { owned: 15, perRank: 5, glowPerRank: 4 }, mate: { touch: 'good', text: 'Good on every ring, never Perfect' },
  catch: [{ tier: 6, base: 12, attempts: 3, chances: { reed: { least: 12, best: 30 }, shell: { least: 15, best: 37.5 }, pearl: { least: 33.6, best: 48 }, moon: { least: 100, best: 100 } } }],
  charms: { reed: { factor: 1, text: 'Everyday bait' }, shell: { factor: 1.25, text: 'Works 25% better' }, pearl: { factor: 1.6, text: 'Forgives a miss' }, moon: { factor: 1, text: 'Nobody has ever said no to one' } },
  approach: { least: 1, best: 2.5, tune: 3 }, pity: { guaranteedAt: 30, rareTier: 6, growsFrom: 15, growsBy: 4 },
  trust: 25, standing: { perKind: 1, upTo: 30 }, company: 10, cap: 95, trailChance: 20, trailTrust: 2, newcomer: { until: 3, least: 60, best: 90 }, ...patch,
})

// The three places, all of them open unless a test closes one
export const makePlaces = (patches: Partial<Record<PlaceView['id'], Partial<PlaceView>>> = {}): PlaceView[] => [
  makePlace('glade', patches.glade),
  makePlace('stair', { name: 'The Sunken Stair', where: 'Under Lanternmire', elements: ['tide', 'frost', 'gloom'], habit: { id: 'shadows', name: 'Two Shadows', text: 'Two rise together, and you call one of them' }, ...patches.stair }),
  makePlace('orrery', { name: 'The Broken Orrery', where: 'A cliff of the Vane', elements: ['gale', 'spark', 'lumen'], habit: { id: 'lens', name: 'The Lens', text: 'Point it at gale, spark or lumen' }, ...patches.orrery }),
]
export const makeShadows = (tier: Tier = 3): NonNullable<GachaState['shadows']> => ({
  id: 'pair-1', tier,
  options: [
    { index: 0, elements: ['frost'], sprite: 'erminkle', meeting: 'new', hint: 'Something says after you.' },
    { index: 1, elements: ['gloom'], sprite: 'mopewing', meeting: 'crew', hint: 'The lamps went out by themselves.' },
  ],
})
export const makeCall = (outcome: CallResult['outcome'], state: GachaState, patch: Partial<CallResult> = {}): CallResult => ({
  guest: { species: { ...species, name: 'Testkin' }, meeting: 'crew', grown: false, trail: false }, outcome, offers: [], duplicate: null, spent: { draw: 1 }, stop: null, state, ...patch,
})

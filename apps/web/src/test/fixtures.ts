import { vi } from 'vitest'
import { EVERY_FEATURE } from '../features/guide/features'
import type {
  Balances, BattleView, CaptainSheet, CaptainView, CommandInfo, CommandView, CompanionView, CoveView, CreatureView, DuelLobbyView, DuelStep, DuelView, Feature, FriendsView, GuideView, JourneyStepView, LiveEvent, LookView, PlayerView,
  SpeciesView, SwapView, TeamReport, UnitView,
} from '@hollowtide/contracts'

export const balances: Balances = {
  draw: 4, dust: 300, shard: 12, reed: 5, shell: 3, pearl: 1, moon: 0, bell: 1, wick: 0, glass: 0, feather: 0, drop: 0,
  plum: 2, kelp: 1, nut: 0, root: 0, mint: 0, ribbon: 1, marble: 0, whistle: 0, pebble: 0, posy: 0, amber: 0, notes: 0, log: 0, memoir: 0,
}

export const player: PlayerView = {
  id: 'p1', username: 'Marlow', trainerLevel: 3, trainerExp: 20, trainerExpToNext: 100,
  balances,
  creatureCount: 3, needsStarter: false, loadout: ['c1'], record: { wins: 2, losses: 1 }, title: null, flag: null, goalsReady: 0, towerBest: 0, storyFinished: false,
  // The guide is behind this player
  journey: { step: null, open: [...EVERY_FEATURE] },
}

// Somebody in the middle of the guide
export const learner = (open: Feature[], step: Partial<JourneyStepView> = {}): PlayerView => ({
  ...player,
  journey: { open, step: { id: 'landing', at: 4, of: 11, title: 'A Landing', task: 'Win the first fight', tip: 'Go on.', to: '/adventure', progress: 0, target: 1, ...step } },
})
export const guideFor = ({ journey }: PlayerView, opensWith = 'Win the first fight'): GuideView => ({
  journey,
  lessons: [
    { id: 'ashore', title: 'Ashore', text: ['Walk about.'], feature: 'cove', state: 'done' },
    { id: 'landing', title: 'A Landing', text: ['Hits chip away Guard.'], feature: 'adventure', state: 'now' },
    { id: 'company', title: 'A Friend', text: [], feature: 'encounter', state: 'ahead' },
  ],
  locks: EVERY_FEATURE.filter((feature) => !journey.open.includes(feature)).map((feature) => ({ feature, name: feature, opensWith })),
})

export const species: SpeciesView = {
  id: 4, name: 'Testkin', sprite: 'cinderkid', elements: ['ember'], role: 'Combat', tier: 3,
  base: { hp: 100, atk: 60, def: 50, spd: 70 }, weakTo: ['tide'], resists: ['bloom'], source: 'wild', stage: { at: 1, of: 2 },
}

export const creature: CreatureView = {
  id: 'c1', gist: 'Strikes hard: burns foes.', talents: ['burn'], species, level: 12, exp: 30, expToNext: 100, levelCap: 30, star: 1, maxStar: 5, starUpCost: 20,
  temperament: { id: 'fierce', name: 'Fierce', up: 'atk', down: 'def' },
  stats: { hp: 120, atk: 80, def: 60, spd: 75 }, power: 335,
  skills: [{ id: 's1', name: 'Ember', description: 'Burns a foe.', rank: 1, maxRank: 5, slot: 'element', cooldown: 2, target: 'enemy', element: 'ember', signature: false, rankBonus: 8, grows: null, unlocksAt: null, upgradeCost: 40, facts: [{ icon: 'damage', text: '100% damage' }],
    next: { rank: 2, dust: 40, echoes: 0, grows: [{ icon: 'damage', label: 'Damage', from: '100%', to: '108%' }], opens: null },
    rungs: [{ rank: 3, name: 'New touch', text: 'Burns a turn longer', reached: false }, { rank: 5, name: 'Mastery', text: 'Also chips Guard', reached: false }] }],
  ultimate: { id: 'nova', name: 'Nova', description: 'A huge strike.', target: 'enemy', element: 'ember', facts: [{ icon: 'damage', text: '240% damage' }], training: 0 },
  passive: { name: 'Blaze', description: 'Hits harder when hurt.' },
  trait: { name: 'Fever', description: 'Fights harder when hurt.' }, wins: 6,
  starNext: { star: 2, shards: 20, levelCap: { from: 30, to: 60 }, stats: { from: { hp: 120, atk: 80, def: 60, spd: 75 }, to: { hp: 125, atk: 83, def: 62, spd: 78 } }, opens: null },
  starRungs: [], origin: null, mastery: { family: 4, rank: 0, echoes: 0 }, awayUntil: null,
  bond: { affinity: 32, rank: 1, rankName: 'Curious', from: 20, next: 60, nature: 'playful', mood: 'content', look: { skin: false, accessory: false, voice: false } },
  evolutions: [{
    speciesId: 5, species: null, whisper: 'The horns are winning.', ready: false, changes: null, trial: null,
    needs: [
      { kind: 'level', text: 'Reach level 16', known: true, met: false, progress: 12, target: 16, cost: null },
      { kind: 'keepsake', text: 'It wants something clear.', known: false, met: false, progress: 0, target: 0, cost: null },
    ],
  }],
}

// A team without news, and somebody who changes nothing
export const makeReport = (patch: Partial<TeamReport> = {}): TeamReport => ({
  bonuses: [], bonds: [], gap: null, covers: [], fears: [], worries: [], talents: [], power: 900, speed: 70, ...patch,
})
export const makeSwap = (place: number, leaves: SwapView['leaves'], patch: Partial<SwapView> = {}): SwapView => ({
  place, leaves, gains: [], losses: [], power: 0, speed: 0, verdict: 'even', why: 'Changes little.', ...patch,
})
export const makeLook = (id: string, patch: Partial<LookView> = {}): LookView => ({
  id, numbers: { level: creature.level, stats: creature.stats, power: creature.power, best: { hp: 200, atk: 100, def: 100, spd: 100 } },
  strong: [], wary: [], fits: false, links: [], swaps: [makeSwap(0, null)], best: 0, ...patch,
})
// What a scout was asked for
export const scoutedIds = ({ url }: Request, name: 'team' | 'looks') => new URL(url).searchParams.get(name)?.split(',').filter(Boolean) ?? []

export function makeUnit(id: string, side: 0 | 1, patch: Partial<UnitView> = {}): UnitView {
  return {
    id, side, boss: false, part: false, name: id, level: 10, sprite: 'cinderkid', elements: ['ember'], role: 'Combat', tier: 2, nature: 'playful', look: null, rank: 0,
    hp: 100, maxHp: 100, barrier: 0, guard: 2, maxGuard: 3,
    broken: false, stats: { atk: 50, def: 40, spd: 60 }, weakTo: ['tide'], resists: [], status: null, conditions: [],
    trait: { name: 'Fever', description: 'Fights harder when hurt.' }, passive: { name: 'Blaze', description: 'Hits harder when hurt.' },
    effects: { taunting: false, anchored: false, extraTurn: false, hidden: false, coveredBy: null, nextHit: null, chain: 0 },
    skills: [{ id: 'ember', name: 'Ember', description: 'Burns a foe.', target: 'enemy', element: 'ember', slot: 'element', signature: false, cooldown: 2, cooldownLeft: 0, facts: [{ icon: 'damage', text: '100% damage' }] }],
    ultimate: { id: 'nova', name: 'Nova', description: 'A huge strike.', target: 'enemy', element: 'ember', facts: [{ icon: 'damage', text: '240% damage' }], training: 0 },
    intent: null,
    ...patch,
  }
}

export function makeBattle(patch: Partial<BattleView> = {}): BattleView {
  return {
    id: 'b1', mode: 'normal', version: 1, round: 1, activeUnit: 'hero', order: ['hero', 'foe', 'tank'], nextOrder: ['hero', 'foe', 'tank'],
    units: [
      makeUnit('hero', 0),
      makeUnit('foe', 1, { intent: { label: 'Strike', targetId: 'hero', danger: 'high' } }),
      makeUnit('tank', 1),
    ],
    momentum: [0, 20], teamBonuses: [], winner: null, rewards: null, boss: null, islandId: null, weather: null, pressure: 0, forecast: [], lesson: null, drill: null, captain: null, rivalResolve: null, summons: [], mate: null, vow: null,
    ...patch,
  }
}

const order = (id: CommandInfo['id'], name: string, patch: Partial<CommandInfo> = {}): CommandInfo =>
  ({ id, name, description: `${name}.`, cost: 2, rest: 3, once: false, facts: [{ icon: 'special', text: `What ${name} does` }], ...patch })
const ORDERS = [
  order('press', 'Press the Attack'), order('brace', 'Hold the Line'), order('mend', 'Catch Your Breath'), order('gap', 'Find the Gap'),
  order('toll', 'Sound the Bell'), order('notYet', 'Not Yet', { cost: 4, once: true }),
]
const TARGETS: Partial<Record<CommandInfo['id'], CommandView['target']>> = { press: 'team', mend: 'ally', gap: 'self', toll: 'enemy', notYet: 'fallen' }

// A voice for the given commands, all of them ready
export const makeCaptain = (ids: CommandInfo['id'][], patch: Partial<CaptainView> = {}): CaptainView => ({
  resolve: 5, most: 5, spoken: false,
  commands: ORDERS.filter(({ id }) => ids.includes(id)).map((command) => ({ ...command, target: TARGETS[command.id] ?? 'team', restLeft: 0, blocked: null })),
  ...patch,
})
export const makeCaptainSheet = (chosen: CommandInfo['id'][] = ['press', 'brace', 'mend', 'gap']): CaptainSheet => ({
  slots: 4, resolve: { start: 2, most: 5 },
  commands: ORDERS.map((command) => ({ ...command, known: command.id !== 'notYet', chosen: chosen.includes(command.id), learnedFrom: command.id === 'notYet' ? 'Lanternmire' : null })),
})

export const lobby: DuelLobbyView = {
  rating: 1016, record: { wins: 4, losses: 2 }, level: 50, turnTime: 45_000, roundLimit: 15,
  prizes: { win: { draw: 2, dust: 20 }, loss: { reed: 1 } }, paidLeft: 3, paidPerDay: 5, searching: null, invite: null, calls: [],
}
export const friends: FriendsView = { friends: [], received: [], sent: [] }

export function makeDuel(patch: Partial<DuelView> = {}, battle: Partial<BattleView> = {}): DuelView {
  return {
    id: 'd1', kind: 'ranked', counted: true, roundLimit: 15, turnLeft: 45_000, missesLeft: 3, opponentAway: null, result: null,
    you: { username: 'Marlow', title: null, flag: null, rating: 1016 }, opponent: { username: 'Rowan', title: null, flag: null, rating: 990 },
    battle: makeBattle({
      id: 'd1', mode: 'duel', version: 0, units: [makeUnit('hero', 0), makeUnit('rival', 1, { skills: [], ultimate: null })], order: ['hero', 'rival'], ...battle,
    }),
    ...patch,
  }
}
export const makeStep = (duel: DuelView, patch: Partial<DuelStep> = {}): DuelStep => ({ duel, events: [], missed: null, ...patch })

export const companion: CompanionView = {
  creature, nature: { name: 'Playful', text: 'Everything is a game.', knack: 'Another Go: a bad turn is played again.' }, moodText: 'Quite happy where it is', says: 'It keeps one eye on you.',
  tastes: { food: 'nut', gift: null, loves: null, dislikes: null, home: null },
  wishes: [{ act: 'pet', hint: 'It keeps ending up beside your hand.', granted: false }, { act: 'feed', hint: 'It is looking at your bag.', granted: true }, { act: 'rest', hint: 'There is room for two.', granted: false }],
  wishesEndAt: '2030-01-02T00:00:00.000Z', spent: [],
  ladder: [
    { rank: 0, name: 'Wary', at: 0, reached: true, gifts: [] },
    { rank: 1, name: 'Curious', at: 20, reached: true, gifts: [{ kind: 'taste', name: 'Its favourite food', text: 'It stops hiding it.' }] },
    { rank: 2, name: 'Friendly', at: 60, reached: false, gifts: [{ kind: 'emote', name: 'Test Wave', text: 'Waves.' }] },
  ],
  scenes: [{ id: 'first', title: 'A Quiet Evening', opensAt: 3, seen: false, lines: null }], errand: null, emote: null,
}

export const cove: CoveView = {
  corners: [{ id: 'shore', name: 'The Shore', open: true, opensWith: null }, { id: 'grove', name: 'The Reed Grove', open: false, opensWith: 'Finish Drybell Cay' }],
  spots: [{ id: 'rockpool', corner: 'shore', name: 'Rock Pool', hint: 'Something in it is pretending to be a rock.', searched: false }],
  crew: [creature], finds: [], looked: [], tide: null, swapsLeft: 0, refreshesAt: '2030-01-02T00:00:00.000Z',
}

let lines: ReadableStreamDefaultController<Uint8Array>[] = []
// Speaks to every open live stream
export const say = (event: LiveEvent) => lines.forEach((line) => line.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)))
export const isListening = () => lines.length > 0

function openStream({ signal }: Request) {
  const body = new ReadableStream<Uint8Array>({
    start(line) {
      lines.push(line)
      signal.addEventListener('abort', () => {
        lines = lines.filter((other) => other !== line)
        line.error(new Error('Aborted'))
      })
    },
  })
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } })
}

type Reply = { status?: number; body?: unknown }
type Handler = (body: unknown, request: Request) => Reply

export function mockApi(handlers: Record<string, Handler>) {
  const calls: { key: string; body: unknown; headers: Headers }[] = []
  lines = []
  vi.stubGlobal('fetch', async (request: Request) => {
    const url = new URL(request.url)
    const key = `${request.method} ${url.pathname.replace('/api/', '')}`
    if (key === 'GET live' && !handlers[key]) return openStream(request)
    const text = await request.clone().text()
    const body = text ? JSON.parse(text) : undefined
    calls.push({ key, body, headers: request.headers })
    const reply = handlers[key]?.(body, request) ?? { status: 404, body: { error: { code: 'x', message: `No mock ${key}` } } }
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body ?? {}), {
      status: reply.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  return calls
}

export const signedInHandlers: Record<string, Handler> = {
  'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player } }),
  'GET player': () => ({ body: player }),
  'GET battles/active': () => ({ body: { battle: null } }),
  'GET roster/c1': () => ({ body: creature }),
  'GET duels/lobby': () => ({ body: lobby }),
  'GET duels/current': () => ({ body: { duel: null } }),
  'GET friends': () => ({ body: friends }),
  'GET cove': () => ({ body: cove }),
  'GET roster/c1/bond': () => ({ body: companion }),
  'GET captain': () => ({ body: makeCaptainSheet() }),
  'GET roster/scout': (_body, request) => ({ body: { team: makeReport(), looks: scoutedIds(request, 'looks').map((id) => makeLook(id)) } }),
}

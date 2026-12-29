// A small game server for pictures: real rules, with fixtures where the server is still being built
import type {
  AxisId, BattleAction, BattleMode, BattleRewards, BattleStep, BattleView, DryRunView, Element, LineupsView, LineupView, MateView, SavedLineup, Stance, StrategyId, VowStandView,
} from '@hollowtide/contracts'
import { FIRST_COMMANDS } from '../../../api/src/content/captain.ts'
import { NO_MARKS } from '../../../api/src/content/mastery.ts'
import { speciesNamed, speciesView } from '../../../api/src/content/species.ts'
import type { CreatureRow } from '../../../api/src/db/schema.ts'
import { applyAction, createBattle } from '../../../api/src/engine/battle.ts'
import { pilot } from '../../../api/src/engine/pilot.ts'
import { unitSetup } from '../../../api/src/engine/setup.ts'
import { creatureStats } from '../../../api/src/engine/stats.ts'
import type { BattleState } from '../../../api/src/engine/types.ts'
import { battleView } from '../../../api/src/engine/view.ts'
import { battleSetup, creatureView } from '../../../api/src/modules/roster/creature.ts'
import type { Deeds } from '../../../api/src/modules/roster/evolution.ts'
import { preview, scouted, scoutLooks, suggestTeam } from '../../../api/src/modules/roster/scout.ts'
import { EVERY_FEATURE } from '../../src/features/guide/features.ts'

const CREW: [name: string, level: number, star: number][] = [
  ['Buccanotter', 24, 2], ['Cairnox', 23, 2], ['Medusong', 22, 2], ['Slagbuck', 25, 2], ['Brambloom', 21, 1], ['Gustray', 22, 1],
  ['Filabee', 20, 1], ['Shiveryak', 23, 2], ['Mopewing', 18, 1], ['Nudibrute', 22, 1], ['Lampincer', 21, 1], ['Waddlet', 9, 1],
]
const row = ([name, level, star]: (typeof CREW)[number]) => ({
  id: name.toLowerCase(), playerId: 'p1', speciesId: speciesNamed(name).id, level, exp: 12, star, temperament: 'fierce',
  roleSkillRank: 2, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, affinity: 40, care: {}, look: {}, origin: null, trials: {},
  caughtAt: new Date('2026-01-01T00:00:00Z'), exiledAt: null,
}) as unknown as CreatureRow
const rows = CREW.map(row)
const balances = {
  draw: 4, dust: 900, shard: 30, reed: 5, shell: 3, pearl: 1, moon: 0, bell: 1, wick: 0, glass: 0, feather: 0, drop: 0,
  plum: 2, kelp: 1, nut: 0, root: 0, mint: 0, ribbon: 1, marble: 0, whistle: 0, pebble: 0, posy: 0, amber: 0, notes: 0, log: 0, memoir: 0,
}
const deeds = {
  kin: rows.map(({ speciesId }) => ({ id: speciesId, elements: [] })), owned: [], met: new Set(), towerBest: 3, secrets: 0, finished: () => false, knowledge: 0, found: new Set(),
  balances, marks: () => NO_MARKS, away: new Map(),
} as unknown as Deeds
const AT_THE_MILL = 'mopewing'
const OPEN_TRIAL = { name: 'The Reflection', text: 'Meet what it could become.', vow: { id: 'nobodyFalls', name: 'Nobody Falls', text: 'All three are still standing at the end.' }, level: 24, foes: null, tries: 1, passed: false, opensWith: null }
const withTrial = (view: ReturnType<typeof creatureView>) => ({ ...view, evolutions: view.evolutions.map((path) => ({ ...path, trial: OPEN_TRIAL as unknown as typeof path.trial })) })
const crew = rows.map((each) => ({ ...withTrial(creatureView(each, deeds)), awayUntil: each.id === AT_THE_MILL ? '2030-01-01T10:00:00.000Z' : null }))
const roster = rows.map((each) => scouted(each))
const known = (id: string) => roster.find((one) => one.id === id)
const nameOf = (id: string) => known(id)?.setup.name ?? 'Somebody'

const clamp = (value: number) => Math.max(5, Math.min(100, Math.round(value)))
const shareOf = (ids: string[], key: 'atk' | 'def' | 'hp' | 'spd') => {
  const most = [...roster].map(({ setup }) => setup.stats[key]).sort((a, b) => b - a).slice(0, 3).reduce((sum, value) => sum + value, 0)
  return (100 * ids.reduce((sum, id) => sum + (known(id)?.setup.stats[key] ?? 0), 0)) / most
}
// Only near enough to look real
function axesOf(ids: string[]): Record<AxisId, number> {
  const roles = ids.map((id) => known(id)?.setup.role)
  const count = (role: string) => roles.filter((one) => one === role).length
  return {
    burst: clamp(shareOf(ids, 'atk') * 1.5 - 62 + 9 * count('Combat')), staying: clamp(shareOf(ids, 'hp') - 40 + 16 * count('Support') + 10 * count('Tanker')),
    control: clamp(25 + 18 * count('Support') + 14 * count('Tanker')), tempo: clamp(shareOf(ids, 'spd') * 1.6 - 74),
    reach: clamp(shareOf(ids, 'atk') - 45 + 12 * count('Combat')), momentum: clamp(35 + 14 * new Set(roles).size + 4 * count('Support')),
  }
}

type Sketch = [strategy: StrategyId, name: string, idea: string, ids: string[], jobs: [string, string][], score: number, against: string]
const SKETCHES: Sketch[] = [
  ['balanced', 'Even Keel', 'One of each, and few holes to aim at.', ['buccanotter', 'cairnox', 'medusong'], [['Blade', 'Hits hard, and first.'], ['Wall', 'Draws the hits to itself.'], ['Healer', 'Undoes one bad turn each round.']], 72, 'Stands well here.'],
  ['burst', 'First Light', 'Win before the third round.', ['slagbuck', 'buccanotter', 'gustray'], [['Opener', 'Burns whoever stands in front.'], ['Second blow', 'Follows while the Guard is down.'], ['Quick hand', 'Moves before anyone else.']], 81, 'They are slow, so be quick.'],
  ['sustain', 'Long Haul', 'Never fall, never hurry.', ['cairnox', 'medusong', 'brambloom'], [['Wall', 'Takes what is meant for others.'], ['Healer', 'Mends the worst wound.'], ['Gardener', 'Heals a little, always.']], 64, 'Safe, but it takes a while.'],
  ['combo', 'Chain Work', 'One leaves it, the next sets it off.', ['slagbuck', 'nudibrute', 'medusong'], [['Tinder', 'Leaves a burn.'], ['Spark', 'Sets the burn off.'], ['Steady hand', 'Keeps both of them up.']], 58, 'An even fight.'],
  ['weather', 'Own Weather', 'Bring the rain, then live in it.', ['medusong', 'buccanotter', 'brambloom'], [['Rainmaker', 'Calls the rain in round one.'], ['Rain dancer', 'Hits harder in it.'], ['Gardener', 'Drinks it.']], 55, 'An even fight.'],
  ['control', 'Not Your Turn', 'They hardly get a turn.', ['shiveryak', 'filabee', 'gustray'], [['Cold shoulder', 'Slows whoever hits hardest.'], ['Stinger', 'Costs them turns.'], ['Quick hand', 'Uses every gap.']], 47, 'A coin toss.'],
  ['ultimate', 'Full Bar', 'Save up, then all at once.', ['filabee', 'slagbuck', 'lampincer'], [['Drummer', 'Fills the gauge.'], ['Finale', 'Has the ultimate worth waiting for.'], ['Lantern', 'Buys the time.']], 38, 'They may be faster than your gauge.'],
  ['slayer', 'Sleeper Watch', 'One big thing, read well.', ['cairnox', 'nudibrute', 'brambloom'], [['Anchor', 'Stands where the big hits land.'], ['Needle', 'Poison does not care about size.'], ['Gardener', 'Outlasts it.']], 30, 'Too slow for three foes at once.'],
]
const viewOfKind = (name: string) => speciesView(speciesNamed(name))
const lineupOf = ([strategy, name, idea, ids, jobs, score, text]: Sketch, foes: Element[][]): LineupView => ({
  strategy, name, idea,
  plan: [`Let ${nameOf(ids[1]!)} go in first and take the measure of them.`, `Save ${nameOf(ids[0]!)} for whoever loses their Guard.`, `Spend the ultimate when two of them are left.`],
  members: ids.map((creatureId, at) => ({ creatureId, job: jobs[at]![0], why: jobs[at]![1] })),
  synergies: [
    ...(new Set(ids.map((id) => known(id)!.setup.role)).size === 3 ? [{ kind: 'bonus' as const, icon: null, name: 'Full Crew', text: 'One of each role: all stats +8%.', who: ids }] : []),
    { kind: 'reaction', icon: 'wildfire', name: 'Wildfire', text: `${nameOf(ids[0]!)} leaves a burn, ${nameOf(ids[1]!)} fans it.`, who: ids.slice(0, 2) },
    { kind: 'command', icon: 'mend', name: 'Catch Your Breath', text: `Gives ${nameOf(ids[2]!)} a turn to breathe.`, who: [ids[2]!] },
  ],
  strengths: ['Few holes to aim at', 'Comes back from a bad round'], weaknesses: ['No quick end', 'Poison wears it down'],
  counters: [`Teams that poison. Bring ${nameOf('brambloom')} for ${nameOf(ids[0]!)} then.`],
  axes: axesOf(ids), commands: [{ id: 'mend', name: 'Catch Your Breath', why: 'Buys the healer a turn.' }, { id: 'gap', name: 'Find the Gap', why: 'Makes the first blow count.' }],
  against: foes.length ? { score, text } : null,
  upgrades: [
    { place: 2, leaves: { id: ids[2]!, name: nameOf(ids[2]!) }, joins: { id: 'shiveryak', species: viewOfKind('Shiveryak') }, when: 'now', why: 'Stands longer against ember.', needs: null },
    { place: 0, leaves: { id: ids[0]!, name: nameOf(ids[0]!) }, joins: { id: 'waddlet', species: viewOfKind('Waddlet') }, when: 'grow', why: 'Twice as quick once it is grown.', needs: 'Level 20' },
  ],
  lacks: strategy === 'control' ? 'Somebody who puts foes to sleep.' : null,
})

const FALLS = [0.42, 0.17]
const dryRunOf = (ids: string[]): DryRunView => ({
  fights: 12, won: 8, rounds: 5.4, falls: ids.slice(0, 2).map((id, at) => ({ id, name: nameOf(id), share: FALLS[at]! })),
  text: 'Wins more often than not, and mostly in the fifth round.', advice: `${nameOf(ids[0]!)} falls first. Shield it in the second round.`,
})

const FOES = ['Brinehelm', 'Regalamp', 'Toadstork']
export interface Scene {
  mode?: BattleMode; team?: string[]; foes?: string[]; level?: number
  mate?: 'open' | 'blocked' | 'none'
  // Told anew after every action
  vow?: (state: BattleState, turns: number) => VowStandView
  verdict?: BattleRewards['trial']
  notes?: string[]
}
const STANCES: MateView['stances'] = [
  { id: 'balanced', name: 'Keep steady', text: 'A bit of everything.', open: true, opensWith: null },
  { id: 'aggressive', name: 'Press on', text: 'Hits first, mends later.', open: true, opensWith: null },
  { id: 'defensive', name: 'Hold the line', text: 'Nobody falls, however long.', open: true, opensWith: null },
  { id: 'boss', name: 'Mind the beast', text: 'Breaks Guards, waits for openings.', open: false, opensWith: 'Beat three Wardens' },
]
const NOTES = ['It is nearly down, so I end it now.', 'Somebody is hurt. Mending first.', 'No Guard left on that one. Hit it!', 'Something big is coming. Shields up.']

export function gameServer(scene: Scene = {}) {
  const { mode = 'normal', team = ['buccanotter', 'cairnox', 'medusong'], foes = FOES, level = 21, notes = NOTES } = scene
  const saved: SavedLineup[] = [
    { slot: 1, name: 'Morning watch', creatureIds: ['slagbuck', 'cairnox', 'medusong'] }, { slot: 2, name: 'Night watch', creatureIds: ['lampincer', AT_THE_MILL, 'gustray'] },
    { slot: 4, name: 'Old friends', creatureIds: ['buccanotter', 'long-gone', 'brambloom'] },
  ]
  let state: BattleState | null = null
  let version = 1
  let turns = 0
  let loadout = team

  function viewed(): BattleView {
    const now = state!
    const creatures = loadout.map((id) => ({ id, name: nameOf(id), expGained: 0, levelBefore: known(id)!.setup.level, levelAfter: known(id)!.setup.level, affinity: 0, rankUp: null }))
    const rewards: BattleRewards | null = now.winner === null ? null : { balances: {}, trainerExp: 0, creatures, exiled: null, story: [], summary: [], stirring: [], ...(scene.verdict && { trial: scene.verdict }) }
    return {
      ...battleView(now, 0, { id: 'b1', mode, version, rewards, islandId: null }),
      mate: scene.mate === 'none' ? null : { stances: STANCES, blocked: scene.mate === 'blocked' ? 'The reflection only answers to you. Fight this one yourself.' : null },
      vow: scene.vow?.(now, turns) ?? null,
    }
  }
  function open(): BattleStep {
    const enemies = foes.map((name) => { const kind = speciesNamed(name); return unitSetup(kind, level, creatureStats(kind, level, 1, 'even'), 1) });
    ({ state } = createBattle({ seed: 11, ai: [null, 'trainer'], commands: [FIRST_COMMANDS, null], teams: [loadout.map((id) => battleSetup(rows.find((one) => one.id === id)!)), enemies] }))
    version = 1
    turns = 0
    return { battle: viewed(), events: [] }
  }
  function play(action: BattleAction): BattleStep {
    const next = applyAction(state!, 0, action)
    state = next.state
    version += 1
    turns += 1
    return { battle: viewed(), events: next.events }
  }
  function lead(stance: Stance): BattleStep {
    const unit = viewed().activeUnit
    const action = pilot(state!, state!.units.find(({ id }) => id === unit)!, stance)
    return { ...play(action), mate: { action, why: notes[(turns - 1) % notes.length]! } }
  }
  function end(winner: 0 | 1): BattleStep {
    const next = structuredClone(state!)
    next.winner = winner
    for (const unit of next.units) if (unit.side !== winner) Object.assign(unit, { hp: 0, fainted: true })
    state = next
    version += 1
    return { battle: viewed(), events: [] }
  }

  const player = () => ({
    id: 'p1', username: 'Marlow', trainerLevel: 12, trainerExp: 20, trainerExpToNext: 100, balances, creatureCount: crew.length, needsStarter: false, loadout, record: { wins: 20, losses: 11 },
    title: null, flag: null, goalsReady: 0, towerBest: 3, storyFinished: false, journey: { step: null, open: [...EVERY_FEATURE] },
  })
  const list = (params: URLSearchParams, key: string) => params.get(key)?.split(',').filter(Boolean) ?? []
  const foesIn = (params: URLSearchParams) => list(params, 'foes').map((foe) => foe.split('.') as Element[])

  function answer(key: string, params: URLSearchParams, body: Record<string, unknown> | null): unknown {
    const [method, path = ''] = key.split(' ')
    const one = /^roster\/([a-z-]+)$/.exec(path)?.[1]
    switch (key) {
      case 'POST auth/refresh': return { accessToken: 'token', player: player() }
      case 'GET player': return player()
      case 'PUT player/loadout': loadout = body!.creatureIds as string[]; return player()
      case 'GET battles/active': return { battle: state && state.winner === null ? viewed() : null }
      case 'POST battles': return open()
      case 'POST battles/b1/actions': return play(body!.action as BattleAction)
      case 'POST battles/b1/mate': return lead(body!.stance as Stance)
      case 'POST roster/slagbuck/trial': return open()
      case 'POST battles/b1/forfeit': return end(1)
      case 'GET duels/current': return { duel: null }
      case 'GET duels/lobby': return { rating: 1000, record: { wins: 0, losses: 0 }, level: 50, turnTime: 45_000, roundLimit: 15, prizes: { win: {}, loss: {} }, paidLeft: 0, paidPerDay: 5, searching: null, invite: null, calls: [] }
      case 'GET friends': return { friends: [], received: [], sent: [] }
      case 'GET captain': return { slots: 4, resolve: { start: 2, most: 5 }, commands: [] }
      case 'GET roster/suggestion': return suggestTeam({ roster, foes: foesIn(params) })
      case 'GET roster/scout': {
        const own = list(params, 'team').map(known).filter((each) => each !== undefined)
        const looks = list(params, 'looks').map(known).filter((each) => each !== undefined)
        const question = { team: own, roster, foes: foesIn(params) }
        return { team: { ...preview(own, question.foes, { roster }), ...(own.length && { axes: axesOf(own.map(({ id }) => id)) }) }, looks: scoutLooks(looks, question) }
      }
      case 'GET roster/lineups': {
        const against = foesIn(params)
        return {
          lineups: SKETCHES.map((sketch) => lineupOf(sketch, against)), saved, slots: 6,
          picks: against.length ? [{ strategy: 'burst', why: 'They are slow, so be quick.' }, { strategy: 'balanced', why: 'Nothing here hurts all three.' }] : [{ strategy: 'balanced', why: 'Nobody knows who comes, so few holes help.' }, { strategy: 'sustain', why: 'You have two good healers.' }],
        } satisfies LineupsView
      }
      case 'POST roster/dry-run': return dryRunOf(body!.creatureIds as string[])
      case 'GET roster': {
        const ids = list(params, 'ids')
        const creatures = crew.filter(({ id, species }) => (!ids.length || ids.includes(id)) && (!params.get('role') || species.role === params.get('role'))).sort((a, b) => b.power - a.power)
        return { creatures, total: creatures.length, page: 1, pageCount: 1 }
      }
    }
    const slot = Number(/saved-lineups\/(\d)$/.exec(path)?.[1])
    if (path.startsWith('roster/saved-lineups/')) {
      const others = saved.filter((each) => each.slot !== slot)
      saved.splice(0, saved.length, ...others, ...(method === 'PUT' ? [{ slot, ...body } as unknown as SavedLineup] : []))
      return saved.sort((a, b) => a.slot - b.slot)
    }
    return method === 'GET' && one ? crew.find(({ id }) => id === one) ?? null : null
  }
  return { answer, open, play, lead, end, get version() { return version }, get state() { return state } }
}
export type GameServer = ReturnType<typeof gameServer>

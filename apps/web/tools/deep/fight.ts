// A fight with a Sleeper by the rules of the server, for the theatre and for tests
import type { BattleAction, BattleEvent, BattleView, Depth, SleeperId, TwistId } from '@hollowtide/contracts'
import { insightful } from '../../../api/scripts/insight.ts'
import { COMMANDS, FIRST_COMMANDS } from '../../../api/src/content/captain.ts'
import { getSleeper } from '../../../api/src/content/sleepers.ts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { applyAction, createBattle } from '../../../api/src/engine/battle.ts'
import { buildSleeper } from '../../../api/src/engine/enemies.ts'
import { unitSetup } from '../../../api/src/engine/setup.ts'
import { creatureStats } from '../../../api/src/engine/stats.ts'
import type { BattleState } from '../../../api/src/engine/types.ts'
import { battleView } from '../../../api/src/engine/view.ts'

export type Fight = BattleState
export interface Dive { id: SleeperId; depth?: Depth; twist?: TwistId | null; level?: number; team?: string[]; seed?: number }
export const CREW = ['Buccanotter', 'Cairnlet', 'Dewmote']
const PATIENCE = 400

export function dive({ id, depth = 1, twist = null, level = getSleeper(id).depths[depth].level, team = CREW, seed = 5 }: Dive) {
  const fighter = (name: string) => { const species = speciesNamed(name); return unitSetup(species, level, creatureStats(species, level, 3, 'even'), 1) }
  return createBattle({ seed, ai: [null, 'boss'], sleeper: { id, depth, twist }, commands: [FIRST_COMMANDS, null], teams: [team.map(fighter), buildSleeper({ id, depth, twist })] })
}
export const viewOf = (state: Fight, version = 1): BattleView => battleView(state, 0, { id: 'deep', mode: 'deep', version, rewards: null, islandId: null })

type Way = (state: Fight) => BattleAction
const idle: Way = () => ({ type: 'defend' })
export const smartFor = (state: Fight): Way => insightful(state.sleeper!.id)

// Its own side stays healthy, so a fight can go on for as long as it takes
export function mended(state: Fight): Fight {
  const next = structuredClone(state)
  for (const unit of next.units) if (unit.side === 0 && unit.hp > 0) unit.hp = unit.maxHp
  return next
}
// Two friends down, and a captain who can call one of them back
export function twoDown(state: Fight): Fight {
  const next = structuredClone(state)
  const actor = viewOf(state).activeUnit
  for (const unit of next.units) if (unit.side === 0 && unit.id !== actor) Object.assign(unit, { hp: 0, fainted: true })
  const captain = next.captains![0]!
  captain.resolve = COMMANDS.notYet.cost
  captain.commands[captain.commands.length - 1] = { id: 'notYet', readyIn: 0 }
  return next
}
export function skipTo(state: Fight, met: (state: Fight) => boolean): Fight {
  const smart = smartFor(state)
  let now = state
  for (let i = 0; i < PATIENCE && now.winner === null && !met(now); i++) now = applyAction(mended(now), 0, smart(now)).state
  return mended(now)
}
// One hit before the gate, so it does not take twenty rounds
function atGate(state: Fight, phase: number): Fight {
  const next = structuredClone(state)
  const lead = next.units.find(({ side }) => side === 1)!
  lead.hp = Math.min(lead.hp, Math.ceil(lead.maxHp * getSleeper(next.sleeper!.id).gates[phase - 2]!) + 1)
  return next
}
// The turn of a phase finds it on the ground, and an arm that has just gone down
export function lyingAtGate(state: Fight): Fight {
  const next = atGate(state, state.sleeper!.phase + 1)
  const [lead, arm] = next.units.filter(({ side }) => side === 1)
  Object.assign(lead!, { guard: 0, broken: true, tell: null, intent: null })
  if (arm && !arm.away && arm.hp > 0) Object.assign(arm, { hp: 0, fainted: true, fellIn: next.round, tell: null, intent: null })
  return next
}
export function toPhase(state: Fight, phase: number): Fight {
  let now = state
  for (let next = now.sleeper!.phase + 1; next <= phase; next++) now = skipTo(atGate(now, next), ({ sleeper }) => sleeper!.phase >= next)
  return now
}
const warnsOf = (state: Fight, move: string) => viewOf(state).boss?.omen?.name === getSleeper(state.sleeper!.id).moves[move]?.skill.name
export const toTell = (state: Fight, move: string) => skipTo(state, (now) => now.units.some((unit) => unit.tell?.move === move) || warnsOf(now, move))

const brings = (events: BattleEvent[], kind: string) => events.some((event) => event.t === kind || (event.t === 'move' && event.id === kind) || (kind === 'lost' && event.t === 'end'))
// The state just before the first action that brings such an event
function before(state: Fight, kind: string, way: Way) {
  let now = state
  for (let i = 0; i < PATIENCE && now.winner === null; i++) {
    const ready = kind === 'lost' ? now : mended(now)
    const { state: after, events } = applyAction(ready, 0, way(ready))
    if (brings(events, kind)) return { ready, action: way(ready), after, events }
    now = after
  }
  return null
}
// Some moves only come through if nobody stops them
export const momentOf = (state: Fight, kind: string) => (kind === 'lost' ? null : before(state, kind, smartFor(state))) ?? before(state, kind, idle)

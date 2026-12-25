import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Act, Judged, Now, Reply, Script, Step, Task } from './types'

export interface CoachState {
  battleId: string
  // Steps that were done or only looked at
  done: string[]
  // Titles and remarks that need no second time
  heard: string[]
  current: string | null
  // An answer stands until the player goes on
  reply: Reply | null
  since: BattleEvent[]
  // Wrong tries in this step, so it can be let go
  asides: number
  bidden: boolean
  quiet: boolean
}

const PATIENCE = 2
const LONGEST = 400

const actorOf = ({ units, activeUnit, winner }: BattleView) => (winner === null ? units.find(({ id, side }) => id === activeUnit && side === 0) : undefined)

function nowOf(battle: BattleView, { since, done }: CoachState): Now | null {
  const me = actorOf(battle)
  return me ? { battle, me, since, done } : null
}

const withAll = (list: readonly string[], ...more: string[]) => [...new Set([...list, ...more])]
const isOpen = ({ done }: CoachState) => ({ id }: Step) => !done.includes(id)

function pick(script: Script, state: CoachState, battle: BattleView): CoachState {
  const now = nowOf(battle, state)
  if (!now) return state
  const open = script.steps.filter(isOpen(state))
  const fits = (step: Step) => step.task(now) !== null
  const same = open.find((step) => step.id === state.current && fits(step))
  if (same) return state
  const next = open.find((step) => step.task({ ...now, since: [] }) !== null) ?? null
  return { ...state, current: next?.id ?? null, since: [], asides: 0 }
}

const farewell = (script: Script, state: CoachState): CoachState =>
  (state.bidden || state.done.length < script.steps.length ? state : { ...state, bidden: true, reply: script.bye })

export const begin = (script: Script, battle: BattleView, kept: Partial<CoachState> = {}): CoachState =>
  pick(script, { battleId: battle.id, done: [], heard: [], current: null, reply: battle.round <= 1 && !kept.done ? script.hello : null, since: [], asides: 0, bidden: false, quiet: false, ...kept }, battle)

// The answer was read, or acted upon
export function goOn(script: Script, state: CoachState, battle: BattleView): CoachState {
  const { reply, current } = state
  if (reply) return pick(script, farewell(script, { ...state, reply: null }), battle)
  const step = script.steps.find(({ id }) => id === current)
  if (!step || step.judge) return state
  return pick(script, farewell(script, { ...state, done: [...state.done, step.id], current: null }), battle)
}

// Up to the next turn, the rest is what the others did
function ownPart(events: BattleEvent[]): BattleEvent[] {
  const end = events.findIndex(({ t }) => t === 'turn')
  return end < 0 ? events : events.slice(0, end)
}

export function follow(script: Script, state: CoachState, act: Act): CoachState {
  if (state.quiet) return state
  // Whoever acts has read enough
  const ready = goOn(script, state, act.before)
  const spoken = ready.reply ? null : taskOf(script, ready, act.before)
  // Filler is said once
  const heard = ready.current || !spoken ? ready.heard : withAll(ready.heard, spoken.title)
  const cleared = { ...ready, heard, reply: null }
  const me = actorOf(act.before)
  if (!me) return cleared
  const since = [...cleared.since, ...act.events].slice(-LONGEST)
  const judged: Judged = { ...act, me, own: ownPart(act.events), since }
  const step = script.steps.find(({ id }) => id === cleared.current)
  const answer = step?.judge?.(judged) ?? null

  if (step && answer?.done) return rest(script, { ...cleared, done: withAll(cleared.done, step.id, ...answer.covers ?? []), current: null, since: [], asides: 0, reply: answer }, act.after)
  const remark = script.remarks?.find(({ id, hear }) => !cleared.heard.includes(id) && hear(judged))
  if (remark) {
    const done = remark.step ? withAll(cleared.done, remark.step) : cleared.done
    return rest(script, { ...cleared, since, done, heard: withAll(cleared.heard, remark.id), reply: remark.hear(judged) }, act.after)
  }
  if (answer && cleared.asides < PATIENCE && !cleared.heard.includes(answer.title)) {
    return rest(script, { ...cleared, since, asides: cleared.asides + 1, heard: withAll(cleared.heard, answer.title), reply: answer }, act.after)
  }
  return rest(script, { ...cleared, since }, act.after)
}

// Nothing is asked while an answer stands
const rest = (script: Script, state: CoachState, battle: BattleView) => (state.reply ? state : pick(script, farewell(script, state), battle))

export function taskOf(script: Script, state: CoachState, battle: BattleView): Task | null {
  const now = nowOf(battle, state)
  if (!now || state.quiet || state.reply) return null
  const step = script.steps.find(({ id }) => id === state.current)
  if (step) return step.task(now)
  const filler = state.done.length < script.steps.length ? script.meanwhile(now) : null
  return filler && !state.heard.includes(filler.title) ? filler : null
}

// A step to look at has a button of its own
export const isLook = (script: Script, { current, reply }: CoachState) => !reply && script.steps.some(({ id, judge }) => id === current && !judge)

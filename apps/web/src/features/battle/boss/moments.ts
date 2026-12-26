import type { BattleEvent, BattleView, UnitView } from '@hollowtide/contracts'
import type { Beat, Frame } from '../frame'
import type { BossCue } from './cue'
import { foesOf } from './figure'
import { isNew } from './known'
import { showOf } from './registry'
import type { SleeperShow, Step } from './types'

const TEAM_ARRIVES = 760
const ROMAN = { 1: 'I', 2: 'II', 3: 'III' } as const

const posesOf = (battle: BattleView, { poses }: Step) =>
  Object.fromEntries(foesOf(battle).flatMap(({ id }, i) => (poses[i] ? [[id, poses[i]!]] : [])))

// Whoever is down or Broken lies as it lay
const andTheFallenRest = (battle: BattleView, step: Step): Step =>
  ({ ...step, poses: foesOf(battle).map(({ hp, broken }, i) => (hp > 0 && !broken && step.poses[i]) || '') })

// One step of a moment as a frame
export function stepFrame(battle: BattleView, step: Step, cue: BossCue, message = ''): Frame {
  const lead = foesOf(battle)[0]!
  const { ms, sound, cry, shake, zoom } = step
  return { battle, message, duration: ms, sound, shake, camera: zoom ? { on: [lead.id], zoom, ms: Math.min(ms, 600) } : undefined, boss: { poses: posesOf(battle, step), cry, ...cue } }
}

// It lies there as if it were nothing, then it wakes. Shorter for those who know it
export function sleeperOpening(battle: BattleView): Frame[] | null {
  const show = showOf(battle)
  const lead = foesOf(battle)[0]
  if (!show || !lead) return null
  const { entrance, greeting } = show.moments
  const steps = isNew(show.id) ? entrance : greeting
  const card = { over: 'Sleeper', title: lead.name, text: battle.boss!.sleeper!.phaseName }
  return [
    { ...stepFrame(battle, { ...steps[0]!, ms: TEAM_ARRIVES }, { moment: 'wakes' }, `${lead.name} lies before you.`), entrance: 'teams' as const, sound: 'step' as const, shake: undefined, camera: undefined },
    ...steps.map((step) => ({
      ...stepFrame(battle, step, { moment: 'wakes', card: step.card ? card : undefined }, step.card ? `${lead.name} wakes.` : ''), entrance: 'sleeper' as const, cinema: step.card ? 0.3 : 0.6,
    })),
  ]
}

export function phaseFrames(show: SleeperShow, { phase, name, text }: Extract<BattleEvent, { t: 'phase' }>, before: BattleView, after: BattleView): Frame[] {
  const [gathers, turns] = show.moments.phases[phase] ?? []
  if (!gathers || !turns) return []
  return [
    { ...stepFrame(before, andTheFallenRest(before, gathers), { moment: 'gathers' }), cinema: 0.35 },
    stepFrame(after, andTheFallenRest(after, turns), { moment: 'turns', card: { over: ROMAN[phase], title: name, text } }, `${name}. ${text}`),
  ]
}

// What it raised comes to nothing, step by step. The words come with the last one
export const fallFrames = (battle: BattleView, steps: readonly Step[], { callout, message }: Beat): Frame[] => steps.map((step, i) => {
  const cue = { moment: 'falls', answered: true, step: i } as const
  return i < steps.length - 1 ? { ...stepFrame(battle, step, cue), cinema: 0.45 } : { ...stepFrame(battle, step, cue, message), callout }
})

// Down it goes, arms and all
export const sinkFrame = (show: SleeperShow, battle: BattleView, lead: UnitView): Frame =>
  ({ ...stepFrame(battle, show.moments.end[0], { moment: 'sinks' }, `${lead.name} goes back to sleep.`), cinema: 0.25 })
export const sleepFrame = (show: SleeperShow, battle: BattleView, lead: UnitView, text: string): Frame =>
  ({ ...stepFrame(battle, show.moments.end[1], { moment: 'sleeps', card: { over: lead.name, title: 'Asleep again', text } }, text), cinema: 0.25 })

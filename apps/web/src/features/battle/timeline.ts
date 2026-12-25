import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import { describe } from './beats'
import type { Action, Frame } from './frame'
import { actionOf, moveBeats } from './move'
import { applyEvent } from './state'

export type { Frame, PopupTone } from './frame'
export { applyEvent, CONDITION_NAMES, unitName } from './state'

const CASCADE = 90
const CASCADES = ['damage', 'heal', 'barrier', 'condition', 'tick', 'status']
const BOOKKEEPING = ['momentum', 'guard', 'cured', 'conditionEnd']

// Same result on another unit overlaps
function cascades(event: BattleEvent, later: BattleEvent[]) {
  if (!CASCADES.includes(event.t) || !('unit' in event)) return false
  const next = later.find((item) => !BOOKKEEPING.includes(item.t))
  return next !== undefined && next.t === event.t && 'unit' in next && next.unit !== event.unit
}

// A last blow does not linger
const LAST_BLOW = 300
const fells = (event: BattleEvent, later: BattleEvent[]) => {
  const next = later.find(({ t }) => !BOOKKEEPING.includes(t))
  return event.t === 'damage' && next?.t === 'faint' && next.unit === event.unit
}

// Events never tell the new order
function orderOf(later: BattleEvent[], shown: BattleView, final: BattleView | undefined): string[] {
  const end = later.findIndex(({ t }) => t === 'round')
  const known = (end < 0 ? later : later.slice(0, end)).flatMap((event) => (event.t === 'turn' ? [event.unit] : []))
  const rest = end < 0 && final ? final.order : shown.order
  return [...new Set([...known, ...rest])]
}

export function buildFrames(start: BattleView, events: BattleEvent[], final?: BattleView): Frame[] {
  let battle = start
  let action: Action | undefined
  const frames = events.flatMap((event, index): Frame[] => {
    const later = events.slice(index + 1)
    if (event.t === 'move') {
      const started = actionOf(battle, event, later)
      action = { ...started, phase: 'impact' }
      const beats = moveBeats(battle, event, started)
      battle = applyEvent(battle, event)
      return beats.map((beat) => ({ ...beat, battle }))
    }
    if (['turn', 'round', 'end', 'boss'].includes(event.t)) action = undefined
    const beat = describe(event, battle, action)
    battle = applyEvent(battle, event, action?.unit ?? null)
    if (event.t === 'round') battle = { ...battle, order: orderOf(later, battle, final) }
    const limit = cascades(event, later) ? CASCADE : fells(event, later) ? LAST_BLOW : Infinity
    const duration = Math.min(beat.duration, limit)
    return [{ ...beat, action, duration, battle }]
  })
  // hand control back at once
  const last = frames.at(-1)
  if (last && events.at(-1)?.t === 'turn') last.duration = 0
  return frames
}

const ENTRANCE = { teams: 760, boss: 1250 }
// Both teams step in before anything happens
export function openingFrames(battle: BattleView): Frame[] {
  const boss = battle.units.find((unit) => unit.boss)
  const names = battle.units.filter(({ side }) => side === 1).map(({ name }) => name).join(', ')
  return [
    { battle, message: `${names} ${battle.units.filter(({ side }) => side === 1).length > 1 ? 'stand' : 'stands'} in your way.`, duration: ENTRANCE.teams, entrance: 'teams', sound: 'step' },
    ...(boss ? [{ battle, message: boss.name, duration: ENTRANCE.boss, entrance: 'boss' as const, sound: 'roar' as const }] : []),
  ]
}

import type { BattleEvent, BattleView, SummonView } from '@hollowtide/contracts'
import { describe } from './beats'
import { bossBeats, fallsAsleep, followed, reeling, weighty } from './boss/beats'
import { sleeperOpening } from './boss/moments'
import type { Action, Beat, Frame } from './frame'
import { actionOf, moveBeats } from './move'
import { applyEvent } from './state'
import { ultimateHit, underLights } from './ultimateBeats'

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
// Nobody wants to watch a retreat
const RETREAT = 400
const HELPED = ['damage', 'heal', 'barrier', 'miss']
const fells = (event: BattleEvent, later: BattleEvent[]) => {
  const next = later.find(({ t }) => !BOOKKEEPING.includes(t))
  return (event.t === 'damage' || event.t === 'tick') && next?.t === 'faint' && next.unit === event.unit
}

// Unless it decides the fight
const FINALE = { stop: 180, duration: 1100, zoom: 1.5, dark: 0.45 }
function decides(event: BattleEvent, later: BattleEvent[], battle: BattleView) {
  if (fallsAsleep(event, later, battle)) return true
  if (!fells(event, later) || !('unit' in event)) return false
  const side = battle.units.find(({ id }) => id === event.unit)?.side
  return battle.units.every((unit) => unit.side !== side || unit.id === event.unit || unit.hp <= 0)
}
const asFinale = (beat: Beat, unit: string): Beat => ({
  ...beat, finale: true, stop: FINALE.stop, shake: 'big', cinema: FINALE.dark, camera: { on: [unit], zoom: FINALE.zoom, ms: 220 }, duration: FINALE.duration,
})

// How many blows one body took from the same move
interface Tally { hits: number; total: number }
const isBlow = (event: BattleEvent) => event.t === 'damage' && event.source === 'hit'
function moreBlows(later: BattleEvent[]) {
  const end = later.findIndex(({ t }) => ['move', 'turn', 'round', 'end', 'boss'].includes(t))
  return (end < 0 ? later : later.slice(0, end)).some((event) => isBlow(event) || event.t === 'miss')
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
  let blows = 0
  let tallies = new Map<string, Tally>()
  let helping: SummonView | undefined
  const frames = events.flatMap((event, index): Frame[] => {
    const later = events.slice(index + 1)
    if (event.t === 'move') {
      const started = actionOf(battle, event, later)
      action = { ...started, phase: 'impact' }
      blows = 0
      tallies = new Map()
      const beats = weighty(battle, event, later, moveBeats(battle, event, started))
      battle = followed(applyEvent(battle, event), event)
      return beats.map((beat) => ({ ...beat, battle }))
    }
    if (['turn', 'round', 'end', 'boss'].includes(event.t)) action = undefined
    if (['turn', 'round', 'end', 'boss', 'summon'].includes(event.t)) helping = event.t === 'summon' && event.how === 'acts' ? event.summon : undefined
    const beat = describe(event, battle, action)
    if (helping && HELPED.includes(event.t) && 'unit' in event) beat.helper = { summon: helping, how: 'acts', to: event.unit }
    if (event.t === 'end' && events.length === 1) beat.duration = RETREAT
    const before = battle
    battle = followed(applyEvent(battle, event, action?.unit ?? null), event)
    const own = bossBeats({ beat, event, later, before, after: battle })
    if (own) return own
    if (event.t === 'round') battle = { ...battle, order: orderOf(later, battle, final) }
    if (isBlow(event) && event.t === 'damage') {
      const { hits, total } = tallies.get(event.unit) ?? { hits: 0, total: 0 }
      tallies.set(event.unit, { hits: hits + 1, total: total + event.amount })
      if (hits > 0) beat.tally = { unit: event.unit, hits: hits + 1, total: total + event.amount }
    }
    if (decides(event, later, battle) && 'unit' in event) return [{ ...asFinale(beat, event.unit), action, battle }]
    if (action?.style === 'ultimate' && (isBlow(event) || event.t === 'miss')) {
      return ultimateHit(beat, event, action, ++blows, moreBlows(later)).map((item) => ({ ...item, action, battle }))
    }
    const limit = cascades(event, later) ? CASCADE : fells(event, later) ? LAST_BLOW : Infinity
    const duration = Math.min(beat.duration, limit)
    return [{ ...(action?.style === 'ultimate' ? underLights(beat, action) : beat), action, duration, battle }]
  })
  // hand control back at once
  const last = frames.at(-1)
  if (last && events.at(-1)?.t === 'turn') last.duration = 0
  return reeling(frames)
}

const ENTRANCE = { teams: 760, boss: 1250 }
// Both teams step in before anything happens
export function openingFrames(battle: BattleView): Frame[] {
  const own = sleeperOpening(battle)
  if (own) return own
  const boss = battle.units.find((unit) => unit.boss)
  const names = battle.units.filter(({ side }) => side === 1).map(({ name }) => name).join(', ')
  return [
    { battle, message: `${names} ${battle.units.filter(({ side }) => side === 1).length > 1 ? 'stand' : 'stands'} in your way.`, duration: ENTRANCE.teams, entrance: 'teams', sound: 'step' },
    ...(boss ? [{ battle, message: boss.name, duration: ENTRANCE.boss, entrance: 'boss' as const, sound: 'roar' as const }] : []),
  ]
}

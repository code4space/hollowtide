import type { BattleEvent, BattleView, BossView, SummonView, UnitView } from '@hollowtide/contracts'
import { aroundBlow } from './around'
import { describe, FELLED } from './beats'
import { bossBeats, fallsAsleep, followed, heard, reeling, weighty } from './boss/beats'
import { sleeperOpening } from './boss/moments'
import { withCounts } from './counts'
import type { Action, Beat, Frame } from './frame'
import { withLandings } from './landings'
import { actionOf, moveBeats } from './move'
import { applyEvent } from './state'
import { isBlow, isWord, keepsTime, leadIn, ultimateHit, underLights } from './ultimateBeats'
import { vowAt } from './vow/vowAt'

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

const asLast = (beat: Beat, unit: string): Beat => ({
  ...beat, stop: Math.max(FELLED.stop, beat.stop ?? 0), camera: beat.camera ?? { on: [unit], zoom: FELLED.zoom, ms: FELLED.ms }, duration: Math.min(LAST_BLOW, beat.duration),
})

// How many blows one body took from the same move
interface Tally { hits: number; total: number }
function moreBlows(later: BattleEvent[]) {
  const end = later.findIndex(({ t }) => ['move', 'turn', 'round', 'end', 'boss'].includes(t))
  return (end < 0 ? later : later.slice(0, end)).some(isBlow)
}

// Events never tell the new order
function orderOf(later: BattleEvent[], shown: BattleView, final: BattleView | undefined): string[] {
  const end = later.findIndex(({ t }) => t === 'round')
  const known = (end < 0 ? later : later.slice(0, end)).flatMap((event) => (event.t === 'turn' ? [event.unit] : []))
  const rest = end < 0 && final ? final.order : shown.order
  return [...new Set([...known, ...rest])]
}

// What the server says without a word belongs to the event right before it
function quietly(all: BattleEvent[]) {
  const stages = new Map<BattleEvent, BossView>()
  const events: BattleEvent[] = []
  for (const event of all) {
    const last = events.at(-1)
    if (event.t === 'stage' && last) stages.set(last, event.boss)
    else events.push(event)
  }
  return { events, stages }
}

export function buildFrames(start: BattleView, all: BattleEvent[], final?: BattleView): Frame[] {
  const { events, stages } = quietly(all)
  const apply = (before: BattleView, event: BattleEvent, by?: string | null): BattleView => {
    const next = { ...applyEvent(before, event, by), vow: vowAt(event, before, final) }
    const boss = stages.get(event)
    return withCounts(followed(before, event, boss ? { ...next, boss } : next), event, events.slice(events.indexOf(event) + 1), final)
  }
  let battle = start
  let action: Action | undefined
  let blows = 0
  let lead = new Map<BattleEvent, number>()
  let tallies = new Map<string, Tally>()
  let helping: SummonView | undefined
  let guards: Frame['guards']
  const told = new Set<BattleEvent>()
  const framesOf = (event: BattleEvent, index: number): Frame[] => {
    const later = events.slice(index + 1)
    if (event.t === 'move') {
      const started = actionOf(battle, event, later)
      action = { ...started, phase: 'impact' }
      guards = undefined
      blows = 0
      lead = leadIn(started, later)
      tallies = new Map()
      const beats = weighty(battle, event, later, moveBeats(battle, event, started, later))
      battle = apply(battle, event)
      return beats.map((beat) => ({ ...beat, battle }))
    }
    if (['turn', 'round', 'end', 'boss'].includes(event.t)) action = guards = undefined
    // Already part of the number
    if (told.has(event)) {
      const { message } = describe(event, battle, action)
      battle = apply(battle, event)
      return [{ message, action, guards, duration: 0, battle }]
    }
    if (['turn', 'round', 'end', 'boss', 'summon'].includes(event.t)) helping = event.t === 'summon' && event.how === 'acts' ? event.summon : undefined
    const { chain, ...around } = aroundBlow(event, later, battle)
    if (chain) told.add(chain)
    const beat = describe(event, battle, action, { ...around, links: chain?.links, nth: 'unit' in event ? tallies.get(event.unit)?.hits : 0 })
    guards = beat.guards ?? guards
    if (helping && HELPED.includes(event.t) && 'unit' in event) beat.helper = { summon: helping, how: 'acts', to: event.unit }
    if (event.t === 'end' && events.length === 1) beat.duration = RETREAT
    const before = battle
    battle = apply(battle, event, action?.unit ?? null)
    const own = bossBeats({ beat, action, event, later, before, after: battle })
    if (own) return own
    if (event.t === 'round') battle = { ...battle, order: orderOf(later, battle, final) }
    if (isBlow(event) && event.t === 'damage') {
      const { hits, total } = tallies.get(event.unit) ?? { hits: 0, total: 0 }
      tallies.set(event.unit, { hits: hits + 1, total: total + event.amount })
      if (hits > 0) beat.tally = { unit: event.unit, hits: hits + 1, total: total + event.amount }
    }
    if (decides(event, later, battle) && 'unit' in event) return [{ ...asFinale(beat, event.unit), action, guards, battle }]
    if (action?.style === 'ultimate' && isBlow(event)) {
      return ultimateHit(beat, event, action, ++blows, moreBlows(later)).map((item) => ({ ...item, action, guards, battle }))
    }
    if (action?.style === 'ultimate' && isWord(event)) {
      const early = lead.get(event)
      if (early !== undefined || (keepsTime(action, blows) && moreBlows(later))) return [{ ...underLights(beat, action), duration: early ?? 0, action, guards, battle }]
    }
    const paced = cascades(event, later) ? { ...beat, duration: Math.min(CASCADE, beat.duration) } : fells(event, later) && 'unit' in event ? asLast(beat, event.unit) : beat
    return [{ ...(action?.style === 'ultimate' ? underLights(paced, action) : paced), action, guards, battle }]
  }
  const frames = events.flatMap((event, index) => {
    const before = battle
    const own = framesOf(event, index)
    return heard(own, event, before, battle)
  })
  // hand control back at once
  const last = frames.at(-1)
  if (last && events.at(-1)?.t === 'turn') last.duration = 0
  return withLandings(reeling(frames))
}

const ENTRANCE = { teams: 760, boss: 1250, habit: 1500 }
const habitOf = (battle: BattleView, { id, side, name, quirk }: UnitView): Frame[] => (side === 1 && quirk
  ? [{ battle, message: `${name} is a ${quirk.name}. ${quirk.text}.`, habit: { unit: id, id: quirk.id, name: quirk.name, text: quirk.answer, deed: 'shows' }, sounds: [{ name: 'quirkShout' }], duration: ENTRANCE.habit }]
  : [])
// Both teams step in before anything happens
export function openingFrames(battle: BattleView): Frame[] {
  const own = sleeperOpening(battle)
  if (own) return own
  const boss = battle.units.find((unit) => unit.boss)
  const names = battle.units.filter(({ side }) => side === 1).map(({ name }) => name).join(', ')
  return [
    { battle, message: `${names} ${battle.units.filter(({ side }) => side === 1).length > 1 ? 'stand' : 'stands'} in your way.`, duration: ENTRANCE.teams, entrance: 'teams', sound: 'step' },
    ...battle.units.flatMap((unit) => habitOf(battle, unit)),
    ...(boss ? [{ battle, message: boss.name, duration: ENTRANCE.boss, entrance: 'boss' as const, sound: 'roar' as const }] : []),
  ]
}

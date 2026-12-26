import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Beat, Frame } from '../frame'
import { unitName } from '../state'
import { figureOf, foesOf } from './figure'
import { fallFrames, phaseFrames, sinkFrame, sleepFrame, stepFrame } from './moments'
import { showOf } from './registry'
import { raisedBy } from './tell'
import type { Moment, SleeperShow } from './types'

const ENDS_MOVE = ['move', 'turn', 'round', 'phase', 'end']
const untilNext = (later: BattleEvent[]) => {
  const end = later.findIndex(({ t }) => ENDS_MOVE.includes(t))
  return end < 0 ? later : later.slice(0, end)
}

// A giant takes its time, and everybody sees whether it was answered
export function weighty(battle: BattleView, move: Extract<BattleEvent, { t: 'move' }>, later: BattleEvent[], beats: Beat[]): Beat[] {
  const staging = showOf(battle)?.moves[move.id]
  if (!staging) return beats
  const answered = untilNext(later).some((event) => event.t === 'answered')
  const { ready, strike } = staging.sounds ?? {}
  return beats.map((beat, i) => {
    const own = i === 0 ? ready : answered ? undefined : strike
    // Its own sounds take the place of a score
    return { ...beat, show: answered ? undefined : beat.show, sound: own ?? beat.sound, score: staging.sounds ? undefined : beat.score, duration: staging.ms[i] ?? beat.duration, boss: { ...beat.boss, answered } }
  })
}

export const followed = (before: BattleView, event: BattleEvent, after: BattleView): BattleView => showOf(after)?.follows?.(before, event, after) ?? after

// Its own sounds for what changed, in place of the usual one for its words
export function heard(frames: Frame[], event: BattleEvent, before: BattleView, after: BattleView): Frame[] {
  const [first, ...rest] = frames
  if (!first || before.boss === after.boss || foesOf(after)[0]!.hp <= 0) return frames
  const sounds = showOf(after)?.hears?.(before, after) ?? []
  if (!sounds.length) return frames
  return [{ ...first, sound: event.t === 'boss' ? undefined : first.sound, sounds: [...(first.sounds ?? []), ...sounds] }, ...rest]
}

const TELL = 1050
const RISES = 240
const NOTHING = ['momentum', 'resolve', 'guard', 'recover']

function visitFrame(show: SleeperShow, battle: BattleView, id: string, way: 'comes' | 'falls', message: string): Frame | null {
  const unit = battle.units.find((one) => one.id === id)
  const figure = unit && figureOf(show, battle, unit)
  const step = figure?.kind === 'giant' ? figure.visits?.[way] : undefined
  if (!step) return null
  const { poses: [own = 'idle', leads], ms, sound, shake } = step
  return { battle, message, duration: ms, sound, shake, boss: { poses: { [id]: own, ...(leads && { [foesOf(battle)[0]!.id]: leads }) } } }
}

// Its own beats in place of the plain ones, null where the plain ones do
export function bossBeats(moment: Moment): Frame[] | null {
  const { beat, event, later, before, after } = moment
  const show = showOf(after)
  const lead = foesOf(after)[0]
  if (!show || !lead) return null
  const isOver = lead.hp <= 0
  const own = isOver ? null : show.beats?.(moment)
  if (own) return own
  switch (event.t) {
    case 'tell':
      return [{ ...beat, battle: after, callout: undefined, duration: TELL, sound: show.tells[event.id]?.sound ?? beat.sound }]
    case 'answered': {
      const falls = show.moments.answered?.[event.id]
      return falls ? fallFrames(after, falls, beat) : [{ ...beat, battle: after, shake: 'small', sound: show.tells[event.id]?.answered ?? beat.sound }]
    }
    // It stays down until the shell cracks
    case 'guard':
      return isOver || (show.moments.answered && event.unit === lead.id && later[0]?.t === 'break') ? [] : null
    // Without its Guard it cannot hold it either
    case 'break': {
      const held = before.units.filter(({ id }) => id === event.unit).map(raisedBy)[0]
      const falls = held && !isOver && show.moments.answered?.[held]
      return falls ? fallFrames(after, falls, beat) : null
    }
    case 'arrive': {
      const comes = visitFrame(show, after, event.unit, 'comes', beat.message)
      return comes && [comes]
    }
    // Arms come back up on the way into a new phase
    case 'revive': {
      const comes = visitFrame(show, after, event.unit, 'comes', `${unitName(after, event.unit)} is back.`)
      if (comes) return [comes]
      return untilNext(later).length < later.length && later[untilNext(later).length]!.t === 'phase' && event.unit !== lead.id
        ? [{ battle: after, message: '', duration: RISES, boss: { poses: { [event.unit]: 'rise' } } }]
        : null
    }
    case 'phase':
      return phaseFrames(show, event, before, after)
    case 'faint': {
      if (event.unit === lead.id) return [sinkFrame(show, after, lead)]
      if (isOver && foesOf(after).some(({ id }) => id === event.unit)) return []
      const falls = visitFrame(show, after, event.unit, 'falls', beat.message)
      // Nobody broke it, it was done
      return falls && (event.by ? [falls] : [])
    }
    case 'boss':
      return isOver ? [sleepFrame(show, after, lead, event.text)] : null
    case 'end':
      return event.winner === 1 ? [stepFrame(after, show.moments.gloats, { moment: 'gloats' }), { ...beat, battle: after }] : null
    default:
      // A frame without length would show it asleep for a blink
      return isOver && NOTHING.includes(event.t) ? [] : null
  }
}

// The blow that takes the last health of a Sleeper, whoever else still stands
export const fallsAsleep = (event: BattleEvent, later: BattleEvent[], { boss, units }: BattleView): boolean => {
  if (!boss?.sleeper || (event.t !== 'damage' && event.t !== 'tick') || event.hp > 0) return false
  return Boolean(units.find(({ id }) => id === event.unit)?.boss) && !later.some((next) => next.t === 'damage' && next.unit === event.unit)
}

// Its last health is gone, but it stands until it sinks
export function reeling(frames: Frame[]): Frame[] {
  const sinks = frames.findIndex(({ boss }) => boss?.moment === 'sinks')
  return frames.map((frame, i) => {
    const lead = foesOf(frame.battle)[0]
    return i < sinks && lead && lead.hp <= 0 ? { ...frame, boss: { ...frame.boss, moment: 'reels', poses: { [lead.id]: 'hurt' } } } : frame
  })
}

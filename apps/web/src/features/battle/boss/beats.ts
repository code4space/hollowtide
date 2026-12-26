import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Beat, Frame } from '../frame'
import { unitName } from '../state'
import { figureOf, foesOf } from './figure'
import { answeredFrames, phaseFrames, sinkFrame, sleepFrame, stepFrame } from './moments'
import { showOf } from './registry'
import { raisedBy } from './tell'
import type { Moment, SleeperShow, Step } from './types'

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

export const followed = (battle: BattleView, event: BattleEvent): BattleView => showOf(battle)?.follows?.(battle, event) ?? battle

const TELL = 1050
const RISES = 240
const NOTHING = ['momentum', 'resolve', 'guard', 'recover']

// A blow that comes to nothing in more than one step
const burstFrames = (battle: BattleView, beat: Beat, steps: readonly Step[]): Frame[] => steps.map((step, i) => {
  const isLast = i === steps.length - 1
  return { ...stepFrame(battle, step, { answered: true, burst: i }, isLast ? beat.message : ''), callout: isLast ? beat.callout : undefined }
})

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
  const heard = event.t === 'boss' ? show.hears?.(before, after) : undefined
  switch (event.t) {
    case 'tell':
      return [{ ...beat, battle: after, callout: undefined, duration: TELL, sound: show.tells[event.id]?.sound ?? beat.sound }]
    case 'answered': {
      const { bursts, answered } = show.tells[event.id] ?? {}
      if (bursts) return burstFrames(after, beat, bursts)
      const scene = show.moments.answered?.[event.id]
      return scene ? answeredFrames(after, scene, beat) : [{ ...beat, battle: after, shake: 'small', sound: answered ?? beat.sound }]
    }
    // It stays down until the shell cracks
    case 'guard':
      return isOver || (show.moments.answered && event.unit === lead.id && later[0]?.t === 'break') ? [] : null
    // Without its Guard it cannot hold it either
    case 'break': {
      const held = before.units.filter(({ id }) => id === event.unit).map(raisedBy)[0]
      const bursts = held && !isOver && show.tells[held]?.bursts
      return bursts ? burstFrames(after, beat, bursts) : null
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
      if (isOver) return [sleepFrame(show, after, lead, event.text)]
      return heard ? [{ ...beat, battle: after, sound: heard }] : null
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

export const retold = (frames: Frame[], final?: BattleView): Frame[] => (final && showOf(final)?.retell?.(frames, final)) || frames

// Its last health is gone, but it stands until it sinks
export function reeling(frames: Frame[]): Frame[] {
  const sinks = frames.findIndex(({ boss }) => boss?.moment === 'sinks')
  return frames.map((frame, i) => {
    const lead = foesOf(frame.battle)[0]
    return i < sinks && lead && lead.hp <= 0 ? { ...frame, boss: { ...frame.boss, moment: 'reels', poses: { [lead.id]: 'hurt' } } } : frame
  })
}

import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Beat, Frame } from '../frame'
import { foesOf } from './figure'
import { showOf } from './registry'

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
  return beats.map((beat, i) => ({ ...beat, duration: staging.ms[i] ?? beat.duration, boss: { ...beat.boss, answered } }))
}

const TELL = 1050
const PHASE = { gathers: 620, turns: 1500 }

// Its own beats in place of the plain one
export function bossBeats(beat: Beat, event: BattleEvent, before: BattleView, after: BattleView): Frame[] | null {
  if (!showOf(after)) return null
  const lead = foesOf(after)[0]!.id
  switch (event.t) {
    case 'tell':
      return [{ ...beat, battle: after, callout: undefined, duration: TELL }]
    case 'phase':
      return [
        { battle: before, message: '', duration: PHASE.gathers, shake: 'small', sound: 'grow', boss: { moment: 'gathers', poses: { [lead]: 'swell' } } },
        { ...beat, battle: after, callout: undefined, duration: PHASE.turns, boss: { moment: 'turns', poses: { [lead]: 'roar' } } },
      ]
    default:
      return null
  }
}

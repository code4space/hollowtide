import type { BattleEvent, BattleView, UnitView } from '@hollowtide/contracts'
import type { SoundName } from '../../../../audio/AudioManager'
import type { Action, Frame, SoundCue } from '../../frame'
import { foesOf } from '../figure'
import type { Moment } from '../types'

const ELSEWHERE = ['round', 'turn', 'move', 'phase', 'end']
const QUIET = ['momentum', 'resolve', 'guard', 'recover']
const soon = (later: BattleEvent[], kind: BattleEvent['t']) => {
  const end = later.findIndex(({ t }) => ELSEWHERE.includes(t))
  return (end < 0 ? later : later.slice(0, end)).some(({ t }) => t === kind)
}
const next = (later: BattleEvent[]) => later.find(({ t }) => !QUIET.includes(t))
const posed = (battle: BattleView, pose: string) => ({ [foesOf(battle)[0]!.id]: pose })

const STRIKES = 620
function strikes(battle: BattleView, text: string): Frame {
  return { battle, message: text, callout: { kind: 'boss', text }, duration: STRIKES, sound: 'horoStrikes', shake: 'small', boss: { act: 'strikes', poses: posed(battle, 'ring') } }
}

// Its last blow undone, then everybody's, the last one first
const STEP = 170
const LANDS = 380
const SHARES = [0.14, 0.34, 0.5, 0.64, 0.8, 0.92]
const GETS_UP = 0.3
const NOTHING_TO_TURN = 420

const undone = (unit: UnitView, was: UnitView, share: number): UnitView => {
  if (was.hp === unit.hp) return unit
  if (was.hp <= 0) return { ...unit, hp: share < GETS_UP ? 0 : Math.max(1, Math.round(unit.hp * share)) }
  return { ...unit, hp: Math.max(1, Math.round(was.hp + (unit.hp - was.hp) * share)) }
}
const backing = (unit: string, target: string, phase: Action['phase']): Action =>
  ({ unit, name: '', skillId: null, style: 'melee', element: null, targets: [target], signature: false, phase })

export function whirled(before: BattleView, after: BattleView, text: string): Frame[] {
  const changed = after.units.filter((unit, i) => unit.hp !== before.units[i]!.hp)
  const lead = foesOf(after)[0]!
  const base = { message: text, callout: { kind: 'plain', text: 'Back to how it was' } as const }
  if (!changed.length) return [{ ...base, battle: after, duration: NOTHING_TO_TURN, sound: 'horoSets', boss: { act: 'whirls', share: 1 } }]
  // Whoever went last goes back first
  const team = [...after.order].reverse().filter((id) => after.units.some((unit) => unit.id === id && unit.side === 0 && unit.hp > 0)).slice(0, 2)
  const steps = SHARES.map((share, i): Frame => {
    const battle = { ...after, units: after.units.map((unit, n) => undone(unit, before.units[n]!, share)) }
    const actor = i >= 2 ? team[Math.floor((i - 2) / 2)] : undefined
    const unit = changed[i]
    const back = unit && unit.hp - before.units.find(({ id }) => id === unit.id)!.hp
    return {
      ...base, message: '', battle, duration: STEP, sound: i === 0 ? 'horoWhirls' : undefined,
      action: actor ? backing(actor, lead.id, i % 2 ? 'ready' : 'impact') : undefined,
      popup: unit && back ? { unit: unit.id, text: `${back > 0 ? '+' : ''}${back}`, tone: back > 0 ? 'heal' : 'weak', label: 'Turned back' } : undefined,
      boss: { act: 'whirls', share, poses: posed(after, ['slam', 'heave', 'hurt', 'idle', 'hurt', 'idle'][i]!) },
    }
  })
  return [...steps, { ...base, battle: after, duration: LANDS, sound: 'horoSets', shake: 'small', effects: [{ kind: 'rise', to: changed.map(({ id }) => id) }], boss: { act: 'whirls', share: 1 } }]
}

// A bell that somebody holds still with both hands
const CHOKES = { ms: 480, stop: 150 }
const DROOPS = 860
function chokes({ battle }: Frame, text: string): Frame[] {
  const callout = { kind: 'answered', text: 'Answered!', detail: text } as const
  return [
    { battle, message: text, callout, duration: CHOKES.ms, stop: CHOKES.stop, shake: 'big', sound: 'horoChokes', boss: { act: 'chokes', poses: posed(battle, 'stuck') } },
    { battle, message: '', callout, duration: DROOPS, sound: 'horoSprings', boss: { act: 'hangs', poses: posed(battle, 'jam') } },
  ]
}

const WINDS = 1080
export function clockBeats({ event, later, before, after }: Moment): Frame[] | null {
  switch (event.t) {
    case 'boss': {
      if (!event.text) return null
      // The same words come once more with the sign
      if (next(later)?.t === 'answered') return []
      if (soon(later, 'rewind')) return [strikes({ ...after, boss: before.boss && { ...before.boss, omen: null } }, event.text)]
      const wound = !before.boss?.gauge && after.boss?.gauge
      return wound ? [{ battle: after, message: event.text, callout: { kind: 'boss', text: event.text }, duration: WINDS, sound: 'horoWinds', boss: { act: 'winds', poses: posed(after, 'wind') } }] : null
    }
    // Only one thing at a time, the new sky comes with the hands
    case 'weather':
      return soon(later, 'rewind') ? [] : null
    case 'rewind':
      return whirled(before, after, 'Everybody has the health again that they had then.')
    case 'answered':
      return chokes({ battle: after, message: '', duration: 0 }, event.text)
    default:
      return null
  }
}

const QUARTERS: readonly SoundName[] = ['horoQuarter1', 'horoQuarter2', 'horoQuarter3']
const HAND_UP: SoundCue = { name: 'horoHandUp', delay: 0.42 }
const STROKES = 9
const withSounds = (frame: Frame, sounds: SoundCue[]): Frame => ({ ...frame, sounds: [...(frame.sounds ?? []), ...sounds] })

// Rounds and strokes only come with the view at the end. The hands cannot wait that long
export function countAlong(frames: Frame[], final: BattleView): Frame[] {
  let known: BattleView['boss'] = null
  let boss: BattleView['boss'] = null
  let round = frames[0]?.battle.round ?? 0
  let struck = false
  const own = frames.some(({ boss: cue }) => cue?.act === 'strikes' || cue?.act === 'winds')
  return frames.map((frame, i) => {
    const { battle, action, crack } = frame
    if (battle.boss !== known) known = boss = battle.boss
    if (!boss || !known) return frame
    const sounds: SoundCue[] = []
    if (boss.phase === 3) {
      const actor = action?.phase === 'impact' && battle.units.find(({ id }) => id === action.unit)
      if (actor && actor.side === 0 && !struck && boss.gauge) {
        struck = true
        const value = Math.min(STROKES, boss.gauge.value + 1)
        boss = { ...boss, gauge: { ...boss.gauge, value } }
        sounds.push({ name: 'horoStroke', pitch: 1 + value * 0.045 })
      }
      if (action?.skillId === 'twelfthStroke' && boss.gauge) boss = { ...boss, gauge: { ...boss.gauge, value: STROKES } }
      else if (frames[i - 1]?.action?.skillId === 'twelfthStroke' && boss.gauge) boss = { ...boss, gauge: { ...boss.gauge, value: 0 } }
    } else if (battle.round !== round) {
      round = battle.round
      if (!own && round === final.round && final.boss?.phase === boss.phase && final.boss.gauge && boss.gauge) {
        boss = final.boss
        const quarter = QUARTERS[boss.gauge!.value - 1]
        if (quarter) sounds.push({ name: quarter })
        if (boss.omen) sounds.push(HAND_UP)
      }
    }
    // It stands there for a moment before it lets go
    const lead = foesOf(battle)[0]
    const cue = crack && crack === lead?.id ? { ...frame.boss, act: 'chokes', poses: { [lead.id]: 'stuck' } } : frame.boss
    const told = { ...frame, battle: { ...battle, boss }, boss: cue }
    return sounds.length ? withSounds(told, sounds) : told
  })
}

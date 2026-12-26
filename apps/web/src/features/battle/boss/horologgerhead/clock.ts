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

// Its sign goes down as soon as it is settled
const settled = (battle: BattleView): BattleView => (battle.boss?.omen ? { ...battle, boss: { ...battle.boss, omen: null } } : battle)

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
function chokes(battle: BattleView, text: string): Frame[] {
  const callout = { kind: 'answered', text: 'Answered!', detail: text } as const
  return [
    { battle, message: text, callout, duration: CHOKES.ms, stop: CHOKES.stop, shake: 'big', sound: 'horoChokes', boss: { act: 'chokes', poses: posed(battle, 'stuck') } },
    { battle, message: '', callout, duration: DROOPS, sound: 'horoSprings', boss: { act: 'hangs', poses: posed(battle, 'jam') } },
  ]
}

const WINDS = 1080
export function clockBeats({ beat, action, event, later, before, after }: Moment): Frame[] | null {
  switch (event.t) {
    case 'boss': {
      if (!event.text) return null
      // The same words come once more with the sign
      if (next(later)?.t === 'answered') return []
      if (soon(later, 'rewind')) return [strikes(settled({ ...after, boss: before.boss }), event.text)]
      const wound = !before.boss?.gauge && after.boss?.gauge
      return wound ? [{ battle: after, message: event.text, callout: { kind: 'boss', text: event.text }, duration: WINDS, sound: 'horoWinds', boss: { act: 'winds', poses: posed(after, 'wind') } }] : null
    }
    // Only one thing at a time, the new sky comes with the hands
    case 'weather':
      return soon(later, 'rewind') ? [] : null
    case 'rewind':
      return whirled(before, after, 'Everybody has the health again that they had then.')
    // It stands there for a moment before it lets go
    case 'break':
      return event.unit === foesOf(after)[0]!.id ? [{ ...beat, action, battle: after, boss: { act: 'chokes', poses: posed(after, 'stuck') } }] : null
    case 'answered':
      return chokes(after, event.text)
    default:
      return null
  }
}

const QUARTERS: readonly SoundName[] = ['horoQuarter1', 'horoQuarter2', 'horoQuarter3']
const HAND_UP: SoundCue = { name: 'horoHandUp', delay: 420 }
// One more of the quarter chime with every round, and in the end one stroke for every move
export function hears({ boss: before }: BattleView, { boss: after }: BattleView): SoundCue[] {
  const [had, has] = [before?.gauge?.value ?? 0, after?.gauge?.value ?? 0]
  if (after?.phase === 3) return before?.phase === 3 && has > had ? [{ name: 'horoStroke', pitch: 1 + has * 0.045 }] : []
  const quarter = has > had ? QUARTERS[has - 1] : undefined
  return [...(quarter ? [{ name: quarter }] : []), ...(after?.omen && !before?.omen ? [HAND_UP] : [])]
}

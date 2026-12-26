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
export function clockBeats({ event, later, before, after }: Moment): Frame[] | null {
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
    case 'answered':
      return chokes(settled(after), event.text)
    default:
      return null
  }
}

type Boss = NonNullable<BattleView['boss']>
const QUARTERS: readonly SoundName[] = ['horoQuarter1', 'horoQuarter2', 'horoQuarter3']
const HAND_UP: SoundCue = { name: 'horoHandUp', delay: 0.42 }
const STROKES = 9
const gauged = (boss: Boss, value: number): Boss => (boss.gauge ? { ...boss, gauge: { ...boss.gauge, value: Math.min(STROKES, value) } } : boss)
// Before the first round it counts none at all
const isUnset = ({ phase, gauge }: Boss) => Boolean(gauge && phase !== 3 && gauge.value === gauge.max)
const lands = ({ action, battle }: Frame) => action?.phase === 'impact' && battle.units.some(({ id, side }) => id === action.unit && side === 0)
const isTwelfth = (frame?: Frame) => frame?.action?.skillId === 'twelfthStroke'

// One more of the quarter chime with every round
function chimes({ gauge, omen }: Boss): SoundCue[] {
  const quarter = QUARTERS[(gauge?.value ?? 0) - 1]
  return [...(quarter ? [{ name: quarter }] : []), ...(omen ? [HAND_UP] : [])]
}

// It stands there for a moment before it lets go
function holdsStill({ battle, boss, crack }: Frame): Frame['boss'] {
  const lead = foesOf(battle)[0]
  return crack && crack === lead?.id ? { ...boss, act: 'chokes', poses: { [lead.id]: 'stuck' } } : boss
}

// Rounds and strokes only come with the view at the end. The hands cannot wait that long
export function countAlong(frames: Frame[], final: BattleView): Frame[] {
  const opening = frames[0]?.battle
  const tellsItself = frames.some(({ boss }) => boss?.act === 'strikes' || boss?.act === 'winds')
  let known: Boss | null = null
  let boss: Boss | null = null
  let round = opening?.round
  let [struck, stopped] = [false, false]

  const stroke = (now: Boss, frame: Frame, last?: Frame): [Boss, SoundCue[]] => {
    if (isTwelfth(frame)) return [gauged(now, STROKES), []]
    if (isTwelfth(last)) return [gauged(now, 0), []]
    if (struck || !lands(frame) || !now.gauge) return [now, []]
    struck = true
    const next = gauged(now, now.gauge.value + 1)
    return [next, [{ name: 'horoStroke', pitch: 1 + next.gauge!.value * 0.045 }]]
  }
  const hour = (now: Boss, frame: Frame): [Boss, SoundCue[]] => {
    if (frame.battle.round === round) return [now, []]
    round = frame.battle.round
    const next = final.boss
    const goesOn = !tellsItself && round === final.round && next?.phase === now.phase && next.gauge && now.gauge
    return goesOn ? [next, chimes(next)] : [now, []]
  }

  return frames.map((frame, i) => {
    const { battle } = frame
    if (!battle.boss) return frame
    if (battle.boss !== known) {
      known = battle.boss
      boss = isUnset(known) ? final.boss : known
    }
    if (!boss) return frame
    const [next, sounds] = boss.phase === 3 ? stroke(boss, frame, frames[i - 1]) : hour(boss, frame)
    boss = next
    const cue = holdsStill(frame)
    if (cue?.act === 'chokes') stopped = true
    if (battle.round !== opening?.round || boss.phase !== opening?.boss?.phase) stopped = false
    const now = { ...battle, boss }
    return { ...frame, battle: stopped ? settled(now) : now, boss: cue, ...(sounds.length && { sounds: [...(frame.sounds ?? []), ...sounds] }) }
  })
}

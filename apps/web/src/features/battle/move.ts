import type { BattleEvent, BattleView, Element, MoveStyle } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import { SKILLS } from '../../audio/names'
import { elementIcon } from '../../lib/art'
import { cueOf } from './cue'
import type { Action, Beat, Effect } from './frame'
import { SKETCHES } from './fx/show/sketches'
import { buildOf } from './stage/mass'
import { unitName } from './state'
import { ultimateBeats } from './ultimateBeats'

type Move = Extract<BattleEvent, { t: 'move' }>

const ENDS_ACTION = ['move', 'turn', 'round', 'boss', 'end']
const REACHES = ['damage', 'miss', 'heal', 'barrier', 'condition', 'status', 'cured']

const capital = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`
export const castSound = (element: Element) => `cast${capital(element)}` as SoundName
export const ownSound = ({ skillId }: Pick<Action, 'skillId'>): SoundName | undefined => SKILLS.find((name) => skillId && name === `skill${capital(skillId)}`)

function reached(events: BattleEvent[]) {
  const end = events.findIndex((event) => ENDS_ACTION.includes(event.t))
  const own = end === -1 ? events : events.slice(0, end)
  return [...new Set(own.flatMap((event) => (REACHES.includes(event.t) && 'unit' in event ? [event.unit] : [])))]
}

export function actionOf(battle: BattleView, move: Move, rest: BattleEvent[]): Action {
  const skill = battle.units.find((unit) => unit.id === move.unit)?.skills.find(({ id }) => id === move.id)
  const targets = move.style === 'area' || !move.target ? reached(rest) : [move.target]
  return {
    unit: move.unit,
    name: move.name,
    // A copycat borrows the picture too
    skillId: skill?.id ?? (move.style === 'ultimate' || battle.boss?.sleeper || SKETCHES[move.id] ? move.id : null),
    style: move.style,
    element: move.element,
    targets: targets.length ? targets : [move.unit],
    signature: Boolean(skill?.signature),
    phase: 'ready',
  }
}

const PLAIN_EFFECT: Record<MoveStyle, Effect['kind'] | null> = {
  melee: null, ranged: 'travel', area: 'wave', support: 'glow', guard: 'shield', ultimate: null,
}

const isSketched = ({ skillId }: Action) => Boolean(skillId && SKETCHES[skillId])
function strikeEffects(action: Action): Effect[] {
  const { unit, style, element, targets, signature, skillId } = action
  const shared = { from: unit, element: element ?? undefined, strong: signature }
  if (isSketched(action)) return []
  const kind = PLAIN_EFFECT[style]
  return [
    ...(kind ? [{ ...shared, kind, to: style === 'guard' ? [unit] : targets }] : []),
    ...(signature && skillId ? [{ ...shared, kind: 'signature' as const, to: targets, skillId }] : []),
  ]
}

const STRIKE_TIME: Record<MoveStyle, number> = { melee: 170, ranged: 230, area: 280, support: 200, guard: 120, ultimate: 0 }
const READY_TIME = { plain: 170, signature: 460 }

const swingOf = (battle: BattleView, { unit }: Action): SoundName => (buildOf(battle.units.find(({ id }) => id === unit)?.sprite ?? '') === 'heavy' ? 'swingHeavy' : 'swingLight')

function moveSound(action: Action): SoundName {
  const { style, element } = action
  if (style === 'melee' || ownSound(action)) return 'step'
  if (style === 'guard') return 'barrier'
  return element ? castSound(element) : 'select'
}

// Windup first, then the blow lands
export function moveBeats(battle: BattleView, move: Move, action: Action, later: BattleEvent[] = []): Beat[] {
  const target = move.target && move.target !== move.unit ? ` on ${unitName(battle, move.target)}` : ''
  const message = `${unitName(battle, move.unit)} used ${move.name}${target}.`
  if (action.style === 'ultimate') return ultimateBeats(battle, action, message, later)
  const element = action.element ?? undefined
  const ready: Beat = {
    message,
    action,
    sound: action.signature ? 'grow' : moveSound(action),
    callout: action.name === 'Attack' ? undefined
      : { kind: action.signature ? 'signature' : 'plain', text: action.name, element, icon: element && elementIcon(element) },
    duration: action.signature ? READY_TIME.signature : READY_TIME.plain,
  }
  const strike: Beat = {
    message: '',
    action: { ...action, phase: 'strike' },
    callout: action.signature ? ready.callout : undefined,
    effects: strikeEffects(action),
    show: isSketched(action) ? cueOf(action, 'sketch') : undefined,
    sound: ownSound(action) ?? (action.signature && element ? castSound(element) : action.style === 'melee' ? swingOf(battle, action) : undefined),
    duration: STRIKE_TIME[action.style] + (action.signature ? 160 : 0),
  }
  return [ready, strike]
}

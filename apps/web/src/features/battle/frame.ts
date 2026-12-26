import type { BattleView, ConditionId, Element, MoveStyle, StatusKind, SummonView, WeatherId } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import type { BossCue } from './boss/cue'
import type { DefeatStyle } from './stage/defeat/styles'

export type PopupTone = 'normal' | 'weak' | 'resist' | 'crit' | 'miss' | 'heal' | 'barrier' | 'status' | 'buff' | 'debuff'

export interface Popup {
  unit: string
  text: string
  tone: PopupTone
  label?: string
  // How the element fared
  match?: { effect: 'weak' | 'resist'; element?: Element }
  // Condition icon name
  icon?: ConditionId | StatusKind
  // 0 to 1, share of the whole health
  weight?: number
}

export interface Action {
  unit: string
  name: string
  // Set for abilities the client may stage
  skillId: string | null
  style: MoveStyle
  element: Element | null
  targets: string[]
  signature: boolean
  phase: 'ready' | 'strike' | 'impact'
}

export type EffectKind = 'burst' | 'travel' | 'wave' | 'rise' | 'sink' | 'shield' | 'shatter' | 'heal' | 'glow' | 'faint' | 'signature' | 'reaction'

export interface Effect {
  kind: EffectKind
  to: string[]
  from?: string
  element?: Element
  strong?: boolean
  // Which signature to stage
  skillId?: string
}

export type CalloutKind = 'plain' | 'signature' | 'reaction' | 'break' | 'weather' | 'tide' | 'boss' | 'shift' | 'fall' | 'command' | 'answered'
export interface Callout {
  kind: CalloutKind
  text: string
  detail?: string
  icon?: string
  element?: Element
}

// One moment of an ultimate on the stage, or the picture of a skill
export interface ShowCue {
  id: string
  element: Element | null
  caster: string
  target?: string
  phase: 'rise' | 'strike' | 'shot' | 'hit' | 'sketch'
  // Who a single blow is meant for, and the how many it is
  at?: string
  count?: number
}
export interface CameraShot { on: string[]; zoom: number; ms?: number }

export interface Frame {
  battle: BattleView
  message: string
  duration: number
  popup?: Popup
  action?: Action
  callout?: Callout
  sound?: SoundName
  effects?: Effect[]
  hurt?: string
  // Hit stop in ms
  stop?: number
  shake?: 'small' | 'big'
  // Shell that cracks open
  crack?: string
  // Trait at work
  tag?: { unit: string; text: string }
  sweep?: WeatherId | 'clear'
  cutIn?: boolean
  show?: ShowCue
  camera?: CameraShot
  // Bars close in and the light goes down, 0 to 1
  cinema?: number
  // Falls in its own way
  fall?: { unit: string; style: DefeatStyle; great: boolean }
  // The blow that decides the fight
  finale?: boolean
  // Its music, and when the first blow falls, in ms from here
  score?: { id: string; by: string; blowAt: number }
  // Many small blows are counted together
  tally?: { unit: string; hits: number; total: number }
  // Boss enters its second phase
  shift?: boolean
  // Somebody called for help comes, acts or leaves
  helper?: { summon: SummonView; how: 'comes' | 'acts' | 'leaves'; to?: string }
  // The fight is over, and the tide takes the stage
  ending?: 'won' | 'lost'
  // Both teams step in
  entrance?: 'teams' | 'boss' | 'sleeper'
  // What only a Sleeper does
  boss?: BossCue
}
export type Beat = Omit<Frame, 'battle'>

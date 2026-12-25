import type { BattleView, ConditionId, Element, MoveStyle, StatusKind, WeatherId } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'

export type PopupTone = 'normal' | 'weak' | 'resist' | 'crit' | 'miss' | 'heal' | 'barrier' | 'status' | 'buff' | 'debuff'

export interface Popup {
  unit: string
  text: string
  tone: PopupTone
  label?: string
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

export type CalloutKind = 'plain' | 'signature' | 'reaction' | 'break' | 'weather' | 'tide' | 'boss' | 'shift'
export interface Callout {
  kind: CalloutKind
  text: string
  detail?: string
  icon?: string
  element?: Element
}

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
  // Boss enters its second phase
  shift?: boolean
  // Both teams step in
  entrance?: 'teams' | 'boss'
}

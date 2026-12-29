import type { BattleView, ConditionId, Element, MoveStyle, QuirkDeed, QuirkId, StatusKind, SummonView, WeatherId } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import type { Blow } from './blow'
import type { BossCue } from './boss/cue'
import type { Landing } from './landings'
import type { DefeatStyle } from './stage/defeat/styles'

export interface SoundCue {
  name: SoundName
  pitch?: number
  level?: number
  delay?: number
  // -1 is left, 1 is right
  pan?: number
}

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
  // Links of a chain, from two on
  chain?: number
  // Not from the blow itself, so it speaks more softly
  aside?: boolean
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

export type EffectKind = 'burst' | 'impact' | 'chips' | 'unguard' | 'coins' | 'travel' | 'wave' | 'rise' | 'sink' | 'shield' | 'shatter' | 'heal' | 'glow' | 'faint' | 'signature' | 'reaction'

export interface Effect {
  kind: EffectKind
  to: string[]
  from?: string
  element?: Element
  strong?: boolean
  // Of an impact, 1 to 4. Of chips, how many
  power?: number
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
  // Whom the skill strikes, and after how many seconds
  blows?: Landing[]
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
  // Layers below it, each in its own voice
  sounds?: SoundCue[]
  effects?: Effect[]
  hurt?: string
  // How hard the hurt one is hit
  blow?: Blow
  // Hit stop in ms
  stop?: number
  shake?: 'small' | 'big'
  // Shell that cracks open
  crack?: string
  // Trait at work
  tag?: { unit: string; text: string }
  // A foe does what it always does
  habit?: { unit: string; id: QuirkId; name: string; text: string; deed: QuirkDeed | 'shows' }
  // Somebody stands in front of somebody else
  guards?: { unit: string; for: string }
  // The whole stage lights up for a moment
  flash?: { color: string; strength: number }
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

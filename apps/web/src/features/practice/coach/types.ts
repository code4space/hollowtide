import type { BattleAction, BattleEvent, BattleView, CommandId, UnitView } from '@hollowtide/contracts'
import type { CardId } from '../../battle/deck/cards'

export type Place =
  // Points at the target once the card is chosen
  | { on: 'card'; card: CardId; target?: string }
  | { on: 'command'; command: CommandId }
  | { on: 'unit' | 'guard' | 'intent' | 'weakness'; unit: string }
  | { on: 'captain' | 'order' | 'momentum' }

export interface Task { title: string; text: string; at?: Place; compare?: true }
export interface Reply {
  title: string; text: string; at?: Place; done?: boolean
  // Steps that make no sense after this one
  covers?: string[]
}

// What a step may look at
export interface Now {
  battle: BattleView
  me: UnitView
  // Everything since this step began
  since: BattleEvent[]
  done: readonly string[]
}
// One move of the player and all that came of it
export interface Act {
  before: BattleView
  after: BattleView
  action: BattleAction
  events: BattleEvent[]
}
export interface Judged extends Act { me: UnitView; own: BattleEvent[]; since: BattleEvent[] }

export interface Step {
  id: string
  // Null while the fight gives no occasion for it
  task: (now: Now) => Task | null
  // Without one it is only looked at
  judge?: (act: Judged) => Reply | null
}
export interface Script {
  hello: Reply
  steps: Step[]
  // Worth a word whenever it happens, and may stand for a step
  remarks?: { id: string; step?: string; hear: (act: Judged) => Reply | null }[]
  // For a turn without any occasion
  meanwhile: (now: Now) => Task | null
  bye: Reply
}

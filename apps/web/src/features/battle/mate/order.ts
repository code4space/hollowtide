import type { BattleAction } from '@hollowtide/contracts'
import type { Card, CardId } from '../deck/cards'

// The card that the first mate laid down
export function cardOfOrder(action: BattleAction, cards: readonly Card[]): CardId | null {
  switch (action.type) {
    case 'defend': return 'guard'
    case 'command': return action.commandId
    case 'skill': return cards.find((card) => card.action === action.skillId)?.id ?? null
    default: return action.type
  }
}

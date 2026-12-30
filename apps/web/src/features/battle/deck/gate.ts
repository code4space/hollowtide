import type { UnitView } from '@hollowtide/contracts'
import { isCall } from './calls'
import type { Card, CardId } from './cards'

export type Spot = { card: CardId } | { unit: string }

// What a drill leaves open to the player
export interface Gate {
  // 'attack', 'defend', 'ultimate', or the id of a skill or command
  cards: readonly string[]
  // Empty when anybody will do
  targets: readonly string[]
  // Why everything else rests
  reason: string
  refuse: (at: Spot) => void
}

const moveOf = ({ id, call, action }: Card) => (id === 'guard' ? 'defend' : (call?.id ?? action))

export function isAsked({ cards }: Gate, card: Card): boolean {
  if (card.id === 'captain') return cards.some((id) => isCall(id as CardId))
  const move = moveOf(card)
  return move !== null && cards.includes(move)
}

export function askedOf(gate: Gate | null, targets: UnitView[]): UnitView[] {
  const asked = targets.filter(({ id }) => gate?.targets.includes(id))
  return asked.length ? asked : targets
}

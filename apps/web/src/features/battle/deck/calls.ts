import type { BattleView, CommandId, CommandView } from '@hollowtide/contracts'
import type { Card, CardId } from './cards'

export const CALL_KEYS = ['6', '7', '8', '9']
const CALLS: Record<CommandId, true> = { press: true, brace: true, mend: true, gap: true, toll: true, notYet: true, allHands: true, comeAbout: true, turnTide: true }
export const isCall = (id: CardId): id is CommandId => id in CALLS

function callCard({ id, name, description, facts, cost, target, restLeft, blocked }: CommandView, place: number): Card {
  return {
    id, key: CALL_KEYS[place]!, name, text: description, facts, element: null, aim: target,
    state: blocked === null ? 'ready' : restLeft > 0 ? 'cooling' : 'blocked', wait: restLeft, action: null, call: { id, cost, reason: blocked },
  }
}

// What the captain may shout
export const callsOf = ({ captain }: BattleView): Card[] => (captain?.commands ?? []).slice(0, CALL_KEYS.length).map(callCard)

// Small screens keep the commands behind this one
export const CAPTAIN_CARD: Card = { id: 'captain', key: 'c', name: 'Captain', text: 'Your own voice. A command does not end the turn.', facts: [], element: null, aim: 'none', state: 'ready', wait: 0, action: null }

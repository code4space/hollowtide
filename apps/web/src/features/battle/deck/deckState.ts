import { isCall } from './calls'
import type { CardId } from './cards'

export type Step = 'cards' | 'target'

export interface DeckState {
  step: Step
  card: CardId
  target: string | null
  // The next press confirms it
  armed: boolean
  cardOf: Record<string, CardId>
  lastTargets: string[]
}

export type DeckEvent =
  | { type: 'turn'; unit: string; usable: CardId[]; queued: CardId | null; first?: CardId }
  | { type: 'point'; card: CardId; unit: string }
  | { type: 'arm'; card: CardId; unit: string }
  | { type: 'aim'; card: CardId; unit: string; target: string | null }
  | { type: 'target'; target: string }
  | { type: 'back' }
  | { type: 'done' }

export const FRESH: DeckState = { step: 'cards', card: 'attack', target: null, armed: false, cardOf: {}, lastTargets: [] }
const RESTING = { step: 'cards', target: null, armed: false } as const

// A command belongs to nobody's own cards
const remember = ({ cardOf }: DeckState, unit: string, card: CardId) => (isCall(card) ? cardOf : { ...cardOf, [unit]: card })

export function deckReducer(state: DeckState, event: DeckEvent): DeckState {
  switch (event.type) {
    case 'turn': {
      const wanted = event.queued ?? state.cardOf[event.unit]
      return { ...state, ...RESTING, card: wanted && event.usable.includes(wanted) ? wanted : (event.first ?? 'attack') }
    }
    case 'point':
      if (state.card === event.card && state.step === 'cards') return state
      return { ...state, ...RESTING, card: event.card }
    case 'arm':
      return { ...state, ...RESTING, armed: true, card: event.card, cardOf: remember(state, event.unit, event.card) }
    case 'aim':
      return { ...state, step: 'target', armed: false, card: event.card, target: event.target, cardOf: remember(state, event.unit, event.card) }
    case 'target':
      return state.step === 'cards' || state.target === event.target ? state : { ...state, target: event.target }
    case 'back':
      return { ...state, ...RESTING }
    case 'done': {
      const { target, step, card, lastTargets } = state
      return { ...state, ...RESTING, card: isCall(card) ? 'attack' : card, lastTargets: target && step === 'target' ? [target, ...lastTargets.filter((id) => id !== target)] : lastTargets }
    }
  }
}

// One place on, round the ends
export function neighbour<T>(list: readonly T[], from: T | null, step: 1 | -1): T | undefined {
  const at = from === null ? -1 : list.indexOf(from)
  if (at < 0) return step === 1 ? list[0] : list.at(-1)
  return list[(at + step + list.length) % list.length]
}

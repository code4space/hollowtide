import { useRef } from 'react'
import type { Card } from './cards'
import type { Deck, Press } from './useDeck'

// Tells mouse, finger and key apart for every card
export function usePresses(deck: Deck) {
  const { live, state, steered, led } = deck
  const pointer = useRef<{ down: boolean; type: string }>({ down: false, type: 'mouse' })
  const howOf = (detail: number): Press => (detail > 0 && pointer.current.type !== 'mouse' ? 'touch' : 'click')

  const propsOf = (card: Card) => ({
    card, live: live || steered, on: led === card.id || (live && !deck.looking && state.card === card.id), armed: state.armed && state.card === card.id, rest: deck.restOf(card),
    onPress: ({ detail }: { detail: number }) => {
      pointer.current.down = false
      deck.choose(card.id, howOf(detail))
    },
    // A press must not first undo the aiming
    onPoint: () => state.step === 'cards' && !state.armed && !pointer.current.down && deck.point(card.id),
    onPointerDown: ({ pointerType }: { pointerType: string }) => { pointer.current = { down: true, type: pointerType } },
  })
  return { propsOf, release: () => { pointer.current.down = false } }
}

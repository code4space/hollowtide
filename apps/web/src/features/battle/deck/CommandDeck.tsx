import { useRef, type ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { ActionCard } from './ActionCard'
import { ActorPanel } from './ActorPanel'
import type { Card } from './cards'
import { DeckLine } from './DeckLine'
import { FinisherCard } from './FinisherCard'
import { ItemTray } from './ItemTray'
import type { Deck, Press } from './useDeck'
import './deck.css'
import './card.css'

interface Props {
  battle: BattleView
  deck: Deck
  playing: boolean
  message: string
  waiting: string
  status?: ReactNode
  onSkip?: () => void
}

export function CommandDeck({ battle, deck, playing, message, waiting, status, onSkip }: Props) {
  const { live, actor, cards, state } = deck
  const pointer = useRef<{ down: boolean; type: string }>({ down: false, type: 'mouse' })
  const howOf = (detail: number): Press => (detail > 0 && pointer.current.type !== 'mouse' ? 'touch' : 'click')

  const propsOf = (card: Card) => ({
    card, live, on: live && !deck.looking && state.card === card.id, armed: state.armed && state.card === card.id,
    onPress: ({ detail }: { detail: number }) => {
      pointer.current.down = false
      deck.choose(card.id, howOf(detail))
    },
    // A press must not first undo the aiming
    onPoint: () => state.step === 'cards' && !state.armed && !pointer.current.down && deck.point(card.id),
    onPointerDown: ({ pointerType }: { pointerType: string }) => { pointer.current = { down: true, type: pointerType } },
  })

  return (
    <section
      className="deck"
      data-own-focus
      data-live={live}
      data-step={state.step}
      aria-label="Commands"
      onPointerUp={() => { pointer.current.down = false }}
      onPointerCancel={() => { pointer.current.down = false }}
      onClick={() => playing && onSkip?.()}
    >
      <DeckLine battle={battle} deck={deck} playing={playing} message={message} waiting={waiting} status={status} onSkip={onSkip} />
      <div className="deck-row">
        <ActorPanel actor={actor} live={live} />
        <div className="hand">
          {cards.map((card) => (card.id === 'finisher'
            ? <FinisherCard key={card.id} momentum={battle.momentum[0]} {...propsOf(card)} />
            : <ActionCard key={card.id} count={actor.items.length} {...propsOf(card)} />))}
        </div>
      </div>
      {live && state.step === 'items' && <ItemTray items={actor.items} deck={deck} />}
    </section>
  )
}

import { useRef, type ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { ActionCard } from './ActionCard'
import { ActorPanel } from './ActorPanel'
import { CallTile } from './CallTile'
import { CAPTAIN_CARD } from './calls'
import { CaptainBoard } from './CaptainBoard'
import { CaptainButton } from './CaptainButton'
import { isReady, type Card } from './cards'
import { DeckLine } from './DeckLine'
import { FallenPicker } from './FallenPicker'
import { UltimateCard } from './UltimateCard'
import type { Deck, Press } from './useDeck'
import './deck.css'
import './card.css'
import './captain.css'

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
  const { live, actor, cards, calls, state, spread, calling, lying } = deck
  const captain = calls.length ? battle.captain : null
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

  const board = captain && (
    <CaptainBoard captain={captain} spend={calling && isReady(deck.card) ? deck.card.call!.cost : 0}>
      {calls.map((card) => <CallTile key={card.id} captain={captain} {...propsOf(card)} />)}
    </CaptainBoard>
  )
  const hand = (
    <div className="hand" data-captain={Boolean(captain && !spread)}>
      {cards.map((card) => (card.id === 'ultimate'
        ? <UltimateCard key={card.id} momentum={battle.momentum[0]} {...propsOf(card)} />
        : <ActionCard key={card.id} {...propsOf(card)} />))}
      {captain && !spread && <CaptainButton captain={captain} heard={calls.some(isReady)} {...propsOf(CAPTAIN_CARD)} />}
    </div>
  )
  const table = lying.length > 0 ? <FallenPicker units={lying} deck={deck} /> : calling && !spread ? board : hand

  return (
    <section
      className="deck"
      data-own-focus
      data-live={live}
      data-step={state.step}
      data-spread={Boolean(spread && captain)}
      aria-label="Commands"
      onPointerUp={() => { pointer.current.down = false }}
      onPointerCancel={() => { pointer.current.down = false }}
      onClick={() => playing && onSkip?.()}
    >
      <DeckLine battle={battle} deck={deck} playing={playing} message={message} waiting={waiting} status={status} onSkip={onSkip} />
      <div className="deck-row">
        <ActorPanel actor={actor} live={live} />
        {table}
      </div>
      {spread && board}
    </section>
  )
}

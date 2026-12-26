import type { ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { ActionCard } from './ActionCard'
import { ActorPanel } from './ActorPanel'
import { CallTile } from './CallTile'
import { CAPTAIN_CARD } from './calls'
import { CaptainBoard } from './CaptainBoard'
import { CaptainButton } from './CaptainButton'
import { isReady } from './cards'
import { DeckLine } from './DeckLine'
import { FallenPicker } from './FallenPicker'
import { UltimateCard } from './UltimateCard'
import type { Deck } from './useDeck'
import { usePresses } from './usePresses'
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
  inert?: boolean
  onSkip?: () => void
}

export function CommandDeck({ battle, deck, playing, message, waiting, status, inert, onSkip }: Props) {
  const { live, actor, cards, calls, state, spread, calling, lying } = deck
  const captain = calls.length ? battle.captain : null
  const { propsOf, release } = usePresses(deck)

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
      inert={inert}
      data-own-focus
      data-live={live}
      data-step={state.step}
      data-spread={Boolean(spread && captain)}
      aria-label="Commands"
      onPointerUp={release}
      onPointerCancel={release}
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

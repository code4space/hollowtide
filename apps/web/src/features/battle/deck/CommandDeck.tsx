import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { useShortcuts } from '../../../input'
import { HelmBoard } from '../mate/HelmBoard'
import { HelmButton, HelmLine } from '../mate/HelmLine'
import type { Helm } from '../mate/useHelm'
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
  helm?: Helm | null
  onSkip?: () => void
}

export function CommandDeck({ battle, deck, playing, message, waiting, status, inert, helm = null, onSkip }: Props) {
  const { live, actor, cards, calls, state, spread, calling, lying } = deck
  const captain = calls.length ? battle.captain : null
  const { propsOf, release } = usePresses(deck)
  const [picking, setPicking] = useState(false)
  const boarded = helm !== null && picking
  const { refocus } = deck
  const wasBoarded = useRef(false)
  // Back to the cards once the board is gone
  useEffect(() => {
    if (wasBoarded.current && !boarded) refocus()
    wasBoarded.current = boarded
  }, [boarded, refocus])
  useShortcuts({ h: { label: 'First mate', run: () => setPicking(!picking) } }, { title: 'In battle', active: helm !== null })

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
  const cardsOrCalls = lying.length > 0 ? <FallenPicker units={lying} deck={deck} /> : calling && !spread ? board : hand

  const table = boarded ? <HelmBoard helm={helm} onDone={() => setPicking(false)} /> : cardsOrCalls
  // Taken back in the middle of a move
  const news = helm?.order && !helm.on ? 'The wheel is yours after this move.' : message

  return (
    <section
      className="deck"
      inert={inert}
      data-own-focus
      data-live={live}
      data-steered={deck.steered || undefined}
      data-step={state.step}
      data-spread={Boolean(spread && captain)}
      aria-label="Commands"
      onPointerUp={release}
      onPointerCancel={release}
      // A card takes the wheel, it does not hurry the mate
      onClick={() => playing && !boarded && !deck.steered && onSkip?.()}
    >
      {helm && (boarded || helm.on)
        ? <HelmLine helm={helm} boarded={boarded} status={status} onBoard={() => setPicking(!picking)} />
        : <DeckLine battle={battle} deck={deck} playing={playing} message={news} waiting={waiting} status={status} tool={helm && <HelmButton blocked={helm.blocked !== null} onPress={() => setPicking(true)} />} onSkip={onSkip} />}
      <div className="deck-row">
        <ActorPanel actor={actor} live={live} />
        {table}
      </div>
      {spread && board}
    </section>
  )
}

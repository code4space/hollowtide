import type { ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import { lineOf } from './lineOf'
import type { Deck } from './useDeck'

interface Props {
  battle: BattleView
  deck: Deck
  playing: boolean
  message: string
  waiting: string
  status?: ReactNode
  onSkip?: () => void
}

export function DeckLine({ battle, deck, playing, message, waiting, status, onSkip }: Props) {
  const { live, card, state, calling, spread } = deck
  const roomy = useMediaQuery('(min-width: 1000px)')
  if (!live) {
    return (
      <div className="deck-line" data-waiting="true">
        <p className="deck-news" data-testid="battle-waiting">{(playing && message) || waiting}</p>
        {status}
        {playing && <Button tone="dark" size="small" onClick={onSkip} data-testid="skip-ahead">Skip</Button>}
      </div>
    )
  }
  const { title, aim, text, facts } = lineOf(battle, card, state)
  const deeper = state.step !== 'cards' || state.armed || (calling && !spread)
  return (
    <div className="deck-line" aria-live="polite" data-voice={card.call ? 'captain' : undefined}>
      <div className="deck-detail">
        <p className="deck-title">
          <strong>{title}</strong>
          {aim && <span className="deck-aim">{aim}</span>}
          {text && <span className="deck-text">{text}</span>}
        </p>
        <Facts facts={facts} size="small" layout="line" brief={!roomy} />
      </div>
      {status}
      {deeper && (
        <Button tone="dark" size="small" className="deck-back" onClick={() => deck.back()} aria-label="Back" data-testid="command-back">
          <Icon src={uiIcon('arrow')} className="flip" />
          <span className="deck-back-text">Back</span> <KeyHint name="Escape" />
        </Button>
      )}
    </div>
  )
}

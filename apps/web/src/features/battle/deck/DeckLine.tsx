import type { ReactNode } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import { lineOf, type Line } from './lineOf'
import type { Deck } from './useDeck'
import { useFit } from './useFit'

interface Props {
  battle: BattleView
  deck: Deck
  playing: boolean
  message: string
  waiting: string
  status?: ReactNode
  // Stands at its end, whoever is up
  tool?: ReactNode
  onSkip?: () => void
}

// What gives way first: air, words the plate shows too, the meaning of named effects, then the last facts
const DENSE = 1
const SHORT = 2
const BRIEF = 3

function DeckDetail({ line: { aim, facts, short, ...full } }: { line: Line }) {
  const { ref, level } = useFit([full.title, aim, full.text, ...facts.map((fact) => fact.text)].join('|'), BRIEF + facts.length - 1)
  const { title, text } = level >= SHORT && short ? short : full
  return (
    <div ref={ref} className="deck-detail" data-dense={level >= DENSE}>
      <p className="deck-title">
        <strong>{title}</strong>
        {aim && <span className="deck-aim">{aim}</span>}
        {text && <span className="deck-text">{text}</span>}
      </p>
      <Facts facts={facts} size="small" layout="line" brief={level >= BRIEF} limit={facts.length - Math.max(0, level - BRIEF)} />
    </div>
  )
}

export function DeckLine({ battle, deck, playing, message, waiting, status, tool, onSkip }: Props) {
  const { live, card, state, calling, spread } = deck
  if (!live) {
    return (
      <div className="deck-line" data-waiting="true">
        <p className="deck-news" data-testid="battle-waiting">{(playing && message) || waiting}</p>
        {status}
        {playing && <Button tone="dark" size="small" onClick={onSkip} data-testid="skip-ahead">Skip</Button>}
        {tool}
      </div>
    )
  }
  const deeper = state.step !== 'cards' || state.armed || (calling && !spread)
  return (
    <div className="deck-line" aria-live="polite" data-voice={card.call ? 'captain' : undefined}>
      <DeckDetail line={lineOf(battle, card, state)} />
      {status}
      {deeper && (
        <Button tone="dark" size="small" className="deck-back" onClick={() => deck.back()} aria-label="Back" data-testid="command-back">
          <Icon src={uiIcon('arrow')} className="flip" />
          <span className="deck-back-text">Back</span> <KeyHint name="Escape" />
        </Button>
      )}
      {tool}
    </div>
  )
}

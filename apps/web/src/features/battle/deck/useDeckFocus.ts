import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { DeckState } from './deckState'

interface Options {
  root: RefObject<HTMLElement | null>
  live: boolean
  // Changes with every own turn
  turn: string | null
  state: DeckState
  lookedAt: string | null
}

function selectorOf({ step, card, target }: DeckState, lookedAt: string | null) {
  if (lookedAt) return `[data-unit-button="${lookedAt}"]`
  if (step === 'target' && target) return `[data-unit-button="${target}"]`
  if (step === 'items' && target) return `[data-item="${target}"]`
  return `[data-card="${card}"]`
}

const dialogIsOpen = () => document.querySelector('dialog[open]') !== null

// The real focus follows the one selection
export function useDeckFocus({ root, live, turn, state, lookedAt }: Options) {
  const selector = selectorOf(state, lookedAt)
  const latest = useRef(selector)

  const refocus = useCallback(() => {
    if (!dialogIsOpen()) root.current?.querySelector<HTMLElement>(latest.current)?.focus({ preventScroll: true })
  }, [root])

  useEffect(() => {
    latest.current = selector
    if (!live && !lookedAt) return
    // Tab may have led elsewhere
    const elsewhere = document.activeElement?.closest('[data-hud]')
    if (!elsewhere) refocus()
  }, [selector, live, lookedAt, refocus])

  useEffect(() => {
    if (turn) refocus()
  }, [turn, refocus])

  return refocus
}

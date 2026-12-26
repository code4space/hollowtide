import type { BattleAction, BattleView, DrillAsk, DrillLook } from '@hollowtide/contracts'
import { isCall } from '../../battle/deck/calls'
import type { CardId } from '../../battle/deck/cards'
import type { Spot } from '../../battle/deck/gate'

const seen = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((element) => element.checkVisibility?.() ?? true)
const firstOf = (...selectors: string[]) => selectors.map(seen).find(({ length }) => length > 0) ?? []

const unitPlaces = (id: string) => seen(`[data-unit-button="${id}"], [data-testid="unit-${id}"] .plate`)
const partOf = (id: string, part: string) => firstOf(`[data-testid="unit-${id}"] ${part}`, `[data-unit-button="${id}"]`)

// The server names a move, the deck a card
function cardOf({ units, activeUnit }: BattleView, move: string): CardId {
  if (move === 'defend') return 'guard'
  const skill = units.find(({ id }) => id === activeUnit)?.skills.find(({ id }) => id === move)
  return skill?.slot ?? (move as CardId)
}
const cardPlaces = (card: CardId) => (isCall(card) ? firstOf(`[data-card="${card}"]`, '[data-card="captain"]') : seen(`[data-card="${card}"]`))

// Phones have no room for the chip, but the team is there
function bonusPlaces({ units }: BattleView) {
  const chip = seen('.chip-team')
  return chip.length ? chip : units.filter(({ side }) => side === 0).flatMap(({ id }) => unitPlaces(id))
}

export function placesOf(battle: BattleView, { at, id = '' }: DrillLook): HTMLElement[] {
  switch (at) {
    case 'order': return seen('[data-guide="turn-order"]')
    case 'weather': return seen('[data-testid="weather-chip"]')
    case 'momentum': return seen('[data-card="ultimate"]')
    case 'bonuses': return bonusPlaces(battle)
    case 'resolve': return firstOf('[data-testid="captain-board"]', '[data-testid="captain-button"]')
    case 'unit': return unitPlaces(id)
    case 'plate': return partOf(id, '.plate-body')
    case 'sign': return partOf(id, '.intent')
    case 'guard': return partOf(id, '.guard')
    case 'card': return cardPlaces(cardOf(battle, id))
  }
}

// First the card, then whoever it is for
export function askedPlaces(battle: BattleView, { cards }: DrillAsk): HTMLElement[] {
  if (seen('.deck[data-live="true"][data-step="target"]').length) {
    const ids = seen('[data-unit-button]:is([data-mark="main"], [data-mark="option"])').map(({ dataset }) => dataset.unitButton!)
    if (ids.length) return ids.flatMap(unitPlaces)
  }
  return [...new Set(cards.flatMap((move) => cardPlaces(cardOf(battle, move))))]
}

export function spotOf(battle: BattleView, action: BattleAction): Spot {
  const target = 'target' in action ? action.target : undefined
  if (target && target !== battle.activeUnit) return { unit: target }
  return { card: cardOf(battle, action.type === 'command' ? action.commandId : action.type === 'skill' ? action.skillId : action.type) }
}
export const placeOf = (spot: Spot) => ('unit' in spot ? seen(`[data-unit-button="${spot.unit}"]`) : cardPlaces(spot.card))[0] ?? null
// A word about one card must not hide the others
export const handTop = (card: Element) => card.closest('.hand, .calls')?.getBoundingClientRect().top ?? null
export const deckPlace = () => seen('.deck')[0] ?? null

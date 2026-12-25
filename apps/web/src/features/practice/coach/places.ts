import type { Place } from './types'

const look = (...selectors: string[]) => {
  for (const selector of selectors) {
    const found = document.querySelector<HTMLElement>(selector)
    if (found && (found.checkVisibility?.() ?? true)) return found
  }
  return null
}
const part = (unit: string, name: string) => look(`[data-testid="unit-${unit}"] ${name}`, `[data-unit-button="${unit}"]`)

// All the coach knows about the battle screen
export function placeOf(place: Place): HTMLElement | null {
  switch (place.on) {
    case 'card': {
      const { card, target } = place
      const isAiming = look(`.deck[data-step="target"] [data-card="${card}"][data-on="true"]`)
      return (isAiming && look(target ? `[data-testid="command-target-${target}"]` : '[data-unit-button][data-mark="main"]')) || look(`[data-card="${card}"]`)
    }
    case 'command': return look(`[data-command="${place.command}"]`, '[data-testid="captain-bar"]')
    case 'captain': return look('[data-testid="captain-bar"]')
    case 'order': return look('[data-guide="turn-order"]')
    case 'momentum': return look('[data-card="ultimate"]')
    case 'unit': return look(`[data-unit-button="${place.unit}"]`)
    case 'guard': return part(place.unit, '.guard')
    case 'intent': return part(place.unit, '.intent')
    case 'weakness': return part(place.unit, '.plate-weak')
  }
}
export const deckPlace = () => look('.deck')
// No button of the hand may ever be covered
export function shelfOf(target: Element) {
  const buttons = target.closest('.deck')?.querySelectorAll('[data-card], [data-command]')
  return buttons?.length ? Math.min(...[...buttons].map((button) => button.getBoundingClientRect().top)) : null
}

export function backToCards() {
  if (document.activeElement === document.body) look('[data-card][data-on="true"]')?.focus({ preventScroll: true })
}

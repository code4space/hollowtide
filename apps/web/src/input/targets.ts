import type { Direction } from './geometry'

const NOT_TEXT = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'])
type Axis = 'x' | 'y' | 'both' | null

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const LETTERS: Record<string, Direction> = { w: 'up', s: 'down', a: 'left', d: 'right' }

export const elementOf = (target: EventTarget | null) => (target instanceof HTMLElement ? target : null)

const inputType = (element: Element) => (element instanceof HTMLInputElement ? element.type : null)

export function isText(element: Element | null): boolean {
  if (!element) return false
  const type = inputType(element)
  if (type !== null) return !NOT_TEXT.has(type)
  return element.matches('textarea, [contenteditable]:not([contenteditable="false"])')
}

// Letters mean letters here, a select jumps to its options
export const isTyping = (element: Element | null) => isText(element) || Boolean(element?.matches('select'))

export function directionOf(key: string, typing: boolean): Direction | null {
  return ARROWS[key] ?? (typing ? null : LETTERS[key.toLowerCase()]) ?? null
}

// The axis on which an element moves by itself
function ownAxis(element: Element): Axis {
  const holder = element.closest('[data-own-arrows]')
  if (holder) {
    const axis = holder.getAttribute('data-own-arrows')
    return axis === 'x' || axis === 'y' ? axis : 'both'
  }
  if (element.matches('textarea, [contenteditable]:not([contenteditable="false"])')) return 'both'
  if (element.matches('select')) return 'y'
  const type = inputType(element)
  // nothing to walk through in an empty field
  if (isText(element) && (element as HTMLInputElement).value === '' && type !== 'number') return null
  if (type === 'range' || (type !== null && !NOT_TEXT.has(type))) return type === 'number' || type?.includes('date') || type === 'time' ? 'both' : 'x'
  if (element.matches('[role="tab"], [role="radio"]')) {
    return element.closest('[role="tablist"], [role="radiogroup"]')?.getAttribute('aria-orientation') === 'vertical' ? 'y' : 'x'
  }
  return element.closest('[role="slider"], [role="spinbutton"], [role="listbox"], [role="menu"], [role="grid"]') ? 'both' : null
}

export function ownsArrow(element: Element | null, direction: Direction): boolean {
  const axis = element && ownAxis(element)
  if (!axis || axis === 'both') return axis === 'both'
  return axis === (direction === 'left' || direction === 'right' ? 'x' : 'y')
}

const KEY_OF: Record<Direction, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

// Lets WASD steer what only knows arrow keys
export function passOn(element: HTMLElement, direction: Direction): boolean {
  if (element.closest('[data-own-arrows=""], [data-own-arrows="true"]')) return false
  if (element instanceof HTMLInputElement && element.type === 'range') {
    if (direction === 'right' || direction === 'up') element.stepUp()
    else element.stepDown()
    element.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  element.dispatchEvent(new KeyboardEvent('keydown', { key: KEY_OF[direction], bubbles: true, cancelable: true }))
  return true
}

import { prefersReducedMotion } from '../lib/motion'
import type { Direction } from './geometry'

const STEP = 0.4
const behavior = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth')

const scrolls = (element: Element) =>
  element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY)

function scrollerFor(from: Element | null, scope: HTMLElement): Element | null {
  for (let element = from; element && element !== document.body; element = element.parentElement) if (scrolls(element)) return element
  if (scope !== document.body) return [scope, ...scope.querySelectorAll('*')].find(scrolls) ?? null
  return document.scrollingElement
}

// Up and down read on in a text marked data-reader, sideways leaves it
export const readerOf = (from: Element, direction: Direction) =>
  direction === 'up' || direction === 'down' ? from.closest<HTMLElement>('[data-reader]') : null

export function reveal(element: Element) {
  element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: behavior() })
}

export function scrollOn(from: Element | null, scope: HTMLElement, direction: Direction) {
  const sign = { up: -1, down: 1, left: 0, right: 0 }[direction]
  scrollerFor(from, scope)?.scrollBy?.({ top: sign * window.innerHeight * STEP, behavior: behavior() })
}

// Reading comes first when the next control is far away
export function isFarOff(element: Element, direction: Direction): boolean {
  const { top, bottom } = element.getBoundingClientRect()
  const beyond = direction === 'down' ? top - window.innerHeight : direction === 'up' ? -bottom : 0
  return beyond > window.innerHeight * STEP
}

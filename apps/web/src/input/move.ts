import { audio } from '../audio/AudioManager'
import { mapPage } from './floating'
import { closest, nearest, type Box, type Direction } from './geometry'
import { boxOf, firstIn, focused, inHeader, radiosOf, reachableIn, scopeOf } from './reach'
import { isFarOff, readerOf, reveal, scrollOn } from './scroll'
import { ownsArrow } from './targets'

// Steer around what would hold the player up
const TRAP_TOLL = 220

// Where the focus was when its element went away
let lastBox: Box | null = null
export const rememberBox = (element: Element | null) => {
  lastBox = element && boxOf(element)
}

export function focusOn(element: HTMLElement) {
  element.focus({ preventScroll: true })
  reveal(element)
  audio.play('tick')
}

function startAgain(scope: HTMLElement): boolean {
  const reachable = lastBox ? reachableIn(scope) : []
  const near = lastBox ? closest(lastBox, reachable.map(boxOf)) : -1
  const start = reachable[near] ?? firstIn(scope)
  if (start) focusOn(start)
  return Boolean(start)
}

function radioBeside(from: HTMLElement, direction: Direction): HTMLInputElement | null {
  const others = radiosOf(from).filter((radio) => radio !== from)
  return others[nearest(boxOf(from), others.map(boxOf), direction)] ?? null
}

export function moveFocus(direction: Direction) {
  const from = focused()
  const whole = scopeOf(from)
  if (!from || !whole.contains(from)) return startAgain(whole)
  const scope = readerOf(from, direction) ?? whole

  const radio = radioBeside(from, direction)
  if (radio) {
    focusOn(radio)
    radio.click()
    return true
  }

  const others = reachableIn(scope).filter((element) => element !== from && !isTwin(from, element) && isOpen(from, element, direction))
  const boxes = mapPage(from, others)
  const seen = others.filter((_, index) => boxes[index])
  const next = seen[nearest(boxOf(from), boxes.filter((box) => box !== null), direction, (index) => (ownsArrow(seen[index]!, direction) ? TRAP_TOLL : 0))]
  if (next && !isFarOff(next, direction)) focusOn(next)
  else scrollOn(from, scope, direction)
  return true
}

// Sideways steps stay on the page or in its header
const isOpen = (from: Element, to: Element, direction: Direction) =>
  direction === 'up' || direction === 'down' || inHeader(from) === inHeader(to)

const isTwin = (a: Element, b: Element) =>
  a instanceof HTMLInputElement && b instanceof HTMLInputElement && a.type === 'radio' && b.type === 'radio' && a.name === b.name

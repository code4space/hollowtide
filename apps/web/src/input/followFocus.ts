import type { Box } from './geometry'
import { inputMode, onInputMode } from './mode'
import { boxOf, focused } from './reach'

const GLIDE_MS = 110
const EDGE = 2

const framedElement = () => {
  const element = inputMode() === 'keys' ? focused() : null
  return element && !element.closest('[data-own-focus]') ? element : null
}

// Drawn frames sit outside their box
function reachOf(element: Element): number {
  const outsets = getComputedStyle(element).borderImageOutset.split(' ')
  return Math.max(0, ...outsets.map((outset) => (outset.endsWith('px') ? parseFloat(outset) : 0)))
}

const widen = ({ left, top, right, bottom }: Box, by: number): Box => ({
  left: Math.max(EDGE, left - by),
  top: Math.max(EDGE, top - by),
  right: Math.min(document.documentElement.clientWidth - EDGE, right + by),
  bottom: Math.min(window.innerHeight - EDGE, bottom + by),
})

// The top layer keeps the frame above open dialogs
function raise(frame: HTMLElement) {
  if (!frame.showPopover) return
  if (frame.matches(':popover-open')) frame.hidePopover()
  frame.showPopover()
}

export function followFocus(frame: HTMLElement): () => void {
  const corners = [...frame.children] as HTMLElement[]
  let request = 0
  let current: HTMLElement | null = null
  let reach = 0
  let drawn = ''
  let settled = 0

  function change(next: HTMLElement | null) {
    const glides = current !== null && next !== null
    if (next && (!current || next.closest('dialog') !== current.closest('dialog') || !current.isConnected)) raise(frame)
    current = next
    reach = next ? reachOf(next) : 0
    frame.dataset.on = String(next !== null)
    frame.dataset.glide = String(glides)
    settled = performance.now() + GLIDE_MS
  }

  function place({ left, top, right, bottom }: Box) {
    const places = [[left, top], [right, top], [left, bottom], [right, bottom]].map(([x, y]) => `translate(${Math.round(x!)}px, ${Math.round(y!)}px)`)
    const key = places.join()
    if (key === drawn) return
    drawn = key
    corners.forEach((corner, index) => {
      corner.style.transform = places[index]!
    })
  }

  function tick() {
    request = 0
    const next = framedElement()
    if (next !== current) change(next)
    if (frame.dataset.glide === 'true' && performance.now() > settled) frame.dataset.glide = 'false'
    if (current) place(widen(boxOf(current), reach))
    if (inputMode() === 'keys') request = requestAnimationFrame(tick)
  }

  const wake = () => {
    if (!request) request = requestAnimationFrame(tick)
  }
  const stopListening = onInputMode(wake)
  document.documentElement.dataset.focusFrame = 'drawn'
  wake()
  return () => {
    stopListening()
    cancelAnimationFrame(request)
    delete document.documentElement.dataset.focusFrame
  }
}

import { useSyncExternalStore, type FocusEvent, type PointerEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'

const HOVER_MS = 120
const HOLD_MS = 420
const SLACK = 10

// Place is the berth it would take
export interface Peek { creature: CreatureView | null; place: number | null }
const NOTHING: Peek = { creature: null, place: null }

let shown = NOTHING
let timer = 0
let from = { x: 0, y: 0 }
let held = false
const listeners = new Set<() => void>()

function show(creature: CreatureView | null, place: number | null = null) {
  clearTimeout(timer)
  if (shown.creature === creature && shown.place === place) return
  shown = creature || place !== null ? { creature, place } : NOTHING
  listeners.forEach((listener) => listener())
}
function showAfter(delay: number, creature: CreatureView, then?: () => void) {
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    show(creature)
    then?.()
  }, delay)
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

// The one the player is thinking about. Only the preview renders again
export const usePeek = () => useSyncExternalStore(subscribe, () => shown)
export const endPeek = () => show(null)

// A berth under the pointer, while somebody waits for one
export const aimHandlers = (place: number) => ({
  onPointerEnter: ({ pointerType }: PointerEvent) => { if (pointerType === 'mouse') show(null, place) },
  onPointerLeave: () => show(null),
  onFocus: ({ target }: FocusEvent) => { if (target.matches(':focus-visible')) show(null, place) },
  onBlur: () => show(null),
})

// Mouse rests on it, focus reaches it, or a finger holds it
export function peekHandlers(creature: CreatureView, onPick: () => void) {
  return {
    onPointerEnter: ({ pointerType }: PointerEvent) => { if (pointerType === 'mouse') showAfter(HOVER_MS, creature) },
    onPointerLeave: ({ pointerType }: PointerEvent) => { if (pointerType === 'mouse') show(null) },
    onPointerDown: ({ pointerType, clientX, clientY }: PointerEvent) => {
      held = false
      if (pointerType === 'mouse') return
      from = { x: clientX, y: clientY }
      showAfter(HOLD_MS, creature, () => { held = true })
    },
    onPointerMove: ({ pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType !== 'mouse' && !held && Math.hypot(clientX - from.x, clientY - from.y) > SLACK) clearTimeout(timer)
    },
    onPointerUp: ({ pointerType }: PointerEvent) => { if (pointerType !== 'mouse' && !held) clearTimeout(timer) },
    onPointerCancel: () => { if (!held) clearTimeout(timer) },
    // A long press opens the browser menu otherwise
    onContextMenu: (event: { preventDefault: () => void }) => { if (held) event.preventDefault() },
    onFocus: ({ target }: FocusEvent) => { if (target.matches(':focus-visible')) show(creature) },
    onBlur: () => show(null),
    onClick: () => {
      // Lifting the finger after a look is no pick
      if (held) {
        held = false
        return
      }
      show(null)
      onPick()
    },
  }
}

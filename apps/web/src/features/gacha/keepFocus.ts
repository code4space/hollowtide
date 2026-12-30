import { firstIn } from '../../input/reach'

// Brings a lost focus back to the first control of a box
export function keepFocus(box: HTMLElement | null) {
  if (box && document.activeElement === document.body) firstIn(box)?.focus({ preventScroll: true })
}

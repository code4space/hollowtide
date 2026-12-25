// Brings a lost focus back to the first control of a box
export function keepFocus(box: HTMLElement | null) {
  if (document.activeElement !== document.body) return
  box?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
}

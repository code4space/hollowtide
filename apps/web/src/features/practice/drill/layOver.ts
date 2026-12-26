// Puts a mark on something, right where it is now
export function layOver(mark: HTMLElement | null, thing: Element | null) {
  if (!mark || !thing) return
  const { left, top, width, height } = thing.getBoundingClientRect()
  Object.assign(mark.style, { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${Math.round(width)}px`, height: `${Math.round(height)}px` })
  mark.dataset.on = 'true'
}

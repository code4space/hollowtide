import type { Box } from './geometry'

const FOCUSABLE = [
  'a[href]', 'button:not(:disabled)', 'input:not(:disabled):not([type="hidden"])', 'select:not(:disabled)',
  'textarea:not(:disabled)', 'summary', '[tabindex]', '[contenteditable]:not([contenteditable="false"])',
].join()

export const topDialog = (): HTMLElement | null => {
  const open = [...document.querySelectorAll<HTMLElement>('dialog[open]')]
  // One sheet can lie inside another
  return open.filter((dialog) => dialog.contains(document.activeElement)).at(-1) ?? open.at(-1) ?? null
}

export const focused = () => {
  const active = document.activeElement
  return active instanceof HTMLElement && active !== document.body ? active : null
}

export const scopeOf = (element: Element | null): HTMLElement =>
  topDialog() ?? element?.closest<HTMLElement>('[data-focus-scope]') ?? document.body

const isShown = (element: HTMLElement) =>
  element.checkVisibility ? element.checkVisibility({ visibilityProperty: true }) : !element.closest('[hidden]')

export function radiosOf(element: Element): HTMLInputElement[] {
  if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || !element.name) return []
  const named = document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name=${JSON.stringify(element.name)}]:not(:disabled)`)
  return [...named].filter((radio) => radio.form === element.form)
}

// One stop for a radio group, the chosen one
const isSpareRadio = (element: HTMLElement) => radiosOf(element).some((radio) => radio.checked && radio !== element)

export const reachableIn = (scope: HTMLElement): HTMLElement[] =>
  [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.tabIndex >= 0 && !element.closest('[inert], [aria-hidden="true"]') && !isSpareRadio(element) && isShown(element),
  )

// A box to tick is as large as its label
export function boxOf(element: Element): Box {
  const label = element instanceof HTMLInputElement && /checkbox|radio/.test(element.type) ? element.closest('label') : null
  return (label ?? element).getBoundingClientRect()
}

// A radio group is met as one wide stop
export function stopOf(element: Element): Box {
  const boxes = radiosOf(element).map(boxOf)
  if (boxes.length < 2) return boxOf(element)
  return {
    left: Math.min(...boxes.map(({ left }) => left)),
    top: Math.min(...boxes.map(({ top }) => top)),
    right: Math.max(...boxes.map(({ right }) => right)),
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
  }
}

const HEADER = 'header, .topbar, nav[aria-label="Game menu"]'

export const inHeader = (element: Element) => element.closest(HEADER) !== null

export function firstIn(scope: HTMLElement): HTMLElement | null {
  const reachable = reachableIn(scope)
  const wanted = reachable.find((element) => element.closest('[data-focus-first]'))
  if (wanted) return wanted
  const below = scope === document.body ? reachable.filter((element) => !inHeader(element)) : reachable
  const inView = below.find((element) => {
    const { top, bottom } = boxOf(element)
    return top >= 0 && bottom <= window.innerHeight
  })
  return inView ?? below[0] ?? reachable[0] ?? null
}

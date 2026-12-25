import { focused, firstIn } from './reach'

interface Mark {
  selector: string
  index: number
}

const PATIENCE = 4000

export function markOf(element: Element): Mark | null {
  const name = ['data-testid', 'href', 'id'].find((attribute) => element.getAttribute(attribute))
  if (!name) return null
  const selector = `[${name}=${JSON.stringify(element.getAttribute(name))}]`
  return { selector, index: [...document.querySelectorAll(selector)].indexOf(element) }
}

export const findMark = ({ selector, index }: Mark) => document.querySelectorAll<HTMLElement>(selector)[index] ?? null

const marks = new Map<string, Mark>()
let trail: string[] = []

export function remember(path: string, element: Element) {
  const mark = markOf(element)
  if (mark) marks.set(path, mark)
}

// Returns the remembered place on the way back only
export function arriveAt(path: string): Mark | null {
  const known = trail.lastIndexOf(path)
  if (known === trail.length - 1 && known >= 0) return null
  const isReturn = known >= 0
  trail = isReturn ? trail.slice(0, known + 1) : [...trail, path]
  return isReturn ? (marks.get(path) ?? null) : null
}

export const wantedStart = () => {
  const start = document.querySelector('[data-focus-first]') && firstIn(document.body)
  return start?.closest('[data-focus-first]') ? start : null
}

// Screens load late, so wait for the element
export function whenThere(find: () => HTMLElement | null, onFound: (element: HTMLElement) => void): () => void {
  const attempt = () => {
    if (focused()) return stop()
    const element = find()
    if (!element) return
    stop()
    onFound(element)
  }
  const observer = new MutationObserver(attempt)
  const timer = setTimeout(() => stop(), PATIENCE)
  function stop() {
    observer.disconnect()
    clearTimeout(timer)
  }
  observer.observe(document.body, { childList: true, subtree: true })
  attempt()
  return stop
}

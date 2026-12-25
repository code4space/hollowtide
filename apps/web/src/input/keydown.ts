import { audio } from '../audio/AudioManager'
import { goBack } from './back'
import { wantedStart } from './memory'
import { setInputMode } from './mode'
import { moveFocus } from './move'
import { movementIsOff } from './movement'
import { focused, topDialog } from './reach'
import { runShortcut } from './shortcuts'
import { directionOf, elementOf, isText, isTyping, ownsArrow, passOn } from './targets'

const STEERING = new Set(['Tab', 'Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

function leave(event: KeyboardEvent, target: HTMLElement | null): boolean {
  if (event.repeat) return true
  // first out of the field, then off the page
  if (isText(target) && !topDialog()) {
    target?.blur()
    return true
  }
  return goBack()
}

// The first press only shows what the next would do
function markStart(): boolean {
  const start = wantedStart()
  start?.focus()
  return start !== null
}

function confirm(event: KeyboardEvent, target: HTMLElement | null): boolean {
  if (!focused()) return event.key === 'Enter' && markStart()
  if (!target?.matches('button, a[href], summary')) return false
  // a held key must not press twice
  if (event.repeat) return true
  if (!target.matches('a')) return false
  audio.play('click')
  if (event.key === 'Enter') return false
  target.click()
  return true
}

function steer(event: KeyboardEvent, target: HTMLElement | null, typing: boolean): boolean {
  const direction = directionOf(event.key, typing)
  if (!direction || movementIsOff()) return false
  if (ownsArrow(target, direction)) return target !== null && !event.key.startsWith('Arrow') && passOn(target, direction)
  return moveFocus(direction)
}

// True once the key is used up
function answer(event: KeyboardEvent, target: HTMLElement | null, typing: boolean, onHelp: () => void): boolean {
  if (event.key === 'Escape' || (event.key === 'Backspace' && !isText(target))) return leave(event, target)
  if (!typing && !event.repeat && runShortcut(event.key)) return true
  if (!isText(target) && event.key === '?') {
    onHelp()
    return true
  }
  if (event.key === 'Enter' || event.key === ' ') return confirm(event, target)
  return steer(event, target, typing)
}

export function handleKey(event: KeyboardEvent, onHelp: () => void) {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
  const target = elementOf(event.target) ?? focused()
  const typing = isTyping(target)
  if (!typing || STEERING.has(event.key)) setInputMode('keys')
  if (answer(event, target, typing, onHelp)) event.preventDefault()
}

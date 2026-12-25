import { useEffect, useRef, type RefObject } from 'react'
import { isOnTop, useLayer } from './layer'
import { focused } from './reach'

export interface Shortcut {
  run: () => void
  // Without a label it works but stays off the Keys sheet
  label?: string
}
export type Shortcuts = Record<string, Shortcut | (() => void)>

export interface ShortcutGroup {
  title: string
  keys: { key: string; label: string }[]
}

interface Entry {
  title: string
  layer: RefObject<HTMLElement | null> | null
  shortcuts: RefObject<Shortcuts>
}

let entries: Entry[] = []

interface Options {
  title?: string
  active?: boolean
}

// Keys as in event.key, letters in lower case
export function useShortcuts(shortcuts: Shortcuts, { title = 'On this screen', active = true }: Options = {}) {
  const layer = useLayer()
  const latest = useRef(shortcuts)
  useEffect(() => {
    latest.current = shortcuts
  })
  useEffect(() => {
    if (!active) return
    const entry: Entry = { title, layer, shortcuts: latest }
    entries = [entry, ...entries]
    return () => {
      entries = entries.filter((other) => other !== entry)
    }
  }, [active, layer, title])
}

export const nameOfKey = (key: string) => (key === ' ' ? 'Space' : key.length === 1 ? key.toLowerCase() : key)

export function runShortcut(pressed: string): boolean {
  const key = nameOfKey(pressed)
  // a focused control answers these itself
  if ((key === 'Enter' || key === 'Space') && focused()) return false
  const owner = entries.find(({ layer, shortcuts }) => isOnTop(layer) && Object.hasOwn(shortcuts.current, key))
  const shortcut = owner?.shortcuts.current[key]
  if (!shortcut) return false
  if (typeof shortcut === 'function') shortcut()
  else shortcut.run()
  return true
}

export function activeShortcuts(): ShortcutGroup[] {
  const groups = new Map<string, ShortcutGroup['keys']>()
  for (const { title, layer, shortcuts } of [...entries].reverse()) {
    if (!isOnTop(layer)) continue
    for (const [key, shortcut] of Object.entries(shortcuts.current)) {
      if (typeof shortcut === 'function' || !shortcut.label) continue
      groups.set(title, [...(groups.get(title) ?? []), { key, label: shortcut.label }])
    }
  }
  return [...groups].map(([title, keys]) => ({ title, keys }))
}

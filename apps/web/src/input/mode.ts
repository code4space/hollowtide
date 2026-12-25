import { useSyncExternalStore } from 'react'

export type InputMode = 'keys' | 'pointer'

const listeners = new Set<() => void>()

export const inputMode = (): InputMode => (document.documentElement.dataset.input === 'keys' ? 'keys' : 'pointer')

export function setInputMode(mode: InputMode) {
  if (document.documentElement.dataset.input === mode) return
  document.documentElement.dataset.input = mode
  listeners.forEach((listener) => listener())
}

export function onInputMode(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useInputMode = () => useSyncExternalStore(onInputMode, inputMode)

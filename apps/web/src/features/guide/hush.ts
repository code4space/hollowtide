import { useEffect, useSyncExternalStore } from 'react'

let scenes = 0
const listeners = new Set<() => void>()

function change(by: 1 | -1) {
  scenes += by
  listeners.forEach((listener) => listener())
}

// While a scene plays, the guide keeps quiet
export function useHush(active: boolean) {
  useEffect(() => {
    if (!active) return
    change(1)
    return () => change(-1)
  }, [active])
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Dialogs are scenes too
  const watch = new MutationObserver(listener)
  watch.observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] })
  return () => {
    listeners.delete(listener)
    watch.disconnect()
  }
}

export const useHushed = () => useSyncExternalStore(subscribe, () => scenes > 0 || document.querySelector('dialog[open]') !== null)

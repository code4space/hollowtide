import { useLayoutEffect, useSyncExternalStore } from 'react'

// Aside: news waits and Perrin folds his card. Still: nothing new comes up.
// Gone: not a word, for anything could be a hint
export type Quiet = 'aside' | 'still' | 'gone'

const wanted: Record<Quiet, number> = { aside: 0, still: 0, gone: 0 }
const listeners = new Set<() => void>()

function change(quiet: Quiet, by: 1 | -1) {
  wanted[quiet] += by
  listeners.forEach((listener) => listener())
}

// While a scene plays, the guide keeps quiet
export function useHush(active: boolean, quiet: Quiet = 'still') {
  // Before the next picture, or the secret is out
  useLayoutEffect(() => {
    if (!active) return
    change(quiet, 1)
    return () => change(quiet, -1)
  }, [active, quiet])
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
// Dialogs are scenes too
function subscribeWithDialogs(listener: () => void) {
  const leave = subscribe(listener)
  const watch = new MutationObserver(listener)
  watch.observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] })
  return () => {
    leave()
    watch.disconnect()
  }
}

export const useHushed = () => useSyncExternalStore(subscribeWithDialogs, () => wanted.still + wanted.gone > 0 || document.querySelector('dialog[open]') !== null)
export const useIsAside = () => useSyncExternalStore(subscribe, () => wanted.aside > 0)
export const useIsGone = () => useSyncExternalStore(subscribe, () => wanted.gone > 0)

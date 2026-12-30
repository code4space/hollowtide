import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { useStore } from 'react-redux'
import type { GachaState } from '@hollowtide/contracts'
import type { AppStore } from '../../app/store'
import { visitOf } from './show/Visit'

// Until the visit has entered, nobody knows what to show
export function useVisit(state: GachaState | undefined) {
  const store = useStore() as AppStore
  const [visit] = useState(() => visitOf(store))
  const show = useSyncExternalStore(visit.director.subscribe, visit.director.getSnapshot)
  const trouble = useSyncExternalStore(visit.subscribe, visit.getTrouble)
  const entered = useSyncExternalStore(visit.subscribe, visit.isOpen)

  const arrived = state !== undefined
  useLayoutEffect(() => {
    if (!arrived) return
    visit.enter(state)
    return visit.leave
    // Entering happens once, later news arrive through the visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit, arrived])

  // Taps on a page that is not ready yet
  useEffect(() => {
    addEventListener('pointerdown', visit.director.fidget, true)
    return () => removeEventListener('pointerdown', visit.director.fidget, true)
  }, [visit])

  return { visit, show, trouble, entered }
}

// The old value for as long as the new one is a secret
export function useHeld<T>(value: T, hold: boolean, known: () => T | null) {
  const [held, setHeld] = useState(() => known() ?? value)
  if (!hold && held !== value) setHeld(value)
  return hold ? held : value
}

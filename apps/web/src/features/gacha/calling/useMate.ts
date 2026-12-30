import { useEffect, useState, useSyncExternalStore } from 'react'
import { useStore } from 'react-redux'
import type { AppStore } from '../../../app/store'
import { mateOf } from './Mate'

// Whoever leaves the page has seen enough
export function useMate() {
  const store = useStore() as AppStore
  const [mate] = useState(() => mateOf(store))
  const run = useSyncExternalStore(mate.subscribe, mate.getRun)
  useEffect(() => mate.stop, [mate])
  return { mate, run }
}

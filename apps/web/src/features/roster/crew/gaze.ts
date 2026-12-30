import { useSyncExternalStore, type PointerEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import type { Member } from '../team/useTeam'

const REST_MS = 120
// Only a pointer that nearly stands still means somebody. Pixels per millisecond
const PASSING = 0.08

export interface Gazing {
  seen: CreatureView | null
  pinned: CreatureView | null
  // The sheet of a phone
  open: boolean
}

// Whom the player looks at. Lives outside React, so only the dossier follows the pointer
export function createGaze() {
  let state: Gazing = { seen: null, pinned: null, open: false }
  let timer = 0
  let waiting: CreatureView | null = null
  let last = { x: 0, y: 0, at: 0 }
  const listeners = new Set<() => void>()

  function change(to: Partial<Gazing>) {
    const next = { ...state, ...to }
    if (next.seen === state.seen && next.pinned === state.pinned && next.open === state.open) return
    state = next
    listeners.forEach((listener) => listener())
  }
  function rest() {
    clearTimeout(timer)
    waiting = null
  }
  function look(seen: CreatureView | null) {
    rest()
    change({ seen })
  }
  function wait() {
    clearTimeout(timer)
    timer = window.setTimeout(() => look(waiting), REST_MS)
  }

  return {
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    look,
    rest,
    arrive(creature: CreatureView, { clientX: x, clientY: y, timeStamp: at }: PointerEvent) {
      waiting = creature
      last = { x, y, at }
      wait()
    },
    // On the way to the dossier the pointer crosses others
    pass({ clientX: x, clientY: y, timeStamp: at }: PointerEvent) {
      if (!waiting || at <= last.at) return
      const speed = Math.hypot(x - last.x, y - last.y) / (at - last.at)
      last = { x, y, at }
      if (speed > PASSING) wait()
    },
    open: (seen: CreatureView) => {
      rest()
      change({ seen, open: true })
    },
    close: () => change({ open: false }),
    pin: (pinned: CreatureView | null) => change({ pinned }),
  }
}
export type Gaze = ReturnType<typeof createGaze>

export const useGaze = (gaze: Gaze) => useSyncExternalStore(gaze.subscribe, gaze.read)
export const usePinned = (gaze: Gaze) => useSyncExternalStore(gaze.subscribe, () => gaze.read().pinned)
export const useIsSeen = (gaze: Gaze, id: string) => useSyncExternalStore(gaze.subscribe, () => gaze.read().seen?.id === id)
export const useIsPinned = (gaze: Gaze, id: string) => useSyncExternalStore(gaze.subscribe, () => gaze.read().pinned?.id === id)

// Nobody looked at yet: the first of the team, or of the shelves
export function lookedAt({ seen }: Pick<Gazing, 'seen'>, members: readonly Member[], page: readonly CreatureView[]): CreatureView | undefined {
  const known = [...page, ...members.flatMap(({ data }) => data ?? [])]
  if (!seen) return members[0]?.data ?? page[0]
  // What was seen may have changed since
  return known.find(({ id }) => id === seen.id) ?? seen
}

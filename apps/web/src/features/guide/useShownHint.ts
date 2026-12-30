import { useCallback, useEffect, useRef, useState } from 'react'
import { HINTS, hintsFor, type Hint } from './hints'
import { targetOf } from './target'

const LOOK_MS = 200
// Long enough to read one
const READ_MS = 2500
const PAUSE_MS = 1200
const FIGHT_PAUSE_MS = 9000

interface Options { at: number | null; seen: readonly string[]; awake: boolean; onSeen: (key: string) => void }

// Waits for a control to exist, and shows one hint at a time
export function useShownHint({ at, seen, awake, onSeen }: Options) {
  const [shown, setShown] = useState<Hint | null>(null)
  const quietUntil = useRef(0)
  const waiting = awake && at !== null ? hintsFor(at, seen).map(({ key }) => key).join() : ''

  const finish = useCallback(({ key, lasting }: Hint) => {
    quietUntil.current = Date.now() + (lasting ? FIGHT_PAUSE_MS : PAUSE_MS)
    onSeen(key)
  }, [onSeen])

  useEffect(() => {
    if (!waiting) return
    const hints = HINTS.filter(({ key }) => waiting.split(',').includes(key))
    let current: Hint | null = null
    let since = 0

    function look() {
      if (current && targetOf(current.key)) return
      if (current?.lasting && Date.now() - since >= READ_MS) return finish(current)
      current = Date.now() < quietUntil.current ? null : hints.find(({ key }) => targetOf(key)) ?? null
      since = Date.now()
      setShown(current)
    }
    // Using the control is the best answer
    function onClick({ target }: MouseEvent) {
      if (current && target instanceof Element && target.closest(`[data-guide="${current.key}"]`)) finish(current)
    }

    const timer = setInterval(look, LOOK_MS)
    document.addEventListener('click', onClick, true)
    return () => {
      clearInterval(timer)
      document.removeEventListener('click', onClick, true)
      setShown(null)
    }
  }, [waiting, finish])

  return { shown, dismiss: () => { if (shown) finish(shown) } }
}

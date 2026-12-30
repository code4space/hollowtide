import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Travels with a tile to the creature and back
export interface ShelfState { shelf?: string; back?: boolean }
export const shelfStateOf = (state: unknown): ShelfState => (state as ShelfState | null) ?? {}

// Where the player left the shelves, for the way back only
let mark: { shelf: string; top: number } | null = null
const PATIENCE = 3000

const reach = () => document.documentElement.scrollHeight - window.innerHeight

export function useKeptScroll() {
  const { search, state } = useLocation()
  const returning = useNavigationType() === 'POP' || shelfStateOf(state).back === true

  useEffect(() => {
    const kept = mark
    if (!returning || kept?.shelf !== search) {
      mark = null
      return
    }
    const until = performance.now() + PATIENCE
    let frame = 0
    // The shelves need a moment to grow back
    const settle = () => {
      if (reach() < kept.top && performance.now() < until) {
        frame = requestAnimationFrame(settle)
        return
      }
      window.scrollTo?.({ top: kept.top, behavior: 'instant' })
      mark = null
    }
    settle()
    return () => cancelAnimationFrame(frame)
    // Only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return () => { mark = { shelf: search, top: window.scrollY } }
}

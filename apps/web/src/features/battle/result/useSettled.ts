import { useEffect, useState } from 'react'
import { useAppSelector } from '../../../app/store'
import { useShortcuts } from '../../../input'
import { prefersReducedMotion } from '../../../lib/motion'

// The first Enter only ends the show
export function useSettled(length: number) {
  const skips = useAppSelector((state) => state.settings.battleSpeed === 'skip')
  const [settled, setSettled] = useState(() => skips || prefersReducedMotion())
  const settle = () => setSettled(true)

  useEffect(() => {
    if (settled) return
    const timer = setTimeout(() => setSettled(true), length)
    return () => clearTimeout(timer)
  }, [settled, length])
  useShortcuts({ Enter: settle, Space: settle }, { active: !settled })
  return { settled, settle }
}

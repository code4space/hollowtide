import { useEffect, useState } from 'react'
import { useAppSelector } from '../../../app/store'
import { useShortcuts } from '../../../input'
import { prefersReducedMotion } from '../../../lib/motion'

// The first Enter only ends the show, once it has begun
export function useSettled(length: number, begun = true) {
  const skips = useAppSelector((state) => state.settings.battleSpeed === 'skip')
  const [settled, setSettled] = useState(() => skips || prefersReducedMotion())
  const settle = () => setSettled(true)
  const isOn = begun && !settled

  useEffect(() => {
    if (!isOn) return
    const timer = setTimeout(() => setSettled(true), length)
    return () => clearTimeout(timer)
  }, [isOn, length])
  useShortcuts({ Enter: settle, Space: settle }, { active: isOn })
  return { settled, settle }
}

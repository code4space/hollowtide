import { useEffect, useRef, useState } from 'react'
import type { Frame } from '../frame'
import type { Shift } from './usePopups'

export interface Shout extends NonNullable<Frame['habit']> {
  key: number
  shift: Shift
}

// Long enough to read, while the fight goes on
const LIFETIME = 1500

// The last word of every foe with a habit
export function useShouts(frame: Frame | undefined, shiftOf: (unit: string) => Shift) {
  const [shouts, setShouts] = useState<Shout[]>([])
  const counter = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const where = useRef(shiftOf)
  useEffect(() => {
    where.current = shiftOf
  })

  useEffect(() => {
    const habit = frame?.habit
    if (!habit) return
    const key = ++counter.current
    const shift = where.current(habit.unit)
    setShouts((current) => [...current.filter(({ unit }) => unit !== habit.unit), { ...habit, key, shift }])
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setShouts((current) => current.filter((shout) => shout.key !== key))
    }, LIFETIME)
    timers.current.add(timer)
  }, [frame])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  return shouts
}

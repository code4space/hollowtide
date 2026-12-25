import { useEffect, useRef, useState } from 'react'
import type { Frame, Popup } from '../frame'

export interface Shift { dx: number; dy: number }

export interface LivePopup extends Popup {
  key: number
  // How far from home its owner stood
  shift: Shift
  // Keeps simultaneous numbers apart
  lane: number
}

const LIFETIME = 950
const LANES = 6

// First place free of older numbers
function freeLane(current: LivePopup[], unit: string) {
  const taken = current.filter((popup) => popup.unit === unit).map(({ lane }) => lane)
  const free = Array.from({ length: LANES }, (_, lane) => lane).find((lane) => !taken.includes(lane))
  return free ?? taken.length % LANES
}

export function usePopups(frame: Frame | undefined, shiftOf: (unit: string) => Shift) {
  const [popups, setPopups] = useState<LivePopup[]>([])
  const counter = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const where = useRef(shiftOf)
  useEffect(() => {
    where.current = shiftOf
  })

  useEffect(() => {
    const popup = frame?.popup
    if (!popup) return
    const key = ++counter.current
    const shift = where.current(popup.unit)
    setPopups((current) => [...current, { ...popup, key, shift, lane: freeLane(current, popup.unit) }])
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setPopups((current) => current.filter((item) => item.key !== key))
    }, LIFETIME)
    timers.current.add(timer)
  }, [frame])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  return popups
}

import type { PointerEvent } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crowd } from '../../../test/crew'
import { createGaze, lookedAt } from './gaze'

const [ash, bay, cob] = crowd as [typeof crowd[0], typeof crowd[0], typeof crowd[0]]
const at = (clientX: number, timeStamp: number) => ({ clientX, clientY: 0, timeStamp }) as PointerEvent

describe('whom the player looks at', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('changes once the pointer rests, not on the way', () => {
    const gaze = createGaze()
    const heard = vi.fn()
    gaze.subscribe(heard)
    gaze.arrive(ash, at(0, 0))
    vi.advanceTimersByTime(60)
    gaze.arrive(bay, at(100, 60))
    vi.advanceTimersByTime(60)
    expect(heard).not.toHaveBeenCalled()
    vi.advanceTimersByTime(60)
    expect(gaze.read().seen).toBe(bay)
    expect(heard).toHaveBeenCalledOnce()
  })

  it('waits longer while the pointer still hurries across', () => {
    const gaze = createGaze()
    gaze.arrive(ash, at(0, 0))
    vi.advanceTimersByTime(100)
    gaze.pass(at(100, 100))
    vi.advanceTimersByTime(100)
    expect(gaze.read().seen).toBeNull()
    vi.advanceTimersByTime(20)
    expect(gaze.read().seen).toBe(ash)
  })

  it('keeps to its choice while the pointer strolls to the button beside it', () => {
    const gaze = createGaze()
    gaze.look(ash)
    gaze.arrive(bay, at(0, 0))
    for (let time = 16; time <= 480; time += 16) {
      gaze.pass(at(time * 0.2, time))
      vi.advanceTimersByTime(16)
    }
    gaze.rest()
    vi.advanceTimersByTime(500)
    expect(gaze.read().seen).toBe(ash)
  })

  it('forgets whoever the pointer left at once', () => {
    const gaze = createGaze()
    gaze.look(ash)
    gaze.arrive(bay, at(0, 0))
    gaze.rest()
    vi.advanceTimersByTime(500)
    expect(gaze.read().seen).toBe(ash)
  })

  it('starts with the first of the team, else of the shelves', () => {
    expect(lookedAt({ seen: null }, [{ id: cob.id, data: cob }], [ash])).toBe(cob)
    expect(lookedAt({ seen: null }, [], [ash])).toBe(ash)
  })

  it('shows what somebody became since', () => {
    const grown = { ...ash, level: 20 }
    expect(lookedAt({ seen: ash }, [], [bay, grown])).toBe(grown)
    expect(lookedAt({ seen: ash }, [], [bay])).toBe(ash)
  })
})

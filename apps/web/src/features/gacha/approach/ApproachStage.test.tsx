import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RingView, Touch } from '@hollowtide/contracts'
import { ApproachStage } from './ApproachStage'
import { BREATH } from './Round'

const ring = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 1000, meets, perfect: 100, good: 250, pace: 'even', decoy: false, ...patch })
const RINGS = [ring(1700), ring(2800, { decoy: true }), ring(3900)]

let start: number
const done = vi.fn<(touches: number[], verdicts: Touch[]) => void>()
const sealed = vi.fn<(touches: number[]) => void>()
const pass = (to: number) => act(() => { vi.advanceTimersByTime(Math.max(0, start + BREATH + to - performance.now())) })
const stage = () => screen.getByTestId('approach-stage')

// Arrives late, but knows when it happened
function send(kind: 'pointerDown' | 'keyDown', t: number, init = {}) {
  const event = createEvent[kind](stage(), kind === 'keyDown' ? { key: ' ', ...init } : { button: 0, isPrimary: true, ...init })
  Object.defineProperty(event, 'timeStamp', { value: start + BREATH + t })
  fireEvent(stage(), event)
}
const open = () => render(<ApproachStage rings={RINGS} nature="mischievous" name="Testkin" onSealed={sealed} onDone={done} />)
const marks = () => [...screen.getByTestId('approach-marks').children].map((mark) => mark.getAttribute('data-verdict'))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout'] })
  // Long after the page was opened
  vi.advanceTimersByTime(60_000)
  start = performance.now()
  done.mockClear()
  sealed.mockClear()
})
afterEach(() => { vi.useRealTimers() })

it('counts in, takes touches and keys, and hands over what the server needs', () => {
  open()
  expect(stage().textContent).toBe('3')
  pass(-100)
  expect(stage().textContent).toBe('1')
  pass(1740)
  send('pointerDown', 1690)
  expect(screen.getByRole('status').textContent).toBe('Perfect')
  pass(3800)
  expect(stage().textContent).toBe('Well ignored')
  send('keyDown', 3750)
  expect(marks()).toEqual(['perfect', 'good'])
  pass(3900)
  expect(sealed).toHaveBeenCalledExactlyOnceWith([1690, 3750])
  expect(done).not.toHaveBeenCalled()
  pass(4600)
  expect(done).toHaveBeenCalledExactlyOnceWith([1690, 3750], ['perfect', 'ignored', 'good'])
})

it('hides a trap until somebody steps on it', () => {
  open()
  expect(marks()).toHaveLength(2)
  pass(2800)
  send('pointerDown', 2790)
  expect(marks()).toEqual(['missed', 'startled', null])
  expect(screen.getByRole('status').textContent).toContain('a trick')
})

it('counts one press once, and a held key not at all', () => {
  open()
  pass(1700)
  send('keyDown', 1690)
  send('keyDown', 1695, { repeat: true })
  fireEvent.click(stage())
  expect(marks()).toEqual(['perfect', null])
})

it('listens to screen readers, who only send a click', () => {
  open()
  pass(1700)
  fireEvent.click(stage())
  expect(marks()[0]).toBe('perfect')
})

it('begins again after the page was hidden, with nothing against the player', () => {
  open()
  pass(2200)
  expect(marks()[0]).toBe('missed')
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  start = performance.now()
  expect(marks()).toEqual([null, null])
  expect(document.body.textContent).toContain('the rings begin again')
  pass(1700)
  send('pointerDown', 1700)
  pass(3900)
  send('pointerDown', 3900)
  pass(4500)
  expect(done).toHaveBeenCalledExactlyOnceWith([1700, 3900], ['perfect', 'ignored', 'perfect'])
})

it('stops with the page', () => {
  const { unmount } = open()
  pass(1000)
  unmount()
  act(() => { vi.advanceTimersByTime(10_000) })
  expect(done).not.toHaveBeenCalled()
})

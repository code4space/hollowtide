import type { ComponentProps } from 'react'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Press, RingView, Touch } from '@hollowtide/contracts'
import { ApproachStage } from './ApproachStage'
import { BREATH } from './Round'

const ring = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 1000, meets, perfect: 100, good: 250, pace: 'even', decoy: false, hold: null, ...patch })
const RINGS = [ring(1700), ring(2800, { decoy: true }), ring(3900)]

let start: number
const done = vi.fn<(touches: Press[], verdicts: Touch[]) => void>()
const sealed = vi.fn<(touches: Press[]) => void>()
const pass = (to: number) => act(() => { vi.advanceTimersByTime(Math.max(0, start + BREATH + to - performance.now())) })
const stage = () => screen.getByTestId('approach-stage')

// Arrives late, but knows when it happened
function send(kind: 'pointerDown' | 'pointerUp' | 'keyDown' | 'keyUp', t: number, init = {}) {
  const event = createEvent[kind](stage(), kind.startsWith('key') ? { key: ' ', ...init } : { button: 0, isPrimary: true, ...init })
  Object.defineProperty(event, 'timeStamp', { value: start + BREATH + t })
  fireEvent(stage(), event)
}
const open = (patch: Partial<ComponentProps<typeof ApproachStage>> = {}) => render(<ApproachStage rings={RINGS} nature="mischievous" elements={['ember']} name="Testkin" onSealed={sealed} onDone={done} {...patch} />)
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
  expect(screen.getByRole('status').textContent).toContain('had thorns')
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

const LONG = [ring(1700, { hold: 700 }), ring(3900)]

it.each([['pointerDown', 'pointerUp'], ['keyDown', 'keyUp']] as const)('holds a long ring from %s to %s', (press, lift) => {
  open({ rings: LONG })
  pass(1700)
  send(press, 1700)
  expect(stage().textContent).toContain('Hold')
  expect(marks()).toEqual([null, null])
  pass(2410)
  send(lift, 2410)
  expect(marks()).toEqual(['perfect', null])
  pass(3900)
  send(press, 3900)
  pass(3950)
  expect(sealed).toHaveBeenCalledExactlyOnceWith([[1700, 2410], 3900])
})

it('keeps a long ring in the hand while another finger comes and goes', () => {
  open({ rings: LONG })
  pass(1700)
  send('pointerDown', 1700, { pointerId: 1 })
  pass(2000)
  send('pointerDown', 2000, { pointerId: 2 })
  send('pointerUp', 2050, { pointerId: 2 })
  expect(marks()[0]).toBeNull()
  pass(2410)
  send('pointerUp', 2400, { pointerId: 1 })
  expect(marks()[0]).toBe('perfect')
})

it('says when a long ring was let go too soon', () => {
  open({ rings: LONG })
  pass(1700)
  send('pointerDown', 1700)
  pass(2050)
  send('pointerUp', 2050)
  expect(marks()[0]).not.toBe('perfect')
  expect(screen.getByRole('status').textContent).toContain('Let go a little early')
})

it('holds for whoever can only click', () => {
  open({ rings: LONG })
  pass(1700)
  fireEvent.click(stage())
  fireEvent.pointerUp(window)
  expect(marks()[0]).toBeNull()
  pass(2500)
  expect(marks()[0]).toBe('perfect')
})

it('forgives a miss after a run of Perfects, and says so', () => {
  open({ rings: [1700, 2900, 4100, 5300, 6500].map((meets) => ring(meets)) })
  pass(2800)
  expect(marks()[0]).toBe('missed')
  for (const t of [2900, 4100]) { pass(t); send('pointerDown', t) }
  expect(screen.getByTestId('approach-marks').children[0]!.hasAttribute('data-mended')).toBe(false)
  pass(5300)
  send('pointerDown', 5300)
  expect(screen.getByTestId('approach-marks').children[0]!.hasAttribute('data-mended')).toBe(true)
  expect(screen.getByRole('status').textContent).toContain('the miss is forgiven')
  pass(6500)
  send('pointerDown', 6500)
  // Told once is enough
  expect(screen.getByRole('status').textContent).toBe('Perfect')
})

// The lesson keeps its own time, so touches there come when they come
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
const tap = () => {
  const event = createEvent.pointerDown(stage(), { button: 0 })
  Object.defineProperty(event, 'timeStamp', { value: performance.now() })
  fireEvent(stage(), event)
}
const say = () => screen.getByTestId('approach-lesson').getAttribute('data-say')
const waitFor = (wanted: string) => { for (let i = 0; i < 1000 && say() !== wanted; i++) wait(20) }

it('answers a wrong touch with a picture, and brings the ring again', () => {
  open({ drill: 'touch' })
  expect(say()).toBe('watch')
  expect(screen.queryByTestId('approach-marks')?.children).toHaveLength(2)
  wait(1000)
  tap()
  expect(say()).toBe('again')
  expect(screen.getByTestId('approach-lesson').textContent).toContain('Not yet')
  expect(screen.getByTestId('timeline').style.getPropertyValue('--lean')).toBe('-1')
  expect(screen.getByRole('status').textContent).toContain('Here it comes again')
  waitFor('now')
  tap()
  expect(say()).toBe('well')
  expect(screen.getByTestId('approach-lesson').textContent).toContain('Perfect')
  expect(sealed).not.toHaveBeenCalled()
})

it('ends the lesson with the rings that count', () => {
  const drilled = vi.fn()
  open({ drill: 'hold', onDrilled: drilled })
  waitFor('now')
  tap()
  expect(say()).toBe('holding')
  waitFor('letGo')
  fireEvent.pointerUp(window)
  expect(say()).toBe('well')
  wait(1400)
  expect(drilled).toHaveBeenCalledExactlyOnceWith('hold')
  expect(screen.queryByTestId('approach-lesson')).toBeNull()
  expect(stage().textContent).toBe('3')
  expect(sealed).not.toHaveBeenCalled()
})

it('lets whoever knows it go straight to the rings', () => {
  const drilled = vi.fn()
  open({ drill: 'touch', onDrilled: drilled })
  fireEvent.click(screen.getByTestId('lesson-skip'))
  expect(drilled).toHaveBeenCalledExactlyOnceWith('touch')
  expect(screen.queryByTestId('approach-lesson')).toBeNull()
  expect(document.activeElement).toBe(stage())
  expect(stage().textContent).toBe('3')
})

it('hears a touch that was far from every ring, and takes nothing for it', () => {
  open()
  pass(200)
  send('pointerDown', 200)
  expect(stage().textContent).toContain('Nothing is lost')
  pass(1700)
  send('pointerDown', 1700)
  expect(stage().textContent).toContain('Perfect')
  // The same finger, bouncing
  pass(1800)
  send('pointerDown', 1800)
  expect(stage().textContent).toContain('Perfect')
  expect(marks()).toEqual(['perfect', null])
})

it('stops with the page', () => {
  const { unmount } = open()
  pass(1000)
  unmount()
  act(() => { vi.advanceTimersByTime(10_000) })
  expect(done).not.toHaveBeenCalled()
})

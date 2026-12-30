import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Steering } from '../../input/Steering'
import { CoachMark } from './CoachMark'
import { withMore } from './memory'
import { useShownHint } from './useShownHint'

const LOOK = 250
const BETWEEN = 1500
const BETWEEN_FIGHT_HINTS = 9500

function Lesson({ at = 3, awake = true, keys = [] as string[], busy = false }) {
  const [seen, setSeen] = useState<string[]>([])
  const [onSeen] = useState(() => (key: string) => setSeen((old) => withMore(old, key)))
  const { shown, dismiss } = useShownHint({ at, seen, awake, onSeen })
  return (
    <MemoryRouter>
      <div data-guide-wait={busy || undefined}>{keys.map((key) => <button key={key} data-guide={key}>{key}</button>)}</div>
      {shown && <CoachMark key={shown.key} hint={shown} onDone={dismiss} />}
      <output>{seen.join()}</output>
      <Steering />
    </MemoryRouter>
  )
}
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const pointsAt = () => screen.queryByTestId('coach-mark')?.dataset.hint ?? null
const told = () => screen.getByRole('status', { hidden: true }).textContent

describe('coach marks', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('wait until their control exists', () => {
    const { rerender } = render(<Lesson />)
    pass(5000)
    expect(pointsAt()).toBeNull()
    rerender(<Lesson keys={['cove-feed']} />)
    pass(LOOK)
    expect(pointsAt()).toBe('cove-feed')
  })

  it('come one at a time, and never twice', () => {
    render(<Lesson keys={['cove-pet', 'cove-feed']} />)
    pass(LOOK)
    expect(pointsAt()).toBe('cove-pet')
    fireEvent.click(screen.getByTestId('coach-done'))
    expect(pointsAt()).toBeNull()
    pass(BETWEEN)
    expect(pointsAt()).toBe('cove-feed')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    pass(BETWEEN)
    expect(pointsAt()).toBeNull()
    expect(told()).toBe('cove-pet,cove-feed')
  })

  it('are answered by using the control, which is never blocked', () => {
    render(<Lesson keys={['cove-pet']} />)
    pass(LOOK)
    expect(document.querySelector('dialog, [aria-modal]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'cove-pet' }))
    expect(pointsAt()).toBeNull()
    expect(told()).toBe('cove-pet')
  })

  it('stay with one control while another appears', () => {
    const { rerender } = render(<Lesson at={6} keys={['draw']} />)
    pass(LOOK)
    rerender(<Lesson at={6} keys={['draw', 'momentum']} />)
    pass(LOOK)
    expect(pointsAt()).toBe('draw')
  })

  it('leave room between two hints in a fight', () => {
    render(<Lesson at={6} keys={['momentum', 'draw']} />)
    pass(LOOK)
    fireEvent.click(screen.getByTestId('coach-done'))
    pass(BETWEEN)
    expect(pointsAt()).toBeNull()
    pass(BETWEEN_FIGHT_HINTS)
    expect(pointsAt()).toBe('draw')
  })

  it('come back if they were gone before anybody could read them', () => {
    const { rerender } = render(<Lesson at={5} keys={['momentum']} />)
    pass(LOOK)
    rerender(<Lesson at={5} keys={['momentum']} busy />)
    pass(LOOK)
    expect(pointsAt()).toBeNull()
    expect(told()).toBe('')
    rerender(<Lesson at={5} keys={['momentum']} />)
    pass(3000)
    expect(pointsAt()).toBe('momentum')
    rerender(<Lesson at={5} keys={['momentum']} busy />)
    pass(LOOK)
    expect(told()).toBe('momentum')
  })

  it('keep quiet during a scene', () => {
    render(<Lesson keys={['cove-pet']} awake={false} />)
    pass(5000)
    expect(pointsAt()).toBeNull()
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { frameOf, PAINTING } from './frame'
import { Diorama } from './index'
import { REACTION, stanceAt } from './stance'

const BOXES = [[319, 365], [375, 340], [700, 230], [1000, 780], [1280, 1180]] as const

describe('framing', () => {
  it.each(BOXES)('fills %i by %i with whole pixels and never leaves the painting', (width, height) => {
    for (const ratio of [1, 2, 3]) {
      for (const focus of ['kin', 'view'] as const) {
        const frame = frameOf({ width, height }, ratio, focus)
        expect(frame.scale * ratio).toBe(Math.round(frame.scale * ratio))
        expect(frame.width * frame.scale).toBeGreaterThanOrEqual(width - 0.01)
        expect(frame.height * frame.scale).toBeGreaterThanOrEqual(height - 0.01)
        expect(frame.left).toBeGreaterThanOrEqual(0)
        expect(frame.left + frame.width).toBeLessThanOrEqual(PAINTING.width + 1)
        expect(frame.top + frame.height).toBeLessThanOrEqual(PAINTING.height)
      }
    }
  })
})

describe('the driftkin', () => {
  it('leaps when greeted, then rests again', () => {
    expect(stanceAt(1, 'idle', false, 0.36).lift).toBeGreaterThan(10)
    expect(stanceAt(1, 'idle', false, REACTION)).toMatchObject({ lift: 0, wide: 1, tall: 1 })
    expect(stanceAt(1, 'cast', true, 9).back).toBe(true)
  })

  it('can be greeted by name, and is a picture otherwise', () => {
    const onGreet = vi.fn()
    const { rerender } = render(<Diorama element="tide" sprite="brinepup" greeting="Say hello to Brinepup" onGreet={onGreet} />)
    fireEvent.click(screen.getByRole('button', { name: 'Say hello to Brinepup' }))
    expect(onGreet).toHaveBeenCalledOnce()

    rerender(<Diorama element="tide" label="The Glass Tidepools" />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: 'The Glass Tidepools' })).toBeTruthy()
  })
})

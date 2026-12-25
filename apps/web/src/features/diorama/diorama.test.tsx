import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { frameOf, PAINTING } from './frame'
import { Living } from '../../life/living'
import { Diorama } from './index'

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
    const living = new Living({ form: 'brinepup', nature: 'playful' })
    living.react('greet')
    let highest = 0
    for (let i = 0; i < 60; i++) highest = Math.max(highest, living.step(1 / 60).lift)
    expect(highest).toBeGreaterThan(6)
    living.hold('lounge')
    for (let i = 0; i < 600; i++) living.step(1 / 60)
    expect(living.shown).toMatchObject({ lift: 0, thin: 1 })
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

import { describe, expect, it } from 'vitest'
import { grown, merged, outline, slipFor, standFor } from './boxes'

const box = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height })
const VIEW = { width: 400, height: 800 }
const CARD = { width: 380, height: 100 }

describe('the light of a drill', () => {
  it('joins what touches, also over a third', () => {
    expect(merged([box(0, 0, 10, 10), box(30, 0, 10, 10)])).toHaveLength(2)
    expect(merged([box(0, 0, 10, 10), box(30, 0, 10, 10), box(5, 0, 30, 10)])).toEqual([box(0, 0, 40, 10)])
  })

  it('stays on whole pixels', () => {
    expect(grown({ left: 10.4, top: 9.6, right: 20.5, bottom: 30.2 }, 4)).toEqual({ left: 6, top: 6, right: 25, bottom: 34 })
    expect(outline(box(0, 0, 10, 10), 2)).toBe('M2 0H8V2H10V8H8V10H2V8H0V2H2Z')
  })
})

describe('the slip that says why not', () => {
  const SLIP = { width: 380, height: 50 }
  const strip = box(0, 470, 400, 68)
  const line = box(10, 550, 380, 64)
  it('lies on the line above the cards, below the task and everybody', () => {
    const { left, top } = slipFor(SLIP, line, strip, VIEW)
    expect([left, top, top + SLIP.height]).toEqual([10, 564, 614])
    expect(top).toBeGreaterThanOrEqual(strip.bottom)
  })
  it('grows upwards, never over the cards', () => {
    expect(slipFor({ width: 380, height: 80 }, line, strip, VIEW).top + 80).toBe(line.bottom)
  })
  it('lies on the task where that is pinned to the bottom of a small phone on its side', () => {
    const view = { width: 667, height: 375 }
    expect(slipFor(SLIP, box(8, 200, 651, 34), box(0, 307, 667, 68), view).top).toBe(325)
    expect(slipFor(SLIP, box(8, -200, 651, 34), box(0, 307, 667, 68), view).top).toBe(325)
  })
  it('stays on the screen', () => {
    expect(slipFor(SLIP, box(0, 550, 100, 64), null, VIEW).left).toBe(0)
    expect(slipFor(SLIP, box(300, 550, 100, 64), null, VIEW).left).toBe(20)
  })
})

describe('the card of a drill', () => {
  it('lies on the deck when nothing there is meant', () => {
    expect(standFor(CARD, [box(0, 100, 200, 100)], 500, VIEW)).toBe(682)
  })

  it('moves above the deck when a card in it is meant', () => {
    expect(standFor(CARD, [box(0, 700, 200, 80)], 500, VIEW)).toBe(382)
  })

  it('goes to the top when both are taken', () => {
    expect(standFor(CARD, [box(0, 700, 200, 80), box(0, 400, 200, 80)], 500, VIEW)).toBe(18)
  })

  it('never leaves the screen', () => {
    const top = standFor({ width: 380, height: 300 }, [box(0, 0, 400, 320)], 100, { width: 400, height: 320 })
    expect(top).toBe(18)
  })
})

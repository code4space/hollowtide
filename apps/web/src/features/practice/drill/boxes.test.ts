import { describe, expect, it } from 'vitest'
import { grown, merged, outline, standFor } from './boxes'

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

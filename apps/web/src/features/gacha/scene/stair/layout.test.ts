import { describe, expect, it } from 'vitest'
import { viewFor } from '../../../../stage/view'
import { FEET, floorOf, spotIn } from '../layout'
import { stairLayoutFor } from './layout'
import { edgeOf, LAMP_ACROSS, LAMPS, MIDDLE, onStair, ovalAt, ROUNDS, SHAPES, stairAt, type Build } from './well'

const SCREENS: [string, number, number, Build][] = [
  ['small phone', 320, 568, 'tall'], ['phone', 390, 844, 'tall'], ['phone on its side', 844, 390, 'wide'], ['tablet', 768, 1024, 'tall'], ['small laptop', 1024, 600, 'wide'],
  ['laptop', 1366, 768, 'wide'], ['desktop', 1440, 900, 'wide'], ['wide screen', 2560, 1080, 'wide'], ['very large', 3840, 2160, 'wide'], ['cinema screen', 3440, 1440, 'wide'], ['largest view', 2160, 1290, 'wide'],
]

describe.each(SCREENS)('the stair on a %s', (_, width, height, build) => {
  const view = viewFor(width, height)
  const layout = stairLayoutFor(view)
  const [cx, floor] = spotIn(view)
  const isInside = ([x, y]: readonly [number, number], margin = 0) => {
    expect(cx + x).toBeGreaterThanOrEqual(margin)
    expect(cx + x).toBeLessThanOrEqual(view.width - margin)
    expect(floor + y).toBeGreaterThanOrEqual(margin)
    expect(floor + y).toBeLessThanOrEqual(view.height)
  }

  it('has the painting that covers it', () => {
    expect(layout.build).toBe(build)
    // Where the wall ends, a trunk stands before it
    const trunks = layout.near.filter(({ name }) => name === 'near-a').length
    if (SHAPES[build].rx * 2 < view.width) expect(trunks).toBe(2)
  })

  it('shows what a guest needs to see', () => {
    isInside(layout.offer)
    isInside(layout.nook, 12)
    // Above the feet, so no belt and no guest lies over it
    expect(layout.nook[1]).toBeLessThan(0)
    expect(Math.abs(layout.nook[0])).toBeGreaterThan(48)
    isInside([layout.pool[0], layout.pool[1] - FEET])
  })

  it('keeps both shadows on the screen and apart', () => {
    const [[left], [right]] = layout.loops
    const [across] = layout.loop
    // Half of a large guest, as small as it is drawn here
    const half = 44 * layout.size
    expect(cx + left - across - half).toBeGreaterThanOrEqual(-half * 0.35)
    expect(cx + right + across + half).toBeLessThanOrEqual(view.width + half * 0.35)
    expect(right - left - across * 2).toBeGreaterThan(half * 1.6)
    for (const [x, y] of layout.loops) isInside([x, y + layout.loop[1]], 4)
  })

  it('leaves the belt of the page free of shadows', () => {
    for (const [, y] of layout.loops) expect(y + layout.loop[1]).toBeLessThan(view.height * floorOf(view))
  })
})

describe.each(['wide', 'tall'] as const)('the %s well', (build) => {
  const shape = SHAPES[build]

  it('finds the step again that it has drawn', () => {
    for (let rounds = 0.05; rounds < ROUNDS - 0.6; rounds += 0.17) {
      const { rounds: found } = stairAt(shape, ...onStair(shape, rounds, 0.5))
      expect(found).toBeCloseTo(rounds, 1)
    }
  })

  it('gets narrower with every round', () => {
    const wides = [0, 1, 2, 3, 4].map((rounds) => Math.abs(onStair(shape, rounds, 0.5)[0]))
    expect(wides).toEqual([...wides].sort((a, b) => b - a))
  })

  it('meets the wall behind the water, and never in front of it', () => {
    const { ry, y } = ovalAt(shape, 1)
    expect(edgeOf(shape, 0)).toBeCloseTo(y - ry)
    expect(edgeOf(shape, shape.rx * 9)).toBe(y)
    for (const x of [-90, -40, 0, 40, 90]) expect(edgeOf(shape, x)).toBeLessThan(MIDDLE)
  })

  it('has a lamp on every few steps, all of them in the water', () => {
    expect(LAMPS.length).toBeGreaterThan(18)
    for (const rounds of LAMPS) {
      const [x, y] = onStair(shape, rounds, LAMP_ACROSS)
      expect(y).toBeGreaterThan(edgeOf(shape, x) - 1)
    }
  })
})

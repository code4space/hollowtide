import { describe, expect, it } from 'vitest'
import { courseDots, legBetween, planChart, voyage } from './layout'

const SHEETS = { phone: { width: 181, height: 590 }, tablet: { width: 250, height: 424 }, small: { width: 440, height: 300 }, desktop: { width: 338, height: 260 }, large: { width: 350, height: 238 } }
const HALF = 40

describe('sea chart layout', () => {
  it.each(Object.entries(SHEETS))('keeps five islands on a %s sheet without covering each other', (_, size) => {
    const { islands } = planChart(5, size)
    for (const { x, y } of islands) {
      expect(x).toBeGreaterThan(HALF)
      expect(x).toBeLessThan(size.width - HALF)
      expect(y).toBeGreaterThan(50)
      expect(y).toBeLessThan(size.height - 40)
    }
    islands.forEach((a, i) => islands.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70)))
  })
  it('sails upwards on a tall sheet and copes with any number of islands', () => {
    const { tall, islands } = planChart(5, SHEETS.phone)
    expect(tall).toBe(true)
    expect(islands.map(({ y }) => y)).toEqual(islands.map(({ y }) => y).sort((a, b) => b - a))
    expect(planChart(1, SHEETS.desktop).islands).toHaveLength(1)
    expect(planChart(7, SHEETS.desktop).islands).toHaveLength(7)
  })
})

describe('course', () => {
  const stops = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]
  it('passes every harbour on the way, in both directions', () => {
    const way = voyage(stops, 0, 2)
    expect(way[0]).toEqual(stops[0])
    expect(way).toContainEqual(stops[1])
    expect(way.at(-1)).toEqual(stops[2])
    expect(voyage(stops, 2, 0)).toEqual([...way].reverse())
    expect(voyage(stops, 1, 1)).toEqual([stops[1]])
  })
  it('breaks off at island names', () => {
    const leg = legBetween({ x: 0, y: 40 }, { x: 200, y: 40 })
    const free = courseDots(leg)
    const named = courseDots(leg, [{ x: 100, y: 25 }])
    expect(named.length).toBeLessThan(free.length)
  })
})
